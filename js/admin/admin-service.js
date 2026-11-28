/**
 * Dịch vụ Dữ liệu & Nghiệp vụ Khu vực Quản trị (js/admin/admin-service.js)
 * Thực hiện theo ADMIN_DASHBOARD.md (Mục 5, 6, 7, 8, 9, 11, 12):
 * - Hỗ trợ chuyển đổi rõ ràng giữa DEMO_MODE = true (Mock Data Mục 11) và DEMO_MODE = false (Supabase thật).
 * - Tuyệt đối không trộn dữ liệu demo với dữ liệu thật và không ghi dữ liệu demo vào Supabase production.
 */
import { supabase } from '../supabase-client.js';
import {
  ADMIN_DEMO_KPIS,
  ADMIN_DEMO_DAILY_7DAYS,
  ADMIN_DEMO_MONTHLY_2026,
  ADMIN_DEMO_YEARLY,
  ADMIN_DEMO_PRODUCTS,
  ADMIN_DEMO_PAYMENT_SHARE,
  ADMIN_DEMO_ORDERS,
  ADMIN_DEMO_INVENTORY_MOVEMENTS
} from './mock-data.js';

const DEMO_MODE_KEY = 'thorakao_admin_demo_mode';
const DEMO_PRODUCTS_STATE_KEY = 'thorakao_admin_demo_products_state';
const DEMO_MOVEMENTS_STATE_KEY = 'thorakao_admin_demo_movements_state';
const DEMO_ORDERS_STATE_KEY = 'thorakao_admin_demo_orders_state';

export function isAdminDemoMode() {
  try {
    const val = localStorage.getItem(DEMO_MODE_KEY);
    if (val === null) return true; // Mặc định DEMO_MODE = true theo Mục 12 & 14 ADMIN_DASHBOARD.md
    return val === 'true';
  } catch {
    return true;
  }
}

