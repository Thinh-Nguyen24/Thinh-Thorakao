/**
 * Controller Trang Giỏ hàng (js/pages/cart.js)
 * - Hiển thị sản phẩm, tăng/giảm số lượng, xóa từng sản phẩm, xóa toàn bộ giỏ (có ModalConfirm).
 * - Hiển thị điều kiện miễn phí vận chuyển từ 200.000 VNĐ (dưới 200.000 VNĐ phí ship 35.000 VNĐ).
 * - Khối gợi ý sản phẩm mua kèm.
 */
import { initSiteHeader } from '../components/header.js?v=4';
import { initSiteFooter } from '../components/footer.js';
import { renderLoadingState, renderEmptyState } from '../components/loading.js';
import {
  renderQuantitySelector,
  bindQuantitySelectors
} from '../components/quantity-selector.js';
import { renderShippingNotice } from '../components/shipping-notice.js';
import {
  renderProductGrid,
  bindProductCardEvents
} from '../components/product-card.js?v=2';
import { showConfirmModal } from '../components/modal-confirm.js';
import { showToast } from '../components/toast.js';
import {
  getHydratedCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart
} from '../services/cart-service.js';
import { getSuggestedProducts } from '../services/product-service.js';
import { escapeHtml, formatCurrencyVnd, onReady } from '../utils/format.js';

