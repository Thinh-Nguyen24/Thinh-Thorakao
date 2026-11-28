/**
 * Component ProductCard, ProductGrid & PriceDisplay (js/components/product-card.js)
 * Bố cục theo phong cách thẻ sản phẩm của https://sacdep24.monamedia.net/
 * kết hợp khung ảnh chuẩn 270x270px (object-fit: contain).
 */
import { escapeHtml, formatCurrencyVnd } from '../utils/format.js';
import { addToCart } from '../services/cart-service.js';
import { showToast } from './toast.js';

export function renderPriceDisplay(priceVnd, compareAtPriceVnd = null) {
  const hasValidCompare =
    compareAtPriceVnd !== null &&
    Number(compareAtPriceVnd) > Number(priceVnd);

  return `
    <div class="price-display">
      ${
        hasValidCompare
          ? `<span class="price-compare">${formatCurrencyVnd(compareAtPriceVnd)}</span>`
          : ''
      }
      <span class="price-current">${formatCurrencyVnd(priceVnd)}</span>
    </div>
  `;
}

export function renderProductCard(product) {
  const isOutOfStock = Number(product.stock_quantity || 0) <= 0;
  const detailUrl = `product.html?id=${encodeURIComponent(product.id)}`;

  const badges = [];
  if (isOutOfStock) {
    badges.push('<span class="badge badge-out-of-stock">Hết hàng</span>');
  } else {
    badges.push('<span class="badge badge-in-stock">Chính hãng</span>');
  }
  if (product.is_demo) {
    badges.push('<span class="badge badge-demo">Dữ liệu mẫu</span>');
  }

  const badgesHtml =
    badges.length > 0
      ? `<div class="product-badge-list">${badges.join('')}</div>`
      : '';

  const stockHtml = isOutOfStock
    ? '<div class="product-card-stock is-out">Tạm hết hàng</div>'
    : `<div class="product-card-stock">Còn hàng (${product.stock_quantity} sản phẩm)</div>`;

  return `
    <article class="product-card" data-product-card-id="${escapeHtml(product.id)}">
      <div class="product-card-media-wrap">
        <a href="${detailUrl}" class="product-card-media" aria-label="Xem chi tiết ${escapeHtml(product.name)}">
          ${badgesHtml}
          <img
            src="${escapeHtml(product.primary_image_url)}"
            alt="${escapeHtml(product.primary_image_alt || product.name)}"
            class="product-card-img"
            width="270"
            height="270"
            loading="lazy"
          />
        </a>
        <div class="product-card-hover-bar">
          <button
            type="button"
            class="btn btn-primary btn-sm btn-block"
            data-add-to-cart="${escapeHtml(product.id)}"
            data-product-name="${escapeHtml(product.name)}"
            data-product-stock="${Number(product.stock_quantity || 0)}"
            ${isOutOfStock ? 'disabled title="Sản phẩm hiện đang hết hàng"' : ''}
          >
            ${isOutOfStock ? 'Tạm hết hàng' : '+ Thêm vào giỏ hàng'}
          </button>
        </div>
      </div>

      <div class="product-card-body">
        <div class="product-card-category">${escapeHtml(product.category_name || 'Mỹ phẩm Thorakao')}</div>
        <h3 class="product-card-title">
          <a href="${detailUrl}">${escapeHtml(product.name)}</a>
        </h3>
        ${renderPriceDisplay(product.price_vnd, product.compare_at_price_vnd)}
        ${stockHtml}
        <div class="product-card-actions">
          <a href="${detailUrl}" class="btn btn-outline-gray btn-sm">Chi tiết</a>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            data-add-to-cart="${escapeHtml(product.id)}"
            data-product-name="${escapeHtml(product.name)}"
            data-product-stock="${Number(product.stock_quantity || 0)}"
            ${isOutOfStock ? 'disabled title="Sản phẩm hiện đang hết hàng"' : ''}
          >
            ${isOutOfStock ? 'Hết hàng' : 'Thêm giỏ'}
          </button>
        </div>
      </div>
    </article>
  `;
}

export function renderProductGrid(products = []) {
  return `
    <div class="product-grid">
      ${products.map(renderProductCard).join('')}
    </div>
  `;
}

export function bindProductCardEvents(container) {
  if (!container) return;

  container.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const productId = btn.getAttribute('data-add-to-cart');
      const productName = btn.getAttribute('data-product-name') || 'Sản phẩm';
      const stock = Number(btn.getAttribute('data-product-stock') || 0);

      if (stock <= 0) {
        showToast('Sản phẩm này hiện đã hết hàng.', 'error');
        return;
      }

      try {
        const res = addToCart(productId, 1, stock);
        if (res.capped) {
          showToast(res.message, 'info');
        } else {
          showToast(`Đã thêm "${productName}" vào giỏ hàng.`, 'success');
        }
      } catch (err) {
        showToast(err.message || 'Không thể thêm vào giỏ hàng.', 'error');
      }
    });
  });
}
