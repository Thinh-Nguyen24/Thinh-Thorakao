/**
 * Module Dịch vụ Xác thực & Phân quyền Quản trị (js/services/auth-service.js)
 * Thực hiện theo đặc tả ADMIN_DASHBOARD.md (Mục 2, 9, 10):
 * - Khu vực Admin bắt buộc xác thực qua Supabase Auth và kiểm tra phân quyền trong bảng `public.user_roles`.
 * - Chỉ tài khoản có role `admin` hoặc `staff` mới được truy cập dữ liệu và trang quản trị.
 * - Không cho phép người dùng tự đăng ký thành admin trên giao diện.
 * - Tuyệt đối không lưu mật khẩu hoặc service_role key ở frontend.
 */
import { supabase } from '../supabase-client.js';

const ADMIN_ROLE_CACHE_KEY = 'thorakao_admin_role_session';

/**
 * Truy vấn role ('admin' | 'staff' | null) của user từ bảng public.user_roles (RLS: user_id = auth.uid())
 */
export async function getUserAdminRole(userId) {
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  if (error || !Array.isArray(data) || data.length === 0) {
    return null;
  }

  const roles = data.map((r) => r.role);
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('staff')) return 'staff';
  return null;
}

/**
 * Lấy thông tin user hiện tại từ Supabase Auth
 */
export async function getCurrentUser() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

/**
 * Kiểm tra phiên đăng nhập Quản trị viên (Admin / Staff) hợp lệ
 * Trả về { user, role } nếu hợp lệ, hoặc null nếu chưa đăng nhập / không có quyền.
 */
export async function getCurrentAdminSession() {
  const user = await getCurrentUser();
  if (!user) {
    clearCachedAdminRole();
    return null;
  }

  const role = await getUserAdminRole(user.id);
  if (!role) {
    clearCachedAdminRole();
    return null;
  }

  cacheAdminRole({
    userId: user.id,
    email: user.email,
    fullName: user.user_metadata?.full_name || user.email,
    role
  });

  return {
    user,
    role,
    fullName: user.user_metadata?.full_name || user.email
  };
}

function cacheAdminRole(info) {
  try {
    sessionStorage.setItem(ADMIN_ROLE_CACHE_KEY, JSON.stringify(info));
  } catch {
    // ignore
  }
}

function clearCachedAdminRole() {
  try {
    sessionStorage.removeItem(ADMIN_ROLE_CACHE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Đăng nhập khu vực Quản trị (Admin / Staff)
 * 1. Xác thực Email & Mật khẩu qua Supabase Auth.
 * 2. Kiểm tra bảng `public.user_roles` xem user có role `admin` hoặc `staff` hay không.
 * 3. Nếu không có role hợp lệ, lập tức đăng xuất và từ chối quyền truy cập.
 */
export async function loginAdmin({ email, password }) {
  if (!supabase) {
    throw new Error('Dịch vụ Supabase Auth chưa được cấu hình.');
  }

  const cleanEmail = String(email || '').trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password
  });

  if (error || !data?.user) {
    if (error?.message?.toLowerCase().includes('email not confirmed')) {
      throw new Error('Tài khoản quản trị chưa được xác minh email.');
    }
    throw new Error('Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.');
  }

  // Kiểm tra phân quyền trong bảng public.user_roles
  const role = await getUserAdminRole(data.user.id);
  if (!role) {
    await supabase.auth.signOut();
    clearCachedAdminRole();
    throw new Error(
      'Tài khoản này không có quyền truy cập khu vực Quản trị. Chỉ tài khoản được gán quyền Admin hoặc Staff trong hệ thống mới được phép đăng nhập.'
    );
  }

  cacheAdminRole({
    userId: data.user.id,
    email: data.user.email,
    fullName: data.user.user_metadata?.full_name || data.user.email,
    role
  });

  return {
    user: data.user,
    session: data.session,
    role
  };
}

// Giữ alias loginUser trỏ tới loginAdmin để tương thích với các module gọi loginUser
export const loginUser = loginAdmin;

/**
 * Chặn tự đăng ký tài khoản Admin từ giao diện theo Mục 9 ADMIN_DASHBOARD.md
 */
export async function registerUser() {
  throw new Error(
    'Hệ thống không cho phép tự đăng ký tài khoản Quản trị. Quyền Admin hoặc Staff được cấp thủ công bởi chủ hệ thống qua Supabase SQL Editor.'
  );
}

/**
 * Đăng xuất tài khoản quản trị
 */
export async function logoutUser() {
  clearCachedAdminRole();
  if (!supabase) return;
  await supabase.auth.signOut();
}

/**
 * Yêu cầu đặt lại mật khẩu qua email cho tài khoản quản trị
 */
export async function sendPasswordResetEmail(email) {
  if (!supabase) {
    throw new Error('Dịch vụ Supabase Auth chưa được cấu hình.');
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  const origin =
    window.location.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'http://localhost:5500';
  const redirectUrl = `${origin}/login.html`;

  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: redirectUrl
  });

  if (error) {
    throw new Error('Không thể gửi yêu cầu đặt lại mật khẩu lúc này. Vui lòng thử lại sau.');
  }

  return true;
}

/**
 * Lấy thông tin hồ sơ quản trị viên từ bảng public.profiles
 */
export async function getUserProfile(userId) {
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, default_address, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) return null;
  return data;
}

/**
 * Cập nhật thông tin hồ sơ quản trị viên đang đăng nhập
 */
export async function updateUserProfile(userId, { fullName, phone, defaultAddress }) {
  if (!supabase || !userId) {
    throw new Error('Vui lòng đăng nhập để cập nhật thông tin tài khoản.');
  }

  const payload = {
    id: userId,
    full_name: String(fullName || '').trim() || null,
    phone: String(phone || '').trim() || null
  };

  if (defaultAddress !== undefined) {
    payload.default_address = defaultAddress;
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payload)
    .select()
    .single();

  if (error) {
    throw new Error('Không thể cập nhật thông tin hồ sơ: ' + error.message);
  }
  return data;
}
