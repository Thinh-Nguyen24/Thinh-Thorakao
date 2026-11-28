/**
 * Controller Trang Chi tiết Sản phẩm (js/pages/product-detail.js)
 * - Gallery ảnh chính + thumbnails
 * - Chọn số lượng, CTA "Mua ngay" và "Thêm vào giỏ hàng"
 * - Tabs: Giới thiệu, Công dụng, Tính năng, Thành phần, Hướng dẫn sử dụng, Lưu ý
 * - Gợi ý sản phẩm liên quan/mua kèm
 */
import { initSiteHeader } from '../components/header.js?v=5';
import { initSiteFooter } from '../components/footer.js';
import {
  renderLoadingState,
  renderEmptyState,
  renderErrorState
} from '../components/loading.js';
import {
  renderProductGrid,
  bindProductCardEvents
} from '../components/product-card.js?v=2';
import {
  renderQuantitySelector,
  bindQuantitySelectors
} from '../components/quantity-selector.js';
import { renderShippingNotice } from '../components/shipping-notice.js';
import { showToast } from '../components/toast.js';
import {
  getProductByIdOrSlug,
  getSuggestedProducts,
  getShippingSettings
} from '../services/product-service.js';
import { addToCart } from '../services/cart-service.js';
import {
  escapeHtml,
  formatCurrencyVnd,
  getQueryParam,
  onReady
} from '../utils/format.js';