export function setAdminDemoMode(enabled) {
  try {
    localStorage.setItem(DEMO_MODE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

function getDemoProductsState() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_PRODUCTS_STATE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(ADMIN_DEMO_PRODUCTS));
}

function saveDemoProductsState(list) {
  try {
    localStorage.setItem(DEMO_PRODUCTS_STATE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function getDemoMovementsState() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_MOVEMENTS_STATE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(ADMIN_DEMO_INVENTORY_MOVEMENTS));
}

function saveDemoMovementsState(list) {
  try {
    localStorage.setItem(DEMO_MOVEMENTS_STATE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function getDemoOrdersState() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_ORDERS_STATE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(ADMIN_DEMO_ORDERS));
}

function saveDemoOrdersState(list) {
  try {
    localStorage.setItem(DEMO_ORDERS_STATE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

/**
 * Lấy danh sách sản phẩm cho Admin
 */
export async function fetchAdminProducts() {
  if (isAdminDemoMode()) {
    return getDemoProductsState();
  }

  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, sku, name, slug, category_id, short_description, description, benefits, features, ingredients, usage_instructions, price_vnd, compare_at_price_vnd, cost_price_vnd, stock_quantity, low_stock_threshold, is_active, is_featured, updated_at, categories(name, slug), product_images(image_url, is_primary, sort_order)'
    )
    .order('updated_at', { ascending: false });

  if (error || !data) {
    throw new Error(error?.message || 'Không thể tải danh sách sản phẩm từ Supabase.');
  }

  return data.map((p) => {
    const imgs = Array.isArray(p.product_images) ? p.product_images : [];
    const primary = imgs.find((i) => i.is_primary) || imgs[0];
    let imgUrl = primary?.image_url || '../assets/images/products/kem-nghe-7g.jpg';
    if (imgUrl && !imgUrl.startsWith('http') && !imgUrl.startsWith('../') && !imgUrl.startsWith('/')) {
      imgUrl = `../${imgUrl}`;
    }
    return {
      ...p,
      category_name: p.categories?.name || 'Chưa phân loại',
      category_slug: p.categories?.slug || '',
      low_stock_threshold: Number(p.low_stock_threshold ?? 10),
      sold_30d: 0,
      primary_image_url: imgUrl
    };
  });
}

/**
 * Thêm hoặc cập nhật sản phẩm (Không tự ý sửa tồn kho tại form sản phẩm theo Mục 5.2 ADMIN_DASHBOARD.md)
 */
export async function saveAdminProduct(payload) {
  const cleanSku = String(payload.sku || '').trim().toUpperCase();
  const cleanName = String(payload.name || '').trim();
  const cleanSlug = String(payload.slug || '').trim().toLowerCase();
  const priceVnd = Math.round(Number(payload.price_vnd || 0));
  const compareAtPriceVnd =
    payload.compare_at_price_vnd !== '' && payload.compare_at_price_vnd !== null
      ? Math.round(Number(payload.compare_at_price_vnd))
      : null;
  const costPriceVnd =
    payload.cost_price_vnd !== '' && payload.cost_price_vnd !== null && payload.cost_price_vnd !== undefined
      ? Math.round(Number(payload.cost_price_vnd))
      : null;
  const lowStockThreshold = Math.max(0, Math.round(Number(payload.low_stock_threshold ?? 10)));

  if (!cleanName || !cleanSku || !cleanSlug) {
    throw new Error('Tên sản phẩm, SKU và Slug là các trường bắt buộc.');
  }
  if (priceVnd < 0 || (compareAtPriceVnd !== null && compareAtPriceVnd < 0) || (costPriceVnd !== null && costPriceVnd < 0)) {
    throw new Error('Giá bán, giá niêm yết và giá vốn không được là số âm.');
  }

  if (isAdminDemoMode()) {
    const list = getDemoProductsState();
    const duplicate = list.find(
      (item) => item.sku.toUpperCase() === cleanSku && item.id !== payload.id
    );
    if (duplicate) {
      throw new Error(`Mã SKU "${cleanSku}" đã tồn tại trên sản phẩm "${duplicate.name}".`);
    }

    if (payload.id) {
      const idx = list.findIndex((item) => item.id === payload.id);
      if (idx === -1) throw new Error('Không tìm thấy sản phẩm cần cập nhật.');
      list[idx] = {
        ...list[idx],
        name: cleanName,
        sku: cleanSku,
        slug: cleanSlug,
        category_name: payload.category_name || list[idx].category_name,
        category_slug: payload.category_slug || list[idx].category_slug,
        short_description: payload.short_description || '',
        description: payload.description || '',
        benefits: payload.benefits || '',
        features: payload.features || '',
        ingredients: payload.ingredients || '',
        usage_instructions: payload.usage_instructions || '',
        price_vnd: priceVnd,
        compare_at_price_vnd: compareAtPriceVnd,
        cost_price_vnd: costPriceVnd !== null ? costPriceVnd : list[idx].cost_price_vnd,
        low_stock_threshold: lowStockThreshold,
        is_active: Boolean(payload.is_active),
        is_featured: Boolean(payload.is_featured),
        primary_image_url: payload.primary_image_url || list[idx].primary_image_url,
        updated_at: new Date().toISOString()
      };
      saveDemoProductsState(list);
      return { product: list[idx], isDemo: true };
    } else {
      const newItem = {
        id: 'demo-sku-' + Date.now(),
        name: cleanName,
        sku: cleanSku,
        slug: cleanSlug,
        category_name: payload.category_name || 'Chăm sóc da mặt',
        category_slug: payload.category_slug || 'cham-soc-da-mat',
        short_description: payload.short_description || '',
        description: payload.description || '',
        benefits: payload.benefits || '',
        features: payload.features || '',
        ingredients: payload.ingredients || '',
        usage_instructions: payload.usage_instructions || '',
        price_vnd: priceVnd,
        compare_at_price_vnd: compareAtPriceVnd,
        cost_price_vnd: costPriceVnd ?? Math.round(priceVnd * 0.55),
        stock_quantity: 0,
        low_stock_threshold: lowStockThreshold,
        sold_30d: 0,
        is_active: Boolean(payload.is_active),
        is_featured: Boolean(payload.is_featured),
        primary_image_url: payload.primary_image_url || '../assets/images/products/kem-nghe-7g.jpg',
        updated_at: new Date().toISOString()
      };
      list.unshift(newItem);
      saveDemoProductsState(list);
      return { product: newItem, isDemo: true };
    }
  }

  // Live Supabase Mode
  const dbRecord = {
    name: cleanName,
    sku: cleanSku,
    slug: cleanSlug,
    short_description: payload.short_description || null,
    description: payload.description || null,
    benefits: payload.benefits || null,
    features: payload.features || null,
    ingredients: payload.ingredients || null,
    usage_instructions: payload.usage_instructions || null,
    price_vnd: priceVnd,
    compare_at_price_vnd: compareAtPriceVnd,
    low_stock_threshold: lowStockThreshold,
    is_active: Boolean(payload.is_active),
    is_featured: Boolean(payload.is_featured),
    updated_at: new Date().toISOString()
  };

  if (costPriceVnd !== null) {
    dbRecord.cost_price_vnd = costPriceVnd;
  }

  if (payload.id) {
    const { data, error } = await supabase
      .from('products')
      .update(dbRecord)
      .eq('id', payload.id)
      .select()
      .single();
    if (error) {
      if (error.message?.includes('duplicate') || error.code === '23505') {
        throw new Error('Mã SKU hoặc Slug bị trùng lặp với sản phẩm khác.');
      }
      throw new Error(error.message);
    }
    return { product: data, isDemo: false };
  } else {
    const { data, error } = await supabase
      .from('products')
      .insert({ ...dbRecord, stock_quantity: 0 })
      .select()
      .single();
    if (error) {
      if (error.message?.includes('duplicate') || error.code === '23505') {
        throw new Error('Mã SKU hoặc Slug bị trùng lặp với sản phẩm khác.');
      }
      throw new Error(error.message);
    }
    return { product: data, isDemo: false };
  }
}

/**
 * Ngừng kinh doanh / Kích hoạt lại sản phẩm (is_active = false/true, không xóa vật lý theo Mục 5.3)
 */
export async function toggleAdminProductActive(productId, nextActiveState) {
  if (isAdminDemoMode()) {
    const list = getDemoProductsState();
    const idx = list.findIndex((p) => p.id === productId);
    if (idx !== -1) {
      list[idx].is_active = Boolean(nextActiveState);
      list[idx].updated_at = new Date().toISOString();
      saveDemoProductsState(list);
    }
    return { isDemo: true };
  }

  const { error } = await supabase
    .from('products')
    .update({ is_active: Boolean(nextActiveState), updated_at: new Date().toISOString() })
    .eq('id', productId);

  if (error) throw new Error(error.message);
  return { isDemo: false };
}

/**
 * Điều chỉnh tồn kho nguyên tử & tạo lịch sử inventory_movements (Mục 7.2 ADMIN_DASHBOARD.md)
 */
export async function adjustAdminStock({
  productId,
  movementType,
  quantity,
  note,
  actorEmail = 'admin@thorakao.vn'
}) {
  const qty = Math.round(Number(quantity || 0));
  const cleanNote = String(note || '').trim();

  if (qty <= 0) {
    throw new Error('Số lượng điều chỉnh phải là số nguyên lớn hơn 0.');
  }
  if (!cleanNote) {
    throw new Error('Vui lòng nhập lý do/ghi chú bắt buộc cho lần điều chỉnh tồn kho này.');
  }

  if (isAdminDemoMode()) {
    const products = getDemoProductsState();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error('Không tìm thấy sản phẩm.');

    const prod = products[idx];
    const isIncrease = ['purchase_in', 'adjustment_in', 'customer_return', 'opening'].includes(movementType);
    const delta = isIncrease ? qty : -qty;
    const stockBefore = Number(prod.stock_quantity || 0);
    const stockAfter = stockBefore + delta;

    if (stockAfter < 0) {
      throw new Error(`Không thể xuất/giảm ${qty} sản phẩm vì tồn kho hiện tại chỉ còn ${stockBefore}.`);
    }

    prod.stock_quantity = stockAfter;
    prod.updated_at = new Date().toISOString();
    saveDemoProductsState(products);

    const movements = getDemoMovementsState();
    const newMov = {
      id: 'mov-' + Date.now(),
      created_at: new Date().toISOString(),
      sku: prod.sku,
      product_name: prod.name,
      movement_type: movementType,
      quantity_change: delta,
      stock_before: stockBefore,
      stock_after: stockAfter,
      related_order_code: null,
      note: cleanNote,
      actor_email: actorEmail
    };
    movements.unshift(newMov);
    saveDemoMovementsState(movements);

    return { movement: newMov, isDemo: true };
  }

  // Live Supabase RPC adjust_product_stock
  const { data, error } = await supabase.rpc('adjust_product_stock', {
    p_product_id: productId,
    p_movement_type: movementType,
    p_quantity: qty,
    p_note: cleanNote
  });

  if (error) {
    throw new Error(error.message || 'Không thể điều chỉnh tồn kho.');
  }

  return { movement: data, isDemo: false };
}

/**
 * Lấy lịch sử kho (inventory_movements)
 */
export async function fetchAdminInventoryMovements() {
  if (isAdminDemoMode()) {
    return getDemoMovementsState();
  }

  const { data, error } = await supabase
    .from('inventory_movements')
    .select('id, product_id, movement_type, quantity_change, stock_before, stock_after, note, created_at, products(name, sku), orders(order_code)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !data) return [];

  return data.map((m) => ({
    id: m.id,
    created_at: m.created_at,
    sku: m.products?.sku || '—',
    product_name: m.products?.name || 'Sản phẩm',
    movement_type: m.movement_type,
    quantity_change: m.quantity_change,
    stock_before: m.stock_before,
    stock_after: m.stock_after,
    related_order_code: m.orders?.order_code || null,
    note: m.note || '',
    actor_email: 'Quản trị viên'
  }));
}

/**
 * Lấy danh sách đơn hàng cho Admin
 */
export async function fetchAdminOrders() {
  if (isAdminDemoMode()) {
    return getDemoOrdersState();
  }

  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_code, created_at, paid_at, customer_name, customer_phone, customer_email, shipping_address, subtotal_vnd, discount_vnd, refunded_amount_vnd, shipping_fee_vnd, total_vnd, payment_method, order_status, payment_status, order_items(product_name, sku, quantity, unit_price_vnd, line_total_vnd)'
    )
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data.map((o) => {
    const items = Array.isArray(o.order_items) ? o.order_items : [];
    const totalUnits = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
    return {
      ...o,
      items_count: totalUnits
    };
  });
}

/**
 * Cập nhật trạng thái đơn hàng
 */
export async function updateAdminOrderStatus(orderId, { orderStatus, paymentStatus }) {
  if (isAdminDemoMode()) {
    const list = getDemoOrdersState();
    const idx = list.findIndex((o) => o.id === orderId || o.order_code === orderId);
    if (idx !== -1) {
      if (orderStatus) list[idx].order_status = orderStatus;
      if (paymentStatus) {
        list[idx].payment_status = paymentStatus;
        if (paymentStatus === 'paid' && !list[idx].paid_at) {
          list[idx].paid_at = new Date().toISOString();
        }
      }
      saveDemoOrdersState(list);
      return { order: list[idx], isDemo: true };
    }
    throw new Error('Không tìm thấy đơn hàng.');
  }

  const updatePayload = { updated_at: new Date().toISOString() };
  if (orderStatus) updatePayload.order_status = orderStatus;
  if (paymentStatus) {
    updatePayload.payment_status = paymentStatus;
    if (paymentStatus === 'paid') {
      updatePayload.paid_at = new Date().toISOString();
    }
  }

  const { data, error } = await supabase
    .from('orders')
    .update(updatePayload)
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { order: data, isDemo: false };
}

/**
 * Lấy dữ liệu Dashboard và Báo cáo theo chế độ xem (today | 7days | this_month | last_month | this_year | daily | monthly | yearly)
 */
export async function fetchAdminReportBundle(mode = 'this_month') {
  if (isAdminDemoMode()) {
    const products = getDemoProductsState();
    const lowStock = products.filter((p) => p.is_active && p.stock_quantity > 0 && p.stock_quantity <= p.low_stock_threshold);
    const outOfStock = products.filter((p) => p.is_active && p.stock_quantity === 0);

    let kpiSummary = ADMIN_DEMO_KPIS.thisMonth;
    let seriesRows = ADMIN_DEMO_MONTHLY_2026;

    if (mode === 'today') {
      kpiSummary = ADMIN_DEMO_KPIS.today;
      seriesRows = [ADMIN_DEMO_DAILY_7DAYS[ADMIN_DEMO_DAILY_7DAYS.length - 1]];
    } else if (mode === '7days' || mode === 'daily') {
      kpiSummary = ADMIN_DEMO_KPIS.last7Days;
      seriesRows = ADMIN_DEMO_DAILY_7DAYS;
    } else if (mode === 'last_month') {
      kpiSummary = ADMIN_DEMO_KPIS.lastMonth;
      seriesRows = ADMIN_DEMO_MONTHLY_2026.filter((r) => r.period.startsWith('10/2026'));
    } else if (mode === 'this_year' || mode === 'yearly') {
      kpiSummary = ADMIN_DEMO_KPIS.thisYear;
      seriesRows = mode === 'yearly' ? ADMIN_DEMO_YEARLY : ADMIN_DEMO_MONTHLY_2026;
    }

    const topProducts = [...products]
      .sort((a, b) => Number(b.sold_30d || 0) - Number(a.sold_30d || 0))
      .slice(0, 10);

    return {
      isDemo: true,
      kpiSummary,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      lowStockProducts: lowStock,
      outOfStockProducts: outOfStock,
      seriesRows,
      topProducts,
      paymentShare: ADMIN_DEMO_PAYMENT_SHARE
    };
  }

  // Live Supabase Mode: Tổng hợp từ dữ liệu thực trên Supabase (Mục 6.2 ADMIN_DASHBOARD.md)
  const [products, orders] = await Promise.all([
    fetchAdminProducts(),
    fetchAdminOrders()
  ]);

  const paidOrders = orders.filter(
    (o) => o.payment_status === 'paid' && o.order_status !== 'cancelled'
  );

  let netRevenueVnd = 0;
  let shippingFeeVnd = 0;
  let unitsSoldCount = 0;

  for (const ord of paidOrders) {
    const net = Math.max(
      0,
      Number(ord.subtotal_vnd || 0) - Number(ord.discount_vnd || 0) - Number(ord.refunded_amount_vnd || 0)
    );
    netRevenueVnd += net;
    shippingFeeVnd += Number(ord.shipping_fee_vnd || 0);
    unitsSoldCount += Number(ord.items_count || 0);
  }

  const paidOrdersCount = paidOrders.length;
  const aovVnd = paidOrdersCount > 0 ? Math.round(netRevenueVnd / paidOrdersCount) : 0;

  const lowStock = products.filter((p) => p.is_active && p.stock_quantity > 0 && p.stock_quantity <= p.low_stock_threshold);
  const outOfStock = products.filter((p) => p.is_active && p.stock_quantity === 0);

  const seriesRows = paidOrders.length > 0
    ? [
        {
          period: 'Dữ liệu thực hiện tại',
          shortLabel: 'Hiện tại',
          netRevenueVnd,
          shippingFeeVnd,
          totalCollectedVnd: netRevenueVnd + shippingFeeVnd,
          paidOrders: paidOrdersCount,
          unitsSold: unitsSoldCount
        }
      ]
    : [];

  return {
    isDemo: false,
    kpiSummary: {
      netRevenueVnd,
      paidOrdersCount,
      unitsSoldCount,
      aovVnd,
      compareRevenuePct: 'Chưa có dữ liệu so sánh kỳ trước',
      compareOrdersPct: 'Dữ liệu trực tiếp từ Supabase'
    },
    lowStockCount: lowStock.length,
    outOfStockCount: outOfStock.length,
    lowStockProducts: lowStock,
    outOfStockProducts: outOfStock,
    seriesRows,
    topProducts: products.slice(0, 10),
    paymentShare: [
      { method: 'cod', label: 'COD (Tiền mặt)', percentage: 100, ordersCount: paidOrdersCount }
    ]
  };
}

/**
 * Xuất báo cáo CSV chuẩn UTF-8 BOM, số nguyên VNĐ theo Mục 6.1 ADMIN_DASHBOARD.md
 */
export function exportReportRowsToCsv(rows, filename = 'bao-cao-doanh-thu-thorakao.csv') {
  const headers = [
    'Thoi_Gian',
    'Doanh_Thu_Thuan_VND',
    'Phi_Van_Chuyen_VND',
    'Tong_Tien_Thanh_Toan_VND',
    'So_Don_Da_Thanh_Toan',
    'So_Luong_San_Pham_Ban',
    'Gia_Tri_Don_Trung_Binh_VND'
  ];

  const csvLines = [headers.join(',')];
  for (const r of rows) {
    const aov = r.paidOrders > 0 ? Math.round(r.netRevenueVnd / r.paidOrders) : 0;
    csvLines.push(
      [
        `"${String(r.period || '').replace(/"/g, '""')}"`,
        Math.round(Number(r.netRevenueVnd || 0)),
        Math.round(Number(r.shippingFeeVnd || 0)),
        Math.round(Number(r.totalCollectedVnd || 0)),
        Math.round(Number(r.paidOrders || 0)),
        Math.round(Number(r.unitsSold || 0)),
        aov
      ].join(',')
    );
  }

  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
