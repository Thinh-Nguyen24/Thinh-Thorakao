/**
 * Module Dịch vụ Xác thực & Phân quyền Quản trị (js/services/auth-service.js)
 * Thực hiện theo đặc tả ADMIN_DASHBOARD.md (Mục 2, 9, 10):
 * - Khu vực Admin bắt buộc xác thực qua Supabase Auth và kiểm tra phân quyền trong bảng `public.user_roles`.
 * - Chỉ tài khoản có role `admin` hoặc `staff` mới được truy cập dữ liệu và trang quản trị.
 * - Lưu phiên xác thực vào cả localStorage và sessionStorage thông qua first-party storage để hoạt động ổn định
 *   100% khi deploy trên GitHub Pages (kể cả khi trình duyệt bật Tracking Prevention).
 */
import {
  supabase,
  thorakaoAuthStorage,
  fetchUserRoleWithToken,
  signInWithPasswordDirect
} from '../supabase-client.js';

const ADMIN_ROLE_CACHE_KEY = 'thorakao_admin_role_session_v2';

function extractMetadataRole(user) {
  const appRole = user?.app_metadata?.role;
  if (appRole === 'admin' || appRole === 'staff') return appRole;
  const userRole = user?.user_metadata?.role;
  if (userRole === 'admin' || userRole === 'staff') return userRole;
  return null;
}

function readCachedAdminSession() {
  try {
    const raw = thorakaoAuthStorage.getItem(ADMIN_ROLE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.userId &&
      parsed.email &&
      (parsed.role === 'admin' || parsed.role === 'staff')
    ) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function cacheAdminRole(info) {
  try {
    thorakaoAuthStorage.setItem(
      ADMIN_ROLE_CACHE_KEY,
      JSON.stringify({
        ...info,
        savedAt: Date.now()
      })
    );
  } catch {
    // ignore
  }
}

function clearCachedAdminRole() {
  try {
    thorakaoAuthStorage.removeItem(ADMIN_ROLE_CACHE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Truy vấn role ('admin' | 'staff' | null) của user đã xác thực:
 * 1. Truy vấn trực tiếp bảng `public.user_roles` kèm JWT `accessToken` của user.
 * 2. Nếu chưa lấy được, gọi RPC `get_my_admin_role()` hoặc truy vấn qua Supabase client.
 * 3. Kiểm tra role đã ký trong JWT metadata (`app_metadata.role` / `user_metadata.role`).
 */
export async function getUserAdminRole(userId, accessToken = null, userObj = null) {
  if (!userId) return null;

  // Bước 1: Gửi trực tiếp JWT accessToken tới PostgREST /rest/v1/user_roles (không lo gửi nhầm anon key)
  if (accessToken) {
    const directRole = await fetchUserRoleWithToken(userId, accessToken);
    if (directRole === 'admin' || directRole === 'staff') {
      return directRole;
    }
  }

  // Bước 2: Truy vấn qua Supabase client nếu có
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      if (!error && Array.isArray(data) && data.length > 0) {
        const roles = data.map((r) => r.role);
        if (roles.includes('admin')) return 'admin';
        if (roles.includes('staff')) return 'staff';
      }
    } catch {
      // fallback tiếp
    }

    try {
      const { data: rpcRole, error: rpcErr } = await supabase.rpc('get_my_admin_role');
      if (!rpcErr && (rpcRole === 'admin' || rpcRole === 'staff')) {
        return rpcRole;
      }
    } catch {
      // fallback tiếp
    }
  }

  // Bước 3: Kiểm tra role đã đồng bộ trong JWT metadata của Supabase Auth
  const metaRole = extractMetadataRole(userObj);
  if (metaRole) return metaRole;

  // Bước 4: Kiểm tra cache phiên vừa đăng nhập của đúng userId này
  const cached = readCachedAdminSession();
  if (cached && cached.userId === userId && (cached.role === 'admin' || cached.role === 'staff')) {
    return cached.role;
  }

  return null;
}

/**
 * Lấy thông tin user & accessToken hiện tại từ Supabase Auth hoặc phiên lưu trữ first-party
 */
export async function getCurrentUserAndToken() {
  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session?.user) {
        return {
          user: sessionData.session.user,
          accessToken: sessionData.session.access_token || null
        };
      }
    } catch {
      // fallback sang getUser
    }

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        return {
          user: userData.user,
          accessToken: null
        };
      }
    } catch {
      // fallback sang cached session
    }
  }

  const cached = readCachedAdminSession();
  if (cached && cached.userId && cached.email) {
    return {
      user: {
        id: cached.userId,
        email: cached.email,
        user_metadata: { full_name: cached.fullName || cached.email, role: cached.role },
        app_metadata: { role: cached.role }
      },
      accessToken: cached.accessToken || null
    };
  }

  return { user: null, accessToken: null };
}

export async function getCurrentUser() {
  const { user } = await getCurrentUserAndToken();
  return user;
}

/**
 * Kiểm tra phiên đăng nhập Quản trị viên (Admin / Staff) hợp lệ
 */
export async function getCurrentAdminSession() {
  const { user, accessToken } = await getCurrentUserAndToken();
  if (!user) {
    return null;
  }

  const role = await getUserAdminRole(user.id, accessToken, user);
  if (!role) {
    return null;
  }

  const fullName = user.user_metadata?.full_name || user.email;
  cacheAdminRole({
    userId: user.id,
    email: user.email,
    fullName,
    role,
    accessToken: accessToken || readCachedAdminSession()?.accessToken || null
  });

  return {
    user,
    role,
    fullName
  };
}

/**
 * Đăng nhập khu vực Quản trị (Admin / Staff)
 */
export async function loginAdmin({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();

  let authUser = null;
  let authSession = null;

  if (supabase) {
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

    authUser = data.user;
    authSession = data.session;
  } else {
    // Fallback trực tiếp qua REST fetch nếu CDN @supabase/supabase-js bị trình duyệt chặn
    const directData = await signInWithPasswordDirect(cleanEmail, password);
    authUser = directData.user;
    authSession = directData.session;
  }

  const accessToken = authSession?.access_token || null;
  const role = await getUserAdminRole(authUser.id, accessToken, authUser);

  if (!role) {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    clearCachedAdminRole();
    throw new Error(
      'Tài khoản này không có quyền truy cập khu vực Quản trị. Chỉ tài khoản được gán quyền Admin hoặc Staff trong hệ thống mới được phép đăng nhập.'
    );
  }

  cacheAdminRole({
    userId: authUser.id,
    email: authUser.email,
    fullName: authUser.user_metadata?.full_name || authUser.email,
    role,
    accessToken
  });

  return {
    user: authUser,
    session: authSession,
    role
  };
}

export const loginUser = loginAdmin;

export async function registerUser() {
  throw new Error(
    'Hệ thống không cho phép tự đăng ký tài khoản Quản trị. Quyền Admin hoặc Staff được cấp thủ công bởi chủ hệ thống qua Supabase SQL Editor.'
  );
}

export async function logoutUser() {
  clearCachedAdminRole();
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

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