async function loadProductDetailPage() {
  const productId = getQueryParam('id') || getQueryParam('slug');
  const mainMount = document.getElementById('product-detail-mount');
  const relatedMount = document.getElementById('related-products-mount');
  const breadcrumbName = document.getElementById('breadcrumb-product-name');

  if (!mainMount) return;

  if (!productId) {
    mainMount.innerHTML = renderEmptyState({
      title: 'Không tìm thấy mã sản phẩm',
      description: 'Đường dẫn sản phẩm không hợp lệ hoặc đã bị thay đổi.',
      ctaText: 'Quay lại danh sách sản phẩm',
      ctaHref: 'products.html'
    });
    return;
  }

  mainMount.innerHTML = renderLoadingState('Đang tải thông tin chi tiết sản phẩm...');

  try {
    const [product, shippingSettings] = await Promise.all([
      getProductByIdOrSlug(productId),
      getShippingSettings()
    ]);

    if (!product) {
      mainMount.innerHTML = renderEmptyState({
        title: 'Sản phẩm không tồn tại',
        description: 'Sản phẩm bạn đang tìm kiếm không tồn tại hoặc đã ngừng kinh doanh.',
        ctaText: 'Xem tất cả sản phẩm',
        ctaHref: 'products.html'
      });
      return;
    }

    document.title = `${product.name} — Thorakao`;
    if (breadcrumbName) breadcrumbName.textContent = product.name;

    const isOutOfStock = product.stock_quantity <= 0;
    const images =
      product.images && product.images.length > 0
        ? product.images
        : [{ image_url: product.primary_image_url, alt_text: product.name }];

    const thumbsHtml =
      images.length > 1
        ? `
        <div class="gallery-thumbs" role="list">
          ${images
            .map(
              (img, idx) => `
            <button
              type="button"
              class="gallery-thumb-btn ${idx === 0 ? 'is-active' : ''}"
              data-thumb-src="${escapeHtml(img.image_url)}"
              data-thumb-alt="${escapeHtml(img.alt_text || product.name)}"
              aria-label="Xem ảnh ${idx + 1}"
            >
              <img src="${escapeHtml(img.image_url)}" alt="${escapeHtml(img.alt_text || product.name)}" />
            </button>
          `
            )
            .join('')}
        </div>
      `
        : '';

    const demoNoticeHtml = product.is_demo
      ? `
        <div class="alert-box alert-warning">
          <strong>Lưu ý dữ liệu mẫu:</strong> Đây là sản phẩm placeholder minh họa bố cục website. Chủ website cần cập nhật thông tin, hình ảnh và giá bán chính thức trong Supabase.
        </div>
      `
      : '';

    const compareHtml =
      product.compare_at_price_vnd && product.compare_at_price_vnd > product.price_vnd
        ? `<span class="price-compare" style="font-size: 16px;">${formatCurrencyVnd(product.compare_at_price_vnd)}</span>`
        : '';

    mainMount.innerHTML = `
      <div class="product-detail-layout">
        <div class="product-gallery">
          <div class="gallery-main-frame">
            <img
              id="gallery-main-image"
              src="${escapeHtml(images[0].image_url)}"
              alt="${escapeHtml(images[0].alt_text || product.name)}"
              class="gallery-main-img"
            />
          </div>
          ${thumbsHtml}
        </div>

        <div class="product-info-panel">
          <div class="product-detail-meta">
            <span>Danh mục: <a href="products.html?category=${encodeURIComponent(product.category_slug)}" class="text-primary"><strong>${escapeHtml(product.category_name)}</strong></a></span>
            ${product.sku ? `<span>| Mã SKU: <strong>${escapeHtml(product.sku)}</strong></span>` : ''}
            <span class="badge ${isOutOfStock ? 'badge-out-of-stock' : 'badge-in-stock'}">
              ${isOutOfStock ? 'Hết hàng' : `Còn hàng (${product.stock_quantity})`}
            </span>
          </div>

          <h1 class="product-detail-title">${escapeHtml(product.name)}</h1>

          ${demoNoticeHtml}

          <div class="product-detail-price-box">
            <span class="product-detail-price">${formatCurrencyVnd(product.price_vnd)}</span>
            ${compareHtml}
          </div>

          <p class="product-detail-short-desc">
            ${escapeHtml(product.short_description || product.description || '')}
          </p>

          ${renderShippingNotice({
            subtotalVnd: product.price_vnd,
            freeShippingThresholdVnd: shippingSettings.free_shipping_threshold_vnd,
            standardShippingFeeVnd: shippingSettings.standard_shipping_fee_vnd
          })}

          <div class="product-purchase-row">
            <label for="detail-qty-input" style="font-weight: 700; font-size: 14.5px;">Số lượng:</label>
            ${renderQuantitySelector({
              id: 'detail-qty-input',
              value: 1,
              min: 1,
              max: Math.max(1, product.stock_quantity),
              disabled: isOutOfStock,
              productId: product.id
            })}
          </div>

          <div class="product-cta-group">
            <button
              type="button"
              id="btn-buy-now"
              class="btn btn-primary"
              ${isOutOfStock ? 'disabled title="Sản phẩm hiện đang hết hàng"' : ''}
            >
              ${isOutOfStock ? 'Tạm hết hàng' : 'Mua ngay'}
            </button>
            <button
              type="button"
              id="btn-add-to-cart-detail"
              class="btn btn-secondary"
              ${isOutOfStock ? 'disabled title="Sản phẩm hiện đang hết hàng"' : ''}
            >
              Thêm vào giỏ hàng
            </button>
          </div>
        </div>
      </div>

      <section class="product-tabs-section" aria-label="Thông tin chi tiết sản phẩm">
        <div class="product-tabs-nav" role="tablist">
          <button type="button" class="product-tab-btn is-active" role="tab" aria-selected="true" data-tab-target="tab-intro">Giới thiệu</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-benefits">Công dụng</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-features">Tính năng</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-ingredients">Thành phần</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-usage">Hướng dẫn sử dụng</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-caution">Lưu ý</button>
        </div>

        <div id="tab-intro" class="product-tab-panel is-active" role="tabpanel">${escapeHtml(product.description || 'TODO — cần chủ website cung cấp nội dung giới thiệu chi tiết.')}</div>
        <div id="tab-benefits" class="product-tab-panel" role="tabpanel">${escapeHtml(product.benefits || 'TODO — cần chủ website cung cấp thông tin công dụng đã xác nhận.')}</div>
        <div id="tab-features" class="product-tab-panel" role="tabpanel">${escapeHtml(product.features || 'TODO — cần chủ website cung cấp thông tin tính năng sản phẩm.')}</div>
        <div id="tab-ingredients" class="product-tab-panel" role="tabpanel">${escapeHtml(product.ingredients || 'TODO — cần chủ website cung cấp bảng thành phần chính thức.')}</div>
        <div id="tab-usage" class="product-tab-panel" role="tabpanel">${escapeHtml(product.usage_instructions || 'TODO — cần chủ website cung cấp hướng dẫn sử dụng.')}</div>
        <div id="tab-caution" class="product-tab-panel" role="tabpanel">${escapeHtml(product.caution_notes || 'Chỉ dùng ngoài da. Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.')}</div>
      </section>
    `;

    // Gắn sự kiện đổi ảnh Gallery
    const mainImg = document.getElementById('gallery-main-image');
    mainMount.querySelectorAll('[data-thumb-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mainMount
          .querySelectorAll('[data-thumb-src]')
          .forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (mainImg) {
          mainImg.src = btn.getAttribute('data-thumb-src') || '';
          mainImg.alt = btn.getAttribute('data-thumb-alt') || product.name;
        }
      });
    });

    // Gắn sự kiện QuantitySelector
    bindQuantitySelectors(mainMount);

    // Gắn sự kiện Tabs
    mainMount.querySelectorAll('[data-tab-target]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const targetId = tabBtn.getAttribute('data-tab-target');
        mainMount.querySelectorAll('[data-tab-target]').forEach((b) => {
          b.classList.remove('is-active');
          b.setAttribute('aria-selected', 'false');
        });
        mainMount.querySelectorAll('.product-tab-panel').forEach((p) => {
          p.classList.remove('is-active');
        });
        tabBtn.classList.add('is-active');
        tabBtn.setAttribute('aria-selected', 'true');
        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('is-active');
      });
    });

    // Gắn sự kiện Thêm vào giỏ & Mua ngay
    const qtyInput = document.getElementById('detail-qty-input');
    const addBtn = document.getElementById('btn-add-to-cart-detail');
    const buyNowBtn = document.getElementById('btn-buy-now');

    if (addBtn && !isOutOfStock) {
      addBtn.addEventListener('click', () => {
        const qty = Math.max(1, Number(qtyInput?.value || 1));
        try {
          const res = addToCart(product.id, qty, product.stock_quantity);
          if (res.capped) {
            showToast(res.message, 'info');
          } else {
            showToast(`Đã thêm ${qty} "${product.name}" vào giỏ hàng.`, 'success');
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    if (buyNowBtn && !isOutOfStock) {
      buyNowBtn.addEventListener('click', () => {
        const qty = Math.max(1, Number(qtyInput?.value || 1));
        try {
          addToCart(product.id, qty, product.stock_quantity);
          window.location.href = 'checkout.html';
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    // Tải sản phẩm gợi ý mua kèm / liên quan
    if (relatedMount) {
      const suggestions = await getSuggestedProducts({
        excludeIds: [product.id],
        limit: 4
      });
      if (suggestions.length > 0) {
        relatedMount.innerHTML = renderProductGrid(suggestions);
        bindProductCardEvents(relatedMount);
      } else {
        relatedMount.innerHTML = '';
      }
    }
  } catch (err) {
    mainMount.innerHTML = renderErrorState({
      title: 'Lỗi tải chi tiết sản phẩm',
      description: err.message || 'Vui lòng thử lại.',
      retryButtonId: 'btn-retry-detail'
    });
    const retryBtn = document.getElementById('btn-retry-detail');
    if (retryBtn) retryBtn.addEventListener('click', loadProductDetailPage);
  }
}

onReady(() => {
  initSiteHeader('products');
  initSiteFooter();
  loadProductDetailPage();
});
