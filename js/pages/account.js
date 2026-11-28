/**
 * Controller Điều hướng Quản trị (js/pages/account.js)
 * Chuyển hướng tài khoản Admin / Staff đã đăng nhập vào trang Tổng quan Admin (admin/index.html),
 * hoặc chuyển về trang Đăng nhập Quản trị (login.html) nếu chưa đăng nhập.
 */
import { getCurrentAdminSession } from '../services/auth-service.js';
import { onReady } from '../utils/format.js';

onReady(async () => {
  const session = await getCurrentAdminSession();
  if (session) {
    window.location.href = 'admin/index.html';
  } else {
    window.location.href = 'login.html';
  }
});