async function renderCartPage() {
  const cartMount = document.getElementById('cart-content-mount');
  const suggestionsMount = document.getElementById('cart-suggestions-mount');
  if (!cartMount) return;

  cartMount.innerHTML = renderLoadingState('Đang đồng bộ giá và tồn kho giỏ hàng...');

  try {
    const cart = await getHydratedCart();

    if (cart.items.length === 0) {
      cartMount.innerHTML = renderEmptyState({
        title: 'Giỏ hàng của bạn đang trống',
        description:
          'Hãy khám phá các sản phẩm chăm sóc da, cơ thể và tóc từ thảo mộc thiên nhiên của Thorakao.',
        ctaText: 'Tiếp tục mua sắm',
        ctaHref: 'products.html'
      });
    } else {
      const itemsHtml = cart.items
        .map((item) => {
          const detailUrl = `product.html?id=${encodeURIComponent(item.productId)}`;
          return `
            <div class="cart-item-row" data-cart-row="${escapeHtml(item.productId)}">
              <a href="${detailUrl}" class="cart-item-thumb">
                <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.imageAlt)}" />
              </a>
              <div class="cart-item-info">
                <a href="${detailUrl}" class="cart-item-title">${escapeHtml(item.name)}</a>
                <div class="cart-item-unit-price">Đơn giá: <strong>${formatCurrencyVnd(item.unitPriceVnd)}</strong></div>
                ${
                  item.isOutOfStock
                    ? '<span class="text-error" style="font-size: 13px; font-weight: 700;">Sản phẩm này vừa hết hàng — vui lòng xóa khỏi giỏ</span>'
                    : `<span class="text-muted" style="font-size: 12.5px;">Kho còn: ${item.stockQuantity}</span>`
                }
              </div>
              <div>
                ${renderQuantitySelector({
                  value: item.quantity,
                  min: 1,
                  max: Math.max(1, item.stockQuantity),
                  disabled: item.isOutOfStock,
                  productId: item.productId
                })}
              </div>
              <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px;">
                <div class="cart-item-subtotal">${formatCurrencyVnd(item.lineTotalVnd)}</div>
                <button
                  type="button"
                  class="cart-item-remove"
                  data-remove-item="${escapeHtml(item.productId)}"
                  data-remove-name="${escapeHtml(item.name)}"
                >Xóa</button>
              </div>
            </div>
          `;
        })
        .join('');

      const hasOutOfStock = cart.items.some((it) => it.isOutOfStock);

      cartMount.innerHTML = `
        ${renderShippingNotice({
          subtotalVnd: cart.subtotalVnd,
          freeShippingThresholdVnd: cart.freeShippingThresholdVnd,
          standardShippingFeeVnd: cart.standardShippingFeeVnd
        })}

        <div class="cart-layout">
          <div class="cart-items-panel">
            <div class="cart-panel-header">
              <strong>Danh sách sản phẩm (${cart.items.length} mặt hàng)</strong>
              <button type="button" id="btn-clear-cart" class="btn btn-outline-gray btn-sm">
                Xóa toàn bộ giỏ hàng
              </button>
            </div>
            <div class="cart-item-list">
              ${itemsHtml}
            </div>
          </div>

          <aside class="cart-summary-card" aria-label="Tóm tắt đơn hàng">
            <h2 class="cart-summary-title">Tóm tắt đơn hàng</h2>
            <div class="summary-row">
              <span>Tạm tính hàng hóa</span>
              <strong>${formatCurrencyVnd(cart.subtotalVnd)}</strong>
            </div>
            <div class="summary-row">
              <span>Phí vận chuyển</span>
              <strong>${
                cart.isFreeShipping
                  ? '<span class="text-success">Miễn phí (0 ₫)</span>'
                  : formatCurrencyVnd(cart.shippingFeeVnd)
              }</strong>
            </div>
            <div class="summary-row summary-row--total">
              <span>Tổng thanh toán</span>
              <span class="summary-val">${formatCurrencyVnd(cart.totalVnd)}</span>
            </div>
            <p class="form-hint" style="margin-top: 8px;">
              * Miễn phí vận chuyển cho đơn từ ${formatCurrencyVnd(cart.freeShippingThresholdVnd)}. Giá cuối cùng được xác minh tự động trên máy chủ khi đặt hàng.
            </p>
            <div class="cart-summary-actions">
              <a
                href="${hasOutOfStock ? '#' : 'checkout.html'}"
                id="btn-proceed-checkout"
                class="btn btn-primary btn-block ${hasOutOfStock ? 'is-disabled' : ''}"
                ${hasOutOfStock ? 'aria-disabled="true"' : ''}
              >
                Tiến hành đặt hàng
              </a>
              <a href="products.html" class="btn btn-outline-gray btn-block">
                Tiếp tục mua sắm
              </a>
            </div>
          </aside>
        </div>
      `;

      // Sự kiện tăng/giảm số lượng
      bindQuantitySelectors(cartMount, async ({ productId, quantity }) => {
        const target = cart.items.find((it) => it.productId === productId);
        updateCartItemQuantity(productId, quantity, target?.stockQuantity || 99);
        await renderCartPage();
      });

      // Sự kiện xóa từng sản phẩm
      cartMount.querySelectorAll('[data-remove-item]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const pid = btn.getAttribute('data-remove-item');
          const pname = btn.getAttribute('data-remove-name') || 'sản phẩm';
          removeCartItem(pid);
          showToast(`Đã xóa "${pname}" khỏi giỏ hàng.`, 'info');
          await renderCartPage();
        });
      });

      // Sự kiện xóa toàn bộ giỏ hàng có hộp thoại xác nhận
      const clearBtn = document.getElementById('btn-clear-cart');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          showConfirmModal({
            title: 'Xóa toàn bộ giỏ hàng?',
            message: 'Tất cả sản phẩm đang chọn trong giỏ hàng sẽ bị xóa. Bạn có chắc chắn muốn tiếp tục?',
            confirmText: 'Xóa toàn bộ',
            cancelText: 'Giữ lại',
            onConfirm: async () => {
              clearCart();
              showToast('Đã xóa toàn bộ giỏ hàng.', 'info');
              await renderCartPage();
            }
          });
        });
      }

      const proceedBtn = document.getElementById('btn-proceed-checkout');
      if (proceedBtn && hasOutOfStock) {
        proceedBtn.addEventListener('click', (e) => {
          e.preventDefault();
          showToast('Vui lòng xóa sản phẩm đã hết hàng khỏi giỏ trước khi đặt hàng.', 'error');
        });
      }
    }

    // Khối gợi ý sản phẩm mua kèm
    if (suggestionsMount) {
      const excludeIds = cart.items.map((it) => it.productId);
      const suggestions = await getSuggestedProducts({ excludeIds, limit: 4 });
      if (suggestions.length > 0) {
        suggestionsMount.innerHTML = renderProductGrid(suggestions);
        bindProductCardEvents(suggestionsMount);
      } else {
        suggestionsMount.innerHTML = '';
      }
    }
  } catch (err) {
    cartMount.innerHTML = `<div class="alert-box alert-error">${escapeHtml(err.message)}</div>`;
  }
}

onReady(() => {
  initSiteHeader('cart');
  initSiteFooter();
  renderCartPage();

  window.addEventListener('thorakao:cart-updated', () => {
    renderCartPage();
  });
});
