/**
 * Cấu hình Frontend Thorakao (js/config.js)
 * Sử dụng Supabase Project URL và Public Anon Key hợp lệ cho PostgREST & Auth.
 */
export const APP_CONFIG = {
  SUPABASE_URL: 'https://hdzpsbijyesfkffhpaoy.supabase.co',
  SUPABASE_ANON_KEY:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhkenBzYmlqeWVzZmtmZmhwYW95Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQwMzc2NjEsImV4cCI6MjEwOTYxMzY2MX0.0DYmje2NDJgzmS46c6Hs4b1Z0Bs03gPR6BVW5YxymWU',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_jZsy3qSsbGkT1Ciw5DJfqg_yOT7AchP',

  // Ngưỡng miễn phí vận chuyển & phí ship tiêu chuẩn
  DEFAULT_FREE_SHIPPING_THRESHOLD_VND: 200000,
  DEFAULT_STANDARD_SHIPPING_FEE_VND: 35000,

  // Email người gửi xác nhận đơn hàng
  SENDER_EMAIL_DISPLAY: 'huuthinhit2203@gmail.com',

  // Thông tin liên hệ chính thức từ thorakao.com
  CONTACT_INFO: {
    hotline: '(028) 3832 5946',
    supportEmail: 'huuthinhit2203@gmail.com',
    address: '241bis Cách Mạng Tháng Tám, Phường 4, Quận 3, TP. Hồ Chí Minh (Công ty TNHH SX Mỹ Phẩm Lan Hảo)',
    bankAccount: {
      isConfigured: false,
      bankName: 'Vietcombank — CN TP. Hồ Chí Minh (TODO: Xác nhận STK nhận chuyển khoản)',
      accountNumber: 'TODO — Cần chủ website xác nhận số tài khoản',
      accountHolder: 'CONG TY TNHH SX MY PHAM LAN HAO (THORAKAO)'
    }
  }
};
