/**
 * Module Dịch vụ Giỏ hàng (js/services/cart-service.js)
 * - Chỉ lưu { productId, quantity } trong localStorage (TUYỆT ĐỐI không lưu thông tin thẻ/thanh toán nhạy cảm).
 * - Không dùng giá từ localStorage làm giá đặt hàng: luôn đồng bộ giá & tồn kho thực từ Supabase.
 */
import { getProductsByIds, getShippingSettings } from './product-service.js';

const CART_STORAGE_KEY = 'thorakao_cart_v1';

/**
 * Đọc mảng [{ productId, quantity }] từ localStorage
 */
export function getCartRawItems() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.productId === 'string' &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) > 0
      )
      .map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantity)
      }));
  } catch {
    return [];
  }
}

/**
 * Lưu mảng [{ productId, quantity }] và phát sự kiện cập nhật UI
 */
function saveCartRawItems(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn('Không thể ghi giỏ hàng vào localStorage:', err);
  }
  window.dispatchEvent(
    new CustomEvent('thorakao:cart-updated', {
      detail: { totalQuantity: getCartTotalQuantity() }
    })
  );
}

/**
 * Tổng số lượng đơn vị sản phẩm trong giỏ (hiển thị trên CartBadge)
 */
export function getCartTotalQuantity() {
  return getCartRawItems().reduce((sum, item) => sum + item.quantity, 0);
}

/**
 * Thêm sản phẩm vào giỏ hàng, kiểm tra giới hạn tồn kho
 */
export function addToCart(productId, quantityToAdd = 1, maxStock = 99) {
  const cleanId = String(productId || '').trim();
  const addQty = Math.max(1, Math.floor(Number(quantityToAdd) || 1));
  if (!cleanId) {
    throw new Error('Mã sản phẩm không hợp lệ.');
  }
  if (maxStock <= 0) {
    throw new Error('Sản phẩm này hiện đã hết hàng.');
  }

  const items = getCartRawItems();
  const existingIndex = items.findIndex((it) => it.productId === cleanId);

  if (existingIndex >= 0) {
    const nextQty = items[existingIndex].quantity + addQty;
    if (nextQty > maxStock) {
      items[existingIndex].quantity = maxStock;
      saveCartRawItems(items);
      return {
        capped: true,
        quantity: maxStock,
        message: `Số lượng tối đa theo tồn kho hiện tại là ${maxStock}.`
      };
    }
    items[existingIndex].quantity = nextQty;
  } else {
    const initialQty = Math.min(addQty, maxStock);
    items.push({ productId: cleanId, quantity: initialQty });
  }

  saveCartRawItems(items);
  return { capped: false };
}

/**
 * Cập nhật số lượng cho 1 sản phẩm trong giỏ
 */
export function updateCartItemQuantity(productId, newQuantity, maxStock = 99) {
  const cleanId = String(productId || '').trim();
  const qty = Math.floor(Number(newQuantity) || 0);

  if (qty <= 0) {
    removeCartItem(cleanId);
    return { removed: true };
  }

  const cappedQty = maxStock > 0 ? Math.min(qty, maxStock) : qty;
  const items = getCartRawItems().map((it) =>
    it.productId === cleanId ? { ...it, quantity: cappedQty } : it
  );
  saveCartRawItems(items);

  return {
    removed: false,
    capped: qty > maxStock,
    quantity: cappedQty
  };
}

/**
 * Xóa 1 sản phẩm khỏi giỏ
 */
export function removeCartItem(productId) {
  const cleanId = String(productId || '').trim();
  const filtered = getCartRawItems().filter((it) => it.productId !== cleanId);
  saveCartRawItems(filtered);
}

/**
 * Xóa toàn bộ giỏ hàng
 */
export function clearCart() {
  saveCartRawItems([]);
}

/**
 * Đồng bộ giỏ hàng với dữ liệu giá, tồn kho và cấu hình phí vận chuyển mới nhất từ Supabase
 */
export async function getHydratedCart() {
  const rawItems = getCartRawItems();
  const shippingSettings = await getShippingSettings();
  const freeThreshold = Number(shippingSettings.free_shipping_threshold_vnd ?? 200000);
  const standardFee = Number(shippingSettings.standard_shipping_fee_vnd ?? 35000);

  if (rawItems.length === 0) {
    return {
      items: [],
      subtotalVnd: 0,
      shippingFeeVnd: 0,
      totalVnd: 0,
      freeShippingThresholdVnd: freeThreshold,
      standardShippingFeeVnd: standardFee,
      amountToFreeShippingVnd: freeThreshold,
      isFreeShipping: false
    };
  }

  const productIds = rawItems.map((it) => it.productId);
  const dbProducts = await getProductsByIds(productIds);
  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  const hydratedItems = [];
  let subtotalVnd = 0;

  for (const raw of rawItems) {
    const product = productMap.get(raw.productId);
    if (!product) continue;

    const isOutOfStock = product.stock_quantity <= 0;
    const validQuantity = isOutOfStock
      ? 0
      : Math.min(raw.quantity, product.stock_quantity);
    const lineTotalVnd = validQuantity * product.price_vnd;

    if (!isOutOfStock) {
      subtotalVnd += lineTotalVnd;
    }

    hydratedItems.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      unitPriceVnd: product.price_vnd,
      stockQuantity: product.stock_quantity,
      quantity: isOutOfStock ? raw.quantity : validQuantity,
      lineTotalVnd,
      imageUrl: product.primary_image_url,
      imageAlt: product.primary_image_alt,
      isOutOfStock,
      isDemo: Boolean(product.is_demo)
    });
  }

  const isFreeShipping = subtotalVnd >= freeThreshold;
  const shippingFeeVnd = subtotalVnd === 0 ? 0 : isFreeShipping ? 0 : standardFee;
  const totalVnd = subtotalVnd + shippingFeeVnd;
  const amountToFreeShippingVnd = Math.max(0, freeThreshold - subtotalVnd);

  return {
    items: hydratedItems,
    subtotalVnd,
    shippingFeeVnd,
    totalVnd,
    freeShippingThresholdVnd: freeThreshold,
    standardShippingFeeVnd: standardFee,
    amountToFreeShippingVnd,
    isFreeShipping
  };
}
