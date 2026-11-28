/**
 * Module khởi tạo Supabase Client & gọi Supabase Edge Functions (js/supabase-client.js)
 * Ưu tiên dùng UMD window.supabase (tải nhanh, không làm trễ DOMContentLoaded),
 * có fallback sang dynamic import nếu cần.
 */
import { APP_CONFIG } from './config.js';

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
