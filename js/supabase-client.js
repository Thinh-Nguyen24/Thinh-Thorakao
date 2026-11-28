/**
 * Module khởi tạo Supabase Client & gọi Supabase Edge Functions (js/supabase-client.js)
 * - Sử dụng First-Party Storage Adapter để tránh việc trình duyệt (Edge Tracking Prevention trên GitHub Pages)
 *   chặn script CDN lưu phiên đăng nhập vào localStorage.
 * - Có fallback gọi trực tiếp Supabase Auth & PostgREST qua fetch() nếu CDN bị chặn.
 */
import { APP_CONFIG } from './config.js';

const memoryStorage = new Map();

export const thorakaoAuthStorage = {
  getItem(key) {
    try {
      const localVal = window.localStorage.getItem(key);
      if (localVal !== null) return localVal;
    } catch {
      // ignore
    }
    try {
      const sessionVal = window.sessionStorage.getItem(key);
      if (sessionVal !== null) return sessionVal;
    } catch {
      // ignore
    }
    return memoryStorage.has(key) ? memoryStorage.get(key) : null;
  },
  setItem(key, value) {
    memoryStorage.set(key, String(value));
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      // ignore
    }
    try {
      window.sessionStorage.setItem(key, String(value));
    } catch {
      // ignore
    }
  },
  removeItem(key) {
    memoryStorage.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
};

export function isSupabaseConfigured() {
  const url = APP_CONFIG?.SUPABASE_URL || '';
  const key = APP_CONFIG?.SUPABASE_ANON_KEY || '';
  return (
    Boolean(url) &&
    Boolean(key) &&
    !url.includes('YOUR_PROJECT') &&
    !key.includes('YOUR_PUBLIC')
  );
}

function initClient() {
  if (!isSupabaseConfigured()) return null;
  if (typeof window !== 'undefined' && window.supabase && typeof window.supabase.createClient === 'function') {
    return window.supabase.createClient(APP_CONFIG.SUPABASE_URL, APP_CONFIG.SUPABASE_ANON_KEY, {
      auth: {
        storage: thorakaoAuthStorage,
        storageKey: 'thorakao-supabase-auth-token',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }
  return null;
}

export const supabase = initClient();

/**
 * Truy vấn trực tiếp bảng public.user_roles với header Authorization: Bearer <accessToken>
 * Đảm bảo PostgREST luôn nhận đúng JWT của user vừa đăng nhập (tránh race condition gửi nhầm anon key).
 */
export async function fetchUserRoleWithToken(userId, accessToken) {
  if (!isSupabaseConfigured() || !userId || !accessToken) return null;

  const baseUrl = APP_CONFIG.SUPABASE_URL.replace(/\/$/, '');
  const endpoint = `${baseUrl}/rest/v1/user_roles?select=role&user_id=eq.${encodeURIComponent(userId)}`;

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: APP_CONFIG.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json'
      }
    });

    if (!response.ok) return null;
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const roles = rows.map((r) => r.role);
    if (roles.includes('admin')) return 'admin';
    if (roles.includes('staff')) return 'staff';
    return null;
  } catch {
    return null;
  }
}

/**
 * Gọi trực tiếp REST API đăng nhập Supabase Auth (Fallback khi CDN @supabase/supabase-js bị chặn trên GitHub Pages)
 */
export async function signInWithPasswordDirect(email, password) {
  const baseUrl = APP_CONFIG.SUPABASE_URL.replace(/\/$/, '');
  const endpoint = `${baseUrl}/auth/v1/token?grant_type=password`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: APP_CONFIG.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${APP_CONFIG.SUPABASE_ANON_KEY}`
    },
    body: JSON.stringify({ email, password })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error_description || data?.msg || data?.error || 'Email hoặc mật khẩu không chính xác.');
  }

  return {
    user: data.user,
    session: {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_in: data.expires_in,
      user: data.user
    }
  };
}

/**
 * Gọi Supabase Edge Function an toàn
 */
export async function invokeEdgeFunction(functionName, payload = {}) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase chưa được cấu hình trong js/config.js.');
  }

  const headers = {
    'Content-Type': 'application/json',
    apikey: APP_CONFIG.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${APP_CONFIG.SUPABASE_ANON_KEY}`
  };

  if (supabase) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }
    } catch {
      // Dùng anon key mặc định
    }
  }

  const endpoint = `${APP_CONFIG.SUPABASE_URL.replace(/\/$/, '')}/functions/v1/${functionName}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data?.error || `Lỗi gọi dịch vụ ${functionName} (HTTP ${response.status})`);
    err.code = data?.code || 'EDGE_FUNCTION_ERROR';
    err.status = response.status;
    throw err;
  }

  return data;
}
