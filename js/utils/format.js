/**
 * Module tiện ích định dạng tiền tệ, ngày tháng, bảo mật XSS & kiểm tra dữ liệu (js/utils/format.js)
 */

/**
 * Thực thi hàm khởi tạo ngay lập tức nếu DOM đã sẵn sàng, tránh lỗi lỡ sự kiện DOMContentLoaded trong ES Modules
 */
export function onReady(callback) {
  window.__THORAKAO_MODULE_LOADED__ = true;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', callback);
  } else {
    callback();
  }
}

/**
 * Định dạng số nguyên VNĐ theo chuẩn vi-VN và hậu tố ₫
 */
export function formatCurrencyVnd(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 ₫';
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(num))} ₫`;
}

/**
 * Định dạng thời gian hiển thị tiếng Việt
 */
export function formatDateTimeVi(isoString) {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch {
    return String(isoString);
  }
}

/**
 * Chống XSS khi render chuỗi vào innerHTML
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Đọc tham số từ query string
 */
export function getQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

/**
 * Kiểm tra định dạng email
 */
export function validateEmail(email) {
  const clean = String(email || '').trim();
  if (!clean) return 'Vui lòng nhập địa chỉ email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return 'Địa chỉ email không đúng định dạng (ví dụ: ten@gmail.com).';
  }
  return null;
}

/**
 * Kiểm tra số điện thoại Việt Nam
 */
export function validateVietnamPhone(phone) {
  const clean = String(phone || '').trim().replace(/\s+/g, '');
  if (!clean) return 'Vui lòng nhập số điện thoại liên hệ.';
  if (!/^(0|\+84)[0-9]{8,10}$/.test(clean)) {
    return 'Số điện thoại không hợp lệ (cần 10–11 chữ số, bắt đầu bằng 0 hoặc +84).';
  }
  return null;
}

/**
 * Kiểm tra độ mạnh mật khẩu
 */
export function validatePassword(password) {
  const str = String(password || '');
  if (!str) return 'Vui lòng nhập mật khẩu.';
  if (str.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự.';
  return null;
}

export function getOrderStatusLabel(status) {
  const map = {
    pending: 'Chờ xử lý',
    awaiting_payment: 'Chờ thanh toán / xác nhận chuyển khoản',
    confirmed: 'Đã xác nhận',
    processing: 'Đang chuẩn bị hàng',
    shipped: 'Đang giao hàng',
    completed: 'Đã hoàn tất',
    cancelled: 'Đã hủy'
  };
  return map[status] || status || 'Chờ xử lý';
}

export function getPaymentStatusLabel(status) {
  const map = {
    unpaid: 'Chưa thanh toán (Thanh toán khi nhận hàng)',
    pending: 'Chờ xác nhận thanh toán',
    paid: 'Đã thanh toán',
    failed: 'Thanh toán thất bại',
    refunded: 'Đã hoàn tiền'
  };
  return map[status] || status || 'Chưa thanh toán';
}

export function getPaymentMethodLabel(method) {
  const map = {
    cod: 'Thanh toán tiền mặt khi nhận hàng (COD)',
    bank_transfer: 'Chuyển khoản ngân hàng (Internet Banking)',
    momo: 'Ví điện tử MoMo',
    vnpay: 'Cổng thanh toán VNPay'
  };
  return map[method] || method || '';
}
