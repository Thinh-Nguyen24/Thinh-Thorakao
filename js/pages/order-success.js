/**
 * Controller Trang Kết quả Đặt hàng (js/pages/order-success.js)
 * Tuân thủ PAGES_AND_COMPONENTS.md & PRODUCT_REQUIREMENTS.md:
 * - Hiển thị mã đơn hàng, tóm tắt số tiền, phương thức thanh toán và trạng thái thanh toán thật từ server.
 * - KHÔNG hiển thị "Đã thanh toán thành công" chỉ dựa vào việc quay về trang này.
 */
import { initSiteHeader } from '../components/header.js?v=5';
import { initSiteFooter } from '../components/footer.js';
import { renderLoadingState, renderEmptyState } from '../components/loading.js';
import { fetchVerifiedOrder } from '../services/order-service.js';
import { APP_CONFIG } from '../config.js';
import {
  escapeHtml,
  formatCurrencyVnd,
  formatDateTimeVi,
  getOrderStatusLabel,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  getQueryParam,
  onReady
} from '../utils/format.js';

async function initOrderSuccessPage() {
  const mount = document.getElementById('order-success-mount');
  if (!mount) return;

  const orderCode = getQueryParam('order');
  const lookupToken = getQueryParam('token');

  if (!orderCode) {
    mount.innerHTML = renderEmptyState({
      title: 'Không tìm thấy mã đơn hàng',
      description: 'Vui lòng kiểm tra lại đường dẫn hoặc xem lịch sử đơn hàng trong trang Tài khoản.',
      ctaText: 'Về trang chủ',
      ctaHref: 'index.html'
    });
    return;
  }

  mount.innerHTML = renderLoadingState('Đang xác minh trạng thái đơn hàng từ máy chủ...');

  try {
    const { order, emailStatus } = await fetchVerifiedOrder({ orderCode, lookupToken });

    const isPaid = order.payment_status === 'paid';
    const addr = order.shipping_address || {};
    const fullAddress = [addr.address_detail, addr.ward, addr.district, addr.province]
      .filter(Boolean)
      .join(', ');

    const bank = APP_CONFIG?.CONTACT_INFO?.bankAccount || {};
    const bankGuideHtml =
      order.payment_method === 'bank_transfer' && !isPaid
        ? `
          <div class="alert-box alert-warning" style="margin-bottom: 20px;">
            <strong>Hướng dẫn hoàn tất chuyển khoản ngân hàng:</strong>
            <div style="margin-top: 6px;">Ngân hàng: <strong>${escapeHtml(bank.bankName)}</strong></div>
            <div>Số tài khoản: <strong>${escapeHtml(bank.accountNumber)}</strong></div>
            <div>Chủ tài khoản: <strong>${escapeHtml(bank.accountHolder)}</strong></div>
            <div>Số tiền chuyển khoản: <strong>${formatCurrencyVnd(order.total_vnd)}</strong></div>
            <div>Nội dung chuyển khoản: <strong>THORAKAO ${escapeHtml(order.order_code)}</strong></div>
            <div style="margin-top: 6px; font-size: 13px;">
              * Lưu ý: Đơn hàng đang ở trạng thái <strong>Chờ xác nhận thanh toán</strong> và sẽ chỉ chuyển sang Đã thanh toán sau khi quản trị viên đối soát giao dịch.
            </div>
          </div>
        `
        : '';

    const emailNoticeHtml = emailStatus?.sent
      ? `<div class="alert-box alert-success">Email xác nhận đơn hàng đã được gửi từ <strong>${escapeHtml(APP_CONFIG.SENDER_EMAIL_DISPLAY)}</strong> tới hộp thư <strong>${escapeHtml(order.customer_email)}</strong>.</div>`
      : `<div class="alert-box alert-info">Đơn hàng đã được lưu an toàn trên hệ thống. Thông báo email tới <strong>${escapeHtml(order.customer_email)}</strong> (người gửi: <code>${escapeHtml(APP_CONFIG.SENDER_EMAIL_DISPLAY)}</code>) đang ở trạng thái chờ cấu hình OAuth/Refresh Token trên Supabase Secrets.</div>`;

    const itemsRowsHtml = (order.order_items || [])
      .map(
        (item) => `
        <div class="checkout-mini-item">
          <div>
            <strong>${escapeHtml(item.product_name)}</strong>
            <div class="text-muted">Số lượng: ${item.quantity} &times; ${formatCurrencyVnd(item.unit_price_vnd)}</div>
          </div>
          <strong>${formatCurrencyVnd(item.line_total_vnd)}</strong>
        </div>
      `
      )
      .join('');

    mount.innerHTML = `
      <div class="order-result-box">
        <div class="order-result-header">
          <span class="badge badge-in-stock" style="font-size: 13px; padding: 6px 12px;">ĐƠN HÀNG ĐÃ ĐƯỢC TIẾP NHẬN</span>
          <h1 class="page-title" style="margin-top: 12px;">Mã đơn hàng: ${escapeHtml(order.order_code)}</h1>
          <p class="text-muted" style="margin-top: 6px;">Ngày tạo: ${escapeHtml(formatDateTimeVi(order.created_at))}</p>
          <div>
            <span class="order-status-pill ${isPaid ? 'order-status-pill--paid' : 'order-status-pill--pending'}">
              Trạng thái thanh toán: ${escapeHtml(getPaymentStatusLabel(order.payment_status))}
            </span>
          </div>
        </div>

        ${emailNoticeHtml}
        ${bankGuideHtml}

        <div class="order-info-grid">
          <div>
            <h3 style="font-size: 15px; margin-bottom: 8px;">Thông tin người nhận</h3>
            <p style="font-size: 14px;"><strong>Họ tên:</strong> ${escapeHtml(order.customer_name)}</p>
            <p style="font-size: 14px;"><strong>Điện thoại:</strong> ${escapeHtml(order.customer_phone)}</p>
            <p style="font-size: 14px;"><strong>Email:</strong> ${escapeHtml(order.customer_email)}</p>
            <p style="font-size: 14px;"><strong>Địa chỉ:</strong> ${escapeHtml(fullAddress)}</p>
            ${order.customer_note ? `<p style="font-size: 14px;"><strong>Ghi chú:</strong> ${escapeHtml(order.customer_note)}</p>` : ''}
          </div>
          <div>
            <h3 style="font-size: 15px; margin-bottom: 8px;">Trạng thái &amp; Thanh toán</h3>
            <p style="font-size: 14px;"><strong>Trạng thái đơn:</strong> ${escapeHtml(getOrderStatusLabel(order.order_status))}</p>
            <p style="font-size: 14px;"><strong>Phương thức:</strong> ${escapeHtml(getPaymentMethodLabel(order.payment_method))}</p>
            <p style="font-size: 14px;"><strong>Thanh toán:</strong> ${escapeHtml(getPaymentStatusLabel(order.payment_status))}</p>
          </div>
        </div>

        <h3 style="font-size: 16px; margin-bottom: 12px;">Chi tiết sản phẩm</h3>
        <div style="margin-bottom: 20px;">
          ${itemsRowsHtml}
        </div>

        <div style="border-top: 1px solid var(--color-border); padding-top: 16px;">
          <div class="summary-row">
            <span>Tạm tính</span>
            <strong>${formatCurrencyVnd(order.subtotal_vnd)}</strong>
          </div>
          <div class="summary-row">
            <span>Phí vận chuyển</span>
            <strong>${order.shipping_fee_vnd === 0 ? 'Miễn phí (0 ₫)' : formatCurrencyVnd(order.shipping_fee_vnd)}</strong>
          </div>
          <div class="summary-row summary-row--total">
            <span>Tổng thanh toán</span>
            <span class="summary-val">${formatCurrencyVnd(order.total_vnd)}</span>
          </div>
        </div>

        <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 28px;">
          <a href="products.html" class="btn btn-primary">Tiếp tục mua sắm</a>
          <a href="index.html" class="btn btn-outline-gray">Về trang chủ</a>
        </div>
      </div>
    `;
  } catch (err) {
    mount.innerHTML = renderEmptyState({
      title: `Đơn hàng ${orderCode} đã được ghi nhận`,
      description:
        'Phiên tra cứu tạm thời đã hết hạn hoặc bạn truy cập từ trình duyệt khác. Để bảo mật thông tin khách hàng (RLS), vui lòng đăng nhập tài khoản để xem lịch sử đơn hàng chi tiết.',
      ctaText: 'Đăng nhập xem đơn hàng',
      ctaHref: 'login.html'
    });
  }
}

onReady(() => {
  initSiteHeader('');
  initSiteFooter();
  initOrderSuccessPage();
});
