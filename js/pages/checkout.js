/**
 * Controller Trang Checkout (js/pages/checkout.js)
 * - Tự động điền sẵn họ tên/SĐT/email nếu khách đã đăng nhập
 * - Validate chặt chẽ thông tin người nhận phía client
 * - Hiển thị 4 phương thức thanh toán: COD, Internet Banking, MoMo, VNPay
 * - Gửi dữ liệu lên Edge Function `create-order` để tính lại giá, tồn kho, phí ship ở server
 */
import { initSiteHeader } from '../components/header.js?v=4';
import { initSiteFooter } from '../components/footer.js';
import { renderLoadingState, renderEmptyState } from '../components/loading.js';
import { renderShippingNotice } from '../components/shipping-notice.js';
import { showToast } from '../components/toast.js';
import { getHydratedCart, clearCart } from '../services/cart-service.js';
import { getCurrentUser, getUserProfile } from '../services/auth-service.js';
import { submitOrder } from '../services/order-service.js';
import { APP_CONFIG } from '../config.js';
import {
  escapeHtml,
  formatCurrencyVnd,
  validateEmail,
  validateVietnamPhone,
  onReady
} from '../utils/format.js';

let currentCart = null;

function renderOrderSummaryPanel(cart) {
  const summaryMount = document.getElementById('checkout-summary-mount');
  if (!summaryMount) return;

  const miniItemsHtml = cart.items
    .map(
      (item) => `
      <div class="checkout-mini-item">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <div class="text-muted">SL: ${item.quantity} &times; ${formatCurrencyVnd(item.unitPriceVnd)}</div>
        </div>
        <strong>${formatCurrencyVnd(item.lineTotalVnd)}</strong>
      </div>
    `
    )
    .join('');

  summaryMount.innerHTML = `
    <div class="cart-summary-card">
      <h2 class="cart-summary-title">Đơn hàng của bạn (${cart.items.length} sản phẩm)</h2>
      <div class="checkout-items-list">
        ${miniItemsHtml}
      </div>

      ${renderShippingNotice({
        subtotalVnd: cart.subtotalVnd,
        freeShippingThresholdVnd: cart.freeShippingThresholdVnd,
        standardShippingFeeVnd: cart.standardShippingFeeVnd
      })}

      <div style="margin-top: 16px;">
        <div class="summary-row">
          <span>Tạm tính</span>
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
          <span>Tổng cộng</span>
          <span class="summary-val">${formatCurrencyVnd(cart.totalVnd)}</span>
        </div>
      </div>

      <button type="submit" form="checkout-form" id="btn-submit-order" class="btn btn-primary btn-block" style="margin-top: 20px;">
        Đặt hàng (${formatCurrencyVnd(cart.totalVnd)})
      </button>
      <a href="cart.html" class="btn btn-outline-gray btn-block" style="margin-top: 10px;">
        Quay lại giỏ hàng
      </a>
    </div>
  `;
}

function setFieldError(inputId, errorMessage) {
  const input = document.getElementById(inputId);
  const errEl = document.getElementById(`${inputId}-error`);
  if (!input || !errEl) return;

  if (errorMessage) {
    input.classList.add('is-invalid');
    errEl.textContent = errorMessage;
    errEl.style.display = 'flex';
  } else {
    input.classList.remove('is-invalid');
    errEl.textContent = '';
    errEl.style.display = 'none';
  }
}

function validateCheckoutForm() {
  let isValid = true;

  const fullName = document.getElementById('customer-name')?.value.trim() || '';
  const phone = document.getElementById('customer-phone')?.value.trim() || '';
  const email = document.getElementById('customer-email')?.value.trim() || '';
  const province = document.getElementById('address-province')?.value.trim() || '';
  const district = document.getElementById('address-district')?.value.trim() || '';
  const ward = document.getElementById('address-ward')?.value.trim() || '';
  const detail = document.getElementById('address-detail')?.value.trim() || '';

  if (fullName.length < 2) {
    setFieldError('customer-name', 'Vui lòng nhập họ và tên người nhận (ít nhất 2 ký tự).');
    isValid = false;
  } else {
    setFieldError('customer-name', null);
  }

  const phoneErr = validateVietnamPhone(phone);
  setFieldError('customer-phone', phoneErr);
  if (phoneErr) isValid = false;

  const emailErr = validateEmail(email);
  setFieldError('customer-email', emailErr);
  if (emailErr) isValid = false;

  if (!province) {
    setFieldError('address-province', 'Vui lòng nhập Tỉnh / Thành phố.');
    isValid = false;
  } else {
    setFieldError('address-province', null);
  }

  if (!district) {
    setFieldError('address-district', 'Vui lòng nhập Quận / Huyện.');
    isValid = false;
  } else {
    setFieldError('address-district', null);
  }

  if (!ward) {
    setFieldError('address-ward', 'Vui lòng nhập Phường / Xã.');
    isValid = false;
  } else {
    setFieldError('address-ward', null);
  }

  if (detail.length < 4) {
    setFieldError('address-detail', 'Vui lòng nhập số nhà, tên đường cụ thể.');
    isValid = false;
  } else {
    setFieldError('address-detail', null);
  }

  return isValid;
}

