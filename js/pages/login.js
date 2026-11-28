/**
 * Controller Trang Đăng Nhập Quản Trị Hệ Thống (js/pages/login.js)
 * Thực hiện theo đặc tả ADMIN_DASHBOARD.md:
 * - Xác thực tài khoản Quản trị (`admin` hoặc `staff`) qua Supabase Auth + bảng `public.user_roles`.
 * - Từ chối truy cập nếu tài khoản không có quyền `admin` hoặc `staff`.
 * - Thông báo lỗi trung lập khi sai email/mật khẩu.
 * - Hỗ trợ gửi email khôi phục mật khẩu và chuyển hướng vào trang Tổng quan Admin (`admin/index.html`).
 */
import { initSiteHeader } from '../components/header.js?v=4';
import { initSiteFooter } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import {
  loginAdmin,
  sendPasswordResetEmail,
  getCurrentAdminSession
} from '../services/auth-service.js';
import { escapeHtml, validateEmail, getQueryParam, onReady } from '../utils/format.js';

function getAdminDashboardTargetUrl() {
  const cleanPath = window.location.pathname.replace(/\\/g, '/');
  // Chỉ coi là đang ở trong thư mục /admin/ khi đoạn cuối của đường dẫn là /admin/ hoặc /admin/<file>
  const isInsideAdminDir = /\/admin\/[^/]*$/i.test(cleanPath);
  const redirectParam = getQueryParam('redirect');
  if (redirectParam && !redirectParam.includes('login.html')) {
    return redirectParam;
  }
  return isInsideAdminDir ? 'index.html' : 'admin/index.html';
}

async function initLoginPage() {
  const alertMount = document.getElementById('login-alert-mount');
  const reason = getQueryParam('reason');

  if (reason === 'unauthorized' && alertMount) {
    alertMount.innerHTML = `
      <div class="alert-box alert-error" role="alert">
        Vui lòng đăng nhập bằng tài khoản có quyền <strong>Admin</strong> hoặc <strong>Staff</strong> để truy cập khu vực quản trị.
      </div>
    `;
  } else if (reason === 'forbidden' && alertMount) {
    alertMount.innerHTML = `
      <div class="alert-box alert-error" role="alert">
        Tài khoản của bạn không có quyền thực hiện thao tác hoặc truy cập trang quản trị này.
      </div>
    `;
  }

  // Nếu đã đăng nhập hợp lệ với quyền admin/staff thì chuyển thẳng vào Dashboard
  const existingSession = await getCurrentAdminSession();
  if (existingSession) {
    window.location.href = getAdminDashboardTargetUrl();
    return;
  }

  const loginForm = document.getElementById('login-form');
  const toggleResetBtn = document.getElementById('btn-toggle-reset');
  const resetBox = document.getElementById('forgot-password-box');
  const resetForm = document.getElementById('forgot-password-form');

  // Nút điền nhanh tài khoản quản trị để thuận tiện kiểm thử phân quyền Admin / Staff
  document.querySelectorAll('[data-fill-email]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emailInput = document.getElementById('login-email');
      const passInput = document.getElementById('login-password');
      if (emailInput) emailInput.value = btn.getAttribute('data-fill-email') || '';
      if (passInput) passInput.value = btn.getAttribute('data-fill-pass') || '';
      if (alertMount) alertMount.innerHTML = '';
    });
  });

  if (toggleResetBtn && resetBox) {
    toggleResetBtn.addEventListener('click', () => {
      const isHidden = resetBox.style.display === 'none' || !resetBox.style.display;
      resetBox.style.display = isHidden ? 'block' : 'none';
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertMount) alertMount.innerHTML = '';

      const email = document.getElementById('login-email')?.value.trim() || '';
      const password = document.getElementById('login-password')?.value || '';

      const emailErr = validateEmail(email);
      if (emailErr || !password) {
        if (alertMount) {
          alertMount.innerHTML = `<div class="alert-box alert-error" role="alert">${escapeHtml(
            emailErr || 'Vui lòng nhập mật khẩu quản trị.'
          )}</div>`;
        }
        return;
      }

      const submitBtn = document.getElementById('btn-login-submit');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang xác thực quyền quản trị...';
      }

      try {
        const result = await loginAdmin({ email, password });
        const roleLabel = result.role === 'admin' ? 'Quản trị viên (Admin)' : 'Nhân viên (Staff)';
        showToast(`Đăng nhập thành công với quyền ${roleLabel}!`, 'success');
        window.location.href = getAdminDashboardTargetUrl();
      } catch (err) {
        if (alertMount) {
          alertMount.innerHTML = `<div class="alert-box alert-error" role="alert">${escapeHtml(
            err.message
          )}</div>`;
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Đăng nhập Quản trị';
        }
      }
    });
  }

  if (resetForm) {
    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const resetEmail = document.getElementById('reset-email-input')?.value.trim() || '';
      const resetAlert = document.getElementById('reset-alert-mount');

      const emailErr = validateEmail(resetEmail);
      if (emailErr) {
        if (resetAlert) {
          resetAlert.innerHTML = `<div class="alert-box alert-error">${escapeHtml(emailErr)}</div>`;
        }
        return;
      }

      const resetBtn = document.getElementById('btn-reset-submit');
      if (resetBtn) {
        resetBtn.disabled = true;
        resetBtn.textContent = 'Đang gửi...';
      }

      try {
        await sendPasswordResetEmail(resetEmail);
        if (resetAlert) {
          resetAlert.innerHTML = `
            <div class="alert-box alert-success">
              Nếu địa chỉ email quản trị hợp lệ trên hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư của bạn.
            </div>
          `;
        }
      } catch (err) {
        if (resetAlert) {
          resetAlert.innerHTML = `<div class="alert-box alert-error">${escapeHtml(err.message)}</div>`;
        }
      } finally {
        if (resetBtn) {
          resetBtn.disabled = false;
          resetBtn.textContent = 'Gửi yêu cầu đặt lại mật khẩu';
        }
      }
    });
  }
}

onReady(() => {
  initSiteHeader('auth');
  initSiteFooter();
  initLoginPage();
});
