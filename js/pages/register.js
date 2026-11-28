/**
 * Controller Trang Thông báo Phân quyền Quản trị (js/pages/register.js)
 * Theo ADMIN_DASHBOARD.md (Mục 9): Không cho người dùng tự đăng ký thành admin.
 */
import { initSiteHeader } from '../components/header.js?v=4';
import { initSiteFooter } from '../components/footer.js';
import { onReady } from '../utils/format.js';

onReady(() => {
  initSiteHeader('auth');
  initSiteFooter();
});