async function prefillUserData() {
  try {
    const user = await getCurrentUser();
    if (!user) return;

    const emailInput = document.getElementById('customer-email');
    if (emailInput && !emailInput.value) {
      emailInput.value = user.email || '';
    }

    const profile = await getUserProfile(user.id);
    const nameInput = document.getElementById('customer-name');
    const phoneInput = document.getElementById('customer-phone');

    if (nameInput && !nameInput.value) {
      nameInput.value = profile?.full_name || user.user_metadata?.full_name || '';
    }
    if (phoneInput && !phoneInput.value) {
      phoneInput.value = profile?.phone || user.user_metadata?.phone || '';
    }
  } catch {
    // Guest checkout
  }
}

function bindPaymentMethodCards() {
  const cards = document.querySelectorAll('.payment-option-card');
  const bankBox = document.getElementById('bank-transfer-info-box');
  const gatewayNoticeBox = document.getElementById('gateway-config-notice-box');

  const updateMethodUI = () => {
    const selectedRadio = document.querySelector('input[name="payment_method"]:checked');
    const val = selectedRadio?.value || 'cod';

    cards.forEach((card) => {
      const radio = card.querySelector('input[name="payment_method"]');
      card.classList.toggle('is-selected', radio?.checked);
    });

    if (bankBox) {
      bankBox.style.display = val === 'bank_transfer' ? 'block' : 'none';
    }
    if (gatewayNoticeBox) {
      gatewayNoticeBox.style.display = val === 'momo' || val === 'vnpay' ? 'block' : 'none';
    }
  };

  cards.forEach((card) => {
    card.addEventListener('click', () => {
      const radio = card.querySelector('input[name="payment_method"]');
      if (radio) {
        radio.checked = true;
        updateMethodUI();
      }
    });
  });

  updateMethodUI();
}

async function initCheckoutPage() {
  const mainContainer = document.getElementById('checkout-main-container');
  const summaryMount = document.getElementById('checkout-summary-mount');
  if (!mainContainer) return;

  if (summaryMount) {
    summaryMount.innerHTML = renderLoadingState('Đang kiểm tra giỏ hàng...');
  }

  currentCart = await getHydratedCart();
  const validItems = currentCart.items.filter((it) => !it.isOutOfStock && it.quantity > 0);

  if (validItems.length === 0) {
    mainContainer.innerHTML = renderEmptyState({
      title: 'Không có sản phẩm hợp lệ để thanh toán',
      description: 'Giỏ hàng của bạn hiện đang trống. Vui lòng chọn sản phẩm trước khi tiến hành đặt hàng.',
      ctaText: 'Khám phá sản phẩm',
      ctaHref: 'products.html'
    });
    return;
  }

  // Hiển thị thông tin ngân hàng từ config (hoặc placeholder TODO rõ ràng)
  const bankInfoEl = document.getElementById('bank-account-details');
  if (bankInfoEl) {
    const bank = APP_CONFIG?.CONTACT_INFO?.bankAccount || {};
    bankInfoEl.innerHTML = `
      <div><strong>Ngân hàng:</strong> ${escapeHtml(bank.bankName)}</div>
      <div><strong>Số tài khoản:</strong> ${escapeHtml(bank.accountNumber)}</div>
      <div><strong>Chủ tài khoản:</strong> ${escapeHtml(bank.accountHolder)}</div>
      <div style="margin-top: 6px; font-size: 13px;" class="text-muted">
        Nội dung chuyển khoản: <strong>THORAKAO [Mã đơn hàng sẽ cấp ở bước tiếp theo]</strong>. Đơn hàng sẽ ở trạng thái <em>Chờ xác nhận chuyển khoản</em> cho đến khi đối soát thành công.
      </div>
    `;
  }

  renderOrderSummaryPanel(currentCart);
  bindPaymentMethodCards();
  await prefillUserData();

  const form = document.getElementById('checkout-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertMount = document.getElementById('checkout-alert-mount');
      if (alertMount) alertMount.innerHTML = '';

      if (!validateCheckoutForm()) {
        showToast('Vui lòng kiểm tra lại các trường thông tin giao hàng.', 'error');
        return;
      }

      const selectedMethod =
        document.querySelector('input[name="payment_method"]:checked')?.value || 'cod';

      const submitBtn = document.getElementById('btn-submit-order');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang xác minh và tạo đơn hàng...';
      }

      try {
        const result = await submitOrder({
          customerName: document.getElementById('customer-name').value.trim(),
          customerPhone: document.getElementById('customer-phone').value.trim(),
          customerEmail: document.getElementById('customer-email').value.trim(),
          shippingAddress: {
            province: document.getElementById('address-province').value.trim(),
            district: document.getElementById('address-district').value.trim(),
            ward: document.getElementById('address-ward').value.trim(),
            address_detail: document.getElementById('address-detail').value.trim()
          },
          customerNote: document.getElementById('customer-note')?.value.trim() || '',
          paymentMethod: selectedMethod,
          items: validItems
        });

        clearCart();
        const orderCode = result.order.order_code;
        window.location.href = `order-success.html?order=${encodeURIComponent(orderCode)}`;
      } catch (err) {
        if (alertMount) {
          alertMount.innerHTML = `
            <div class="alert-box alert-error" role="alert">
              <strong>Không thể tạo đơn hàng:</strong> ${escapeHtml(err.message)}
            </div>
          `;
        }
        showToast(err.message || 'Đặt hàng không thành công.', 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = `Đặt hàng (${formatCurrencyVnd(currentCart.totalVnd)})`;
        }
      }
    });
  }
}

onReady(() => {
  initSiteHeader('cart');
  initSiteFooter();
  initCheckoutPage();
});
