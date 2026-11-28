/**
 * Cấu hình mẫu cho Frontend Thorakao (js/config.example.js)
 * Sao chép file này thành `js/config.js` và điền thông tin public từ Supabase Project Settings > API.
 * CẢNH BÁO BẢO MẬT: Tuyệt đối KHÔNG đặt service_role key, Gmail secret, MoMo/VNPay secret tại đây.
 */
export const APP_CONFIG = {
  SUPABASE_URL: 'https://YOUR_PROJECT_ID.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY',

  // Ngưỡng miễn phí vận chuyển & phí ship tiêu chuẩn (được đồng bộ và xác minh lại từ bảng shipping_settings ở server-side)
  DEFAULT_FREE_SHIPPING_THRESHOLD_VND: 200000,
  DEFAULT_STANDARD_SHIPPING_FEE_VND: 35000,

  // Email gửi thông báo đã xác nhận
  SENDER_EMAIL_DISPLAY: 'huuthinhit2203@gmail.com',

  // Thông tin liên hệ / chuyển khoản (TODO — cần chủ website cung cấp thông tin chính thức)
  CONTACT_INFO: {
    hotline: null, // TODO — cần chủ website cung cấp số điện thoại đặt hàng
    supportEmail: 'huuthinhit2203@gmail.com',
    address: null, // TODO — cần chủ website cung cấp địa chỉ pháp nhân
    bankAccount: {
      isConfigured: false,
      bankName: 'TODO — Cần chủ website cung cấp tên ngân hàng',
      accountNumber: 'TODO — Cần chủ website cung cấp số tài khoản',
      accountHolder: 'TODO — Cần chủ website cung cấp tên chủ tài khoản'
    }
  }
};
