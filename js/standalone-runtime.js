(function () {
  if (window.location.protocol !== "file:") return;
  // --- MODULE: js\config.js ---
/**
 * Cấu hình Frontend Thorakao (js/config.js)
 * Sử dụng Supabase Project URL và Public Anon Key hợp lệ cho PostgREST & Auth.
 */
const APP_CONFIG = {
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

  // --- MODULE: js\supabase-client.js ---
/**
 * Module khởi tạo Supabase Client & gọi Supabase Edge Functions (js/supabase-client.js)
 * - Sử dụng First-Party Storage Adapter để tránh việc trình duyệt (Edge Tracking Prevention trên GitHub Pages)
 *   chặn script CDN lưu phiên đăng nhập vào localStorage.
 * - Có fallback gọi trực tiếp Supabase Auth & PostgREST qua fetch() nếu CDN bị chặn.
 */

const memoryStorage = new Map();

const thorakaoAuthStorage = {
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

function isSupabaseConfigured() {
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

const supabase = initClient();

/**
 * Truy vấn trực tiếp bảng public.user_roles với header Authorization: Bearer <accessToken>
 * Đảm bảo PostgREST luôn nhận đúng JWT của user vừa đăng nhập (tránh race condition gửi nhầm anon key).
 */
async function fetchUserRoleWithToken(userId, accessToken) {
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
async function signInWithPasswordDirect(email, password) {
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
async function invokeEdgeFunction(functionName, payload = {}) {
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

  // --- MODULE: js\utils\format.js ---
/**
 * Module tiện ích định dạng tiền tệ, ngày tháng, bảo mật XSS & kiểm tra dữ liệu (js/utils/format.js)
 */

/**
 * Thực thi hàm khởi tạo ngay lập tức nếu DOM đã sẵn sàng, tránh lỗi lỡ sự kiện DOMContentLoaded trong ES Modules
 */
function onReady(callback) {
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
function formatCurrencyVnd(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 ₫';
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(num))} ₫`;
}

/**
 * Định dạng thời gian hiển thị tiếng Việt
 */
function formatDateTimeVi(isoString) {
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
function escapeHtml(str) {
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
function getQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

/**
 * Kiểm tra định dạng email
 */
function validateEmail(email) {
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
function validateVietnamPhone(phone) {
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
function validatePassword(password) {
  const str = String(password || '');
  if (!str) return 'Vui lòng nhập mật khẩu.';
  if (str.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự.';
  return null;
}

function getOrderStatusLabel(status) {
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

function getPaymentStatusLabel(status) {
  const map = {
    unpaid: 'Chưa thanh toán (Thanh toán khi nhận hàng)',
    pending: 'Chờ xác nhận thanh toán',
    paid: 'Đã thanh toán',
    failed: 'Thanh toán thất bại',
    refunded: 'Đã hoàn tiền'
  };
  return map[status] || status || 'Chưa thanh toán';
}

function getPaymentMethodLabel(method) {
  const map = {
    cod: 'Thanh toán tiền mặt khi nhận hàng (COD)',
    bank_transfer: 'Chuyển khoản ngân hàng (Internet Banking)',
    momo: 'Ví điện tử MoMo',
    vnpay: 'Cổng thanh toán VNPay'
  };
  return map[method] || method || '';
}

  // --- MODULE: js\utils\demo-data.js ---
/**
 * Dữ liệu sản phẩm, danh mục & banner thực tế từ thorakao.com (js/utils/demo-data.js)
 * Đồng bộ 100% với dữ liệu đã seed trên Supabase Database, dùng làm lớp dữ liệu tức thời / dự phòng.
 */

const FALLBACK_SHIPPING_SETTINGS = {
  id: 1,
  free_shipping_threshold_vnd: 200000,
  standard_shipping_fee_vnd: 35000
};

const FALLBACK_CATEGORIES = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Chăm sóc cơ thể',
    slug: 'cham-soc-co-the',
    description: 'Kem massage gừng, kem ngừa nứt gót chân và kem dưỡng da tay Thorakao.',
    is_active: true,
    sort_order: 1
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Chăm sóc da mặt',
    slug: 'cham-soc-da-mat',
    description: 'Kem nghệ truyền thống, kem nghệ Leyna, kem sâm, kem gấc và dưỡng trắng sữa dê ngọc trai.',
    is_active: true,
    sort_order: 2
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Chăm sóc tóc',
    slug: 'cham-soc-toc',
    description: 'Dầu gội hoa bưởi, bồ kết, hà thủ ô và lotion tinh dầu bưởi dưỡng tóc truyền thống.',
    is_active: true,
    sort_order: 3
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Sữa rửa mặt & Làm sạch',
    slug: 'lam-sach-rua-mat',
    description: 'Sữa rửa mặt hạt nghệ sáng da, ngừa mụn dịu nhẹ từ thiên nhiên.',
    is_active: true,
    sort_order: 4
  }
];

const FALLBACK_BANNERS = [
  {
    id: '44444444-4444-4444-8444-444444444401',
    title: 'Một Diện Mạo Mới Cho Những Điều Quen Thuộc — Dầu Gội 2in1 500ml',
    subtitle: 'Bộ sưu tập Dầu gội 2in1 Thảo Dược, Hà Thủ Ô Đỏ, Hoa Tỏi và Thanh Mát Chanh Sả Bạc Hà giúp nuôi dưỡng mái tóc chắc khỏe, bồng bềnh.',
    cta_text: 'Khám phá dòng Dầu gội',
    image_url: 'assets/images/banners/Banner-1.png',
    alt_text: 'Banner Thorakao - Một diện mạo mới cho những điều quen thuộc Dầu gội 2in1 500ml',
    target_url: 'products.html?category=cham-soc-toc',
    placement: 'hero',
    is_active: true,
    is_demo: false
  },
  {
    id: '44444444-4444-4444-8444-444444444402',
    title: 'Ra Mắt Sữa Rửa Mặt Mầm Gạo — Vitamin B3 & Vitamin B5',
    subtitle: 'Thành phần chứa cám gạo lên men (Rice Bran Ferment), Vitamin B3 (Niacinamide) và Vitamin B5 (Panthenol) — Chăm sóc làn da ngay từ bước rửa mặt.',
    cta_text: 'Xem dòng Sữa rửa mặt',
    image_url: 'assets/images/banners/Banner-2.png',
    alt_text: 'Banner Thorakao - Ra mắt Sữa Rửa Mặt Mầm Gạo 120g',
    target_url: 'products.html?category=lam-sach-rua-mat',
    placement: 'middle',
    is_active: true,
    is_demo: false
  },
  {
    id: '44444444-4444-4444-8444-444444444403',
    title: 'Ra Mắt Kem Chống Nắng UV Shield Sunscreen SPF 50+ PA++++',
    subtitle: 'Bảo vệ da toàn diện với một bước duy nhất — Kết hợp ưu đãi miễn phí vận chuyển toàn quốc cho đơn hàng từ 200.000 ₫.',
    cta_text: 'Khám phá Chăm sóc da mặt',
    image_url: 'assets/images/banners/Banner-3.png',
    alt_text: 'Banner Thorakao - Ra mắt sản phẩm mới Kem Chống Nắng UV Shield Sunscreen 30ml',
    target_url: 'products.html?category=cham-soc-da-mat',
    placement: 'promotion',
    is_active: true,
    is_demo: false
  }
];

const FALLBACK_PRODUCTS = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    category_id: '11111111-1111-4111-8111-111111111101',
    name: 'Kem Massage Gừng Thorakao 200g',
    slug: 'kem-massage-gung-thorakao',
    sku: 'THO-BODY-001',
    short_description: 'Kem massage chiết xuất từ Gừng tươi và Tảo nâu giúp massage làm mịn da, giữ ấm và hỗ trợ săn chắc vùng da cơ thể.',
    description: 'Kem Massage Gừng Thorakao 200g kết hợp chiết xuất tinh dầu gừng tươi (Ginger Essential Oil) và chiết xuất tảo nâu (Plankton Extract), hỗ trợ massage vùng da cơ thể, giúp da mịn màng và săn chắc.',
    benefits: '- Dùng massage da giúp săn chắc da.\n- Làm mịn da và giữ ấm trên da.\n- Phù hợp cho mọi loại da.',
    features: '- Kết cấu kem mịn, dễ thoa và massage đều trên da.\n- Kết hợp chiết xuất Gừng tươi và Tảo nâu.\n- Dùng được với thao tác massage bằng tay hoặc máy massage.',
    ingredients: 'Chiết xuất từ Gừng tươi (Ginger Essential Oil), Chiết xuất Tảo nâu (Plankton Extract) và hệ nền kem dưỡng theo công bố của Thorakao.',
    usage_instructions: 'Lấy một lượng kem vừa đủ thoa đều lên vùng da mong muốn, dùng tay hoặc máy massage giúp kem thẩm thấu vào da. Khuyên dùng đều đặn mỗi ngày để đạt hiệu quả săn chắc da.',
    caution_notes: 'Không thoa lên mắt, mặt, vùng da mỏng hoặc vết thương hở. Sản phẩm không dùng cho phụ nữ mang thai và đang cho con bú. Bảo quản nơi khô ráo, thoáng mát.',
    price_vnd: 146000,
    compare_at_price_vnd: null,
    stock_quantity: 45,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111101', name: 'Chăm sóc cơ thể', slug: 'cham-soc-co-the' },
    product_images: [
      { image_url: 'assets/images/products/SP-KemMassage.jpg', alt_text: 'Kem Massage Gừng Thorakao 200g', sort_order: 1, is_primary: true },
      { image_url: 'assets/images/products/SP-KemMassage-2.png', alt_text: 'Kem Massage Gừng Thorakao - Sử dụng massage', sort_order: 2, is_primary: false },
      { image_url: 'assets/images/products/SP-KemMassage-3.png', alt_text: 'Kem Massage Gừng Thorakao - Chiết xuất Gừng và Tảo nâu', sort_order: 3, is_primary: false }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    category_id: '11111111-1111-4111-8111-111111111101',
    name: 'Kem Ngừa Nứt Gót Chân Thorakao 50g',
    slug: 'kem-ngua-nut-got-chan-thorakao-50g',
    sku: 'THO-BODY-002',
    short_description: 'Kem chăm sóc gót chân chứa Tinh dầu Mù U giúp dưỡng ẩm sâu, làm mềm và phục hồi vùng da gót chân khô ráp, nứt nẻ.',
    description: 'Kem Ngừa Nứt Gót Chân Thorakao (50g) là sự lựa chọn chăm sóc cho gót chân láng mịn khỏi nứt nẻ. Công thức chứa Tinh dầu Mù U hỗ trợ dưỡng ẩm sâu, làm dịu cảm giác khô rát và tạo lớp bảo vệ ngăn ngừa nứt gót trở lại.',
    benefits: '- Hỗ trợ làm lành các vết nứt, trả lại sự mềm mại tự nhiên.\n- Làm dịu các vết nứt khó chịu, mang lại cảm giác dễ chịu ngay khi thoa.\n- Dưỡng ẩm sâu, làm mềm da thô ráp.\n- Tạo lớp bảo vệ, ngăn ngừa nứt gót trở lại.',
    features: '- Tuýp 50g nhỏ gọn, tiện lợi mang theo và sử dụng hàng ngày.\n- Chứa Tinh dầu Mù U dưỡng ẩm chuyên sâu cho vùng da gót chân.',
    ingredients: 'Tinh dầu Mù U và các thành phần dưỡng ẩm theo công bố trên bao bì sản phẩm Thorakao.',
    usage_instructions: 'Rửa sạch và lau khô vùng da gót chân, thoa một lượng kem vừa đủ lên vùng da khô hoặc nứt nẻ và massage nhẹ nhàng. Sử dụng đều đặn hàng ngày, đặc biệt là buổi tối trước khi đi ngủ.',
    caution_notes: 'Chỉ dùng ngoài da. Tránh tiếp xúc với mắt hoặc vết thương hở sâu. Bảo quản nơi khô mát.',
    price_vnd: 48000,
    compare_at_price_vnd: null,
    stock_quantity: 60,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111101', name: 'Chăm sóc cơ thể', slug: 'cham-soc-co-the' },
    product_images: [
      { image_url: 'assets/images/products/SP-kemnutgot.jpg', alt_text: 'Kem Ngừa Nứt Gót Chân Thorakao 50g', sort_order: 1, is_primary: true },
      { image_url: 'assets/images/products/SP-kemnutgot-2.png', alt_text: 'Kem Ngừa Nứt Gót Chân Thorakao - Tinh dầu Mù U', sort_order: 2, is_primary: false },
      { image_url: 'assets/images/products/SP-kemnutgot-3.png', alt_text: 'Kem Ngừa Nứt Gót Chân Thorakao - Phục hồi gót chân', sort_order: 3, is_primary: false }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Nghệ Thorakao 7g',
    slug: 'kem-nghe-thorakao-7g',
    sku: 'THO-FACE-001',
    short_description: 'Sản phẩm kem nghệ truyền thống nổi tiếng của Thorakao chiết xuất từ củ nghệ tươi, hỗ trợ làm mờ vết thâm và dưỡng da mềm mịn.',
    description: 'Kem Nghệ Thorakao 7g là dòng sản phẩm biểu tượng gắn liền với thương hiệu mỹ phẩm thiên nhiên Thorakao, chiết xuất từ tinh chất củ nghệ tươi nguyên chất giúp chăm sóc làn da mụn, thâm và dưỡng da mịn màng.',
    benefits: '- Hỗ trợ làm mờ các vết thâm trên da.\n- Làm dịu và chăm sóc vùng da sau mụn.\n- Dưỡng ẩm nhẹ nhàng, giúp da mềm mại và đều màu.',
    features: '- Hũ 7g nhỏ gọn, tiện lợi chấm lên từng vùng da cần chăm sóc.\n- Hương nghệ dịu nhẹ truyền thống.',
    ingredients: 'Chiết xuất tinh chất củ nghệ tươi (Curcuma Longa Root Extract) và nền kem dưỡng theo công bố chính thức của Thorakao.',
    usage_instructions: 'Rửa mặt sạch, lau khô và thoa một lớp kem nghệ mỏng lên vùng da cần chăm sóc hoặc chấm lên các vết thâm. Để khoảng 2–3 giờ hoặc qua đêm rồi rửa sạch bằng sữa rửa mặt.',
    caution_notes: 'Chỉ dùng ngoài da. Bảo quản nơi thoáng mát, tránh ánh nắng trực tiếp.',
    price_vnd: 47000,
    compare_at_price_vnd: null,
    stock_quantity: 80,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-nghe-7g.jpg', alt_text: 'Kem Nghệ Thorakao 7g chính hãng', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    category_id: '11111111-1111-4111-8111-111111111104',
    name: 'Sữa Rửa Mặt Hạt Nghệ Ngừa Mụn Thorakao 100g',
    slug: 'sua-rua-mat-hat-nghe-ngua-mun-100g',
    sku: 'THO-CLEAN-001',
    short_description: 'Sữa rửa mặt chiết xuất nghệ tươi kết hợp hạt nghệ nhỏ mịn giúp làm sạch bụi bẩn, bã nhờn và hỗ trợ ngăn ngừa mụn.',
    description: 'Sữa Rửa Mặt Hạt Nghệ Ngừa Mụn Thorakao 100g với công thức từ tinh chất nghệ thiên nhiên và các hạt nghệ li ti giúp lấy đi bụi bẩn, bã nhờn sâu trong lỗ chân lông mà không làm khô da.',
    benefits: '- Làm sạch sâu bụi bẩn và bã nhờn trên da mặt.\n- Hỗ trợ ngăn ngừa mụn và làm mờ vết thâm.\n- Giữ ẩm dịu nhẹ, giúp da tươi sáng tự nhiên sau khi rửa.',
    features: '- Chứa các hạt nghệ nhỏ mịn giúp massage nhẹ nhàng khi rửa mặt.\n- Tuýp 100g sử dụng tiết kiệm.',
    ingredients: 'Chiết xuất củ nghệ tươi (Turmeric Extract) và hệ làm sạch dịu nhẹ theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt da mặt, lấy một lượng sữa rửa mặt vừa đủ ra lòng bàn tay, tạo bọt và massage nhẹ nhàng khắp mặt trong 1–2 phút, sau đó rửa sạch lại với nước.',
    caution_notes: 'Tránh để sản phẩm tiếp xúc trực tiếp vào mắt. Nếu dính vào mắt, rửa kỹ bằng nước sạch.',
    price_vnd: 79000,
    compare_at_price_vnd: null,
    stock_quantity: 50,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111104', name: 'Sữa rửa mặt & Làm sạch', slug: 'lam-sach-rua-mat' },
    product_images: [
      { image_url: 'assets/images/products/srm-hat-nghe-ngua-mun-100g.jpg', alt_text: 'Sữa Rửa Mặt Hạt Nghệ Ngừa Mụn Thorakao 100g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    category_id: '11111111-1111-4111-8111-111111111103',
    name: 'Dầu Gội Xả 2in1 Hoa Bưởi Thorakao 400ml',
    slug: 'dau-goi-xa-2in1-hoa-buoi-400ml',
    sku: 'THO-HAIR-001',
    short_description: 'Dầu gội kết hợp xả chiết xuất từ tinh dầu hoa và vỏ bưởi thiên nhiên giúp làm sạch tóc, dưỡng tóc suôn mượt và hỗ trợ giảm gãy rụng.',
    description: 'Dầu Gội Xả 2in1 Hoa Bưởi Thorakao 400ml được chiết xuất từ tinh dầu hoa và vỏ bưởi tươi, mang lại giải pháp làm sạch da đầu dịu nhẹ đồng thời cung cấp dưỡng chất cho mái tóc chắc khỏe, mềm mượt.',
    benefits: '- Làm sạch tóc và da đầu, mang lại cảm giác sảng khoái.\n- Hỗ trợ nuôi dưỡng chân tóc, giảm tình trạng tóc khô xơ và gãy rụng.\n- Tích hợp 2 trong 1 (gội và xả) tiện lợi.',
    features: '- Hương hoa bưởi thiên nhiên thanh mát, thư giãn.\n- Chai 400ml thiết kế vòi/nắp tiện dụng.',
    ingredients: 'Tinh dầu vỏ bưởi và hoa bưởi (Citrus Grandis Peel Oil) cùng các dưỡng chất chăm sóc tóc theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt tóc, lấy một lượng dầu gội vừa đủ thoa lên tóc và massage nhẹ nhàng da đầu, sau đó xả sạch lại với nước. Không cần dùng thêm dầu xả.',
    caution_notes: 'Tránh tiếp xúc với mắt. Bảo quản nơi khô mát.',
    price_vnd: 104000,
    compare_at_price_vnd: null,
    stock_quantity: 40,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111103', name: 'Chăm sóc tóc', slug: 'cham-soc-toc' },
    product_images: [
      { image_url: 'assets/images/products/dau-goi-hoa-buoi-400ml.png', alt_text: 'Dầu Gội Xả 2in1 Hoa Bưởi Thorakao 400ml', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    category_id: '11111111-1111-4111-8111-111111111103',
    name: 'Lotion Dưỡng Tóc Tinh Dầu Bưởi Thorakao 150ml',
    slug: 'lotion-duong-toc-tinh-dau-buoi-150ml',
    sku: 'THO-HAIR-002',
    short_description: 'Lotion xịt dưỡng tóc chiết xuất tinh dầu vỏ bưởi cô đặc giúp nuôi dưỡng da đầu, hỗ trợ giảm rụng tóc và chăm sóc mái tóc dày mượt.',
    description: 'Lotion Dưỡng Tóc Tinh Dầu Bưởi Thorakao 150ml là dòng sản phẩm chăm sóc tóc chuyên sâu từ tinh dầu bưởi truyền thống, được nhiều thế hệ người tiêu dùng Việt tin dùng để nuôi dưỡng mái tóc khỏe đẹp từ gốc.',
    benefits: '- Cung cấp dưỡng chất trực tiếp cho da đầu và nang tóc.\n- Hỗ trợ giảm gãy rụng tóc và giúp tóc trông dày, bồng bềnh hơn.\n- Mang lại hương bưởi tự nhiên dễ chịu.',
    features: '- Thiết kế chai xịt 150ml tiện lợi, thẩm thấu nhanh, không gây bết dính.\n- Kết hợp hiệu quả cùng Dầu gội Hoa Bưởi Thorakao.',
    ingredients: 'Tinh dầu vỏ bưởi thiên nhiên và các hoạt chất dưỡng tóc theo công bố của Thorakao.',
    usage_instructions: 'Lắc đều chai trước khi dùng. Xịt trực tiếp lotion lên da đầu và chân tóc (khi tóc khô hoặc sau khi gội sạch và lau ẩm), dùng các đầu ngón tay massage nhẹ nhàng để dưỡng chất thẩm thấu. Không cần xả lại với nước.',
    caution_notes: 'Chỉ dùng ngoài da đầu. Tránh xịt vào mắt.',
    price_vnd: 343000,
    compare_at_price_vnd: null,
    stock_quantity: 25,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111103', name: 'Chăm sóc tóc', slug: 'cham-soc-toc' },
    product_images: [
      { image_url: 'assets/images/products/lotion-duong-toc-buoi-150ml.png', alt_text: 'Lotion Dưỡng Tóc Tinh Dầu Bưởi Thorakao 150ml', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Nghệ Đa Sinh Tố Leyna Thorakao 25g',
    slug: 'kem-nghe-leyna-thorakao-25g',
    sku: 'THO-FACE-002',
    short_description: 'Kem nghệ đa sinh tố Leyna kết hợp chiết xuất nghệ và vitamin giúp dưỡng ẩm, làm sáng da và hỗ trợ làm mờ vết thâm.',
    description: 'Kem Nghệ Đa Sinh Tố Leyna Thorakao 25g là sự kết hợp giữa tinh chất nghệ truyền thống cùng các sinh tố dưỡng da, có màu kem sáng nhẹ dễ sử dụng hàng ngày để chăm sóc làn da mềm mịn, tươi tắn.',
    benefits: '- Dưỡng ẩm và làm mềm da mặt mỗi ngày.\n- Hỗ trợ làm mờ vết thâm và giúp da đều màu, tươi sáng.\n- Chất kem mỏng mịn, hạn chế để lại màu vàng đậm trên da.',
    features: '- Hũ 25g dùng được lâu dài.\n- Phù hợp sử dụng làm kem dưỡng da ban đêm.',
    ingredients: 'Chiết xuất nghệ và phức hợp đa sinh tố dưỡng da theo công bố của Thorakao.',
    usage_instructions: 'Rửa mặt sạch, thoa một lớp mỏng Kem Nghệ Leyna đều khắp mặt hoặc vùng da cần dưỡng vào buổi tối trước khi đi ngủ.',
    caution_notes: 'Bảo quản nơi khô mát, đậy nắp kín sau khi sử dụng.',
    price_vnd: 55000,
    compare_at_price_vnd: null,
    stock_quantity: 35,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-nghe-leyna-25g.jpg', alt_text: 'Kem Nghệ Đa Sinh Tố Leyna Thorakao 25g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    category_id: '11111111-1111-4111-8111-111111111104',
    name: 'Sữa Rửa Mặt Hạt Nghệ Sáng Da Thorakao 100g',
    slug: 'sua-rua-mat-hat-nghe-sang-da-100g',
    sku: 'THO-CLEAN-002',
    short_description: 'Sữa rửa mặt hạt nghệ sáng da giúp làm sạch tế bào chết nhẹ nhàng, loại bỏ bụi bẩn và nuôi dưỡng làn da rạng rỡ.',
    description: 'Sữa Rửa Mặt Hạt Nghệ Sáng Da Thorakao 100g giúp làm sạch da mặt hàng ngày với chiết xuất từ củ nghệ tươi và sữa dưỡng ẩm, đem lại làn da sạch thoáng, sáng mịn.',
    benefits: '- Làm sạch bụi bẩn và tế bào chết bề mặt da.\n- Hỗ trợ dưỡng sáng da và duy trì độ ẩm tự nhiên.\n- Phù hợp sử dụng hàng ngày.',
    features: '- Hạt nghệ mịn nhẹ nhàng làm sạch mà không gây rát da.\n- Hương thơm dịu nhẹ.',
    ingredients: 'Chiết xuất củ nghệ tươi và các thành phần dưỡng ẩm làm sạch theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt mặt, lấy lượng kem vừa đủ tạo bọt với nước, massage đều lên mặt rồi rửa sạch lại bằng nước.',
    caution_notes: 'Sản phẩm hiện đang tạm hết hàng trong kho để minh họa trạng thái kiểm soát tồn kho.',
    price_vnd: 84000,
    compare_at_price_vnd: null,
    stock_quantity: 0,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111104', name: 'Sữa rửa mặt & Làm sạch', slug: 'lam-sach-rua-mat' },
    product_images: [
      { image_url: 'assets/images/products/srm-hat-nghe-sang-da-100g.jpg', alt_text: 'Sữa Rửa Mặt Hạt Nghệ Sáng Da Thorakao 100g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222209',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Sâm Thorakao 7g',
    slug: 'kem-sam-thorakao-7g',
    sku: 'THO-FACE-003',
    short_description: 'Kem dưỡng da chiết xuất từ nhân sâm giúp nuôi dưỡng làn da mịn màng, tươi trẻ và giữ ẩm hiệu quả.',
    description: 'Kem Sâm Thorakao 7g ứng dụng chiết xuất nhân sâm thiên nhiên giúp cung cấp độ ẩm, dưỡng da sáng mịn và hỗ trợ chăm sóc làn da khô, thiếu sức sống.',
    benefits: '- Dưỡng ẩm và làm mềm mịn da mặt.\n- Hỗ trợ dưỡng sáng da tự nhiên.\n- Có thể dùng làm lớp lót dưỡng nhẹ.',
    features: '- Hũ 7g truyền thống, tiện lợi mang theo.',
    ingredients: 'Chiết xuất nhân sâm (Panax Ginseng Root Extract) và nền kem dưỡng theo công bố của Thorakao.',
    usage_instructions: 'Rửa mặt sạch, thoa một lượng kem mỏng đều lên da mặt vào buổi sáng hoặc tối.',
    caution_notes: 'Bảo quản nơi khô thoáng, tránh ánh nắng trực tiếp.',
    price_vnd: 45000,
    compare_at_price_vnd: null,
    stock_quantity: 55,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-sam-7g.png', alt_text: 'Kem Sâm Thorakao 7g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222210',
    category_id: '11111111-1111-4111-8111-111111111102',
    name: 'Kem Dưỡng Da White Sữa Dê & Ngọc Trai Thorakao 30g',
    slug: 'kem-duong-da-sua-de-ngoc-trai-30g',
    sku: 'THO-FACE-004',
    short_description: 'Kem dưỡng da cao cấp kết hợp chiết xuất Sữa dê và Bột ngọc trai giúp dưỡng ẩm chuyên sâu và làm sáng mịn làn da.',
    description: 'Kem Dưỡng Da White Sữa Dê & Ngọc Trai Thorakao 30g cung cấp nguồn dưỡng chất dồi dào từ sữa dê và ngọc trai tự nhiên, giúp làn da mềm mại, ẩm mượt và rạng rỡ.',
    benefits: '- Cung cấp độ ẩm sâu, cải thiện làn da khô ráp.\n- Hỗ trợ dưỡng trắng sáng và làm đều màu da.\n- Nuôi dưỡng làn da mềm mịn, căng bóng.',
    features: '- Hũ 30g sang trọng, chất kem mềm mịn thẩm thấu nhanh.',
    ingredients: 'Chiết xuất Sữa dê (Goat Milk Extract), Bột ngọc trai (Pearl Powder) theo công bố của Thorakao.',
    usage_instructions: 'Thoa đều một lớp kem mỏng lên vùng da mặt và cổ đã được làm sạch vào mỗi buổi tối (hoặc sáng).',
    caution_notes: 'Đậy kín nắp sau khi dùng. Bảo quản nơi thoáng mát.',
    price_vnd: 326000,
    compare_at_price_vnd: null,
    stock_quantity: 22,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111102', name: 'Chăm sóc da mặt', slug: 'cham-soc-da-mat' },
    product_images: [
      { image_url: 'assets/images/products/kem-sua-de-ngoc-trai-30g.jpg', alt_text: 'Kem Dưỡng Da White Sữa Dê & Ngọc Trai Thorakao 30g', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222211',
    category_id: '11111111-1111-4111-8111-111111111103',
    name: 'Dầu Gội Xả 2in1 Bồ Kết Thorakao 400ml',
    slug: 'dau-goi-xa-2in1-bo-ket-400ml',
    sku: 'THO-HAIR-003',
    short_description: 'Dầu gội chiết xuất trái bồ kết truyền thống giúp mái tóc đen mượt, sạch gàu và chắc khỏe tự nhiên.',
    description: 'Dầu Gội Xả 2in1 Bồ Kết Thorakao 400ml kế thừa bí quyết gội đầu bằng trái bồ kết của phụ nữ Việt Nam, kết hợp công nghệ hiện đại giúp làm sạch da đầu và dưỡng tóc bóng mượt.',
    benefits: '- Làm sạch tóc và gàu, giúp da đầu thông thoáng.\n- Nuôi dưỡng mái tóc đen bóng, mềm mượt.\n- Tích hợp dưỡng xả 2 trong 1 tiện lợi.',
    features: '- Chiết xuất bồ kết thiên nhiên lành tính.\n- Dung tích 400ml.',
    ingredients: 'Chiết xuất trái bồ kết (Gleditsia Australis Fruit Extract) và hệ dưỡng tóc theo công bố của Thorakao.',
    usage_instructions: 'Làm ướt tóc, thoa dầu gội và massage nhẹ nhàng, sau đó xả sạch với nước.',
    caution_notes: 'Tránh để dầu gội dính vào mắt.',
    price_vnd: 104000,
    compare_at_price_vnd: null,
    stock_quantity: 38,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111103', name: 'Chăm sóc tóc', slug: 'cham-soc-toc' },
    product_images: [
      { image_url: 'assets/images/products/dau-goi-bo-ket-400ml.png', alt_text: 'Dầu Gội Xả 2in1 Bồ Kết Thorakao 400ml', sort_order: 1, is_primary: true }
    ]
  },
  {
    id: '22222222-2222-4222-8222-222222222212',
    category_id: '11111111-1111-4111-8111-111111111101',
    name: 'Kem Thoa Tay Thorakao 80g',
    slug: 'kem-thoa-tay-thorakao-80g',
    sku: 'THO-BODY-003',
    short_description: 'Kem dưỡng da tay giúp cung cấp độ ẩm, làm mềm vùng da bàn tay và ngón tay khô ráp do làm việc hoặc thời tiết.',
    description: 'Kem Thoa Tay Thorakao 80g với công thức giàu dưỡng chất giữ ẩm giúp chăm sóc đôi bàn tay luôn mềm mại, mịn màng và không bị khô nứt.',
    benefits: '- Dưỡng ẩm tức thì cho vùng da bàn tay.\n- Làm mềm lớp biểu bì quanh móng và vùng da khô ráp.\n- Thẩm thấu nhanh, không gây nhờn rít.',
    features: '- Tuýp 80g tiện lợi đặt tại bàn làm việc hoặc mang theo túi xách.',
    ingredients: 'Các hoạt chất dưỡng ẩm và làm mềm da theo công bố của Thorakao.',
    usage_instructions: 'Rửa sạch và lau khô tay, lấy một lượng kem vừa đủ thoa đều lên hai bàn tay và các ngón tay. Có thể dùng nhiều lần trong ngày.',
    caution_notes: 'Chỉ dùng ngoài da.',
    price_vnd: 62000,
    compare_at_price_vnd: null,
    stock_quantity: 42,
    is_active: true,
    is_featured: true,
    is_demo: false,
    categories: { id: '11111111-1111-4111-8111-111111111101', name: 'Chăm sóc cơ thể', slug: 'cham-soc-co-the' },
    product_images: [
      { image_url: 'assets/images/products/kem-thoa-tay-80g.png', alt_text: 'Kem Thoa Tay Thorakao 80g', sort_order: 1, is_primary: true }
    ]
  }
];

  // --- MODULE: js\services\product-service.js ---
/**
 * Module Dịch vụ Sản phẩm, Danh mục, Banner & Phí ship (js/services/product-service.js)
 * Đọc dữ liệu trực tiếp từ Supabase Database, kèm lớp dự phòng thông minh từ dữ liệu sản phẩm thật Thorakao.
 */

let cachedShippingSettings = null;

function normalizeProduct(row) {
  const images = Array.isArray(row.product_images)
    ? [...row.product_images].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    : [];
  const primaryImage =
    images.find((img) => img.is_primary) ||
    images[0] || {
      image_url: 'assets/images/products/kem-nghe-7g.jpg',
      alt_text: row.name
    };

  return {
    ...row,
    price_vnd: Number(row.price_vnd || 0),
    compare_at_price_vnd:
      row.compare_at_price_vnd !== null && row.compare_at_price_vnd !== undefined
        ? Number(row.compare_at_price_vnd)
        : null,
    stock_quantity: Number(row.stock_quantity || 0),
    images,
    primary_image_url: primaryImage.image_url,
    primary_image_alt: primaryImage.alt_text || row.name,
    category_name: row.categories?.name || 'Mỹ phẩm Thorakao',
    category_slug: row.categories?.slug || ''
  };
}

function queryFallbackProducts({
  categorySlug = '',
  search = '',
  sort = 'default',
  featuredOnly = false,
  page = 1,
  pageSize = 8
} = {}) {
  let list = FALLBACK_PRODUCTS.map(normalizeProduct);

  if (categorySlug) {
    list = list.filter((p) => p.category_slug === categorySlug);
  }
  if (featuredOnly) {
    list = list.filter((p) => p.is_featured);
  }
  const cleanSearch = String(search || '').trim().toLowerCase();
  if (cleanSearch) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(cleanSearch) ||
        (p.short_description || '').toLowerCase().includes(cleanSearch)
    );
  }

  if (sort === 'price_asc') {
    list.sort((a, b) => a.price_vnd - b.price_vnd);
  } else if (sort === 'price_desc') {
    list.sort((a, b) => b.price_vnd - a.price_vnd);
  }

  const totalCount = list.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const from = (page - 1) * pageSize;
  const products = list.slice(from, from + pageSize);

  return { products, totalCount, page, pageSize, totalPages };
}

async function getShippingSettings() {
  if (cachedShippingSettings) return cachedShippingSettings;
  if (!supabase) return FALLBACK_SHIPPING_SETTINGS;

  try {
    const { data, error } = await supabase
      .from('shipping_settings')
      .select('free_shipping_threshold_vnd, standard_shipping_fee_vnd')
      .eq('id', 1)
      .single();

    if (error || !data) return FALLBACK_SHIPPING_SETTINGS;

    cachedShippingSettings = {
      free_shipping_threshold_vnd: Number(data.free_shipping_threshold_vnd ?? 200000),
      standard_shipping_fee_vnd: Number(data.standard_shipping_fee_vnd ?? 35000)
    };
    return cachedShippingSettings;
  } catch {
    return FALLBACK_SHIPPING_SETTINGS;
  }
}

async function getCategories() {
  if (!supabase) return FALLBACK_CATEGORIES;

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, description, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_CATEGORIES;
    }
    return data;
  } catch {
    return FALLBACK_CATEGORIES;
  }
}

async function getBanners() {
  if (!supabase) return FALLBACK_BANNERS;

  try {
    const { data, error } = await supabase
      .from('banners')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_BANNERS;
    }
    return data;
  } catch {
    return FALLBACK_BANNERS;
  }
}

async function getProducts({
  categorySlug = '',
  search = '',
  sort = 'default',
  featuredOnly = false,
  page = 1,
  pageSize = 8
} = {}) {
  if (!supabase) {
    return queryFallbackProducts({ categorySlug, search, sort, featuredOnly, page, pageSize });
  }

  try {
    let categoryIdFilter = null;
    if (categorySlug) {
      const { data: catData } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .eq('is_active', true)
        .maybeSingle();

      if (!catData) {
        return { products: [], totalCount: 0, page, pageSize, totalPages: 0 };
      }
      categoryIdFilter = catData.id;
    }

    let query = supabase
      .from('products')
      .select(
        '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)',
        { count: 'exact' }
      )
      .eq('is_active', true);

    if (categoryIdFilter) {
      query = query.eq('category_id', categoryIdFilter);
    }

    if (featuredOnly) {
      query = query.eq('is_featured', true);
    }

    const cleanSearch = String(search || '').trim();
    if (cleanSearch) {
      query = query.ilike('name', `%${cleanSearch}%`);
    }

    if (sort === 'price_asc') {
      query = query.order('price_vnd', { ascending: true });
    } else if (sort === 'price_desc') {
      query = query.order('price_vnd', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: true });
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error || !data) {
      return queryFallbackProducts({ categorySlug, search, sort, featuredOnly, page, pageSize });
    }

    const products = data.map(normalizeProduct);
    const totalCount = Number(count || products.length);
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    return {
      products,
      totalCount,
      page,
      pageSize,
      totalPages
    };
  } catch {
    return queryFallbackProducts({ categorySlug, search, sort, featuredOnly, page, pageSize });
  }
}

async function getProductByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null;
  const clean = String(idOrSlug).trim();

  if (supabase) {
    try {
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean);

      let query = supabase
        .from('products')
        .select(
          '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)'
        )
        .eq('is_active', true);

      query = isUuid ? query.eq('id', clean) : query.eq('slug', clean);

      const { data, error } = await query.maybeSingle();
      if (!error && data) {
        return normalizeProduct(data);
      }
    } catch {
      // Fallback below
    }
  }

  const found = FALLBACK_PRODUCTS.find((p) => p.id === clean || p.slug === clean);
  return found ? normalizeProduct(found) : null;
}

async function getProductsByIds(productIds = []) {
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return [];
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(
          '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)'
        )
        .in('id', productIds)
        .eq('is_active', true);

      if (!error && data && data.length > 0) {
        return data.map(normalizeProduct);
      }
    } catch {
      // Fallback below
    }
  }

  const idSet = new Set(productIds);
  return FALLBACK_PRODUCTS.filter((p) => idSet.has(p.id)).map(normalizeProduct);
}

async function getSuggestedProducts({ excludeIds = [], limit = 4 } = {}) {
  const excludeSet = new Set(excludeIds);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(
          '*, categories(id, name, slug), product_images(id, image_url, alt_text, sort_order, is_primary)'
        )
        .eq('is_active', true)
        .gt('stock_quantity', 0)
        .limit(limit + excludeIds.length);

      if (!error && data && data.length > 0) {
        return data
          .filter((item) => !excludeSet.has(item.id))
          .slice(0, limit)
          .map(normalizeProduct);
      }
    } catch {
      // Fallback below
    }
  }

  return FALLBACK_PRODUCTS.filter((p) => p.stock_quantity > 0 && !excludeSet.has(p.id))
    .slice(0, limit)
    .map(normalizeProduct);
}

  // --- MODULE: js\services\cart-service.js ---
/**
 * Module Dịch vụ Giỏ hàng (js/services/cart-service.js)
 * - Chỉ lưu { productId, quantity } trong localStorage (TUYỆT ĐỐI không lưu thông tin thẻ/thanh toán nhạy cảm).
 * - Không dùng giá từ localStorage làm giá đặt hàng: luôn đồng bộ giá & tồn kho thực từ Supabase.
 */

const CART_STORAGE_KEY = 'thorakao_cart_v1';

/**
 * Đọc mảng [{ productId, quantity }] từ localStorage
 */
function getCartRawItems() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.productId === 'string' &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) > 0
      )
      .map((item) => ({
        productId: item.productId,
        quantity: Number(item.quantity)
      }));
  } catch {
    return [];
  }
}

/**
 * Lưu mảng [{ productId, quantity }] và phát sự kiện cập nhật UI
 */
function saveCartRawItems(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn('Không thể ghi giỏ hàng vào localStorage:', err);
  }
  window.dispatchEvent(
    new CustomEvent('thorakao:cart-updated', {
      detail: { totalQuantity: getCartTotalQuantity() }
    })
  );
}

/**
 * Tổng số lượng đơn vị sản phẩm trong giỏ (hiển thị trên CartBadge)
 */
function getCartTotalQuantity() {
  return getCartRawItems().reduce((sum, item) => sum + item.quantity, 0);
}

/**
 * Thêm sản phẩm vào giỏ hàng, kiểm tra giới hạn tồn kho
 */
function addToCart(productId, quantityToAdd = 1, maxStock = 99) {
  const cleanId = String(productId || '').trim();
  const addQty = Math.max(1, Math.floor(Number(quantityToAdd) || 1));
  if (!cleanId) {
    throw new Error('Mã sản phẩm không hợp lệ.');
  }
  if (maxStock <= 0) {
    throw new Error('Sản phẩm này hiện đã hết hàng.');
  }

  const items = getCartRawItems();
  const existingIndex = items.findIndex((it) => it.productId === cleanId);

  if (existingIndex >= 0) {
    const nextQty = items[existingIndex].quantity + addQty;
    if (nextQty > maxStock) {
      items[existingIndex].quantity = maxStock;
      saveCartRawItems(items);
      return {
        capped: true,
        quantity: maxStock,
        message: `Số lượng tối đa theo tồn kho hiện tại là ${maxStock}.`
      };
    }
    items[existingIndex].quantity = nextQty;
  } else {
    const initialQty = Math.min(addQty, maxStock);
    items.push({ productId: cleanId, quantity: initialQty });
  }

  saveCartRawItems(items);
  return { capped: false };
}

/**
 * Cập nhật số lượng cho 1 sản phẩm trong giỏ
 */
function updateCartItemQuantity(productId, newQuantity, maxStock = 99) {
  const cleanId = String(productId || '').trim();
  const qty = Math.floor(Number(newQuantity) || 0);

  if (qty <= 0) {
    removeCartItem(cleanId);
    return { removed: true };
  }

  const cappedQty = maxStock > 0 ? Math.min(qty, maxStock) : qty;
  const items = getCartRawItems().map((it) =>
    it.productId === cleanId ? { ...it, quantity: cappedQty } : it
  );
  saveCartRawItems(items);

  return {
    removed: false,
    capped: qty > maxStock,
    quantity: cappedQty
  };
}

/**
 * Xóa 1 sản phẩm khỏi giỏ
 */
function removeCartItem(productId) {
  const cleanId = String(productId || '').trim();
  const filtered = getCartRawItems().filter((it) => it.productId !== cleanId);
  saveCartRawItems(filtered);
}

/**
 * Xóa toàn bộ giỏ hàng
 */
function clearCart() {
  saveCartRawItems([]);
}

/**
 * Đồng bộ giỏ hàng với dữ liệu giá, tồn kho và cấu hình phí vận chuyển mới nhất từ Supabase
 */
async function getHydratedCart() {
  const rawItems = getCartRawItems();
  const shippingSettings = await getShippingSettings();
  const freeThreshold = Number(shippingSettings.free_shipping_threshold_vnd ?? 200000);
  const standardFee = Number(shippingSettings.standard_shipping_fee_vnd ?? 35000);

  if (rawItems.length === 0) {
    return {
      items: [],
      subtotalVnd: 0,
      shippingFeeVnd: 0,
      totalVnd: 0,
      freeShippingThresholdVnd: freeThreshold,
      standardShippingFeeVnd: standardFee,
      amountToFreeShippingVnd: freeThreshold,
      isFreeShipping: false
    };
  }

  const productIds = rawItems.map((it) => it.productId);
  const dbProducts = await getProductsByIds(productIds);
  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  const hydratedItems = [];
  let subtotalVnd = 0;

  for (const raw of rawItems) {
    const product = productMap.get(raw.productId);
    if (!product) continue;

    const isOutOfStock = product.stock_quantity <= 0;
    const validQuantity = isOutOfStock
      ? 0
      : Math.min(raw.quantity, product.stock_quantity);
    const lineTotalVnd = validQuantity * product.price_vnd;

    if (!isOutOfStock) {
      subtotalVnd += lineTotalVnd;
    }

    hydratedItems.push({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      unitPriceVnd: product.price_vnd,
      stockQuantity: product.stock_quantity,
      quantity: isOutOfStock ? raw.quantity : validQuantity,
      lineTotalVnd,
      imageUrl: product.primary_image_url,
      imageAlt: product.primary_image_alt,
      isOutOfStock,
      isDemo: Boolean(product.is_demo)
    });
  }

  const isFreeShipping = subtotalVnd >= freeThreshold;
  const shippingFeeVnd = subtotalVnd === 0 ? 0 : isFreeShipping ? 0 : standardFee;
  const totalVnd = subtotalVnd + shippingFeeVnd;
  const amountToFreeShippingVnd = Math.max(0, freeThreshold - subtotalVnd);

  return {
    items: hydratedItems,
    subtotalVnd,
    shippingFeeVnd,
    totalVnd,
    freeShippingThresholdVnd: freeThreshold,
    standardShippingFeeVnd: standardFee,
    amountToFreeShippingVnd,
    isFreeShipping
  };
}

  // --- MODULE: js\services\auth-service.js ---
/**
 * Module Dịch vụ Xác thực & Phân quyền Quản trị (js/services/auth-service.js)
 * Thực hiện theo đặc tả ADMIN_DASHBOARD.md (Mục 2, 9, 10):
 * - Khu vực Admin bắt buộc xác thực qua Supabase Auth và kiểm tra phân quyền trong bảng `public.user_roles`.
 * - Chỉ tài khoản có role `admin` hoặc `staff` mới được truy cập dữ liệu và trang quản trị.
 * - Lưu phiên xác thực vào cả localStorage và sessionStorage thông qua first-party storage để hoạt động ổn định
 *   100% khi deploy trên GitHub Pages (kể cả khi trình duyệt bật Tracking Prevention).
 */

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
async function getUserAdminRole(userId, accessToken = null, userObj = null) {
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
async function getCurrentUserAndToken() {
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

async function getCurrentUser() {
  const { user } = await getCurrentUserAndToken();
  return user;
}

/**
 * Kiểm tra phiên đăng nhập Quản trị viên (Admin / Staff) hợp lệ
 */
async function getCurrentAdminSession() {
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
async function loginAdmin({ email, password }) {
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

const loginUser = loginAdmin;

async function registerUser() {
  throw new Error(
    'Hệ thống không cho phép tự đăng ký tài khoản Quản trị. Quyền Admin hoặc Staff được cấp thủ công bởi chủ hệ thống qua Supabase SQL Editor.'
  );
}

async function logoutUser() {
  clearCachedAdminRole();
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

async function sendPasswordResetEmail(email) {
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

async function getUserProfile(userId) {
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, default_address, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) return null;
  return data;
}

async function updateUserProfile(userId, { fullName, phone, defaultAddress }) {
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

  // --- MODULE: js\services\order-service.js ---
/**
 * Module Dịch vụ Đơn hàng & Thanh toán (js/services/order-service.js)
 * - Tạo đơn hàng qua Supabase Edge Function `create-order` (tính lại giá, tồn kho, phí ship ở server).
 * - Lưu token tra cứu đơn vừa tạo vào sessionStorage để trang order-success.html hiển thị trạng thái thật.
 */

const LAST_ORDER_SESSION_KEY = 'thorakao_last_order_ref';

/**
 * Gửi yêu cầu đặt hàng lên Edge Function `create-order`
 */
async function submitOrder({
  customerName,
  customerPhone,
  customerEmail,
  shippingAddress,
  customerNote,
  paymentMethod,
  items
}) {
  const payload = {
    action: 'create',
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_email: customerEmail,
    shipping_address: shippingAddress,
    customer_note: customerNote,
    payment_method: paymentMethod,
    items: items.map((it) => ({
      product_id: it.productId,
      quantity: it.quantity
    }))
  };

  const response = await invokeEdgeFunction('create-order', payload);

  if (response?.order?.order_code && response?.order?.lookup_token) {
    try {
      sessionStorage.setItem(
        LAST_ORDER_SESSION_KEY,
        JSON.stringify({
          orderCode: response.order.order_code,
          lookupToken: response.order.lookup_token,
          emailStatus: response.email_status || null
        })
      );
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage
    }
  }

  return response;
}

/**
 * Lấy thông tin đơn hàng đã xác thực từ server cho trang order-success.html
 */
async function fetchVerifiedOrder({ orderCode, lookupToken }) {
  let tokenToUse = lookupToken;
  let savedEmailStatus = null;

  if (!tokenToUse) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_ORDER_SESSION_KEY) || 'null');
      if (saved && saved.orderCode === orderCode) {
        tokenToUse = saved.lookupToken;
        savedEmailStatus = saved.emailStatus;
      }
    } catch {
      // ignore
    }
  }

  if (!orderCode || !tokenToUse) {
    throw new Error('Không tìm thấy mã xác thực tra cứu đơn hàng.');
  }

  const data = await invokeEdgeFunction('create-order', {
    action: 'get-order',
    order_code: orderCode,
    lookup_token: tokenToUse
  });

  return {
    order: data.order,
    emailStatus: savedEmailStatus
  };
}

/**
 * Lấy danh sách đơn hàng của tài khoản đang đăng nhập (RLS: auth.uid() = user_id)
 */
async function getAuthenticatedUserOrders() {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_code, lookup_token, customer_name, customer_phone, shipping_address, subtotal_vnd, shipping_fee_vnd, total_vnd, payment_method, order_status, payment_status, created_at, order_items(product_name, quantity, unit_price_vnd, line_total_vnd)'
    )
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data;
}

  // --- MODULE: js\admin\mock-data.js ---
/**
 * Bộ Số Liệu Giả Định Cho Admin Dashboard (js/admin/mock-data.js)
 * Thực hiện đúng 100% theo Mục 11 & Mục 12 của ADMIN_DASHBOARD.md:
 * - Đây là dữ liệu demo giả định để dựng giao diện và kiểm thử, không phải số liệu thật của Thorakao.
 * - Tuyệt đối không ghi dữ liệu demo này vào Supabase production.
 */

const ADMIN_DEMO_KPIS = {
  referenceDate: '28/11/2026',
  timezone: 'Asia/Ho_Chi_Minh',
  today: {
    netRevenueVnd: 12480000,
    paidOrdersCount: 32,
    unitsSoldCount: 67,
    aovVnd: 390000,
    compareRevenuePct: '+8.2% so với trung bình 7 ngày',
    compareOrdersPct: '+6.7% so với hôm qua'
  },
  last7Days: {
    netRevenueVnd: 77130000,
    paidOrdersCount: 198,
    unitsSoldCount: 427,
    aovVnd: Math.round(77130000 / 198),
    compareRevenuePct: '+11.4% so với 7 ngày liền trước',
    compareOrdersPct: '+9.3% so với 7 ngày liền trước'
  },
  thisMonth: {
    label: 'Tháng 11/2026 (lũy kế đến 28/11)',
    netRevenueVnd: 286450000,
    paidOrdersCount: 742,
    unitsSoldCount: 1586,
    aovVnd: Math.round(286450000 / 742),
    compareRevenuePct: '+4.16% so với tháng 10/2026 (275.000.000 ₫)',
    compareOrdersPct: '+15.94% so với tháng 10/2026 (640 đơn)'
  },
  lastMonth: {
    label: 'Tháng 10/2026',
    netRevenueVnd: 275000000,
    paidOrdersCount: 640,
    unitsSoldCount: 1420,
    aovVnd: Math.round(275000000 / 640),
    compareRevenuePct: '+9.13% so với tháng 09/2026 (252.000.000 ₫)',
    compareOrdersPct: '+10.34% so với tháng 09/2026 (580 đơn)'
  },
  thisYear: {
    label: 'Năm 2026 YTD (01/01–28/11/2026)',
    netRevenueVnd: 2373450000,
    paidOrdersCount: 5764,
    unitsSoldCount: 12646,
    aovVnd: Math.round(2373450000 / 5764),
    compareRevenuePct: 'YTD lũy kế đến 28/11/2026 (2025 cả năm: 2.080.000.000 ₫)',
    compareOrdersPct: 'Lũy kế 11 tháng đầu năm 2026'
  },
  inventorySummary: {
    totalSkus: 10,
    totalUnitsInStock: 528,
    lowStockSkusCount: 3,
    outOfStockSkusCount: 1,
    totalCostValueVnd: 23217000,
    totalRetailValueVnd: 48996000
  }
};

// Mục 11.2: Dữ liệu bán hàng theo ngày — 7 ngày mẫu (22/11/2026 - 28/11/2026)
const ADMIN_DEMO_DAILY_7DAYS = [
  { period: '22/11/2026', shortLabel: '22/11', netRevenueVnd: 8950000, shippingFeeVnd: 315000, totalCollectedVnd: 9265000, paidOrders: 23, unitsSold: 51 },
  { period: '23/11/2026', shortLabel: '23/11', netRevenueVnd: 10200000, shippingFeeVnd: 350000, totalCollectedVnd: 10550000, paidOrders: 26, unitsSold: 60 },
  { period: '24/11/2026', shortLabel: '24/11', netRevenueVnd: 9650000, shippingFeeVnd: 280000, totalCollectedVnd: 9930000, paidOrders: 25, unitsSold: 54 },
  { period: '25/11/2026', shortLabel: '25/11', netRevenueVnd: 11400000, shippingFeeVnd: 385000, totalCollectedVnd: 11785000, paidOrders: 29, unitsSold: 63 },
  { period: '26/11/2026', shortLabel: '26/11', netRevenueVnd: 10850000, shippingFeeVnd: 315000, totalCollectedVnd: 11165000, paidOrders: 28, unitsSold: 58 },
  { period: '27/11/2026', shortLabel: '27/11', netRevenueVnd: 13600000, shippingFeeVnd: 420000, totalCollectedVnd: 14020000, paidOrders: 35, unitsSold: 74 },
  { period: '28/11/2026', shortLabel: '28/11', netRevenueVnd: 12480000, shippingFeeVnd: 385000, totalCollectedVnd: 12865000, paidOrders: 32, unitsSold: 67 }
];

// Mục 11.3: Dữ liệu bán hàng theo tháng — năm 2026 (Lũy kế đến 28/11/2026)
const ADMIN_DEMO_MONTHLY_2026 = [
  { period: '01/2026', shortLabel: 'T01', netRevenueVnd: 155000000, shippingFeeVnd: 4550000, totalCollectedVnd: 159550000, paidOrders: 410, unitsSold: 900 },
  { period: '02/2026', shortLabel: 'T02', netRevenueVnd: 142000000, shippingFeeVnd: 4200000, totalCollectedVnd: 146200000, paidOrders: 380, unitsSold: 820 },
  { period: '03/2026', shortLabel: 'T03', netRevenueVnd: 188000000, shippingFeeVnd: 5110000, totalCollectedVnd: 193110000, paidOrders: 462, unitsSold: 990 },
  { period: '04/2026', shortLabel: 'T04', netRevenueVnd: 176000000, shippingFeeVnd: 4900000, totalCollectedVnd: 180900000, paidOrders: 440, unitsSold: 930 },
  { period: '05/2026', shortLabel: 'T05', netRevenueVnd: 205000000, shippingFeeVnd: 5425000, totalCollectedVnd: 210425000, paidOrders: 490, unitsSold: 1060 },
  { period: '06/2026', shortLabel: 'T06', netRevenueVnd: 218000000, shippingFeeVnd: 5775000, totalCollectedVnd: 223775000, paidOrders: 515, unitsSold: 1150 },
  { period: '07/2026', shortLabel: 'T07', netRevenueVnd: 231000000, shippingFeeVnd: 6125000, totalCollectedVnd: 237125000, paidOrders: 540, unitsSold: 1210 },
  { period: '08/2026', shortLabel: 'T08', netRevenueVnd: 245000000, shippingFeeVnd: 6475000, totalCollectedVnd: 251475000, paidOrders: 565, unitsSold: 1270 },
  { period: '09/2026', shortLabel: 'T09', netRevenueVnd: 252000000, shippingFeeVnd: 6650000, totalCollectedVnd: 258650000, paidOrders: 580, unitsSold: 1310 },
  { period: '10/2026', shortLabel: 'T10', netRevenueVnd: 275000000, shippingFeeVnd: 7350000, totalCollectedVnd: 282350000, paidOrders: 640, unitsSold: 1420 },
  { period: '11/2026 (đến 28/11)', shortLabel: 'T11*', netRevenueVnd: 286450000, shippingFeeVnd: 8400000, totalCollectedVnd: 294850000, paidOrders: 742, unitsSold: 1586 }
];

// Mục 11.4: So sánh doanh thu theo năm
const ADMIN_DEMO_YEARLY = [
  { period: '2024 (Cả năm)', shortLabel: '2024', netRevenueVnd: 1650000000, shippingFeeVnd: 48300000, totalCollectedVnd: 1698300000, paidOrders: 4120, unitsSold: 9150, note: 'Cả năm' },
  { period: '2025 (Cả năm)', shortLabel: '2025', netRevenueVnd: 2080000000, shippingFeeVnd: 59500000, totalCollectedVnd: 2139500000, paidOrders: 5180, unitsSold: 11420, note: 'Cả năm' },
  { period: '2026 (YTD 01/01–28/11/2026)', shortLabel: '2026 YTD', netRevenueVnd: 2373450000, shippingFeeVnd: 64960000, totalCollectedVnd: 2438410000, paidOrders: 5764, unitsSold: 12646, note: 'Lũy kế đến 28/11/2026' }
];

// Mục 11.5 & 11.6: Danh sách 10 SKU sản phẩm và tồn kho giả định
const ADMIN_DEMO_PRODUCTS = [
  {
    id: 'demo-sku-01',
    sku: 'THK-DM-001',
    name: 'Kem dưỡng da Demo 01',
    slug: 'kem-duong-da-demo-01',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 129000,
    compare_at_price_vnd: null,
    cost_price_vnd: 75000,
    stock_quantity: 45,
    low_stock_threshold: 10,
    sold_30d: 125,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T09:30:00+07:00',
    primary_image_url: '../assets/images/products/kem-nghe-7g.jpg'
  },
  {
    id: 'demo-sku-02',
    sku: 'THK-DM-002',
    name: 'Serum dưỡng da Demo 02',
    slug: 'serum-duong-da-demo-02',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 189000,
    compare_at_price_vnd: null,
    cost_price_vnd: 105000,
    stock_quantity: 8,
    low_stock_threshold: 12,
    sold_30d: 96,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T10:15:00+07:00',
    primary_image_url: '../assets/images/products/kem-nghe-leyna-25g.jpg'
  },
  {
    id: 'demo-sku-03',
    sku: 'THK-DM-003',
    name: 'Son dưỡng Demo 03',
    slug: 'son-duong-demo-03',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 99000,
    compare_at_price_vnd: null,
    cost_price_vnd: 45000,
    stock_quantity: 120,
    low_stock_threshold: 20,
    sold_30d: 240,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-27T16:20:00+07:00',
    primary_image_url: '../assets/images/products/kem-duong-da-gac-3g.jpg'
  },
  {
    id: 'demo-sku-04',
    sku: 'THK-DM-004',
    name: 'Sữa rửa mặt Demo 04',
    slug: 'sua-rua-mat-demo-04',
    category_name: 'Làm sạch & Sữa rửa mặt',
    category_slug: 'lam-sach-rua-mat',
    price_vnd: 115000,
    compare_at_price_vnd: null,
    cost_price_vnd: 62000,
    stock_quantity: 14,
    low_stock_threshold: 15,
    sold_30d: 82,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-28T08:45:00+07:00',
    primary_image_url: '../assets/images/products/srm-hat-nghe-ngua-mun-100g.jpg'
  },
  {
    id: 'demo-sku-05',
    sku: 'THK-DM-005',
    name: 'Mặt nạ dưỡng da Demo 05',
    slug: 'mat-na-duong-da-demo-05',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 79000,
    compare_at_price_vnd: null,
    cost_price_vnd: 36000,
    stock_quantity: 6,
    low_stock_threshold: 15,
    sold_30d: 68,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-28T11:00:00+07:00',
    primary_image_url: '../assets/images/products/kem-sam-7g.png'
  },
  {
    id: 'demo-sku-06',
    sku: 'THK-DM-006',
    name: 'Toner Demo 06',
    slug: 'toner-demo-06',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 149000,
    compare_at_price_vnd: null,
    cost_price_vnd: 85000,
    stock_quantity: 32,
    low_stock_threshold: 10,
    sold_30d: 54,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-26T14:10:00+07:00',
    primary_image_url: '../assets/images/products/kem-sua-de-ngoc-trai-30g.jpg'
  },
  {
    id: 'demo-sku-07',
    sku: 'THK-DM-007',
    name: 'Sữa dưỡng thể Demo 07',
    slug: 'sua-duong-the-demo-07',
    category_name: 'Chăm sóc cơ thể',
    category_slug: 'cham-soc-co-the',
    price_vnd: 159000,
    compare_at_price_vnd: null,
    cost_price_vnd: 92000,
    stock_quantity: 0,
    low_stock_threshold: 10,
    sold_30d: 90,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T12:00:00+07:00',
    primary_image_url: '../assets/images/products/SP-KemMassage.jpg'
  },
  {
    id: 'demo-sku-08',
    sku: 'THK-DM-008',
    name: 'Dầu gội Demo 08',
    slug: 'dau-goi-demo-08',
    category_name: 'Chăm sóc tóc',
    category_slug: 'cham-soc-toc',
    price_vnd: 89000,
    compare_at_price_vnd: null,
    cost_price_vnd: 40000,
    stock_quantity: 75,
    low_stock_threshold: 15,
    sold_30d: 110,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-25T15:30:00+07:00',
    primary_image_url: '../assets/images/products/dau-goi-hoa-buoi-400ml.png'
  },
  {
    id: 'demo-sku-09',
    sku: 'THK-DM-009',
    name: 'Nước hoa hồng Demo 09',
    slug: 'nuoc-hoa-hong-demo-09',
    category_name: 'Chăm sóc da mặt',
    category_slug: 'cham-soc-da-mat',
    price_vnd: 69000,
    compare_at_price_vnd: null,
    cost_price_vnd: 28000,
    stock_quantity: 210,
    low_stock_threshold: 30,
    sold_30d: 300,
    is_active: true,
    is_featured: true,
    updated_at: '2026-11-28T07:50:00+07:00',
    primary_image_url: '../assets/images/products/lotion-duong-toc-buoi-150ml.png'
  },
  {
    id: 'demo-sku-10',
    sku: 'THK-DM-010',
    name: 'Bộ chăm sóc da Demo 10',
    slug: 'bo-cham-soc-da-demo-10',
    category_name: 'Chăm sóc cơ thể',
    category_slug: 'cham-soc-co-the',
    price_vnd: 99000,
    compare_at_price_vnd: null,
    cost_price_vnd: 51000,
    stock_quantity: 18,
    low_stock_threshold: 10,
    sold_30d: 43,
    is_active: true,
    is_featured: false,
    updated_at: '2026-11-24T17:00:00+07:00',
    primary_image_url: '../assets/images/products/SP-kemnutgot.jpg'
  }
];

const ADMIN_DEMO_PAYMENT_SHARE = [
  { method: 'cod', label: 'COD (Tiền mặt khi nhận hàng)', percentage: 46, ordersCount: 341 },
  { method: 'bank_transfer', label: 'Chuyển khoản ngân hàng', percentage: 28, ordersCount: 208 },
  { method: 'momo', label: 'Ví điện tử MoMo', percentage: 16, ordersCount: 119 },
  { method: 'vnpay', label: 'Cổng thanh toán VNPay', percentage: 10, ordersCount: 74 }
];

const ADMIN_DEMO_ORDERS = [
  {
    id: 'demo-ord-01',
    order_code: 'THK-20261128-032',
    created_at: '2026-11-28T15:20:00+07:00',
    paid_at: '2026-11-28T15:22:00+07:00',
    customer_name: 'Nguyễn Minh Anh',
    customer_phone: '0909123456',
    customer_email: 'minhanh@example.com',
    shipping_address: { address_line: '241bis Cách Mạng Tháng Tám', ward: 'Phường 4', district: 'Quận 3', province: 'TP. Hồ Chí Minh' },
    items_count: 3,
    subtotal_vnd: 396000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 0,
    total_vnd: 396000,
    payment_method: 'bank_transfer',
    order_status: 'completed',
    payment_status: 'paid',
    order_items: [
      { product_name: 'Kem dưỡng da Demo 01', sku: 'THK-DM-001', quantity: 2, unit_price_vnd: 129000, line_total_vnd: 258000 },
      { product_name: 'Nước hoa hồng Demo 09', sku: 'THK-DM-009', quantity: 2, unit_price_vnd: 69000, line_total_vnd: 138000 }
    ]
  },
  {
    id: 'demo-ord-02',
    order_code: 'THK-20261128-031',
    created_at: '2026-11-28T14:05:00+07:00',
    paid_at: '2026-11-28T16:40:00+07:00',
    customer_name: 'Trần Thanh Ngân',
    customer_phone: '0918234567',
    customer_email: 'thanhngan@example.com',
    shipping_address: { address_line: '120 Nguyễn Huệ', ward: 'Phường Bến Nghé', district: 'Quận 1', province: 'TP. Hồ Chí Minh' },
    items_count: 2,
    subtotal_vnd: 378000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 0,
    total_vnd: 378000,
    payment_method: 'cod',
    order_status: 'completed',
    payment_status: 'paid',
    order_items: [
      { product_name: 'Serum dưỡng da Demo 02', sku: 'THK-DM-002', quantity: 2, unit_price_vnd: 189000, line_total_vnd: 378000 }
    ]
  },
  {
    id: 'demo-ord-03',
    order_code: 'THK-20261128-030',
    created_at: '2026-11-28T11:10:00+07:00',
    paid_at: null,
    customer_name: 'Lê Thu Hà',
    customer_phone: '0987654321',
    customer_email: 'thuha@example.com',
    shipping_address: { address_line: '45 Lê Lợi', ward: 'Phường Bến Thành', district: 'Quận 1', province: 'TP. Hồ Chí Minh' },
    items_count: 1,
    subtotal_vnd: 115000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 35000,
    total_vnd: 150000,
    payment_method: 'cod',
    order_status: 'pending',
    payment_status: 'unpaid',
    order_items: [
      { product_name: 'Sữa rửa mặt Demo 04', sku: 'THK-DM-004', quantity: 1, unit_price_vnd: 115000, line_total_vnd: 115000 }
    ]
  },
  {
    id: 'demo-ord-04',
    order_code: 'THK-20261127-029',
    created_at: '2026-11-27T17:45:00+07:00',
    paid_at: null,
    customer_name: 'Phạm Hoàng Nam',
    customer_phone: '0933445566',
    customer_email: 'hoangnam@example.com',
    shipping_address: { address_line: '88 Phan Xích Long', ward: 'Phường 2', district: 'Quận Phú Nhuận', province: 'TP. Hồ Chí Minh' },
    items_count: 2,
    subtotal_vnd: 198000,
    discount_vnd: 0,
    refunded_amount_vnd: 0,
    shipping_fee_vnd: 35000,
    total_vnd: 233000,
    payment_method: 'bank_transfer',
    order_status: 'awaiting_payment',
    payment_status: 'pending',
    order_items: [
      { product_name: 'Son dưỡng Demo 03', sku: 'THK-DM-003', quantity: 2, unit_price_vnd: 99000, line_total_vnd: 198000 }
    ]
  }
];

const ADMIN_DEMO_INVENTORY_MOVEMENTS = [
  {
    id: 'mov-01',
    created_at: '2026-11-28T15:20:00+07:00',
    sku: 'THK-DM-001',
    product_name: 'Kem dưỡng da Demo 01',
    movement_type: 'order_out',
    quantity_change: -2,
    stock_before: 47,
    stock_after: 45,
    related_order_code: 'THK-20261128-032',
    note: 'Xuất bán theo đơn hàng THK-20261128-032',
    actor_email: 'huuthinhit2203@gmail.com'
  },
  {
    id: 'mov-02',
    created_at: '2026-11-28T12:00:00+07:00',
    sku: 'THK-DM-007',
    product_name: 'Sữa dưỡng thể Demo 07',
    movement_type: 'order_out',
    quantity_change: -3,
    stock_before: 3,
    stock_after: 0,
    related_order_code: 'THK-20261128-025',
    note: 'Xuất bán đơn hàng — Chạm ngưỡng hết hàng (0)',
    actor_email: 'staff@thorakao.vn'
  },
  {
    id: 'mov-03',
    created_at: '2026-11-27T09:15:00+07:00',
    sku: 'THK-DM-009',
    product_name: 'Nước hoa hồng Demo 09',
    movement_type: 'purchase_in',
    quantity_change: 100,
    stock_before: 110,
    stock_after: 210,
    related_order_code: null,
    note: 'Nhập kho lô hàng mới tháng 11/2026',
    actor_email: 'huuthinhit2203@gmail.com'
  },
  {
    id: 'mov-04',
    created_at: '2026-11-26T16:40:00+07:00',
    sku: 'THK-DM-005',
    product_name: 'Mặt nạ dưỡng da Demo 05',
    movement_type: 'adjustment_out',
    quantity_change: -2,
    stock_before: 8,
    stock_after: 6,
    related_order_code: null,
    note: 'Điều chỉnh giảm do bao bì hộp móp khi kiểm kê',
    actor_email: 'staff@thorakao.vn'
  }
];

  // --- MODULE: js\admin\admin-service.js ---
/**
 * Dịch vụ Dữ liệu & Nghiệp vụ Khu vực Quản trị (js/admin/admin-service.js)
 * Thực hiện theo ADMIN_DASHBOARD.md (Mục 5, 6, 7, 8, 9, 11, 12):
 * - Hỗ trợ chuyển đổi rõ ràng giữa DEMO_MODE = true (Mock Data Mục 11) và DEMO_MODE = false (Supabase thật).
 * - Tuyệt đối không trộn dữ liệu demo với dữ liệu thật và không ghi dữ liệu demo vào Supabase production.
 */

const DEMO_MODE_KEY = 'thorakao_admin_demo_mode';
const DEMO_PRODUCTS_STATE_KEY = 'thorakao_admin_demo_products_state';
const DEMO_MOVEMENTS_STATE_KEY = 'thorakao_admin_demo_movements_state';
const DEMO_ORDERS_STATE_KEY = 'thorakao_admin_demo_orders_state';

function isAdminDemoMode() {
  try {
    const val = localStorage.getItem(DEMO_MODE_KEY);
    if (val === null) return true; // Mặc định DEMO_MODE = true theo Mục 12 & 14 ADMIN_DASHBOARD.md
    return val === 'true';
  } catch {
    return true;
  }
}

function setAdminDemoMode(enabled) {
  try {
    localStorage.setItem(DEMO_MODE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

function getDemoProductsState() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_PRODUCTS_STATE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(ADMIN_DEMO_PRODUCTS));
}

function saveDemoProductsState(list) {
  try {
    localStorage.setItem(DEMO_PRODUCTS_STATE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function getDemoMovementsState() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_MOVEMENTS_STATE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(ADMIN_DEMO_INVENTORY_MOVEMENTS));
}

function saveDemoMovementsState(list) {
  try {
    localStorage.setItem(DEMO_MOVEMENTS_STATE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function getDemoOrdersState() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_ORDERS_STATE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    // ignore
  }
  return JSON.parse(JSON.stringify(ADMIN_DEMO_ORDERS));
}

function saveDemoOrdersState(list) {
  try {
    localStorage.setItem(DEMO_ORDERS_STATE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

/**
 * Lấy danh sách sản phẩm cho Admin
 */
async function fetchAdminProducts() {
  if (isAdminDemoMode()) {
    return getDemoProductsState();
  }

  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, sku, name, slug, category_id, short_description, description, benefits, features, ingredients, usage_instructions, price_vnd, compare_at_price_vnd, cost_price_vnd, stock_quantity, low_stock_threshold, is_active, is_featured, updated_at, categories(name, slug), product_images(image_url, is_primary, sort_order)'
    )
    .order('updated_at', { ascending: false });

  if (error || !data) {
    throw new Error(error?.message || 'Không thể tải danh sách sản phẩm từ Supabase.');
  }

  return data.map((p) => {
    const imgs = Array.isArray(p.product_images) ? p.product_images : [];
    const primary = imgs.find((i) => i.is_primary) || imgs[0];
    let imgUrl = primary?.image_url || '../assets/images/products/kem-nghe-7g.jpg';
    if (imgUrl && !imgUrl.startsWith('http') && !imgUrl.startsWith('../') && !imgUrl.startsWith('/')) {
      imgUrl = `../${imgUrl}`;
    }
    return {
      ...p,
      category_name: p.categories?.name || 'Chưa phân loại',
      category_slug: p.categories?.slug || '',
      low_stock_threshold: Number(p.low_stock_threshold ?? 10),
      sold_30d: 0,
      primary_image_url: imgUrl
    };
  });
}

/**
 * Thêm hoặc cập nhật sản phẩm (Không tự ý sửa tồn kho tại form sản phẩm theo Mục 5.2 ADMIN_DASHBOARD.md)
 */
async function saveAdminProduct(payload) {
  const cleanSku = String(payload.sku || '').trim().toUpperCase();
  const cleanName = String(payload.name || '').trim();
  const cleanSlug = String(payload.slug || '').trim().toLowerCase();
  const priceVnd = Math.round(Number(payload.price_vnd || 0));
  const compareAtPriceVnd =
    payload.compare_at_price_vnd !== '' && payload.compare_at_price_vnd !== null
      ? Math.round(Number(payload.compare_at_price_vnd))
      : null;
  const costPriceVnd =
    payload.cost_price_vnd !== '' && payload.cost_price_vnd !== null && payload.cost_price_vnd !== undefined
      ? Math.round(Number(payload.cost_price_vnd))
      : null;
  const lowStockThreshold = Math.max(0, Math.round(Number(payload.low_stock_threshold ?? 10)));

  if (!cleanName || !cleanSku || !cleanSlug) {
    throw new Error('Tên sản phẩm, SKU và Slug là các trường bắt buộc.');
  }
  if (priceVnd < 0 || (compareAtPriceVnd !== null && compareAtPriceVnd < 0) || (costPriceVnd !== null && costPriceVnd < 0)) {
    throw new Error('Giá bán, giá niêm yết và giá vốn không được là số âm.');
  }

  if (isAdminDemoMode()) {
    const list = getDemoProductsState();
    const duplicate = list.find(
      (item) => item.sku.toUpperCase() === cleanSku && item.id !== payload.id
    );
    if (duplicate) {
      throw new Error(`Mã SKU "${cleanSku}" đã tồn tại trên sản phẩm "${duplicate.name}".`);
    }

    if (payload.id) {
      const idx = list.findIndex((item) => item.id === payload.id);
      if (idx === -1) throw new Error('Không tìm thấy sản phẩm cần cập nhật.');
      list[idx] = {
        ...list[idx],
        name: cleanName,
        sku: cleanSku,
        slug: cleanSlug,
        category_name: payload.category_name || list[idx].category_name,
        category_slug: payload.category_slug || list[idx].category_slug,
        short_description: payload.short_description || '',
        description: payload.description || '',
        benefits: payload.benefits || '',
        features: payload.features || '',
        ingredients: payload.ingredients || '',
        usage_instructions: payload.usage_instructions || '',
        price_vnd: priceVnd,
        compare_at_price_vnd: compareAtPriceVnd,
        cost_price_vnd: costPriceVnd !== null ? costPriceVnd : list[idx].cost_price_vnd,
        low_stock_threshold: lowStockThreshold,
        is_active: Boolean(payload.is_active),
        is_featured: Boolean(payload.is_featured),
        primary_image_url: payload.primary_image_url || list[idx].primary_image_url,
        updated_at: new Date().toISOString()
      };
      saveDemoProductsState(list);
      return { product: list[idx], isDemo: true };
    } else {
      const newItem = {
        id: 'demo-sku-' + Date.now(),
        name: cleanName,
        sku: cleanSku,
        slug: cleanSlug,
        category_name: payload.category_name || 'Chăm sóc da mặt',
        category_slug: payload.category_slug || 'cham-soc-da-mat',
        short_description: payload.short_description || '',
        description: payload.description || '',
        benefits: payload.benefits || '',
        features: payload.features || '',
        ingredients: payload.ingredients || '',
        usage_instructions: payload.usage_instructions || '',
        price_vnd: priceVnd,
        compare_at_price_vnd: compareAtPriceVnd,
        cost_price_vnd: costPriceVnd ?? Math.round(priceVnd * 0.55),
        stock_quantity: 0,
        low_stock_threshold: lowStockThreshold,
        sold_30d: 0,
        is_active: Boolean(payload.is_active),
        is_featured: Boolean(payload.is_featured),
        primary_image_url: payload.primary_image_url || '../assets/images/products/kem-nghe-7g.jpg',
        updated_at: new Date().toISOString()
      };
      list.unshift(newItem);
      saveDemoProductsState(list);
      return { product: newItem, isDemo: true };
    }
  }

  // Live Supabase Mode
  const dbRecord = {
    name: cleanName,
    sku: cleanSku,
    slug: cleanSlug,
    short_description: payload.short_description || null,
    description: payload.description || null,
    benefits: payload.benefits || null,
    features: payload.features || null,
    ingredients: payload.ingredients || null,
    usage_instructions: payload.usage_instructions || null,
    price_vnd: priceVnd,
    compare_at_price_vnd: compareAtPriceVnd,
    low_stock_threshold: lowStockThreshold,
    is_active: Boolean(payload.is_active),
    is_featured: Boolean(payload.is_featured),
    updated_at: new Date().toISOString()
  };

  if (costPriceVnd !== null) {
    dbRecord.cost_price_vnd = costPriceVnd;
  }

  if (payload.id) {
    const { data, error } = await supabase
      .from('products')
      .update(dbRecord)
      .eq('id', payload.id)
      .select()
      .single();
    if (error) {
      if (error.message?.includes('duplicate') || error.code === '23505') {
        throw new Error('Mã SKU hoặc Slug bị trùng lặp với sản phẩm khác.');
      }
      throw new Error(error.message);
    }
    return { product: data, isDemo: false };
  } else {
    const { data, error } = await supabase
      .from('products')
      .insert({ ...dbRecord, stock_quantity: 0 })
      .select()
      .single();
    if (error) {
      if (error.message?.includes('duplicate') || error.code === '23505') {
        throw new Error('Mã SKU hoặc Slug bị trùng lặp với sản phẩm khác.');
      }
      throw new Error(error.message);
    }
    return { product: data, isDemo: false };
  }
}

/**
 * Ngừng kinh doanh / Kích hoạt lại sản phẩm (is_active = false/true, không xóa vật lý theo Mục 5.3)
 */
async function toggleAdminProductActive(productId, nextActiveState) {
  if (isAdminDemoMode()) {
    const list = getDemoProductsState();
    const idx = list.findIndex((p) => p.id === productId);
    if (idx !== -1) {
      list[idx].is_active = Boolean(nextActiveState);
      list[idx].updated_at = new Date().toISOString();
      saveDemoProductsState(list);
    }
    return { isDemo: true };
  }

  const { error } = await supabase
    .from('products')
    .update({ is_active: Boolean(nextActiveState), updated_at: new Date().toISOString() })
    .eq('id', productId);

  if (error) throw new Error(error.message);
  return { isDemo: false };
}

/**
 * Điều chỉnh tồn kho nguyên tử & tạo lịch sử inventory_movements (Mục 7.2 ADMIN_DASHBOARD.md)
 */
async function adjustAdminStock({
  productId,
  movementType,
  quantity,
  note,
  actorEmail = 'admin@thorakao.vn'
}) {
  const qty = Math.round(Number(quantity || 0));
  const cleanNote = String(note || '').trim();

  if (qty <= 0) {
    throw new Error('Số lượng điều chỉnh phải là số nguyên lớn hơn 0.');
  }
  if (!cleanNote) {
    throw new Error('Vui lòng nhập lý do/ghi chú bắt buộc cho lần điều chỉnh tồn kho này.');
  }

  if (isAdminDemoMode()) {
    const products = getDemoProductsState();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error('Không tìm thấy sản phẩm.');

    const prod = products[idx];
    const isIncrease = ['purchase_in', 'adjustment_in', 'customer_return', 'opening'].includes(movementType);
    const delta = isIncrease ? qty : -qty;
    const stockBefore = Number(prod.stock_quantity || 0);
    const stockAfter = stockBefore + delta;

    if (stockAfter < 0) {
      throw new Error(`Không thể xuất/giảm ${qty} sản phẩm vì tồn kho hiện tại chỉ còn ${stockBefore}.`);
    }

    prod.stock_quantity = stockAfter;
    prod.updated_at = new Date().toISOString();
    saveDemoProductsState(products);

    const movements = getDemoMovementsState();
    const newMov = {
      id: 'mov-' + Date.now(),
      created_at: new Date().toISOString(),
      sku: prod.sku,
      product_name: prod.name,
      movement_type: movementType,
      quantity_change: delta,
      stock_before: stockBefore,
      stock_after: stockAfter,
      related_order_code: null,
      note: cleanNote,
      actor_email: actorEmail
    };
    movements.unshift(newMov);
    saveDemoMovementsState(movements);

    return { movement: newMov, isDemo: true };
  }

  // Live Supabase RPC adjust_product_stock
  const { data, error } = await supabase.rpc('adjust_product_stock', {
    p_product_id: productId,
    p_movement_type: movementType,
    p_quantity: qty,
    p_note: cleanNote
  });

  if (error) {
    throw new Error(error.message || 'Không thể điều chỉnh tồn kho.');
  }

  return { movement: data, isDemo: false };
}

/**
 * Lấy lịch sử kho (inventory_movements)
 */
async function fetchAdminInventoryMovements() {
  if (isAdminDemoMode()) {
    return getDemoMovementsState();
  }

  const { data, error } = await supabase
    .from('inventory_movements')
    .select('id, product_id, movement_type, quantity_change, stock_before, stock_after, note, created_at, products(name, sku), orders(order_code)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !data) return [];

  return data.map((m) => ({
    id: m.id,
    created_at: m.created_at,
    sku: m.products?.sku || '—',
    product_name: m.products?.name || 'Sản phẩm',
    movement_type: m.movement_type,
    quantity_change: m.quantity_change,
    stock_before: m.stock_before,
    stock_after: m.stock_after,
    related_order_code: m.orders?.order_code || null,
    note: m.note || '',
    actor_email: 'Quản trị viên'
  }));
}

/**
 * Lấy danh sách đơn hàng cho Admin
 */
async function fetchAdminOrders() {
  if (isAdminDemoMode()) {
    return getDemoOrdersState();
  }

  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_code, created_at, paid_at, customer_name, customer_phone, customer_email, shipping_address, subtotal_vnd, discount_vnd, refunded_amount_vnd, shipping_fee_vnd, total_vnd, payment_method, order_status, payment_status, order_items(product_name, sku, quantity, unit_price_vnd, line_total_vnd)'
    )
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data.map((o) => {
    const items = Array.isArray(o.order_items) ? o.order_items : [];
    const totalUnits = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
    return {
      ...o,
      items_count: totalUnits
    };
  });
}

/**
 * Cập nhật trạng thái đơn hàng
 */
async function updateAdminOrderStatus(orderId, { orderStatus, paymentStatus }) {
  if (isAdminDemoMode()) {
    const list = getDemoOrdersState();
    const idx = list.findIndex((o) => o.id === orderId || o.order_code === orderId);
    if (idx !== -1) {
      if (orderStatus) list[idx].order_status = orderStatus;
      if (paymentStatus) {
        list[idx].payment_status = paymentStatus;
        if (paymentStatus === 'paid' && !list[idx].paid_at) {
          list[idx].paid_at = new Date().toISOString();
        }
      }
      saveDemoOrdersState(list);
      return { order: list[idx], isDemo: true };
    }
    throw new Error('Không tìm thấy đơn hàng.');
  }

  const updatePayload = { updated_at: new Date().toISOString() };
  if (orderStatus) updatePayload.order_status = orderStatus;
  if (paymentStatus) {
    updatePayload.payment_status = paymentStatus;
    if (paymentStatus === 'paid') {
      updatePayload.paid_at = new Date().toISOString();
    }
  }

  const { data, error } = await supabase
    .from('orders')
    .update(updatePayload)
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return { order: data, isDemo: false };
}

/**
 * Lấy dữ liệu Dashboard và Báo cáo theo chế độ xem (today | 7days | this_month | last_month | this_year | daily | monthly | yearly)
 */
async function fetchAdminReportBundle(mode = 'this_month') {
  if (isAdminDemoMode()) {
    const products = getDemoProductsState();
    const lowStock = products.filter((p) => p.is_active && p.stock_quantity > 0 && p.stock_quantity <= p.low_stock_threshold);
    const outOfStock = products.filter((p) => p.is_active && p.stock_quantity === 0);

    let kpiSummary = ADMIN_DEMO_KPIS.thisMonth;
    let seriesRows = ADMIN_DEMO_MONTHLY_2026;

    if (mode === 'today') {
      kpiSummary = ADMIN_DEMO_KPIS.today;
      seriesRows = [ADMIN_DEMO_DAILY_7DAYS[ADMIN_DEMO_DAILY_7DAYS.length - 1]];
    } else if (mode === '7days' || mode === 'daily') {
      kpiSummary = ADMIN_DEMO_KPIS.last7Days;
      seriesRows = ADMIN_DEMO_DAILY_7DAYS;
    } else if (mode === 'last_month') {
      kpiSummary = ADMIN_DEMO_KPIS.lastMonth;
      seriesRows = ADMIN_DEMO_MONTHLY_2026.filter((r) => r.period.startsWith('10/2026'));
    } else if (mode === 'this_year' || mode === 'yearly') {
      kpiSummary = ADMIN_DEMO_KPIS.thisYear;
      seriesRows = mode === 'yearly' ? ADMIN_DEMO_YEARLY : ADMIN_DEMO_MONTHLY_2026;
    }

    const topProducts = [...products]
      .sort((a, b) => Number(b.sold_30d || 0) - Number(a.sold_30d || 0))
      .slice(0, 10);

    return {
      isDemo: true,
      kpiSummary,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      lowStockProducts: lowStock,
      outOfStockProducts: outOfStock,
      seriesRows,
      topProducts,
      paymentShare: ADMIN_DEMO_PAYMENT_SHARE
    };
  }

  // Live Supabase Mode: Tổng hợp từ dữ liệu thực trên Supabase (Mục 6.2 ADMIN_DASHBOARD.md)
  const [products, orders] = await Promise.all([
    fetchAdminProducts(),
    fetchAdminOrders()
  ]);

  const paidOrders = orders.filter(
    (o) => o.payment_status === 'paid' && o.order_status !== 'cancelled'
  );

  let netRevenueVnd = 0;
  let shippingFeeVnd = 0;
  let unitsSoldCount = 0;

  for (const ord of paidOrders) {
    const net = Math.max(
      0,
      Number(ord.subtotal_vnd || 0) - Number(ord.discount_vnd || 0) - Number(ord.refunded_amount_vnd || 0)
    );
    netRevenueVnd += net;
    shippingFeeVnd += Number(ord.shipping_fee_vnd || 0);
    unitsSoldCount += Number(ord.items_count || 0);
  }

  const paidOrdersCount = paidOrders.length;
  const aovVnd = paidOrdersCount > 0 ? Math.round(netRevenueVnd / paidOrdersCount) : 0;

  const lowStock = products.filter((p) => p.is_active && p.stock_quantity > 0 && p.stock_quantity <= p.low_stock_threshold);
  const outOfStock = products.filter((p) => p.is_active && p.stock_quantity === 0);

  const seriesRows = paidOrders.length > 0
    ? [
        {
          period: 'Dữ liệu thực hiện tại',
          shortLabel: 'Hiện tại',
          netRevenueVnd,
          shippingFeeVnd,
          totalCollectedVnd: netRevenueVnd + shippingFeeVnd,
          paidOrders: paidOrdersCount,
          unitsSold: unitsSoldCount
        }
      ]
    : [];

  return {
    isDemo: false,
    kpiSummary: {
      netRevenueVnd,
      paidOrdersCount,
      unitsSoldCount,
      aovVnd,
      compareRevenuePct: 'Chưa có dữ liệu so sánh kỳ trước',
      compareOrdersPct: 'Dữ liệu trực tiếp từ Supabase'
    },
    lowStockCount: lowStock.length,
    outOfStockCount: outOfStock.length,
    lowStockProducts: lowStock,
    outOfStockProducts: outOfStock,
    seriesRows,
    topProducts: products.slice(0, 10),
    paymentShare: [
      { method: 'cod', label: 'COD (Tiền mặt)', percentage: 100, ordersCount: paidOrdersCount }
    ]
  };
}

/**
 * Xuất báo cáo CSV chuẩn UTF-8 BOM, số nguyên VNĐ theo Mục 6.1 ADMIN_DASHBOARD.md
 */
function exportReportRowsToCsv(rows, filename = 'bao-cao-doanh-thu-thorakao.csv') {
  const headers = [
    'Thoi_Gian',
    'Doanh_Thu_Thuan_VND',
    'Phi_Van_Chuyen_VND',
    'Tong_Tien_Thanh_Toan_VND',
    'So_Don_Da_Thanh_Toan',
    'So_Luong_San_Pham_Ban',
    'Gia_Tri_Don_Trung_Binh_VND'
  ];

  const csvLines = [headers.join(',')];
  for (const r of rows) {
    const aov = r.paidOrders > 0 ? Math.round(r.netRevenueVnd / r.paidOrders) : 0;
    csvLines.push(
      [
        `"${String(r.period || '').replace(/"/g, '""')}"`,
        Math.round(Number(r.netRevenueVnd || 0)),
        Math.round(Number(r.shippingFeeVnd || 0)),
        Math.round(Number(r.totalCollectedVnd || 0)),
        Math.round(Number(r.paidOrders || 0)),
        Math.round(Number(r.unitsSold || 0)),
        aov
      ].join(',')
    );
  }

  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

  // --- MODULE: js\components\toast.js ---
/**
 * Component Toast Notification (js/components/toast.js)
 * Hiển thị thông báo không gây cản trở thao tác của người dùng.
 */

let containerEl = null;

function ensureContainer() {
  if (containerEl && document.body.contains(containerEl)) {
    return containerEl;
  }
  containerEl = document.createElement('div');
  containerEl.className = 'toast-container';
  containerEl.setAttribute('aria-live', 'polite');
  containerEl.setAttribute('role', 'status');
  document.body.appendChild(containerEl);
  return containerEl;
}

/**
 * @param {string} message Nội dung thông báo
 * @param {'info'|'success'|'error'} type Loại thông báo
 * @param {number} durationMs Thời gian tự đóng (ms)
 */
function showToast(message, type = 'info', durationMs = 3800) {
  const container = ensureContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  toast.innerHTML = `
    <div class="toast-message">${escapeHtml(message)}</div>
    <button type="button" class="toast-close" aria-label="Đóng thông báo">&times;</button>
  `;

  const closeBtn = toast.querySelector('.toast-close');
  const removeToast = () => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  };

  closeBtn.addEventListener('click', removeToast);
  container.appendChild(toast);

  if (durationMs > 0) {
    setTimeout(removeToast, durationMs);
  }
}

  // --- MODULE: js\components\loading.js ---
/**
 * Component LoadingState, EmptyState & ErrorState (js/components/loading.js)
 */

function renderLoadingState(message = 'Đang tải dữ liệu...') {
  return `
    <div class="state-box" role="status" aria-live="polite">
      <div class="spinner" aria-hidden="true"></div>
      <div class="state-box-title">${escapeHtml(message)}</div>
      <p class="state-box-desc">Vui lòng chờ trong giây lát.</p>
    </div>
  `;
}

function renderEmptyState({
  title = 'Không tìm thấy dữ liệu',
  description = 'Hiện chưa có mục nào phù hợp với tiêu chí của bạn.',
  ctaText = '',
  ctaHref = ''
} = {}) {
  const ctaHtml =
    ctaText && ctaHref
      ? `<a href="${escapeHtml(ctaHref)}" class="btn btn-primary">${escapeHtml(ctaText)}</a>`
      : '';

  return `
    <div class="state-box">
      <div class="state-box-title">${escapeHtml(title)}</div>
      <p class="state-box-desc">${escapeHtml(description)}</p>
      ${ctaHtml}
    </div>
  `;
}

function renderErrorState({
  title = 'Không thể tải dữ liệu',
  description = 'Đã xảy ra lỗi khi kết nối dịch vụ dữ liệu. Vui lòng kiểm tra kết nối và thử lại.',
  retryButtonId = ''
} = {}) {
  const retryHtml = retryButtonId
    ? `<button type="button" id="${escapeHtml(retryButtonId)}" class="btn btn-secondary">Thử lại</button>`
    : '';

  return `
    <div class="state-box" role="alert">
      <div class="state-box-title text-error">${escapeHtml(title)}</div>
      <p class="state-box-desc">${escapeHtml(description)}</p>
      ${retryHtml}
    </div>
  `;
}

  // --- MODULE: js\components\modal-confirm.js ---
/**
 * Component ModalConfirm (js/components/modal-confirm.js)
 * Hộp thoại xác nhận hỗ trợ thao tác bàn phím (ESC để đóng, Focus trap cơ bản).
 */

function showConfirmModal({
  title = 'Xác nhận thao tác',
  message = 'Bạn có chắc chắn muốn thực hiện thao tác này?',
  confirmText = 'Đồng ý',
  cancelText = 'Hủy bỏ',
  onConfirm = () => {}
} = {}) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'thorakao-modal-title');

  backdrop.innerHTML = `
    <div class="modal-dialog">
      <h3 id="thorakao-modal-title" class="modal-title">${escapeHtml(title)}</h3>
      <p class="modal-body">${escapeHtml(message)}</p>
      <div class="modal-actions">
        <button type="button" class="btn btn-outline-gray" data-modal-cancel>${escapeHtml(cancelText)}</button>
        <button type="button" class="btn btn-primary" data-modal-confirm>${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;

  const closeModal = () => {
    document.removeEventListener('keydown', onKeyDown);
    if (backdrop.parentNode) {
      backdrop.parentNode.removeChild(backdrop);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  const cancelBtn = backdrop.querySelector('[data-modal-cancel]');
  const confirmBtn = backdrop.querySelector('[data-modal-confirm]');

  cancelBtn.addEventListener('click', closeModal);
  confirmBtn.addEventListener('click', async () => {
    closeModal();
    await onConfirm();
  });

  document.addEventListener('keydown', onKeyDown);
  document.body.appendChild(backdrop);
  confirmBtn.focus();
}

/**
 * Hàm Promise-based confirmModal dùng cho async/await (ví dụ trong Admin Dashboard)
 */
function confirmModal({
  title = 'Xác nhận thao tác',
  message = 'Bạn có chắc chắn muốn thực hiện thao tác này?',
  confirmText = 'Đồng ý',
  cancelText = 'Hủy bỏ'
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'thorakao-modal-title');

    backdrop.innerHTML = `
      <div class="modal-dialog">
        <h3 id="thorakao-modal-title" class="modal-title">${escapeHtml(title)}</h3>
        <p class="modal-body">${escapeHtml(message)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-outline-gray" data-modal-cancel>${escapeHtml(cancelText)}</button>
          <button type="button" class="btn btn-primary" data-modal-confirm>${escapeHtml(confirmText)}</button>
        </div>
      </div>
    `;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKeyDown);
      if (backdrop.parentNode) {
        backdrop.parentNode.removeChild(backdrop);
      }
      resolve(result);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        finish(false);
      }
    };

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) finish(false);
    });

    const cancelBtn = backdrop.querySelector('[data-modal-cancel]');
    const confirmBtn = backdrop.querySelector('[data-modal-confirm]');

    cancelBtn.addEventListener('click', () => finish(false));
    confirmBtn.addEventListener('click', () => finish(true));

    document.addEventListener('keydown', onKeyDown);
    document.body.appendChild(backdrop);
    confirmBtn.focus();
  });
}

  // --- MODULE: js\components\shipping-notice.js ---
/**
 * Component ShippingNotice (js/components/shipping-notice.js)
 * Hiển thị điều kiện miễn phí vận chuyển từ 200.000 VNĐ và mức phí tiêu chuẩn 35.000 VNĐ dưới ngưỡng.
 */

function renderShippingNotice({
  subtotalVnd = 0,
  freeShippingThresholdVnd = 200000,
  standardShippingFeeVnd = 35000
} = {}) {
  const isFree = subtotalVnd >= freeShippingThresholdVnd;
  const remaining = Math.max(0, freeShippingThresholdVnd - subtotalVnd);
  const progressPercent = Math.min(
    100,
    Math.round((subtotalVnd / Math.max(1, freeShippingThresholdVnd)) * 100)
  );

  const textHtml = isFree
    ? `Đơn hàng của bạn đủ điều kiện <strong>Miễn phí vận chuyển (0 ₫)</strong> (đạt mốc từ ${formatCurrencyVnd(freeShippingThresholdVnd)}).`
    : subtotalVnd > 0
      ? `Mua thêm <strong>${formatCurrencyVnd(remaining)}</strong> để được <strong>Miễn phí vận chuyển</strong> (đơn dưới ${formatCurrencyVnd(freeShippingThresholdVnd)} phí giao hàng tiêu chuẩn là ${formatCurrencyVnd(standardShippingFeeVnd)}).`
      : `Miễn phí vận chuyển cho đơn hàng từ <strong>${formatCurrencyVnd(freeShippingThresholdVnd)}</strong>. Đơn dưới ngưỡng áp dụng phí vận chuyển ${formatCurrencyVnd(standardShippingFeeVnd)}.`;

  return `
    <div class="shipping-notice ${isFree ? 'is-free' : ''}">
      <div class="shipping-notice-text">${textHtml}</div>
      <div class="shipping-progress-track" role="progressbar" aria-valuenow="${progressPercent}" aria-valuemin="0" aria-valuemax="100">
        <div class="shipping-progress-bar" style="width: ${progressPercent}%"></div>
      </div>
    </div>
  `;
}

  // --- MODULE: js\components\quantity-selector.js ---
/**
 * Component QuantitySelector (js/components/quantity-selector.js)
 * Bộ chọn số lượng sản phẩm có giới hạn theo tồn kho.
 */

function renderQuantitySelector({
  id = '',
  value = 1,
  min = 1,
  max = 99,
  disabled = false,
  productId = ''
} = {}) {
  const safeVal = Math.max(min, Math.min(Number(value) || 1, max));
  const idAttr = id ? `id="${escapeHtml(id)}"` : '';
  const pidAttr = productId ? `data-product-id="${escapeHtml(productId)}"` : '';

  return `
    <div class="quantity-selector" data-qty-selector ${pidAttr}>
      <button
        type="button"
        class="qty-btn"
        data-qty-action="decrease"
        aria-label="Giảm số lượng"
        ${disabled || safeVal <= min ? 'disabled' : ''}
      >&minus;</button>
      <input
        type="number"
        ${idAttr}
        class="qty-input"
        value="${safeVal}"
        min="${min}"
        max="${max}"
        aria-label="Số lượng sản phẩm"
        ${disabled ? 'disabled' : ''}
      />
      <button
        type="button"
        class="qty-btn"
        data-qty-action="increase"
        aria-label="Tăng số lượng"
        ${disabled || safeVal >= max ? 'disabled' : ''}
      >&#43;</button>
    </div>
  `;
}

/**
 * Gắn sự kiện tăng/giảm cho tất cả bộ chọn số lượng bên trong container
 */
function bindQuantitySelectors(container, onChange) {
  if (!container) return;

  container.querySelectorAll('[data-qty-selector]').forEach((wrapper) => {
    const input = wrapper.querySelector('.qty-input');
    const decBtn = wrapper.querySelector('[data-qty-action="decrease"]');
    const incBtn = wrapper.querySelector('[data-qty-action="increase"]');
    const productId = wrapper.getAttribute('data-product-id') || '';

    if (!input || !decBtn || !incBtn) return;

    const min = Number(input.getAttribute('min') || 1);
    const max = Number(input.getAttribute('max') || 99);

    const updateValue = (nextVal) => {
      const clamped = Math.max(min, Math.min(Math.floor(Number(nextVal) || min), max));
      input.value = String(clamped);
      decBtn.disabled = clamped <= min;
      incBtn.disabled = clamped >= max;
      if (typeof onChange === 'function') {
        onChange({ productId, quantity: clamped, input });
      }
    };

    decBtn.addEventListener('click', () => {
      updateValue(Number(input.value) - 1);
    });

    incBtn.addEventListener('click', () => {
      updateValue(Number(input.value) + 1);
    });

    input.addEventListener('change', () => {
      updateValue(Number(input.value));
    });
  });
}

  // --- MODULE: js\components\product-card.js ---
/**
 * Component ProductCard, ProductGrid & PriceDisplay (js/components/product-card.js)
 * Bố cục theo phong cách thẻ sản phẩm của https://sacdep24.monamedia.net/
 * kết hợp khung ảnh chuẩn 270x270px (object-fit: contain).
 */

function renderPriceDisplay(priceVnd, compareAtPriceVnd = null) {
  const hasValidCompare =
    compareAtPriceVnd !== null &&
    Number(compareAtPriceVnd) > Number(priceVnd);

  return `
    <div class="price-display">
      ${
        hasValidCompare
          ? `<span class="price-compare">${formatCurrencyVnd(compareAtPriceVnd)}</span>`
          : ''
      }
      <span class="price-current">${formatCurrencyVnd(priceVnd)}</span>
    </div>
  `;
}

function renderProductCard(product) {
  const isOutOfStock = Number(product.stock_quantity || 0) <= 0;
  const detailUrl = `product.html?id=${encodeURIComponent(product.id)}`;

  const badges = [];
  if (isOutOfStock) {
    badges.push('<span class="badge badge-out-of-stock">Hết hàng</span>');
  } else {
    badges.push('<span class="badge badge-in-stock">Chính hãng</span>');
  }
  if (product.is_demo) {
    badges.push('<span class="badge badge-demo">Dữ liệu mẫu</span>');
  }

  const badgesHtml =
    badges.length > 0
      ? `<div class="product-badge-list">${badges.join('')}</div>`
      : '';

  const stockHtml = isOutOfStock
    ? '<div class="product-card-stock is-out">Tạm hết hàng</div>'
    : `<div class="product-card-stock">Còn hàng (${product.stock_quantity} sản phẩm)</div>`;

  return `
    <article class="product-card" data-product-card-id="${escapeHtml(product.id)}">
      <div class="product-card-media-wrap">
        <a href="${detailUrl}" class="product-card-media" aria-label="Xem chi tiết ${escapeHtml(product.name)}">
          ${badgesHtml}
          <img
            src="${escapeHtml(product.primary_image_url)}"
            alt="${escapeHtml(product.primary_image_alt || product.name)}"
            class="product-card-img"
            width="270"
            height="270"
            loading="lazy"
          />
        </a>
      </div>

      <div class="product-card-body">
        <div class="product-card-category">${escapeHtml(product.category_name || 'Mỹ phẩm Thorakao')}</div>
        <h3 class="product-card-title">
          <a href="${detailUrl}">${escapeHtml(product.name)}</a>
        </h3>
        ${renderPriceDisplay(product.price_vnd, product.compare_at_price_vnd)}
        ${stockHtml}
        <div class="product-card-actions">
          <a href="${detailUrl}" class="btn btn-outline-gray btn-sm">Chi tiết</a>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            data-add-to-cart="${escapeHtml(product.id)}"
            data-product-name="${escapeHtml(product.name)}"
            data-product-stock="${Number(product.stock_quantity || 0)}"
            ${isOutOfStock ? 'disabled title="Sản phẩm hiện đang hết hàng"' : ''}
          >
            ${isOutOfStock ? 'Hết hàng' : 'Thêm giỏ'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderProductGrid(products = []) {
  return `
    <div class="product-grid">
      ${products.map(renderProductCard).join('')}
    </div>
  `;
}

function bindProductCardEvents(container) {
  if (!container) return;

  container.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const productId = btn.getAttribute('data-add-to-cart');
      const productName = btn.getAttribute('data-product-name') || 'Sản phẩm';
      const stock = Number(btn.getAttribute('data-product-stock') || 0);

      if (stock <= 0) {
        showToast('Sản phẩm này hiện đã hết hàng.', 'error');
        return;
      }

      try {
        const res = addToCart(productId, 1, stock);
        if (res.capped) {
          showToast(res.message, 'info');
        } else {
          showToast(`Đã thêm "${productName}" vào giỏ hàng.`, 'success');
        }
      } catch (err) {
        showToast(err.message || 'Không thể thêm vào giỏ hàng.', 'error');
      }
    });
  });
}

  // --- MODULE: js\components\header.js ---
/**
 * Component SiteHeader & Cascading Category Menu (js/components/header.js)
 * - Thanh điều hướng (.site-header) luôn cố định ở đầu trang (position: fixed top: 0) khi lăn chuột.
 * - Bỏ nút "Trang chủ" riêng lẻ (click vào Logo Thorakao đã quay về trang chủ).
 * - Gom 5 mục: Giới thiệu, Sản phẩm, Ưu đãi, Tin tức và Liên hệ vào 1 nút "Danh mục" duy nhất.
 * - Icon cân đối với nút, bỏ khung viền ngoài.
 * - Các mục con hiển thị khi hover (flyout) không để icon ở đầu.
 */

async function initSiteHeader(activeNav = '') {
  const headerMount = document.getElementById('site-header-mount');
  if (!headerMount) return;

  const currentQuery = getQueryParam('q') || '';
  const cartQty = getCartTotalQuantity();
  const hotline = APP_CONFIG?.CONTACT_INFO?.hotline || '(028) 3832 5946';
  const supportEmail = APP_CONFIG?.CONTACT_INFO?.supportEmail || 'huuthinhit2203@gmail.com';

  headerMount.innerHTML = `
    <!-- Tầng 1: Mona Dark Topbar -->
    <div class="mona-header-top" id="mona-header-top">
      <div class="container mona-header-top-inner">
        <div class="mona-top-contact-list">
          <a href="tel:02838325946" class="mona-top-contact-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
            </svg>
            <span>(+84) ${escapeHtml(hotline)}</span>
          </a>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <a href="mailto:${escapeHtml(supportEmail)}" class="mona-top-contact-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <span>${escapeHtml(supportEmail)}</span>
          </a>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <span>Miễn phí giao hàng toàn quốc cho đơn từ <strong style="color: #F5D061;">200.000 ₫</strong></span>
        </div>

        <div class="mona-top-right-list">
          <span class="mona-currency-badge">VND, ₫</span>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <a href="login.html" id="top-auth-link" class="mona-top-link">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <span id="top-auth-label">Quản trị</span>
          </a>
          <span class="mona-top-divider" aria-hidden="true"></span>
          <a href="cart.html" class="mona-top-link">
            <span>Giỏ hàng (<span id="top-cart-count">${cartQty}</span>)</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Khoảng đệm giữ chỗ khi thanh Header chuyển sang position: fixed lúc cuộn trang -->
    <div class="site-header-placeholder" id="site-header-placeholder"></div>

    <!-- Tầng 2: Thanh Điều Hướng Chính luôn cố định ở đầu trang khi lăn chuột -->
    <header class="site-header" id="site-header">
      <div class="container header-inner">
        <a href="index.html" class="brand-logo" aria-label="Về trang chủ Thorakao" title="Về trang chủ Thorakao">
          <img src="assets/images/logo/logo.png" alt="Logo Thorakao" width="170" height="46" />
        </a>

        <!-- Nút "Danh mục" duy nhất gom Giới thiệu, Sản phẩm, Ưu đãi, Tin tức và Liên hệ -->
        <nav class="main-nav" aria-label="Điều hướng chính">
          <div class="nav-category-wrap" id="nav-category-wrap">
            <button
              type="button"
              class="nav-category-btn ${activeNav === 'products' ? 'is-active' : ''}"
              id="nav-category-btn"
              aria-expanded="false"
              aria-haspopup="true"
              aria-controls="nav-category-dropdown"
            >
              <svg class="nav-category-grid-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
                <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
              </svg>
              <span>Danh mục</span>
              <svg class="nav-category-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>

            <div class="nav-category-dropdown" id="nav-category-dropdown" role="menu" aria-label="Menu Danh mục">
              <div class="mega-col-title">Danh mục điều hướng</div>
              <ul class="nav-cat-primary-list">
                <!-- 1. GIỚI THIỆU -->
                <li class="nav-cat-item">
                  <a href="index.html#home_ii_down_page" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path>
                        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Giới thiệu</strong>
                      <span>Thương hiệu thảo mộc từ 1961</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Giới thiệu" (Không có icon ở đầu các nút con) -->
                  <div class="nav-cat-flyout" aria-label="Chi tiết mục Giới thiệu">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Về thương hiệu Thorakao</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="index.html#home_ii_down_page" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Câu chuyện thương hiệu Thorakao</strong>
                            <span>Hơn 60 năm gìn giữ tinh hoa mỹ phẩm thảo dược Việt Nam</span>
                          </a>
                        </li>
                        <li>
                          <a href="index.html#heading-herbal-benefits" class="nav-flyout-link" data-close-cat-menu>
                            <strong>8 Lợi ích tinh chất thảo mộc</strong>
                            <span>100% chiết xuất thực vật, không Corticoid, không Paraben</span>
                          </a>
                        </li>
                        <li>
                          <a href="index.html#heading-testimonials" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Khách hàng nói gì về Thorakao</strong>
                            <span>Cảm nhận thực tế từ các thế hệ khách hàng thân thiết</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/banners/nature-product-overlap.png" alt="Tinh hoa thảo mộc Thorakao" />
                      <strong style="font-size: 13.5px;">Giải Pháp Thảo Mộc Tự Nhiên</strong>
                      <span class="text-muted" style="font-size: 12px; line-height: 1.4;">An toàn, lành tính và phù hợp với làn da người Việt.</span>
                      <a href="index.html#home_ii_down_page" class="btn btn-primary btn-sm" data-close-cat-menu>Tìm hiểu ngay</a>
                    </div>
                  </div>
                </li>

                <!-- 2. SẢN PHẨM -->
                <li class="nav-cat-item">
                  <a href="products.html" class="nav-cat-primary-link ${activeNav === 'products' ? 'is-active' : ''}" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path>
                        <path d="M3 6h18"></path>
                        <path d="M16 10a4 4 0 0 1-8 0"></path>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Sản phẩm</strong>
                      <span>Các dòng mỹ phẩm chính hãng</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Sản phẩm": Hiển thị các dòng sản phẩm (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Các dòng sản phẩm Thorakao">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Các dòng sản phẩm</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="products.html" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Tất cả sản phẩm Thorakao</strong>
                            <span>Khám phá trọn bộ danh mục mỹ phẩm thảo dược chính hãng</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-da-mat" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Chăm sóc da mặt</strong>
                            <span>Kem nghệ Leyna, Kem Sâm, Kem dưỡng trắng Sữa dê &amp; Ngọc trai</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-toc" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Chăm sóc tóc</strong>
                            <span>Dầu gội Hoa Bưởi, Bồ kết, Tỏi &amp; Lotion xịt dưỡng tóc vỏ bưởi</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-co-the" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Chăm sóc cơ thể</strong>
                            <span>Kem Massage Gừng Tảo Nâu &amp; Kem Ngừa Nứt Gót Chân Mù U</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=lam-sach-rua-mat" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Làm sạch &amp; Sữa rửa mặt</strong>
                            <span>Sữa rửa mặt hạt nghệ ngừa mụn, Sữa bò tươi &amp; Dưa leo</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/products/kem-nghe-7g.jpg" alt="Kem Nghệ Thorakao 7g" />
                      <strong style="font-size: 13.5px;">Biểu tượng Kem Nghệ 7g</strong>
                      <span class="text-primary" style="font-weight: 800; font-size: 15px;">47.000 ₫</span>
                      <a href="product.html?id=22222222-2222-4222-8222-222222222203" class="btn btn-primary btn-sm" data-close-cat-menu>Xem ngay</a>
                    </div>
                  </div>
                </li>

                <!-- 3. ƯU ĐÃI -->
                <li class="nav-cat-item">
                  <a href="index.html#mona-sec-uu-dai" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                        <line x1="7" y1="7" x2="7.01" y2="7"></line>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Ưu đãi</strong>
                      <span>Khuyến mãi &amp; Freeship từ 200K</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Ưu đãi" (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Chương trình ưu đãi Thorakao">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Chương trình ưu đãi nổi bật</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="index.html#mona-sec-uu-dai" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Bộ sưu tập ưu đãi trong ngày</strong>
                            <span>Các sản phẩm bán chạy nhất với mức giá ưu đãi chính hãng</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Miễn phí vận chuyển toàn quốc</strong>
                            <span>Áp dụng tự động cho mọi đơn hàng có giá trị từ 200.000 ₫</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-da-mat" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Combo dưỡng sáng da thảo dược</strong>
                            <span>Kết hợp Sữa rửa mặt hạt nghệ &amp; Kem nghệ dưỡng da ban đêm</span>
                          </a>
                        </li>
                        <li>
                          <a href="products.html?category=cham-soc-toc" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Combo ngăn rụng &amp; phục hồi tóc</strong>
                            <span>Bộ đôi Dầu gội Hoa Bưởi &amp; Lotion dưỡng tóc tinh dầu vỏ bưởi</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/products/lotion-duong-toc-buoi-150ml.png" alt="Lotion Dưỡng Tóc Tinh Dầu Bưởi" />
                      <strong style="font-size: 13.5px;">Lotion Tinh Dầu Bưởi 150ml</strong>
                      <span class="text-primary" style="font-weight: 800; font-size: 15px;">142.000 ₫</span>
                      <a href="product.html?id=22222222-2222-4222-8222-222222222206" class="btn btn-primary btn-sm" data-close-cat-menu>Săn ưu đãi</a>
                    </div>
                  </div>
                </li>

                <!-- 4. TIN TỨC -->
                <li class="nav-cat-item">
                  <a href="index.html#mona-sec-blog" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"></path>
                        <line x1="8" y1="7" x2="16" y2="7"></line>
                        <line x1="8" y1="11" x2="14" y2="11"></line>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Tin tức</strong>
                      <span>Bí quyết làm đẹp từ thảo dược</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Tin tức" (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Chuyên mục Tin tức và Cẩm nang">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Tin tức &amp; Cẩm nang làm đẹp</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="index.html#mona-sec-blog" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Tất cả bài viết Cẩm nang làm đẹp</strong>
                            <span>Tổng hợp kiến thức chăm sóc da và tóc chuẩn khoa học thảo mộc</span>
                          </a>
                        </li>
                        <li>
                          <a href="product.html?id=22222222-2222-4222-8222-222222222203" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Bí quyết dưỡng sáng da từ củ nghệ tươi</strong>
                            <span>Chu trình làm mờ thâm mụn với Sữa rửa mặt hạt nghệ &amp; Kem nghệ 7g</span>
                          </a>
                        </li>
                        <li>
                          <a href="product.html?id=22222222-2222-4222-8222-222222222206" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Phục hồi tóc khô xơ với Hoa Bưởi &amp; Bồ Kết</strong>
                            <span>Cách kết hợp dầu gội thảo mộc và lotion xịt dưỡng kích thích mọc tóc</span>
                          </a>
                        </li>
                        <li>
                          <a href="product.html?id=22222222-2222-4222-8222-222222222201" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Massage săn chắc cơ thể từ Gừng &amp; Tảo nâu</strong>
                            <span>Liệu pháp thư giãn, giữ ấm và dưỡng ẩm làn da cơ thể tại nhà</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/products/SP-KemMassage.jpg" alt="Kem Massage Gừng Tảo Nâu" />
                      <strong style="font-size: 13.5px;">Cẩm Nang Thảo Dược Việt</strong>
                      <span class="text-muted" style="font-size: 12px; line-height: 1.4;">Mẹo chăm sóc sắc đẹp tự nhiên được cập nhật mỗi tuần.</span>
                      <a href="index.html#mona-sec-blog" class="btn btn-primary btn-sm" data-close-cat-menu>Đọc bài viết</a>
                    </div>
                  </div>
                </li>

                <!-- 5. LIÊN HỆ -->
                <li class="nav-cat-item">
                  <a href="#site-footer" class="nav-cat-primary-link" data-close-cat-menu>
                    <span class="nav-cat-icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                      </svg>
                    </span>
                    <div class="nav-cat-text">
                      <strong>Liên hệ</strong>
                      <span>Hotline &amp; Hỗ trợ khách hàng</span>
                    </div>
                    <svg class="nav-cat-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </a>

                  <!-- Flyout khi hover vào "Liên hệ" (Không có icon ở đầu) -->
                  <div class="nav-cat-flyout" aria-label="Thông tin liên hệ Thorakao">
                    <div class="nav-flyout-main">
                      <h3 class="mega-col-title">Kênh liên hệ &amp; Chăm sóc khách hàng</h3>
                      <ul class="nav-flyout-list">
                        <li>
                          <a href="tel:02838325946" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Tổng đài tư vấn: (+84) ${escapeHtml(hotline)}</strong>
                            <span>Hỗ trợ đặt hàng và tư vấn sản phẩm (08:00 – 17:30, Thứ 2 – Thứ 7)</span>
                          </a>
                        </li>
                        <li>
                          <a href="mailto:${escapeHtml(supportEmail)}" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Email CSKH: ${escapeHtml(supportEmail)}</strong>
                            <span>Giải đáp thắc mắc về đơn hàng, đại lý và chính sách đổi trả</span>
                          </a>
                        </li>
                        <li>
                          <a href="#site-footer" class="nav-flyout-link" data-close-cat-menu>
                            <strong>Trụ sở chính tại TP. Hồ Chí Minh</strong>
                            <span>241Bis Cách Mạng Tháng Tám, Phường 4, Quận 3, TP. Hồ Chí Minh</span>
                          </a>
                        </li>
                      </ul>
                    </div>

                    <div class="mega-promo-card">
                      <img src="assets/images/logo/logo.png" alt="Thorakao Việt Nam" style="height: 64px; object-fit: contain;" />
                      <strong style="font-size: 13.5px;">Hỗ Trợ Trực Tuyến</strong>
                      <span class="text-muted" style="font-size: 12px; line-height: 1.4;">Cam kết sản phẩm chính hãng 100% từ Công ty Lan Hảo.</span>
                      <a href="tel:02838325946" class="btn btn-primary btn-sm" data-close-cat-menu>Gọi ngay</a>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </nav>

        <div class="header-actions">
          <form class="header-search-form" action="products.html" method="GET" role="search">
            <label for="header-search-input" class="sr-only">Tìm kiếm sản phẩm Thorakao</label>
            <input
              type="search"
              id="header-search-input"
              name="q"
              class="header-search-input"
              placeholder="Tìm kem nghệ, dầu gội bưởi..."
              value="${escapeHtml(currentQuery)}"
            />
            <button type="submit" class="header-search-btn" aria-label="Tìm kiếm">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <circle cx="11" cy="11" r="7"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>
          </form>

          <a href="login.html" id="header-account-link" class="header-icon-btn ${activeNav === 'auth' ? 'is-active' : ''}" title="Khu vực Quản trị (Admin)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <span class="header-action-text" id="header-account-label">Quản trị</span>
          </a>

          <a href="cart.html" class="header-icon-btn header-cart-link" aria-label="Giỏ hàng">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            <span class="header-action-text">Giỏ hàng</span>
            <span class="cart-badge" id="header-cart-badge">${cartQty}</span>
          </a>

          <button
            type="button"
            class="mobile-menu-toggle"
            id="mobile-menu-toggle"
            aria-label="Mở menu danh mục"
            aria-expanded="false"
            aria-controls="mobile-nav-drawer"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <!-- Menu di động -->
      <div class="mobile-nav-drawer" id="mobile-nav-drawer">
        <form class="header-search-form" style="width: 100%;" action="products.html" method="GET" role="search">
          <label for="mobile-search-input" class="sr-only">Tìm kiếm sản phẩm</label>
          <input
            type="search"
            id="mobile-search-input"
            name="q"
            class="header-search-input"
            placeholder="Tìm kiếm sản phẩm Thorakao..."
            value="${escapeHtml(currentQuery)}"
          />
          <button type="submit" class="header-search-btn" aria-label="Tìm kiếm">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
        </form>
        <nav class="mobile-nav-list" aria-label="Danh mục di động">
          <div style="font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: var(--color-primary); padding: 8px 12px 2px;">
            Danh mục
          </div>
          <a href="index.html#home_ii_down_page" data-close-mobile-menu>Giới thiệu</a>
          <a href="products.html" class="${activeNav === 'products' ? 'is-active' : ''}" data-close-mobile-menu>Sản phẩm</a>
          <a href="products.html?category=cham-soc-da-mat" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Chăm sóc da mặt</a>
          <a href="products.html?category=cham-soc-toc" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Chăm sóc tóc</a>
          <a href="products.html?category=cham-soc-co-the" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Chăm sóc cơ thể</a>
          <a href="products.html?category=lam-sach-rua-mat" style="padding-left: 24px; font-weight: 500;" data-close-mobile-menu>— Sữa rửa mặt</a>
          <a href="index.html#mona-sec-uu-dai" data-close-mobile-menu>Ưu đãi</a>
          <a href="index.html#mona-sec-blog" data-close-mobile-menu>Tin tức</a>
          <a href="#site-footer" data-close-mobile-menu>Liên hệ</a>
          <a href="login.html" id="mobile-account-link" data-close-mobile-menu>Khu vực Quản trị (Admin)</a>
        </nav>
      </div>
    </header>
  `;

  // Xử lý ghim cố định thanh điều hướng (position: fixed top: 0) ngay khi lăn chuột qua thanh topbar
  const siteHeader = document.getElementById('site-header');
  const topBar = document.getElementById('mona-header-top');
  const placeholder = document.getElementById('site-header-placeholder');

  const onScroll = () => {
    if (!siteHeader) return;
    const threshold = topBar && topBar.offsetHeight > 0 ? topBar.offsetHeight : 1;
    if (window.scrollY >= threshold) {
      if (!siteHeader.classList.contains('is-fixed')) {
        if (placeholder) {
          placeholder.style.height = `${siteHeader.offsetHeight}px`;
          placeholder.classList.add('is-active');
        }
        siteHeader.classList.add('is-fixed', 'is-scrolled');
      }
    } else {
      if (siteHeader.classList.contains('is-fixed')) {
        siteHeader.classList.remove('is-fixed', 'is-scrolled');
        if (placeholder) {
          placeholder.style.height = '0px';
          placeholder.classList.remove('is-active');
        }
      }
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  // Xử lý đóng/mở nút "Danh mục" trên Desktop (hỗ trợ cả click lẫn hover và phím Escape)
  const catWrap = document.getElementById('nav-category-wrap');
  const catBtn = document.getElementById('nav-category-btn');
  if (catWrap && catBtn) {
    catBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = catWrap.classList.toggle('is-open');
      catBtn.setAttribute('aria-expanded', String(isOpen));
    });

    catWrap.querySelectorAll('[data-close-cat-menu]').forEach((link) => {
      link.addEventListener('click', () => {
        catWrap.classList.remove('is-open');
        catBtn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', (e) => {
      if (!catWrap.contains(e.target)) {
        catWrap.classList.remove('is-open');
        catBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        catWrap.classList.remove('is-open');
        catBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Menu drawer trên Mobile
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-nav-drawer');
  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
    drawer.querySelectorAll('[data-close-mobile-menu]').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  window.addEventListener('thorakao:cart-updated', (e) => {
    const qty = String(e.detail?.totalQuantity ?? getCartTotalQuantity());
    const badge = document.getElementById('header-cart-badge');
    const topCount = document.getElementById('top-cart-count');
    if (badge) badge.textContent = qty;
    if (topCount) topCount.textContent = qty;
  });

  try {
    const adminSession = await getCurrentAdminSession();
    if (adminSession) {
      const isInsideAdmin = window.location.pathname.replace(/\\/g, '/').includes('/admin/');
      const adminUrl = isInsideAdmin ? 'index.html' : 'admin/index.html';
      const displayName = `Admin (${adminSession.role.toUpperCase()})`;
      const accountLink = document.getElementById('header-account-link');
      const accountLabel = document.getElementById('header-account-label');
      const topAuthLink = document.getElementById('top-auth-link');
      const topAuthLabel = document.getElementById('top-auth-label');
      const mobileLink = document.getElementById('mobile-account-link');
      if (accountLink) accountLink.href = adminUrl;
      if (accountLabel) accountLabel.textContent = displayName;
      if (topAuthLink) topAuthLink.href = adminUrl;
      if (topAuthLabel) topAuthLabel.textContent = displayName;
      if (mobileLink) mobileLink.href = adminUrl;
    }
  } catch {
    // Guest user
  }
}

  // --- MODULE: js\components\footer.js ---
/**
 * Component SiteFooter (js/components/footer.js)
 * Bố cục theo SEC 22, SEC 23 & SEC 25-29 của https://sacdep24.monamedia.net/:
 * 1. Dải 4 Cam kết Dịch vụ (Giao hàng nhanh, Hỗ trợ 24/7, Thanh toán an toàn, Đổi trả / Chính hãng)
 * 2. Dải 6 Hình ảnh sản phẩm Visual Showcase (Instagram/Product Gallery Strip)
 * 3. Footer 4 cột nền tối sang trọng (Thương hiệu, Danh mục, Hỗ trợ khách hàng, Liên hệ)
 */

function initSiteFooter() {
  const footerMount = document.getElementById('site-footer-mount');
  if (!footerMount) return;

  const hotline = APP_CONFIG?.CONTACT_INFO?.hotline || '(028) 3832 5946';
  const supportEmail = APP_CONFIG?.CONTACT_INFO?.supportEmail || 'huuthinhit2203@gmail.com';
  const address =
    APP_CONFIG?.CONTACT_INFO?.address ||
    '241bis Cách Mạng Tháng Tám, Phường 4, Quận 3, TP. Hồ Chí Minh';

  footerMount.innerHTML = `
    <!-- SEC 22: 4 Cam kết dịch vụ trước Footer -->
    <section class="service-guarantees-strip" aria-label="Cam kết dịch vụ Thorakao">
      <div class="container service-guarantees-grid">
        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="1" y="3" width="15" height="13"></rect>
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
              <circle cx="5.5" cy="18.5" r="2.5"></circle>
              <circle cx="18.5" cy="18.5" r="2.5"></circle>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">Giao Hàng Nhanh Chóng</h3>
            <p class="service-guarantee-desc">Miễn phí vận chuyển cho đơn từ 200.000 ₫. Đơn dưới 200.000 ₫ phí ship tiêu chuẩn 35.000 ₫.</p>
          </div>
        </div>

        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">Hỗ Trợ Khách Hàng 24/7</h3>
            <p class="service-guarantee-desc">Đội ngũ tư vấn luôn sẵn sàng giải đáp thắc mắc về cách chăm sóc da và tóc thảo mộc.</p>
          </div>
        </div>

        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">Thanh Toán An Toàn 100%</h3>
            <p class="service-guarantee-desc">Giá bán, tồn kho và phí giao hàng được xác minh tự động phía máy chủ với Supabase RLS.</p>
          </div>
        </div>

        <div class="service-guarantee-card">
          <div class="service-guarantee-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
          </div>
          <div>
            <h3 class="service-guarantee-title">100% Chính Hãng Thorakao</h3>
            <p class="service-guarantee-desc">Sản phẩm thảo mộc truyền thống Việt Nam đã được kiểm nghiệm chất lượng an toàn cho làn da.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- SEC 23: Visual Gallery Strip 6 cột giống Instagram Strip của sacdep24.monamedia.net -->
    <div class="insta-gallery-strip" aria-label="Bộ sưu tập hình ảnh sản phẩm Thorakao">
      <a href="product.html?id=22222222-2222-4222-8222-222222222203" class="insta-gallery-item">
        <img src="assets/images/products/kem-nghe-7g.jpg" alt="Kem Nghệ Thorakao 7g" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Nghệ Thorakao 7g</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222205" class="insta-gallery-item">
        <img src="assets/images/products/dau-goi-hoa-buoi-400ml.png" alt="Dầu Gội Hoa Bưởi 400ml" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Dầu Gội Hoa Bưởi 400ml</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222201" class="insta-gallery-item">
        <img src="assets/images/products/SP-KemMassage.jpg" alt="Kem Massage Gừng 200g" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Massage Gừng 200g</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222202" class="insta-gallery-item">
        <img src="assets/images/products/SP-kemnutgot.jpg" alt="Kem Ngừa Nứt Gót Chân 50g" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Ngừa Nứt Gót Chân 50g</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222206" class="insta-gallery-item">
        <img src="assets/images/products/lotion-duong-toc-buoi-150ml.png" alt="Lotion Tinh Dầu Bưởi 150ml" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Lotion Tinh Dầu Bưởi 150ml</span></div>
      </a>
      <a href="product.html?id=22222222-2222-4222-8222-222222222210" class="insta-gallery-item">
        <img src="assets/images/products/kem-sua-de-ngoc-trai-30g.jpg" alt="Kem Dưỡng Sữa Dê & Ngọc Trai" loading="lazy" />
        <div class="insta-gallery-overlay"><span>Kem Dưỡng Sữa Dê &amp; Ngọc Trai</span></div>
      </a>
    </div>

    <!-- SEC 25-29: Footer 4 cột sang trọng của sacdep24.monamedia.net -->
    <footer class="site-footer" id="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="index.html" class="footer-brand-logo-box">
              <img src="assets/images/logo/logo.png" alt="Logo Thorakao" width="160" height="38" loading="lazy" />
            </a>
            <p class="footer-desc">
              Thorakao — Thương hiệu mỹ phẩm thiên nhiên truyền thống Việt Nam với hơn 65 năm đồng hành chăm sóc làn da và mái tóc từ tinh chất Nghệ tươi, Hoa Bưởi, Bồ Kết, Gừng tươi và Tinh dầu Mù U.
            </p>
          </div>

          <div>
            <h3 class="footer-heading">Danh mục</h3>
            <ul class="footer-links">
              <li><a href="index.html">Trang chủ</a></li>
              <li><a href="index.html#home_ii_down_page">Giới thiệu thương hiệu</a></li>
              <li><a href="products.html">Tất cả sản phẩm</a></li>
              <li><a href="products.html?category=cham-soc-da-mat">Chăm sóc da mặt</a></li>
              <li><a href="products.html?category=cham-soc-toc">Chăm sóc tóc thảo dược</a></li>
              <li><a href="products.html?category=cham-soc-co-the">Chăm sóc cơ thể &amp; Gót chân</a></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Hỗ trợ khách hàng</h3>
            <ul class="footer-links">
              <li><a href="cart.html">Giỏ hàng &amp; Phí vận chuyển</a></li>
              <li><a href="account.html">Theo dõi đơn hàng</a></li>
              <li><a href="checkout.html">Phương thức thanh toán</a></li>
              <li><a href="register.html">Đăng ký thành viên</a></li>
              <li><span>Chính sách giao hàng: Miễn phí từ 200.000 ₫</span></li>
            </ul>
          </div>

          <div>
            <h3 class="footer-heading">Liên hệ</h3>
            <ul class="footer-links">
              <li class="footer-contact-row">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
                <span>Địa chỉ: ${escapeHtml(address)}</span>
              </li>
              <li class="footer-contact-row">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </svg>
                <a href="tel:02838325946">(+84) ${escapeHtml(hotline)}</a>
              </li>
              <li class="footer-contact-row">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a>
              </li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} Thorakao Vietnam — Công ty TNHH Sản Xuất Mỹ Phẩm Lan Hảo.</span>
          <span>Bảo mật dữ liệu với Supabase Row Level Security (RLS) &amp; Edge Functions.</span>
        </div>
      </div>
    </footer>
  `;
}

  const pageId = document.body.getAttribute("data-page");
  const adminPageId = document.body.getAttribute("data-admin-page");
  if (pageId === 'home') { (function() {
/**
 * Controller Trang chủ (js/pages/home.js)
 * - Hero Slider thiết kế giống 100% bố cục Banner của https://sacdep24.monamedia.net/
 *   (wdt-home-slider-style-1 + 2 nút CTA #B67E53 / #86B85E + Mũi tên Chevron SVG lớn +
 *   Huy hiệu tròn xoay 360 độ góc phải dưới + Thanh dọc động SCROLL DOWN góc trái dưới)
 * - Giữ nguyên 3 hình Banner-1.png, Banner-2.png, Banner-3.png của người dùng làm nền full-width.
 */

let allHomeProducts = [];
let heroSlideIndex = 0;
let heroIntervalId = null;

function renderHeroSlider(banners) {
  const heroMount = document.getElementById('hero-banner-mount');
  if (!heroMount) return;

  const b1 = banners.find((b) => b.placement === 'hero') || banners[0] || {};
  const b2 = banners.find((b) => b.placement === 'middle') || banners[1] || {};
  const b3 = banners.find((b) => b.placement === 'promotion') || banners[2] || {};

  const slides = [
    {
      titleLine1: 'Sản Phẩm',
      titleLine2: 'Từ Thiên Nhiên',
      btn1Text: 'Mua Ngay',
      btn1Url: b1.target_url || 'products.html?category=cham-soc-toc',
      btn2Text: 'Liên hệ ngay',
      btn2Url: '#site-footer',
      bgImage: 'assets/images/banners/Banner-1.png'
    },
    {
      titleLine1: 'Làm Đẹp Tự Nhiên',
      titleLine2: 'Được Chứng Nhận',
      btn1Text: 'Mua Ngay',
      btn1Url: b2.target_url || 'products.html?category=lam-sach-rua-mat',
      btn2Text: 'Miễn Ship 200K',
      btn2Url: 'products.html',
      bgImage: 'assets/images/banners/Banner-2.png'
    },
    {
      titleLine1: 'Tinh Chất',
      titleLine2: 'Tự Nhiên',
      btn1Text: 'Mua Sắm Ngay',
      btn1Url: b3.target_url || 'products.html?category=cham-soc-da-mat',
      btn2Text: '100% Thảo Mộc',
      btn2Url: '#home_ii_down_page',
      bgImage: 'assets/images/banners/Banner-3.png'
    }
  ];

  heroMount.innerHTML = `
    <div class="wdt-hero-slider-holder">
      <!-- Nút mũi tên Chevron lớn bên trái (Trước) giống sacdep24.monamedia.net -->
      <button
        type="button"
        class="wdt-hero-arrow wdt-hero-arrow--prev"
        id="hero-prev-btn"
        aria-label="Trước"
        title="Trước"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M74.5,97L25.5,50L74.5,3" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
      </button>

      <!-- Nút mũi tên Chevron lớn bên phải (Sau) giống sacdep24.monamedia.net -->
      <button
        type="button"
        class="wdt-hero-arrow wdt-hero-arrow--next"
        id="hero-next-btn"
        aria-label="Sau"
        title="Sau"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M25.5,3l49.1,47L25.5,97" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
      </button>

      <!-- 3 Slides lấy hình Banner-1.png, Banner-2.png, Banner-3.png làm nền full-width -->
      ${slides
        .map(
          (sl, idx) => `
        <div
          class="wdt-hero-slide ${idx === 0 ? 'is-active' : ''}"
          data-hero-slide="${idx}"
          style="background-image: url('${escapeHtml(sl.bgImage)}');"
        >
          <div class="wdt-hero-overlay"></div>
          <div class="wdt-hero-inner-container">
            <div class="wdt-hero-left-col">
              <div class="wdt-heading-holder">
                <h2 class="wdt-heading-title-wrapper">
                  <span class="wdt-heading-title">${escapeHtml(sl.titleLine1)}</span>
                </h2>
                <div class="wdt-heading-content-wrapper">${escapeHtml(sl.titleLine2)}</div>
              </div>
              <div class="wdt-hero-btn-row">
                <a href="${escapeHtml(sl.btn1Url)}" class="wdt-hero-btn wdt-hero-btn--primary">
                  <span>${escapeHtml(sl.btn1Text)}</span>
                </a>
                <a href="${escapeHtml(sl.btn2Url)}" class="wdt-hero-btn wdt-hero-btn--secondary">
                  <span>${escapeHtml(sl.btn2Text)}</span>
                </a>
              </div>
            </div>
            <div></div>
          </div>
        </div>
      `
        )
        .join('')}

      <!-- Huy hiệu tròn xoay 360 độ góc phải dưới (wdt-rotate-image-style-1 của sacdep24.monamedia.net) -->
      <div class="wdt-rotate-image-style-1" aria-hidden="true">
        <div class="wdt-rotate-image-container">
          <div class="wdt-rotate-ring">
            <svg viewBox="0 0 200 200" width="190" height="190">
              <defs>
                <path id="thorakaoCirclePath" d="M 100, 100 m -74, 0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0" />
              </defs>
              <circle cx="100" cy="100" r="88" fill="rgba(24, 24, 24, 0.55)" stroke="rgba(255, 255, 255, 0.45)" stroke-width="1.5" />
              <text fill="#FFFFFF" font-size="12.2" font-weight="700" letter-spacing="3.1px">
                <textPath href="#thorakaoCirclePath" startOffset="0%">
                  THORAKAO VIETNAM &bull; 100% THẢO MỘC TỰ NHIÊN &bull;
                </textPath>
              </text>
            </svg>
          </div>
          <div class="wdt-rotate-center">
            <img src="assets/images/logo/logo.png" alt="Thorakao Emblem" />
          </div>
        </div>
      </div>

      <!-- Thanh dọc động Scroll Down góc trái dưới (wdt-scrol-down-arrow-style của sacdep24.monamedia.net) -->
      <div class="wdt-scrol-down-arrow-style">
        <a href="#home_ii_down_page" class="wdt-scrol-down-link">
          <span class="wdt-scrol-down-text">Scroll Down</span>
        </a>
      </div>

      <!-- Chấm chuyển slide -->
      <div class="wdt-hero-dots" role="tablist" aria-label="Chọn slide banner">
        ${slides
          .map(
            (_, idx) => `
          <button
            type="button"
            class="wdt-hero-dot ${idx === 0 ? 'is-active' : ''}"
            data-hero-dot="${idx}"
            aria-label="Banner ${idx + 1}"
          ></button>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  const setSlide = (nextIdx) => {
    heroSlideIndex = (nextIdx + slides.length) % slides.length;
    heroMount.querySelectorAll('[data-hero-slide]').forEach((el, idx) => {
      el.classList.toggle('is-active', idx === heroSlideIndex);
    });
    heroMount.querySelectorAll('[data-hero-dot]').forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === heroSlideIndex);
    });
  };

  const prevBtn = document.getElementById('hero-prev-btn');
  const nextBtn = document.getElementById('hero-next-btn');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      setSlide(heroSlideIndex - 1);
      restartTimer();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      setSlide(heroSlideIndex + 1);
      restartTimer();
    });
  }

  heroMount.querySelectorAll('[data-hero-dot]').forEach((dot) => {
    dot.addEventListener('click', () => {
      setSlide(Number(dot.getAttribute('data-hero-dot') || 0));
      restartTimer();
    });
  });

  function restartTimer() {
    if (heroIntervalId) clearInterval(heroIntervalId);
    heroIntervalId = setInterval(() => {
      setSlide(heroSlideIndex + 1);
    }, 6000);
  }
  restartTimer();
}

function renderDealBanner() {
  const promoMount = document.getElementById('promotion-banner-mount');
  if (!promoMount) return;

  promoMount.innerHTML = `
    <div class="mona-deal-banner-split">
      <div>
        <span class="sec-eyebrow">Ưu Đãi Trong Ngày</span>
        <h2 class="section-title">Miễn Phí Vận Chuyển Toàn Quốc Cho Đơn Từ 200.000 ₫</h2>
        <p>
          Đặt mua trực tuyến các sản phẩm chăm sóc da, tóc và cơ thể chính hãng Thorakao. Đơn hàng từ 200.000 ₫ được miễn phí giao hàng toàn quốc (đơn dưới 200.000 ₫ phí ship tiêu chuẩn 35.000 ₫).
        </p>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <a href="products.html" class="btn btn-gold">Mua Sắm Ngay</a>
          <a href="cart.html" class="btn btn-secondary">Kiểm tra giỏ hàng</a>
        </div>
      </div>
      <div style="display: flex; justify-content: center;">
        <img
          src="assets/images/banners/arch-trio-3.png"
          alt="Bộ sản phẩm ưu đãi Thorakao"
          style="max-height: 250px; width: auto; object-fit: contain; filter: drop-shadow(0 14px 26px rgba(0, 0, 0, 0.32));"
          loading="lazy"
        />
      </div>
    </div>
  `;
}

function renderDealTabProducts(categorySlug = '') {
  const dealProductsMount = document.getElementById('deal-tab-products-mount');
  if (!dealProductsMount) return;

  const filtered = categorySlug
    ? allHomeProducts.filter((p) => p.category_slug === categorySlug)
    : allHomeProducts;

  const displayList = filtered.slice(0, 4);
  if (displayList.length === 0) {
    dealProductsMount.innerHTML = renderEmptyState({
      title: 'Chưa có sản phẩm trong nhóm này',
      description: 'Vui lòng chọn tab danh mục khác.',
      ctaText: 'Xem tất cả sản phẩm',
      ctaHref: 'products.html'
    });
    return;
  }

  dealProductsMount.innerHTML = renderProductGrid(displayList);
  bindProductCardEvents(dealProductsMount);
}

function initDealTabs() {
  const tabsWrap = document.getElementById('home-deal-tabs');
  if (!tabsWrap) return;

  tabsWrap.querySelectorAll('[data-deal-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tabsWrap.querySelectorAll('[data-deal-cat]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const catSlug = btn.getAttribute('data-deal-cat') || '';
      renderDealTabProducts(catSlug);
    });
  });
}

async function loadHomePageData() {
  const productsMount = document.getElementById('featured-products-mount');

  if (productsMount) {
    productsMount.innerHTML = renderLoadingState('Đang tải bộ sưu tập mỹ phẩm Thorakao...');
  }

  try {
    const [banners, productResult] = await Promise.all([
      getBanners(),
      getProducts({ featuredOnly: false, page: 1, pageSize: 12 })
    ]);

    allHomeProducts = productResult.products || [];

    // 1. Render Full-Width Hero Slider chuẩn sacdep24.monamedia.net với Banner-1, Banner-2, Banner-3
    renderHeroSlider(banners);

    // 2. Render Promotion / Daily Deal Banner (SEC 16)
    renderDealBanner();

    // 3. Render Featured Products Grid (8 items = 2 rows of 4 columns on desktop)
    if (productsMount) {
      const featuredList = allHomeProducts.slice(0, 8);
      if (featuredList.length === 0) {
        productsMount.innerHTML = renderEmptyState({
          title: 'Chưa có sản phẩm nổi bật',
          description: 'Danh mục sản phẩm đang được cập nhật.',
          ctaText: 'Xem tất cả sản phẩm',
          ctaHref: 'products.html'
        });
      } else {
        productsMount.innerHTML = renderProductGrid(featuredList);
        bindProductCardEvents(productsMount);
      }
    }

    // 4. Render Deal Tabbed Products (SEC 17-19)
    renderDealTabProducts('');
    initDealTabs();
  } catch (err) {
    if (productsMount) {
      productsMount.innerHTML = renderErrorState({
        title: 'Không thể tải danh sách sản phẩm',
        description: err.message || 'Vui lòng kiểm tra kết nối và thử lại.',
        retryButtonId: 'btn-retry-home-products'
      });
      const retryBtn = document.getElementById('btn-retry-home-products');
      if (retryBtn) {
        retryBtn.addEventListener('click', loadHomePageData);
      }
    }
  }
}

onReady(() => {
  initSiteHeader('home');
  initSiteFooter();
  loadHomePageData();
});

  })(); }
  if (pageId === 'products') { (function() {
/**
 * Controller Trang Danh sách Sản phẩm (js/pages/products.js)
 * - Đồng bộ Sidebar danh mục bên trái + Pills danh mục bên trên + Tìm kiếm + Sắp xếp + Phân trang.
 */

const state = {
  categorySlug: getQueryParam('category') || '',
  search: getQueryParam('q') || '',
  sort: getQueryParam('sort') || 'default',
  page: Math.max(1, Number(getQueryParam('page') || 1)),
  pageSize: 9,
  categories: []
};

function syncUrlWithState() {
  const params = new URLSearchParams();
  if (state.categorySlug) params.set('category', state.categorySlug);
  if (state.search) params.set('q', state.search);
  if (state.sort && state.sort !== 'default') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', String(state.page));

  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  try {
    window.history.replaceState({}, '', nextUrl);
  } catch {
    // Bỏ qua nếu trình duyệt hạn chế replaceState trên file://
  }
}

function renderCategoryControls() {
  const pillsMount = document.getElementById('catalog-category-pills');
  const sidebarMount = document.getElementById('sidebar-category-list');
  const titleEl = document.getElementById('catalog-page-title');
  const breadcrumbCurrent = document.getElementById('breadcrumb-current-cat');

  const activeCat = state.categories.find((c) => c.slug === state.categorySlug);
  if (titleEl) {
    titleEl.textContent = activeCat ? activeCat.name : 'Tất cả sản phẩm Thorakao';
  }
  if (breadcrumbCurrent) {
    breadcrumbCurrent.textContent = activeCat ? activeCat.name : 'Sản phẩm';
  }

  if (pillsMount) {
    pillsMount.innerHTML = `
      <button
        type="button"
        class="category-pill ${state.categorySlug === '' ? 'is-active' : ''}"
        data-cat-slug=""
      >Tất cả</button>
      ${state.categories
        .map(
          (cat) => `
        <button
          type="button"
          class="category-pill ${state.categorySlug === cat.slug ? 'is-active' : ''}"
          data-cat-slug="${escapeHtml(cat.slug)}"
        >${escapeHtml(cat.name)}</button>
      `
        )
        .join('')}
    `;
  }

  if (sidebarMount) {
    sidebarMount.innerHTML = `
      <button
        type="button"
        class="sidebar-cat-btn ${state.categorySlug === '' ? 'is-active' : ''}"
        data-cat-slug=""
      >
        <span>Tất cả sản phẩm</span>
        <span>&rarr;</span>
      </button>
      ${state.categories
        .map(
          (cat) => `
        <button
          type="button"
          class="sidebar-cat-btn ${state.categorySlug === cat.slug ? 'is-active' : ''}"
          data-cat-slug="${escapeHtml(cat.slug)}"
        >
          <span>${escapeHtml(cat.name)}</span>
          <span>&rarr;</span>
        </button>
      `
        )
        .join('')}
    `;
  }

  document.querySelectorAll('[data-cat-slug]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.categorySlug = btn.getAttribute('data-cat-slug') || '';
      state.page = 1;
      syncUrlWithState();
      renderCategoryControls();
      loadCatalogProducts();
    });
  });
}

function renderPagination(totalPages) {
  const paginationMount = document.getElementById('catalog-pagination-mount');
  if (!paginationMount) return;

  if (totalPages <= 1) {
    paginationMount.innerHTML = '';
    return;
  }

  const buttons = [];
  buttons.push(`
    <button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>
      &laquo; Trước
    </button>
  `);

  for (let p = 1; p <= totalPages; p++) {
    buttons.push(`
      <button type="button" class="page-btn ${p === state.page ? 'is-active' : ''}" data-page="${p}">
        ${p}
      </button>
    `);
  }

  buttons.push(`
    <button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''}>
      Sau &raquo;
    </button>
  `);

  paginationMount.innerHTML = `<div class="pagination-bar">${buttons.join('')}</div>`;
  paginationMount.querySelectorAll('[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetPage = Number(btn.getAttribute('data-page'));
      if (targetPage >= 1 && targetPage <= totalPages && targetPage !== state.page) {
        state.page = targetPage;
        syncUrlWithState();
        loadCatalogProducts();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
}

async function loadCatalogProducts() {
  const gridMount = document.getElementById('catalog-products-mount');
  const countMount = document.getElementById('catalog-result-count');
  const paginationMount = document.getElementById('catalog-pagination-mount');

  if (!gridMount) return;
  gridMount.innerHTML = renderLoadingState('Đang tải danh sách sản phẩm...');
  if (paginationMount) paginationMount.innerHTML = '';

  try {
    const result = await getProducts({
      categorySlug: state.categorySlug,
      search: state.search,
      sort: state.sort,
      page: state.page,
      pageSize: state.pageSize
    });

    if (countMount) {
      countMount.textContent = `Hiển thị ${result.products.length} trên tổng số ${result.totalCount} sản phẩm`;
    }

    if (result.products.length === 0) {
      gridMount.innerHTML = renderEmptyState({
        title: 'Không tìm thấy sản phẩm phù hợp',
        description:
          'Không có sản phẩm nào khớp với từ khóa hoặc bộ lọc danh mục hiện tại. Vui lòng thử xóa bộ lọc.',
        ctaText: 'Xem tất cả sản phẩm',
        ctaHref: 'products.html'
      });
      return;
    }

    gridMount.innerHTML = renderProductGrid(result.products);
    bindProductCardEvents(gridMount);
    renderPagination(result.totalPages);
  } catch (err) {
    gridMount.innerHTML = renderErrorState({
      title: 'Lỗi tải danh sách sản phẩm',
      description: err.message || 'Không thể kết nối đến cơ sở dữ liệu.',
      retryButtonId: 'btn-retry-catalog'
    });
    const retryBtn = document.getElementById('btn-retry-catalog');
    if (retryBtn) retryBtn.addEventListener('click', loadCatalogProducts);
  }
}

async function initCatalogPage() {
  const searchInput = document.getElementById('catalog-search-input');
  const searchForm = document.getElementById('catalog-search-form');
  const sortSelect = document.getElementById('catalog-sort-select');

  if (searchInput) searchInput.value = state.search;
  if (sortSelect) sortSelect.value = state.sort;

  if (searchForm && searchInput) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      state.search = searchInput.value.trim();
      state.page = 1;
      syncUrlWithState();
      loadCatalogProducts();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      state.page = 1;
      syncUrlWithState();
      loadCatalogProducts();
    });
  }

  state.categories = await getCategories();
  renderCategoryControls();
  await loadCatalogProducts();
}

onReady(() => {
  initSiteHeader('products');
  initSiteFooter();
  initCatalogPage();
});

  })(); }
  if (pageId === 'product-detail') { (function() {
/**
 * Controller Trang Chi tiết Sản phẩm (js/pages/product-detail.js)
 * - Gallery ảnh chính + thumbnails
 * - Chọn số lượng, CTA "Mua ngay" và "Thêm vào giỏ hàng"
 * - Tabs: Giới thiệu, Công dụng, Tính năng, Thành phần, Hướng dẫn sử dụng, Lưu ý
 * - Gợi ý sản phẩm liên quan/mua kèm
 */

async function loadProductDetailPage() {
  const productId = getQueryParam('id') || getQueryParam('slug');
  const mainMount = document.getElementById('product-detail-mount');
  const relatedMount = document.getElementById('related-products-mount');
  const breadcrumbName = document.getElementById('breadcrumb-product-name');

  if (!mainMount) return;

  if (!productId) {
    mainMount.innerHTML = renderEmptyState({
      title: 'Không tìm thấy mã sản phẩm',
      description: 'Đường dẫn sản phẩm không hợp lệ hoặc đã bị thay đổi.',
      ctaText: 'Quay lại danh sách sản phẩm',
      ctaHref: 'products.html'
    });
    return;
  }

  mainMount.innerHTML = renderLoadingState('Đang tải thông tin chi tiết sản phẩm...');

  try {
    const [product, shippingSettings] = await Promise.all([
      getProductByIdOrSlug(productId),
      getShippingSettings()
    ]);

    if (!product) {
      mainMount.innerHTML = renderEmptyState({
        title: 'Sản phẩm không tồn tại',
        description: 'Sản phẩm bạn đang tìm kiếm không tồn tại hoặc đã ngừng kinh doanh.',
        ctaText: 'Xem tất cả sản phẩm',
        ctaHref: 'products.html'
      });
      return;
    }

    document.title = `${product.name} — Thorakao`;
    if (breadcrumbName) breadcrumbName.textContent = product.name;

    const isOutOfStock = product.stock_quantity <= 0;
    const images =
      product.images && product.images.length > 0
        ? product.images
        : [{ image_url: product.primary_image_url, alt_text: product.name }];

    const thumbsHtml =
      images.length > 1
        ? `
        <div class="gallery-thumbs" role="list">
          ${images
            .map(
              (img, idx) => `
            <button
              type="button"
              class="gallery-thumb-btn ${idx === 0 ? 'is-active' : ''}"
              data-thumb-src="${escapeHtml(img.image_url)}"
              data-thumb-alt="${escapeHtml(img.alt_text || product.name)}"
              aria-label="Xem ảnh ${idx + 1}"
            >
              <img src="${escapeHtml(img.image_url)}" alt="${escapeHtml(img.alt_text || product.name)}" />
            </button>
          `
            )
            .join('')}
        </div>
      `
        : '';

    const demoNoticeHtml = product.is_demo
      ? `
        <div class="alert-box alert-warning">
          <strong>Lưu ý dữ liệu mẫu:</strong> Đây là sản phẩm placeholder minh họa bố cục website. Chủ website cần cập nhật thông tin, hình ảnh và giá bán chính thức trong Supabase.
        </div>
      `
      : '';

    const compareHtml =
      product.compare_at_price_vnd && product.compare_at_price_vnd > product.price_vnd
        ? `<span class="price-compare" style="font-size: 16px;">${formatCurrencyVnd(product.compare_at_price_vnd)}</span>`
        : '';

    mainMount.innerHTML = `
      <div class="product-detail-layout">
        <div class="product-gallery">
          <div class="gallery-main-frame">
            <img
              id="gallery-main-image"
              src="${escapeHtml(images[0].image_url)}"
              alt="${escapeHtml(images[0].alt_text || product.name)}"
              class="gallery-main-img"
            />
          </div>
          ${thumbsHtml}
        </div>

        <div class="product-info-panel">
          <div class="product-detail-meta">
            <span>Danh mục: <a href="products.html?category=${encodeURIComponent(product.category_slug)}" class="text-primary"><strong>${escapeHtml(product.category_name)}</strong></a></span>
            ${product.sku ? `<span>| Mã SKU: <strong>${escapeHtml(product.sku)}</strong></span>` : ''}
            <span class="badge ${isOutOfStock ? 'badge-out-of-stock' : 'badge-in-stock'}">
              ${isOutOfStock ? 'Hết hàng' : `Còn hàng (${product.stock_quantity})`}
            </span>
          </div>

          <h1 class="product-detail-title">${escapeHtml(product.name)}</h1>

          ${demoNoticeHtml}

          <div class="product-detail-price-box">
            <span class="product-detail-price">${formatCurrencyVnd(product.price_vnd)}</span>
            ${compareHtml}
          </div>

          <p class="product-detail-short-desc">
            ${escapeHtml(product.short_description || product.description || '')}
          </p>

          ${renderShippingNotice({
            subtotalVnd: product.price_vnd,
            freeShippingThresholdVnd: shippingSettings.free_shipping_threshold_vnd,
            standardShippingFeeVnd: shippingSettings.standard_shipping_fee_vnd
          })}

          <div class="product-purchase-row">
            <label for="detail-qty-input" style="font-weight: 700; font-size: 14.5px;">Số lượng:</label>
            ${renderQuantitySelector({
              id: 'detail-qty-input',
              value: 1,
              min: 1,
              max: Math.max(1, product.stock_quantity),
              disabled: isOutOfStock,
              productId: product.id
            })}
          </div>

          <div class="product-cta-group">
            <button
              type="button"
              id="btn-buy-now"
              class="btn btn-primary"
              ${isOutOfStock ? 'disabled title="Sản phẩm hiện đang hết hàng"' : ''}
            >
              ${isOutOfStock ? 'Tạm hết hàng' : 'Mua ngay'}
            </button>
            <button
              type="button"
              id="btn-add-to-cart-detail"
              class="btn btn-secondary"
              ${isOutOfStock ? 'disabled title="Sản phẩm hiện đang hết hàng"' : ''}
            >
              Thêm vào giỏ hàng
            </button>
          </div>
        </div>
      </div>

      <section class="product-tabs-section" aria-label="Thông tin chi tiết sản phẩm">
        <div class="product-tabs-nav" role="tablist">
          <button type="button" class="product-tab-btn is-active" role="tab" aria-selected="true" data-tab-target="tab-intro">Giới thiệu</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-benefits">Công dụng</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-features">Tính năng</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-ingredients">Thành phần</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-usage">Hướng dẫn sử dụng</button>
          <button type="button" class="product-tab-btn" role="tab" aria-selected="false" data-tab-target="tab-caution">Lưu ý</button>
        </div>

        <div id="tab-intro" class="product-tab-panel is-active" role="tabpanel">${escapeHtml(product.description || 'TODO — cần chủ website cung cấp nội dung giới thiệu chi tiết.')}</div>
        <div id="tab-benefits" class="product-tab-panel" role="tabpanel">${escapeHtml(product.benefits || 'TODO — cần chủ website cung cấp thông tin công dụng đã xác nhận.')}</div>
        <div id="tab-features" class="product-tab-panel" role="tabpanel">${escapeHtml(product.features || 'TODO — cần chủ website cung cấp thông tin tính năng sản phẩm.')}</div>
        <div id="tab-ingredients" class="product-tab-panel" role="tabpanel">${escapeHtml(product.ingredients || 'TODO — cần chủ website cung cấp bảng thành phần chính thức.')}</div>
        <div id="tab-usage" class="product-tab-panel" role="tabpanel">${escapeHtml(product.usage_instructions || 'TODO — cần chủ website cung cấp hướng dẫn sử dụng.')}</div>
        <div id="tab-caution" class="product-tab-panel" role="tabpanel">${escapeHtml(product.caution_notes || 'Chỉ dùng ngoài da. Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.')}</div>
      </section>
    `;

    // Gắn sự kiện đổi ảnh Gallery
    const mainImg = document.getElementById('gallery-main-image');
    mainMount.querySelectorAll('[data-thumb-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mainMount
          .querySelectorAll('[data-thumb-src]')
          .forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (mainImg) {
          mainImg.src = btn.getAttribute('data-thumb-src') || '';
          mainImg.alt = btn.getAttribute('data-thumb-alt') || product.name;
        }
      });
    });

    // Gắn sự kiện QuantitySelector
    bindQuantitySelectors(mainMount);

    // Gắn sự kiện Tabs
    mainMount.querySelectorAll('[data-tab-target]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const targetId = tabBtn.getAttribute('data-tab-target');
        mainMount.querySelectorAll('[data-tab-target]').forEach((b) => {
          b.classList.remove('is-active');
          b.setAttribute('aria-selected', 'false');
        });
        mainMount.querySelectorAll('.product-tab-panel').forEach((p) => {
          p.classList.remove('is-active');
        });
        tabBtn.classList.add('is-active');
        tabBtn.setAttribute('aria-selected', 'true');
        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('is-active');
      });
    });

    // Gắn sự kiện Thêm vào giỏ & Mua ngay
    const qtyInput = document.getElementById('detail-qty-input');
    const addBtn = document.getElementById('btn-add-to-cart-detail');
    const buyNowBtn = document.getElementById('btn-buy-now');

    if (addBtn && !isOutOfStock) {
      addBtn.addEventListener('click', () => {
        const qty = Math.max(1, Number(qtyInput?.value || 1));
        try {
          const res = addToCart(product.id, qty, product.stock_quantity);
          if (res.capped) {
            showToast(res.message, 'info');
          } else {
            showToast(`Đã thêm ${qty} "${product.name}" vào giỏ hàng.`, 'success');
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    if (buyNowBtn && !isOutOfStock) {
      buyNowBtn.addEventListener('click', () => {
        const qty = Math.max(1, Number(qtyInput?.value || 1));
        try {
          addToCart(product.id, qty, product.stock_quantity);
          window.location.href = 'checkout.html';
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    // Tải sản phẩm gợi ý mua kèm / liên quan
    if (relatedMount) {
      const suggestions = await getSuggestedProducts({
        excludeIds: [product.id],
        limit: 4
      });
      if (suggestions.length > 0) {
        relatedMount.innerHTML = renderProductGrid(suggestions);
        bindProductCardEvents(relatedMount);
      } else {
        relatedMount.innerHTML = '';
      }
    }
  } catch (err) {
    mainMount.innerHTML = renderErrorState({
      title: 'Lỗi tải chi tiết sản phẩm',
      description: err.message || 'Vui lòng thử lại.',
      retryButtonId: 'btn-retry-detail'
    });
    const retryBtn = document.getElementById('btn-retry-detail');
    if (retryBtn) retryBtn.addEventListener('click', loadProductDetailPage);
  }
}

onReady(() => {
  initSiteHeader('products');
  initSiteFooter();
  loadProductDetailPage();
});

  })(); }
  if (pageId === 'cart') { (function() {
/**
 * Controller Trang Giỏ hàng (js/pages/cart.js)
 * - Hiển thị sản phẩm, tăng/giảm số lượng, xóa từng sản phẩm, xóa toàn bộ giỏ (có ModalConfirm).
 * - Hiển thị điều kiện miễn phí vận chuyển từ 200.000 VNĐ (dưới 200.000 VNĐ phí ship 35.000 VNĐ).
 * - Khối gợi ý sản phẩm mua kèm.
 */

async function renderCartPage() {
  const cartMount = document.getElementById('cart-content-mount');
  const suggestionsMount = document.getElementById('cart-suggestions-mount');
  if (!cartMount) return;

  cartMount.innerHTML = renderLoadingState('Đang đồng bộ giá và tồn kho giỏ hàng...');

  try {
    const cart = await getHydratedCart();

    if (cart.items.length === 0) {
      cartMount.innerHTML = renderEmptyState({
        title: 'Giỏ hàng của bạn đang trống',
        description:
          'Hãy khám phá các sản phẩm chăm sóc da, cơ thể và tóc từ thảo mộc thiên nhiên của Thorakao.',
        ctaText: 'Tiếp tục mua sắm',
        ctaHref: 'products.html'
      });
    } else {
      const itemsHtml = cart.items
        .map((item) => {
          const detailUrl = `product.html?id=${encodeURIComponent(item.productId)}`;
          return `
            <div class="cart-item-row" data-cart-row="${escapeHtml(item.productId)}">
              <a href="${detailUrl}" class="cart-item-thumb">
                <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.imageAlt)}" />
              </a>
              <div class="cart-item-info">
                <a href="${detailUrl}" class="cart-item-title">${escapeHtml(item.name)}</a>
                <div class="cart-item-unit-price">Đơn giá: <strong>${formatCurrencyVnd(item.unitPriceVnd)}</strong></div>
                ${
                  item.isOutOfStock
                    ? '<span class="text-error" style="font-size: 13px; font-weight: 700;">Sản phẩm này vừa hết hàng — vui lòng xóa khỏi giỏ</span>'
                    : `<span class="text-muted" style="font-size: 12.5px;">Kho còn: ${item.stockQuantity}</span>`
                }
              </div>
              <div>
                ${renderQuantitySelector({
                  value: item.quantity,
                  min: 1,
                  max: Math.max(1, item.stockQuantity),
                  disabled: item.isOutOfStock,
                  productId: item.productId
                })}
              </div>
              <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 6px;">
                <div class="cart-item-subtotal">${formatCurrencyVnd(item.lineTotalVnd)}</div>
                <button
                  type="button"
                  class="cart-item-remove"
                  data-remove-item="${escapeHtml(item.productId)}"
                  data-remove-name="${escapeHtml(item.name)}"
                >Xóa</button>
              </div>
            </div>
          `;
        })
        .join('');

      const hasOutOfStock = cart.items.some((it) => it.isOutOfStock);

      cartMount.innerHTML = `
        ${renderShippingNotice({
          subtotalVnd: cart.subtotalVnd,
          freeShippingThresholdVnd: cart.freeShippingThresholdVnd,
          standardShippingFeeVnd: cart.standardShippingFeeVnd
        })}

        <div class="cart-layout">
          <div class="cart-items-panel">
            <div class="cart-panel-header">
              <strong>Danh sách sản phẩm (${cart.items.length} mặt hàng)</strong>
              <button type="button" id="btn-clear-cart" class="btn btn-outline-gray btn-sm">
                Xóa toàn bộ giỏ hàng
              </button>
            </div>
            <div class="cart-item-list">
              ${itemsHtml}
            </div>
          </div>

          <aside class="cart-summary-card" aria-label="Tóm tắt đơn hàng">
            <h2 class="cart-summary-title">Tóm tắt đơn hàng</h2>
            <div class="summary-row">
              <span>Tạm tính hàng hóa</span>
              <strong>${formatCurrencyVnd(cart.subtotalVnd)}</strong>
            </div>
            <div class="summary-row">
              <span>Phí vận chuyển</span>
              <strong>${
                cart.isFreeShipping
                  ? '<span class="text-success">Miễn phí (0 ₫)</span>'
                  : formatCurrencyVnd(cart.shippingFeeVnd)
              }</strong>
            </div>
            <div class="summary-row summary-row--total">
              <span>Tổng thanh toán</span>
              <span class="summary-val">${formatCurrencyVnd(cart.totalVnd)}</span>
            </div>
            <p class="form-hint" style="margin-top: 8px;">
              * Miễn phí vận chuyển cho đơn từ ${formatCurrencyVnd(cart.freeShippingThresholdVnd)}. Giá cuối cùng được xác minh tự động trên máy chủ khi đặt hàng.
            </p>
            <div class="cart-summary-actions">
              <a
                href="${hasOutOfStock ? '#' : 'checkout.html'}"
                id="btn-proceed-checkout"
                class="btn btn-primary btn-block ${hasOutOfStock ? 'is-disabled' : ''}"
                ${hasOutOfStock ? 'aria-disabled="true"' : ''}
              >
                Tiến hành đặt hàng
              </a>
              <a href="products.html" class="btn btn-outline-gray btn-block">
                Tiếp tục mua sắm
              </a>
            </div>
          </aside>
        </div>
      `;

      // Sự kiện tăng/giảm số lượng
      bindQuantitySelectors(cartMount, async ({ productId, quantity }) => {
        const target = cart.items.find((it) => it.productId === productId);
        updateCartItemQuantity(productId, quantity, target?.stockQuantity || 99);
        await renderCartPage();
      });

      // Sự kiện xóa từng sản phẩm
      cartMount.querySelectorAll('[data-remove-item]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const pid = btn.getAttribute('data-remove-item');
          const pname = btn.getAttribute('data-remove-name') || 'sản phẩm';
          removeCartItem(pid);
          showToast(`Đã xóa "${pname}" khỏi giỏ hàng.`, 'info');
          await renderCartPage();
        });
      });

      // Sự kiện xóa toàn bộ giỏ hàng có hộp thoại xác nhận
      const clearBtn = document.getElementById('btn-clear-cart');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          showConfirmModal({
            title: 'Xóa toàn bộ giỏ hàng?',
            message: 'Tất cả sản phẩm đang chọn trong giỏ hàng sẽ bị xóa. Bạn có chắc chắn muốn tiếp tục?',
            confirmText: 'Xóa toàn bộ',
            cancelText: 'Giữ lại',
            onConfirm: async () => {
              clearCart();
              showToast('Đã xóa toàn bộ giỏ hàng.', 'info');
              await renderCartPage();
            }
          });
        });
      }

      const proceedBtn = document.getElementById('btn-proceed-checkout');
      if (proceedBtn && hasOutOfStock) {
        proceedBtn.addEventListener('click', (e) => {
          e.preventDefault();
          showToast('Vui lòng xóa sản phẩm đã hết hàng khỏi giỏ trước khi đặt hàng.', 'error');
        });
      }
    }

    // Khối gợi ý sản phẩm mua kèm
    if (suggestionsMount) {
      const excludeIds = cart.items.map((it) => it.productId);
      const suggestions = await getSuggestedProducts({ excludeIds, limit: 4 });
      if (suggestions.length > 0) {
        suggestionsMount.innerHTML = renderProductGrid(suggestions);
        bindProductCardEvents(suggestionsMount);
      } else {
        suggestionsMount.innerHTML = '';
      }
    }
  } catch (err) {
    cartMount.innerHTML = `<div class="alert-box alert-error">${escapeHtml(err.message)}</div>`;
  }
}

onReady(() => {
  initSiteHeader('cart');
  initSiteFooter();
  renderCartPage();

  window.addEventListener('thorakao:cart-updated', () => {
    renderCartPage();
  });
});

  })(); }
  if (pageId === 'checkout') { (function() {
/**
 * Controller Trang Checkout (js/pages/checkout.js)
 * - Tự động điền sẵn họ tên/SĐT/email nếu khách đã đăng nhập
 * - Validate chặt chẽ thông tin người nhận phía client
 * - Hiển thị 4 phương thức thanh toán: COD, Internet Banking, MoMo, VNPay
 * - Gửi dữ liệu lên Edge Function `create-order` để tính lại giá, tồn kho, phí ship ở server
 */

let currentCart = null;

function renderOrderSummaryPanel(cart) {
  const summaryMount = document.getElementById('checkout-summary-mount');
  if (!summaryMount) return;

  const miniItemsHtml = cart.items
    .map(
      (item) => `
      <div class="checkout-mini-item">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <div class="text-muted">SL: ${item.quantity} &times; ${formatCurrencyVnd(item.unitPriceVnd)}</div>
        </div>
        <strong>${formatCurrencyVnd(item.lineTotalVnd)}</strong>
      </div>
    `
    )
    .join('');

  summaryMount.innerHTML = `
    <div class="cart-summary-card">
      <h2 class="cart-summary-title">Đơn hàng của bạn (${cart.items.length} sản phẩm)</h2>
      <div class="checkout-items-list">
        ${miniItemsHtml}
      </div>

      ${renderShippingNotice({
        subtotalVnd: cart.subtotalVnd,
        freeShippingThresholdVnd: cart.freeShippingThresholdVnd,
        standardShippingFeeVnd: cart.standardShippingFeeVnd
      })}

      <div style="margin-top: 16px;">
        <div class="summary-row">
          <span>Tạm tính</span>
          <strong>${formatCurrencyVnd(cart.subtotalVnd)}</strong>
        </div>
        <div class="summary-row">
          <span>Phí vận chuyển</span>
          <strong>${
            cart.isFreeShipping
              ? '<span class="text-success">Miễn phí (0 ₫)</span>'
              : formatCurrencyVnd(cart.shippingFeeVnd)
          }</strong>
        </div>
        <div class="summary-row summary-row--total">
          <span>Tổng cộng</span>
          <span class="summary-val">${formatCurrencyVnd(cart.totalVnd)}</span>
        </div>
      </div>

      <button type="submit" form="checkout-form" id="btn-submit-order" class="btn btn-primary btn-block" style="margin-top: 20px;">
        Đặt hàng (${formatCurrencyVnd(cart.totalVnd)})
      </button>
      <a href="cart.html" class="btn btn-outline-gray btn-block" style="margin-top: 10px;">
        Quay lại giỏ hàng
      </a>
    </div>
  `;
}

function setFieldError(inputId, errorMessage) {
  const input = document.getElementById(inputId);
  const errEl = document.getElementById(`${inputId}-error`);
  if (!input || !errEl) return;

  if (errorMessage) {
    input.classList.add('is-invalid');
    errEl.textContent = errorMessage;
    errEl.style.display = 'flex';
  } else {
    input.classList.remove('is-invalid');
    errEl.textContent = '';
    errEl.style.display = 'none';
  }
}

function validateCheckoutForm() {
  let isValid = true;

  const fullName = document.getElementById('customer-name')?.value.trim() || '';
  const phone = document.getElementById('customer-phone')?.value.trim() || '';
  const email = document.getElementById('customer-email')?.value.trim() || '';
  const province = document.getElementById('address-province')?.value.trim() || '';
  const district = document.getElementById('address-district')?.value.trim() || '';
  const ward = document.getElementById('address-ward')?.value.trim() || '';
  const detail = document.getElementById('address-detail')?.value.trim() || '';

  if (fullName.length < 2) {
    setFieldError('customer-name', 'Vui lòng nhập họ và tên người nhận (ít nhất 2 ký tự).');
    isValid = false;
  } else {
    setFieldError('customer-name', null);
  }

  const phoneErr = validateVietnamPhone(phone);
  setFieldError('customer-phone', phoneErr);
  if (phoneErr) isValid = false;

  const emailErr = validateEmail(email);
  setFieldError('customer-email', emailErr);
  if (emailErr) isValid = false;

  if (!province) {
    setFieldError('address-province', 'Vui lòng nhập Tỉnh / Thành phố.');
    isValid = false;
  } else {
    setFieldError('address-province', null);
  }

  if (!district) {
    setFieldError('address-district', 'Vui lòng nhập Quận / Huyện.');
    isValid = false;
  } else {
    setFieldError('address-district', null);
  }

  if (!ward) {
    setFieldError('address-ward', 'Vui lòng nhập Phường / Xã.');
    isValid = false;
  } else {
    setFieldError('address-ward', null);
  }

  if (detail.length < 4) {
    setFieldError('address-detail', 'Vui lòng nhập số nhà, tên đường cụ thể.');
    isValid = false;
  } else {
    setFieldError('address-detail', null);
  }

  return isValid;
}

async function prefillUserData() {
  try {
    const user = await getCurrentUser();
    if (!user) return;

    const emailInput = document.getElementById('customer-email');
    if (emailInput && !emailInput.value) {
      emailInput.value = user.email || '';
    }

    const profile = await getUserProfile(user.id);
    const nameInput = document.getElementById('customer-name');
    const phoneInput = document.getElementById('customer-phone');

    if (nameInput && !nameInput.value) {
      nameInput.value = profile?.full_name || user.user_metadata?.full_name || '';
    }
    if (phoneInput && !phoneInput.value) {
      phoneInput.value = profile?.phone || user.user_metadata?.phone || '';
    }
  } catch {
    // Guest checkout
  }
}

function bindPaymentMethodCards() {
  const cards = document.querySelectorAll('.payment-option-card');
  const bankBox = document.getElementById('bank-transfer-info-box');
  const gatewayNoticeBox = document.getElementById('gateway-config-notice-box');

  const updateMethodUI = () => {
    const selectedRadio = document.querySelector('input[name="payment_method"]:checked');
    const val = selectedRadio?.value || 'cod';

    cards.forEach((card) => {
      const radio = card.querySelector('input[name="payment_method"]');
      card.classList.toggle('is-selected', radio?.checked);
    });

    if (bankBox) {
      bankBox.style.display = val === 'bank_transfer' ? 'block' : 'none';
    }
    if (gatewayNoticeBox) {
      gatewayNoticeBox.style.display = val === 'momo' || val === 'vnpay' ? 'block' : 'none';
    }
  };

  cards.forEach((card) => {
    card.addEventListener('click', () => {
      const radio = card.querySelector('input[name="payment_method"]');
      if (radio) {
        radio.checked = true;
        updateMethodUI();
      }
    });
  });

  updateMethodUI();
}

async function initCheckoutPage() {
  const mainContainer = document.getElementById('checkout-main-container');
  const summaryMount = document.getElementById('checkout-summary-mount');
  if (!mainContainer) return;

  if (summaryMount) {
    summaryMount.innerHTML = renderLoadingState('Đang kiểm tra giỏ hàng...');
  }

  currentCart = await getHydratedCart();
  const validItems = currentCart.items.filter((it) => !it.isOutOfStock && it.quantity > 0);

  if (validItems.length === 0) {
    mainContainer.innerHTML = renderEmptyState({
      title: 'Không có sản phẩm hợp lệ để thanh toán',
      description: 'Giỏ hàng của bạn hiện đang trống. Vui lòng chọn sản phẩm trước khi tiến hành đặt hàng.',
      ctaText: 'Khám phá sản phẩm',
      ctaHref: 'products.html'
    });
    return;
  }

  // Hiển thị thông tin ngân hàng từ config (hoặc placeholder TODO rõ ràng)
  const bankInfoEl = document.getElementById('bank-account-details');
  if (bankInfoEl) {
    const bank = APP_CONFIG?.CONTACT_INFO?.bankAccount || {};
    bankInfoEl.innerHTML = `
      <div><strong>Ngân hàng:</strong> ${escapeHtml(bank.bankName)}</div>
      <div><strong>Số tài khoản:</strong> ${escapeHtml(bank.accountNumber)}</div>
      <div><strong>Chủ tài khoản:</strong> ${escapeHtml(bank.accountHolder)}</div>
      <div style="margin-top: 6px; font-size: 13px;" class="text-muted">
        Nội dung chuyển khoản: <strong>THORAKAO [Mã đơn hàng sẽ cấp ở bước tiếp theo]</strong>. Đơn hàng sẽ ở trạng thái <em>Chờ xác nhận chuyển khoản</em> cho đến khi đối soát thành công.
      </div>
    `;
  }

  renderOrderSummaryPanel(currentCart);
  bindPaymentMethodCards();
  await prefillUserData();

  const form = document.getElementById('checkout-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const alertMount = document.getElementById('checkout-alert-mount');
      if (alertMount) alertMount.innerHTML = '';

      if (!validateCheckoutForm()) {
        showToast('Vui lòng kiểm tra lại các trường thông tin giao hàng.', 'error');
        return;
      }

      const selectedMethod =
        document.querySelector('input[name="payment_method"]:checked')?.value || 'cod';

      const submitBtn = document.getElementById('btn-submit-order');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang xác minh và tạo đơn hàng...';
      }

      try {
        const result = await submitOrder({
          customerName: document.getElementById('customer-name').value.trim(),
          customerPhone: document.getElementById('customer-phone').value.trim(),
          customerEmail: document.getElementById('customer-email').value.trim(),
          shippingAddress: {
            province: document.getElementById('address-province').value.trim(),
            district: document.getElementById('address-district').value.trim(),
            ward: document.getElementById('address-ward').value.trim(),
            address_detail: document.getElementById('address-detail').value.trim()
          },
          customerNote: document.getElementById('customer-note')?.value.trim() || '',
          paymentMethod: selectedMethod,
          items: validItems
        });

        clearCart();
        const orderCode = result.order.order_code;
        window.location.href = `order-success.html?order=${encodeURIComponent(orderCode)}`;
      } catch (err) {
        if (alertMount) {
          alertMount.innerHTML = `
            <div class="alert-box alert-error" role="alert">
              <strong>Không thể tạo đơn hàng:</strong> ${escapeHtml(err.message)}
            </div>
          `;
        }
        showToast(err.message || 'Đặt hàng không thành công.', 'error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = `Đặt hàng (${formatCurrencyVnd(currentCart.totalVnd)})`;
        }
      }
    });
  }
}

onReady(() => {
  initSiteHeader('cart');
  initSiteFooter();
  initCheckoutPage();
});

  })(); }
  if (pageId === 'order-success') { (function() {
/**
 * Controller Trang Kết quả Đặt hàng (js/pages/order-success.js)
 * Tuân thủ PAGES_AND_COMPONENTS.md & PRODUCT_REQUIREMENTS.md:
 * - Hiển thị mã đơn hàng, tóm tắt số tiền, phương thức thanh toán và trạng thái thanh toán thật từ server.
 * - KHÔNG hiển thị "Đã thanh toán thành công" chỉ dựa vào việc quay về trang này.
 */

async function initOrderSuccessPage() {
  const mount = document.getElementById('order-success-mount');
  if (!mount) return;

  const orderCode = getQueryParam('order');
  const lookupToken = getQueryParam('token');

  if (!orderCode) {
    mount.innerHTML = renderEmptyState({
      title: 'Không tìm thấy mã đơn hàng',
      description: 'Vui lòng kiểm tra lại đường dẫn hoặc xem lịch sử đơn hàng trong trang Tài khoản.',
      ctaText: 'Về trang chủ',
      ctaHref: 'index.html'
    });
    return;
  }

  mount.innerHTML = renderLoadingState('Đang xác minh trạng thái đơn hàng từ máy chủ...');

  try {
    const { order, emailStatus } = await fetchVerifiedOrder({ orderCode, lookupToken });

    const isPaid = order.payment_status === 'paid';
    const addr = order.shipping_address || {};
    const fullAddress = [addr.address_detail, addr.ward, addr.district, addr.province]
      .filter(Boolean)
      .join(', ');

    const bank = APP_CONFIG?.CONTACT_INFO?.bankAccount || {};
    const bankGuideHtml =
      order.payment_method === 'bank_transfer' && !isPaid
        ? `
          <div class="alert-box alert-warning" style="margin-bottom: 20px;">
            <strong>Hướng dẫn hoàn tất chuyển khoản ngân hàng:</strong>
            <div style="margin-top: 6px;">Ngân hàng: <strong>${escapeHtml(bank.bankName)}</strong></div>
            <div>Số tài khoản: <strong>${escapeHtml(bank.accountNumber)}</strong></div>
            <div>Chủ tài khoản: <strong>${escapeHtml(bank.accountHolder)}</strong></div>
            <div>Số tiền chuyển khoản: <strong>${formatCurrencyVnd(order.total_vnd)}</strong></div>
            <div>Nội dung chuyển khoản: <strong>THORAKAO ${escapeHtml(order.order_code)}</strong></div>
            <div style="margin-top: 6px; font-size: 13px;">
              * Lưu ý: Đơn hàng đang ở trạng thái <strong>Chờ xác nhận thanh toán</strong> và sẽ chỉ chuyển sang Đã thanh toán sau khi quản trị viên đối soát giao dịch.
            </div>
          </div>
        `
        : '';

    const emailNoticeHtml = emailStatus?.sent
      ? `<div class="alert-box alert-success">Email xác nhận đơn hàng đã được gửi từ <strong>${escapeHtml(APP_CONFIG.SENDER_EMAIL_DISPLAY)}</strong> tới hộp thư <strong>${escapeHtml(order.customer_email)}</strong>.</div>`
      : `<div class="alert-box alert-info">Đơn hàng đã được lưu an toàn trên hệ thống. Thông báo email tới <strong>${escapeHtml(order.customer_email)}</strong> (người gửi: <code>${escapeHtml(APP_CONFIG.SENDER_EMAIL_DISPLAY)}</code>) đang ở trạng thái chờ cấu hình OAuth/Refresh Token trên Supabase Secrets.</div>`;

    const itemsRowsHtml = (order.order_items || [])
      .map(
        (item) => `
        <div class="checkout-mini-item">
          <div>
            <strong>${escapeHtml(item.product_name)}</strong>
            <div class="text-muted">Số lượng: ${item.quantity} &times; ${formatCurrencyVnd(item.unit_price_vnd)}</div>
          </div>
          <strong>${formatCurrencyVnd(item.line_total_vnd)}</strong>
        </div>
      `
      )
      .join('');

    mount.innerHTML = `
      <div class="order-result-box">
        <div class="order-result-header">
          <span class="badge badge-in-stock" style="font-size: 13px; padding: 6px 12px;">ĐƠN HÀNG ĐÃ ĐƯỢC TIẾP NHẬN</span>
          <h1 class="page-title" style="margin-top: 12px;">Mã đơn hàng: ${escapeHtml(order.order_code)}</h1>
          <p class="text-muted" style="margin-top: 6px;">Ngày tạo: ${escapeHtml(formatDateTimeVi(order.created_at))}</p>
          <div>
            <span class="order-status-pill ${isPaid ? 'order-status-pill--paid' : 'order-status-pill--pending'}">
              Trạng thái thanh toán: ${escapeHtml(getPaymentStatusLabel(order.payment_status))}
            </span>
          </div>
        </div>

        ${emailNoticeHtml}
        ${bankGuideHtml}

        <div class="order-info-grid">
          <div>
            <h3 style="font-size: 15px; margin-bottom: 8px;">Thông tin người nhận</h3>
            <p style="font-size: 14px;"><strong>Họ tên:</strong> ${escapeHtml(order.customer_name)}</p>
            <p style="font-size: 14px;"><strong>Điện thoại:</strong> ${escapeHtml(order.customer_phone)}</p>
            <p style="font-size: 14px;"><strong>Email:</strong> ${escapeHtml(order.customer_email)}</p>
            <p style="font-size: 14px;"><strong>Địa chỉ:</strong> ${escapeHtml(fullAddress)}</p>
            ${order.customer_note ? `<p style="font-size: 14px;"><strong>Ghi chú:</strong> ${escapeHtml(order.customer_note)}</p>` : ''}
          </div>
          <div>
            <h3 style="font-size: 15px; margin-bottom: 8px;">Trạng thái &amp; Thanh toán</h3>
            <p style="font-size: 14px;"><strong>Trạng thái đơn:</strong> ${escapeHtml(getOrderStatusLabel(order.order_status))}</p>
            <p style="font-size: 14px;"><strong>Phương thức:</strong> ${escapeHtml(getPaymentMethodLabel(order.payment_method))}</p>
            <p style="font-size: 14px;"><strong>Thanh toán:</strong> ${escapeHtml(getPaymentStatusLabel(order.payment_status))}</p>
          </div>
        </div>

        <h3 style="font-size: 16px; margin-bottom: 12px;">Chi tiết sản phẩm</h3>
        <div style="margin-bottom: 20px;">
          ${itemsRowsHtml}
        </div>

        <div style="border-top: 1px solid var(--color-border); padding-top: 16px;">
          <div class="summary-row">
            <span>Tạm tính</span>
            <strong>${formatCurrencyVnd(order.subtotal_vnd)}</strong>
          </div>
          <div class="summary-row">
            <span>Phí vận chuyển</span>
            <strong>${order.shipping_fee_vnd === 0 ? 'Miễn phí (0 ₫)' : formatCurrencyVnd(order.shipping_fee_vnd)}</strong>
          </div>
          <div class="summary-row summary-row--total">
            <span>Tổng thanh toán</span>
            <span class="summary-val">${formatCurrencyVnd(order.total_vnd)}</span>
          </div>
        </div>

        <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 28px;">
          <a href="products.html" class="btn btn-primary">Tiếp tục mua sắm</a>
          <a href="index.html" class="btn btn-outline-gray">Về trang chủ</a>
        </div>
      </div>
    `;
  } catch (err) {
    mount.innerHTML = renderEmptyState({
      title: `Đơn hàng ${orderCode} đã được ghi nhận`,
      description:
        'Phiên tra cứu tạm thời đã hết hạn hoặc bạn truy cập từ trình duyệt khác. Để bảo mật thông tin khách hàng (RLS), vui lòng đăng nhập tài khoản để xem lịch sử đơn hàng chi tiết.',
      ctaText: 'Đăng nhập xem đơn hàng',
      ctaHref: 'login.html'
    });
  }
}

onReady(() => {
  initSiteHeader('');
  initSiteFooter();
  initOrderSuccessPage();
});

  })(); }
  if (pageId === 'login') { (function() {
/**
 * Controller Trang Đăng Nhập Quản Trị Hệ Thống (js/pages/login.js)
 * Thực hiện theo đặc tả ADMIN_DASHBOARD.md:
 * - Xác thực tài khoản Quản trị (`admin` hoặc `staff`) qua Supabase Auth + bảng `public.user_roles`.
 * - Từ chối truy cập nếu tài khoản không có quyền `admin` hoặc `staff`.
 * - Thông báo lỗi trung lập khi sai email/mật khẩu.
 * - Hỗ trợ gửi email khôi phục mật khẩu và chuyển hướng vào trang Tổng quan Admin (`admin/index.html`).
 */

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

  })(); }
  if (pageId === 'register') { (function() {
/**
 * Controller Trang Thông báo Phân quyền Quản trị (js/pages/register.js)
 * Theo ADMIN_DASHBOARD.md (Mục 9): Không cho người dùng tự đăng ký thành admin.
 */

onReady(() => {
  initSiteHeader('auth');
  initSiteFooter();
});

  })(); }
  if (pageId === 'account') { (function() {
/**
 * Controller Điều hướng Quản trị (js/pages/account.js)
 * Chuyển hướng tài khoản Admin / Staff đã đăng nhập vào trang Tổng quan Admin (admin/index.html),
 * hoặc chuyển về trang Đăng nhập Quản trị (login.html) nếu chưa đăng nhập.
 */

onReady(async () => {
  const session = await getCurrentAdminSession();
  if (session) {
    window.location.href = 'admin/index.html';
  } else {
    window.location.href = 'login.html';
  }
});

  })(); }
  if (adminPageId) { (function() {
/**
 * Controller Tổng hợp Khu vực Quản trị (js/admin/admin-app.js)
 * Thực hiện theo đặc tả ADMIN_DASHBOARD.md:
 * - Bảo vệ mọi trang /admin/* bằng Auth Guard + Role Guard (`public.user_roles`: `admin` hoặc `staff`).
 * - Ẩn giá vốn (`cost_price_vnd`) và giá trị kho theo giá vốn đối với tài khoản `staff` (chỉ `admin` được xem).
 * - Hiển thị rõ badge DỮ LIỆU DEMO khi `DEMO_MODE = true` và cho phép chuyển sang dữ liệu thật Supabase (`DEMO_MODE = false`).
 */

function confirmModal({ title, message, confirmText, cancelText } = {}) {
  return new Promise((resolve) => {
    showConfirmModal({
      title,
      message,
      confirmText,
      cancelText,
      onConfirm: () => resolve(true)
    });
  });
}

let currentAdminSession = null;

function renderAdminShell({ activePage, pageTitle }) {
  const shellMount = document.getElementById('admin-shell-mount');
  if (!shellMount || !currentAdminSession) return;

  const isDemo = isAdminDemoMode();
  const isSuperAdmin = currentAdminSession.role === 'admin';
  const roleLabel = isSuperAdmin ? 'ADMIN' : 'STAFF';

  shellMount.innerHTML = `
    <div class="admin-shell">
      <aside class="admin-sidebar" id="admin-sidebar" aria-label="Điều hướng Quản trị">
        <div class="admin-sidebar-brand">
          <a href="index.html" style="display: flex; align-items: center; gap: 8px;">
            <img src="../assets/images/logo/logo.png" alt="Logo Thorakao" />
          </a>
          <span class="admin-brand-tag">Admin</span>
        </div>

        <nav class="admin-nav">
          <div class="admin-nav-section-label">Báo cáo &amp; Tổng quan</div>
          <a href="index.html" class="admin-nav-link ${activePage === 'dashboard' ? 'is-active' : ''}">
            <span>Tổng quan (Dashboard)</span>
          </a>
          <a href="reports.html" class="admin-nav-link ${activePage === 'reports' ? 'is-active' : ''}">
            <span>Báo cáo bán hàng</span>
          </a>

          <div class="admin-nav-section-label">Vận hành Cửa hàng</div>
          <a href="products.html" class="admin-nav-link ${activePage === 'products' || activePage === 'product-form' ? 'is-active' : ''}">
            <span>Quản lý sản phẩm</span>
          </a>
          <a href="inventory.html" class="admin-nav-link ${activePage === 'inventory' ? 'is-active' : ''}">
            <span>Quản lý kho hàng</span>
          </a>
          <a href="inventory-history.html" class="admin-nav-link ${activePage === 'inventory-history' ? 'is-active' : ''}">
            <span>Lịch sử nhập/xuất kho</span>
          </a>
          <a href="orders.html" class="admin-nav-link ${activePage === 'orders' || activePage === 'order-detail' ? 'is-active' : ''}">
            <span>Quản lý đơn hàng</span>
          </a>

          <div class="admin-nav-section-label">Hệ thống</div>
          <a href="settings.html" class="admin-nav-link ${activePage === 'settings' ? 'is-active' : ''}">
            <span>Cài đặt vận hành</span>
          </a>
          <a href="../index.html" class="admin-nav-link">
            <span>&larr; Xem trang Cửa hàng</span>
          </a>
        </nav>

        <div class="admin-sidebar-footer">
          <div>Múi giờ: <strong>Asia/Ho_Chi_Minh (GMT+7)</strong></div>
          <div>Phân quyền: <strong>${roleLabel}</strong></div>
        </div>
      </aside>

      <div class="admin-main-wrap">
        <header class="admin-topbar">
          <div class="admin-topbar-left">
            <button type="button" class="admin-drawer-btn" id="btn-admin-drawer" aria-label="Mở menu quản trị">
              &#9776;
            </button>
            <h1 class="admin-page-heading">${escapeHtml(pageTitle)}</h1>
          </div>

          <div class="admin-topbar-right">
            <span class="admin-demo-badge ${isDemo ? 'is-demo' : 'is-live'}">
              ${isDemo ? 'DỮ LIỆU DEMO (MỤC 11)' : 'DỮ LIỆU SUPABASE THẬT'}
            </span>

            <button
              type="button"
              id="btn-toggle-demo-mode"
              class="btn btn-outline-gray btn-sm"
              style="padding: 6px 12px; font-size: 12.5px;"
              title="Chuyển đổi giữa Dữ liệu Demo giả định và Dữ liệu Supabase thật"
            >
              ${isDemo ? 'Chuyển sang Dữ liệu Thật' : 'Chuyển sang Dữ liệu Demo'}
            </button>

            <div class="admin-user-pill">
              <span class="admin-role-tag ${isSuperAdmin ? '' : 'is-staff'}">${roleLabel}</span>
              <span>${escapeHtml(currentAdminSession.user.email)}</span>
            </div>

            <button type="button" id="btn-admin-logout" class="btn btn-secondary btn-sm" style="padding: 6px 12px;">
              Đăng xuất
            </button>
          </div>
        </header>

        <main class="admin-content" id="admin-page-content"></main>
      </div>
    </div>
  `;

  const drawerBtn = document.getElementById('btn-admin-drawer');
  const sidebar = document.getElementById('admin-sidebar');
  if (drawerBtn && sidebar) {
    drawerBtn.addEventListener('click', () => {
      sidebar.classList.toggle('is-open');
    });
  }

  const toggleDemoBtn = document.getElementById('btn-toggle-demo-mode');
  if (toggleDemoBtn) {
    toggleDemoBtn.addEventListener('click', () => {
      const next = !isAdminDemoMode();
      setAdminDemoMode(next);
      window.location.reload();
    });
  }

  const logoutBtn = document.getElementById('btn-admin-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await logoutUser();
      showToast('Đã đăng xuất khỏi khu vực Quản trị.', 'info');
      window.location.href = '../login.html';
    });
  }
}

function renderDemoNoticeBanner() {
  if (!isAdminDemoMode()) return '';
  return `
    <div class="admin-demo-banner" role="status">
      <div>
        <strong>[DỮ LIỆU DEMO — MỤC 11 ADMIN_DASHBOARD.md]</strong>
        Đang hiển thị bộ số liệu giả định tại ngày <strong>28/11/2026</strong> để trình diễn biểu đồ, thẻ KPI, kho hàng và báo cáo. Mọi thao tác trong chế độ Demo không ghi đè vào Supabase production.
      </div>
      <span class="badge badge-demo">DEMO_MODE = TRUE</span>
    </div>
  `;
}

function formatShortVnd(amount) {
  const n = Number(amount || 0);
  if (n >= 1000000000) {
    return (n / 1000000000).toFixed(2).replace(/\.00$/, '') + ' tỷ';
  }
  if (n >= 1000000) {
    return (n / 1000000).toFixed(1).replace(/\.0$/, '') + ' tr';
  }
  if (n >= 1000) {
    return Math.round(n / 1000) + 'k';
  }
  return String(n);
}

/**
 * 1. BIỂU ĐỒ ĐƯỜNG SVG (Line & Area Chart) — Xu hướng Doanh thu thuần & Tổng tiền thanh toán
 */
function renderRevenueLineChartHtml(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return '<p class="text-muted">Chưa có dữ liệu doanh thu trong kỳ lọc này.</p>';
  }

  const W = 760;
  const H = 260;
  const padL = 68;
  const padR = 28;
  const padT = 28;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxVal = Math.max(
    1,
    ...rows.map((r) => Math.max(Number(r.totalCollectedVnd || 0), Number(r.netRevenueVnd || 0)))
  ) * 1.1;

  const getX = (idx) => {
    if (rows.length === 1) return padL + plotW / 2;
    return Math.round(padL + (idx / (rows.length - 1)) * plotW);
  };
  const getY = (val) => {
    const ratio = Math.min(1, Math.max(0, Number(val || 0) / maxVal));
    return Math.round(padT + plotH - ratio * plotH);
  };

  const netPoints = rows.map((r, i) => ({
    x: getX(i),
    y: getY(r.netRevenueVnd),
    val: Number(r.netRevenueVnd || 0),
    label: r.shortLabel || r.period,
    fullPeriod: r.period
  }));

  const totalPoints = rows.map((r, i) => ({
    x: getX(i),
    y: getY(r.totalCollectedVnd || r.netRevenueVnd),
    val: Number(r.totalCollectedVnd || r.netRevenueVnd || 0),
    label: r.shortLabel || r.period,
    fullPeriod: r.period
  }));

  const netPolyline = netPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const totalPolyline = totalPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    netPoints.length > 1
      ? `M ${netPoints[0].x},${padT + plotH} L ` +
        netPoints.map((p) => `${p.x},${p.y}`).join(' L ') +
        ` L ${netPoints[netPoints.length - 1].x},${padT + plotH} Z`
      : '';

  const gridRatios = [0, 0.25, 0.5, 0.75, 1];
  const gridLinesSvg = gridRatios
    .map((ratio) => {
      const y = Math.round(padT + plotH - ratio * plotH);
      const labelVal = formatShortVnd(maxVal * ratio);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E6E6E6" stroke-dasharray="${ratio === 0 ? 'none' : '4,4'}" stroke-width="1" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6B6B6B" font-family="Be Vietnam Pro, sans-serif">${escapeHtml(labelVal)}</text>
      `;
    })
    .join('');

  const xLabelsSvg = netPoints
    .map(
      (p) => `
      <text x="${p.x}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="600" fill="#4A4A4A" font-family="Be Vietnam Pro, sans-serif">
        ${escapeHtml(p.label)}
      </text>
    `
    )
    .join('');

  const pointsSvg = netPoints
    .map((p, idx) => {
      const tp = totalPoints[idx];
      return `
        <g>
          <circle cx="${tp.x}" cy="${tp.y}" r="4" fill="#FFFFFF" stroke="#B67E53" stroke-width="2.2" class="admin-line-point">
            <title>${escapeHtml(tp.fullPeriod)} — Tổng tiền thanh toán (Gồm ship): ${formatCurrencyVnd(tp.val)}</title>
          </circle>
          <circle cx="${p.x}" cy="${p.y}" r="5" fill="#AE1928" stroke="#FFFFFF" stroke-width="2" class="admin-line-point">
            <title>${escapeHtml(p.fullPeriod)} — Doanh thu thuần: ${formatCurrencyVnd(p.val)}</title>
          </circle>
          <text x="${p.x}" y="${Math.max(14, p.y - 10)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#AE1928" font-family="Montserrat, sans-serif">
            ${escapeHtml(formatShortVnd(p.val))}
          </text>
        </g>
      `;
    })
    .join('');

  const sortedByRev = [...rows].sort((a, b) => Number(b.netRevenueVnd || 0) - Number(a.netRevenueVnd || 0));
  const highest = sortedByRev[0];
  const lowest = sortedByRev[sortedByRev.length - 1];
  const avgRev = Math.round(
    rows.reduce((s, r) => s + Number(r.netRevenueVnd || 0), 0) / Math.max(1, rows.length)
  );

  return `
    <div class="admin-chart-legend">
      <span class="admin-legend-item">
        <span class="admin-legend-line"></span>
        <span>Doanh thu thuần (Sau giảm giá &amp; trừ hoàn tiền)</span>
      </span>
      <span class="admin-legend-item">
        <span class="admin-legend-line is-dashed"></span>
        <span>Tổng tiền thanh toán (Gồm phí vận chuyển)</span>
      </span>
    </div>

    <div class="admin-line-chart-wrap">
      <svg viewBox="0 0 ${W} ${H}" class="admin-line-svg" role="img" aria-label="Biểu đồ đường xu hướng doanh thu">
        <defs>
          <linearGradient id="thorakaoRevAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#AE1928" stop-opacity="0.24" />
            <stop offset="100%" stop-color="#AE1928" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridLinesSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#thorakaoRevAreaGrad)" />` : ''}
        ${totalPoints.length > 1 ? `<polyline fill="none" stroke="#B67E53" stroke-width="2.2" stroke-dasharray="6,4" points="${totalPolyline}" />` : ''}
        ${netPoints.length > 1 ? `<polyline fill="none" stroke="#AE1928" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${netPolyline}" />` : ''}
        ${pointsSvg}
        ${xLabelsSvg}
      </svg>
    </div>

    <div class="admin-chart-summary-strip">
      <div class="admin-chart-summary-item">
        <span>Mốc doanh thu cao nhất</span>
        <strong>${escapeHtml(highest.period)}: ${formatCurrencyVnd(highest.netRevenueVnd)}</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Mốc doanh thu thấp nhất</span>
        <strong>${escapeHtml(lowest.period)}: ${formatCurrencyVnd(lowest.netRevenueVnd)}</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Doanh thu trung bình / mốc</span>
        <strong>${formatCurrencyVnd(avgRev)}</strong>
      </div>
    </div>
  `;
}

/**
 * 2. BIỂU ĐỒ CỘT ĐÔI (Grouped Vertical Bar Chart) — So sánh Doanh thu thuần & Sản lượng bán theo kỳ
 */
function renderRevenueBarChartHtml(rows, mode = 'revenue_vs_total') {
  if (!Array.isArray(rows) || rows.length === 0) {
    return '<p class="text-muted">Chưa có dữ liệu biểu đồ cột trong kỳ lọc này.</p>';
  }

  const maxRev = Math.max(1, ...rows.map((r) => Math.max(Number(r.totalCollectedVnd || 0), Number(r.netRevenueVnd || 0))));
  const maxUnits = Math.max(1, ...rows.map((r) => Number(r.unitsSold || 1)));

  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => formatShortVnd(maxRev * ratio));

  const totalUnitsAll = rows.reduce((s, r) => s + Number(r.unitsSold || 0), 0);
  const totalOrdersAll = rows.reduce((s, r) => s + Number(r.paidOrders || 0), 0);
  const totalNetAll = rows.reduce((s, r) => s + Number(r.netRevenueVnd || 0), 0);

  return `
    <div class="admin-chart-legend">
      <span class="admin-legend-item">
        <span class="admin-legend-swatch" style="background-color: #AE1928;"></span>
        <span>Cột đỏ: Doanh thu thuần (VNĐ)</span>
      </span>
      <span class="admin-legend-item">
        <span class="admin-legend-swatch" style="background-color: ${mode === 'units' ? '#71A348' : '#B67E53'};"></span>
        <span>${mode === 'units' ? 'Cột xanh: Số lượng sản phẩm bán (SP)' : 'Cột vàng đồng: Tổng thực thu gồm Ship (VNĐ)'}</span>
      </span>
    </div>

    <div class="admin-vbar-stage">
      <div class="admin-vbar-yaxis">
        ${yTicks.map((t) => `<span>${escapeHtml(t)}</span>`).join('')}
      </div>

      <div class="admin-vbar-chart">
        ${rows
          .map((r) => {
            const netH = Math.max(8, Math.round((Number(r.netRevenueVnd || 0) / maxRev) * 168));
            const secVal = mode === 'units' ? Number(r.unitsSold || 0) : Number(r.totalCollectedVnd || r.netRevenueVnd || 0);
            const secMax = mode === 'units' ? maxUnits : maxRev;
            const secH = Math.max(6, Math.round((secVal / secMax) * 168));
            const secLabel = mode === 'units' ? `${secVal} SP` : formatShortVnd(secVal);

            return `
              <div
                class="admin-vbar-col"
                title="${escapeHtml(r.period)} | Doanh thu thuần: ${formatCurrencyVnd(r.netRevenueVnd)} | Tổng thu: ${formatCurrencyVnd(r.totalCollectedVnd || r.netRevenueVnd)} | ${r.paidOrders} đơn (${r.unitsSold} SP)"
              >
                <div class="admin-vbar-pair">
                  <div class="admin-vbar-single">
                    <span class="admin-vbar-val">${escapeHtml(formatShortVnd(r.netRevenueVnd))}</span>
                    <div class="admin-vbar-fill" style="height: ${netH}px;"></div>
                  </div>
                  <div class="admin-vbar-single">
                    <span class="admin-vbar-val" style="color: #6B6B6B;">${escapeHtml(secLabel)}</span>
                    <div class="admin-vbar-fill ${mode === 'units' ? 'is-green' : 'is-secondary'}" style="height: ${secH}px;"></div>
                  </div>
                </div>
                <span class="admin-vbar-label">${escapeHtml(r.shortLabel || r.period)}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="admin-chart-summary-strip" style="margin-top: 14px;">
      <div class="admin-chart-summary-item">
        <span>Tổng doanh thu thuần kỳ</span>
        <strong>${formatCurrencyVnd(totalNetAll)}</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Tổng số đơn đã thanh toán</span>
        <strong>${totalOrdersAll.toLocaleString('vi-VN')} đơn hàng</strong>
      </div>
      <div class="admin-chart-summary-item">
        <span>Tổng sản lượng đã bán</span>
        <strong>${totalUnitsAll.toLocaleString('vi-VN')} sản phẩm</strong>
      </div>
    </div>
  `;
}

/**
 * 3. BIỂU ĐỒ TRÒN / DONUT SVG (Pie / Donut Chart) — Tỷ trọng & Cơ cấu Doanh thu
 */
function renderRevenuePieDonutChartHtml({
  slices,
  totalVnd,
  centerTitle = 'Tổng doanh thu',
  countHeader = 'Số đơn'
}) {
  const palette = ['#AE1928', '#B67E53', '#71A348', '#2B6CB0', '#805AD5'];
  const R = 76;
  const C = 2 * Math.PI * R;
  let accumulatedPct = 0;

  const circlesSvg = slices
    .map((sl, idx) => {
      const pct = Math.max(0, Number(sl.percentage || 0));
      const dashLen = (pct / 100) * C;
      const dashOffset = -((accumulatedPct / 100) * C);
      accumulatedPct += pct;
      const color = sl.color || palette[idx % palette.length];
      const revVnd = sl.revenueVnd ?? Math.round((Number(totalVnd || 0) * pct) / 100);

      return `
        <circle
          cx="110"
          cy="110"
          r="${R}"
          fill="transparent"
          stroke="${color}"
          stroke-width="30"
          stroke-dasharray="${dashLen} ${C}"
          stroke-dashoffset="${dashOffset}"
          class="admin-pie-slice"
        >
          <title>${escapeHtml(sl.label)}: ${pct}% (${formatCurrencyVnd(revVnd)})</title>
        </circle>
      `;
    })
    .join('');

  const tableRowsHtml = slices
    .map((sl, idx) => {
      const pct = Number(sl.percentage || 0);
      const color = sl.color || palette[idx % palette.length];
      const revVnd = sl.revenueVnd ?? Math.round((Number(totalVnd || 0) * pct) / 100);
      const countVal = sl.countValue ?? sl.ordersCount ?? 0;

      return `
        <tr>
          <td>
            <span class="admin-legend-item">
              <span class="admin-legend-swatch" style="background-color: ${color};"></span>
              <span>${escapeHtml(sl.label)}</span>
            </span>
          </td>
          <td class="num"><strong>${pct}%</strong></td>
          <td class="num"><strong class="text-primary">${formatCurrencyVnd(revVnd)}</strong></td>
          <td class="num">${Number(countVal).toLocaleString('vi-VN')}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <div class="admin-pie-layout">
      <div class="admin-pie-svg-wrap">
        <svg viewBox="0 0 220 220" class="admin-pie-svg" role="img" aria-label="Biểu đồ tròn cơ cấu doanh thu">
          <circle cx="110" cy="110" r="${R}" fill="transparent" stroke="#F0F0F0" stroke-width="30" />
          ${circlesSvg}
        </svg>
        <div class="admin-pie-center">
          <span class="admin-pie-center-label">${escapeHtml(centerTitle)}</span>
          <strong class="admin-pie-center-val">${escapeHtml(formatShortVnd(totalVnd))} VNĐ</strong>
        </div>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-pie-legend-table">
          <thead>
            <tr>
              <th>Nhóm phân loại</th>
              <th class="num">Tỷ trọng</th>
              <th class="num">Doanh thu (VNĐ)</th>
              <th class="num">${escapeHtml(countHeader)}</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

/* ==========================================================================
   1. TRANG TỔNG QUAN (admin/index.html)
   ========================================================================== */
async function renderDashboardPage(period = 'this_month') {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const bundle = await fetchAdminReportBundle(period);
  const kpi = bundle.kpiSummary;
  const maxRev = Math.max(1, ...bundle.seriesRows.map((r) => Number(r.netRevenueVnd || 0)));
  const maxUnits = Math.max(1, ...bundle.seriesRows.map((r) => Number(r.unitsSold || 0)));
  const maxTopSold = Math.max(1, ...bundle.topProducts.map((p) => Number(p.sold_30d || p.stock_quantity || 1)));

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <!-- Bộ lọc thời gian theo múi giờ Asia/Ho_Chi_Minh -->
    <div class="admin-filter-bar">
      <div class="admin-period-pills" role="tablist" aria-label="Bộ lọc thời gian">
        <button type="button" class="admin-period-btn ${period === 'today' ? 'is-active' : ''}" data-period="today">Hôm nay (28/11)</button>
        <button type="button" class="admin-period-btn ${period === '7days' ? 'is-active' : ''}" data-period="7days">7 ngày gần nhất</button>
        <button type="button" class="admin-period-btn ${period === 'this_month' ? 'is-active' : ''}" data-period="this_month">Tháng này (11/2026)</button>
        <button type="button" class="admin-period-btn ${period === 'last_month' ? 'is-active' : ''}" data-period="last_month">Tháng trước (10/2026)</button>
        <button type="button" class="admin-period-btn ${period === 'this_year' ? 'is-active' : ''}" data-period="this_year">Năm nay (2026 YTD)</button>
      </div>
      <div style="font-size: 12.5px; color: #6B6B6B;">
        Múi giờ chuẩn: <strong>Asia/Ho_Chi_Minh (GMT+7)</strong> &bull; Chỉ tính đơn <code>payment_status = 'paid'</code>
      </div>
    </div>

    <!-- 6 Thẻ KPI bắt buộc (Mục 4.2 ADMIN_DASHBOARD.md) -->
    <div class="admin-kpi-grid">
      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">1. Doanh thu thuần</span>
          <span class="admin-kpi-icon">₫</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(kpi.netRevenueVnd)}</div>
        <div class="admin-kpi-compare"><span class="is-up">${escapeHtml(kpi.compareRevenuePct)}</span></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">2. Tổng đơn đã thanh toán</span>
          <span class="admin-kpi-icon">#</span>
        </div>
        <div class="admin-kpi-value">${Number(kpi.paidOrdersCount).toLocaleString('vi-VN')} đơn</div>
        <div class="admin-kpi-compare"><span class="is-up">${escapeHtml(kpi.compareOrdersPct)}</span></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">3. Sản phẩm đã bán</span>
          <span class="admin-kpi-icon">SP</span>
        </div>
        <div class="admin-kpi-value">${Number(kpi.unitsSoldCount).toLocaleString('vi-VN')} sản phẩm</div>
        <div class="admin-kpi-compare">Tổng số lượng trong đơn đã thanh toán</div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">4. Giá trị đơn trung bình (AOV)</span>
          <span class="admin-kpi-icon">TB</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(kpi.aovVnd)}</div>
        <div class="admin-kpi-compare">Doanh thu thuần / Số đơn đã thanh toán</div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">5. Sản phẩm sắp hết hàng</span>
          <span class="admin-kpi-icon">!</span>
        </div>
        <div class="admin-kpi-value">${bundle.lowStockCount} SKU</div>
        <div class="admin-kpi-compare"><span class="is-warn">Tồn kho &gt; 0 và &le; ngưỡng cảnh báo</span></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">6. Sản phẩm hết hàng</span>
          <span class="admin-kpi-icon">0</span>
        </div>
        <div class="admin-kpi-value">${bundle.outOfStockCount} SKU</div>
        <div class="admin-kpi-compare"><span class="is-danger">Tồn kho = 0 và đang kích hoạt bán</span></div>
      </article>
    </div>

    <!-- 4 Biểu đồ trực quan (Mục 4.2 ADMIN_DASHBOARD.md: Biểu đồ Đường, Biểu đồ Cột, Top 10, Biểu đồ Tròn) -->
    <div class="admin-charts-grid">
      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Biểu đồ Đường — Xu hướng Doanh thu theo thời gian</h2>
          <span class="admin-panel-unit">Đơn vị: VNĐ (Múi giờ GMT+7)</span>
        </div>
        ${renderRevenueLineChartHtml(bundle.seriesRows)}
      </section>

      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Biểu đồ Cột — Doanh thu thuần &amp; Sản lượng bán</h2>
          <span class="admin-panel-unit">So sánh trực quan theo kỳ</span>
        </div>
        ${renderRevenueBarChartHtml(bundle.seriesRows, 'units')}
      </section>

      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Top 10 sản phẩm bán chạy (30 ngày)</h2>
          <span class="admin-panel-unit">Theo số lượng bán</span>
        </div>
        <div class="admin-hbar-list">
          ${bundle.topProducts
            .map((p, idx) => {
              const sold = Number(p.sold_30d || 0);
              const pct = Math.max(4, Math.round((sold / maxTopSold) * 100));
              return `
                <div class="admin-hbar-row">
                  <span class="admin-hbar-name" title="${escapeHtml(p.sku)} — ${escapeHtml(p.name)}">
                    ${idx + 1}. ${escapeHtml(p.sku)} — ${escapeHtml(p.name)}
                  </span>
                  <div class="admin-hbar-track">
                    <div class="admin-hbar-fill" style="width: ${pct}%;"></div>
                  </div>
                  <span class="admin-hbar-count">${sold.toLocaleString('vi-VN')} SP</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>

      <section class="admin-panel">
        <div class="admin-panel-header">
          <h2 class="admin-panel-title">Biểu đồ Tròn — Tỷ trọng Doanh thu theo Thanh toán</h2>
          <span class="admin-panel-unit">Đơn đã thanh toán (paid)</span>
        </div>
        ${renderRevenuePieDonutChartHtml({
          slices: bundle.paymentShare,
          totalVnd: kpi.netRevenueVnd,
          centerTitle: 'Doanh thu kỳ',
          countHeader: 'Số đơn'
        })}
      </section>
    </div>

    <!-- Khối cảnh báo nhanh (Mục 4.2 ADMIN_DASHBOARD.md) -->
    <div class="admin-alerts-grid">
      <div class="admin-alert-card">
        <strong>Cảnh báo sắp hết hàng (${bundle.lowStockCount} SKU)</strong>
        <p style="font-size: 13px; color: #4A4A4A;">
          ${
            bundle.lowStockProducts.length > 0
              ? bundle.lowStockProducts.map((p) => `${escapeHtml(p.sku)} (còn ${p.stock_quantity}/${p.low_stock_threshold})`).join(', ')
              : 'Không có SKU nào dưới ngưỡng cảnh báo.'
          }
        </p>
        <a href="inventory.html?filter=low" class="auth-link" style="font-size: 13px;">Đi tới Kho hàng &rarr;</a>
      </div>

      <div class="admin-alert-card is-danger">
        <strong>Cảnh báo hết hàng (${bundle.outOfStockCount} SKU)</strong>
        <p style="font-size: 13px; color: #4A4A4A;">
          ${
            bundle.outOfStockProducts.length > 0
              ? bundle.outOfStockProducts.map((p) => `${escapeHtml(p.sku)} — ${escapeHtml(p.name)}`).join(', ')
              : 'Tất cả sản phẩm đang bán đều còn tồn kho.'
          }
        </p>
        <a href="inventory.html?filter=out" class="auth-link" style="font-size: 13px;">Nhập bổ sung ngay &rarr;</a>
      </div>

      <div class="admin-alert-card is-info">
        <strong>Đơn chờ xác nhận / chờ thanh toán</strong>
        <p style="font-size: 13px; color: #4A4A4A;">
          Kiểm tra và đối soát các đơn chuyển khoản ngân hàng hoặc COD trước khi ghi nhận doanh thu <code>paid</code>.
        </p>
        <a href="orders.html" class="auth-link" style="font-size: 13px;">Xem danh sách đơn hàng &rarr;</a>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-period]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderDashboardPage(btn.getAttribute('data-period') || 'this_month');
    });
  });
}

/* ==========================================================================
   2. TRANG DANH SÁCH SẢN PHẨM (admin/products.html)
   ========================================================================== */
async function renderAdminProductsPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';
  const allProducts = await fetchAdminProducts();

  let searchQuery = '';
  let statusFilter = 'all';

  function drawTable() {
    const filtered = allProducts.filter((p) => {
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.sku || '').toLowerCase().includes(q);

      if (!matchQ) return false;
      if (statusFilter === 'active') return p.is_active && p.stock_quantity > 0;
      if (statusFilter === 'out') return p.is_active && p.stock_quantity === 0;
      if (statusFilter === 'inactive') return !p.is_active;
      return true;
    });

    const tbody = document.getElementById('admin-products-tbody');
    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 28px;">Không tìm thấy sản phẩm phù hợp.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((p) => {
        const statusBadge = !p.is_active
          ? '<span class="admin-status-pill is-muted">Ngừng bán</span>'
          : p.stock_quantity <= 0
            ? '<span class="admin-status-pill is-danger">Hết hàng</span>'
            : '<span class="admin-status-pill is-success">Đang bán</span>';

        const costCell = isSuperAdmin
          ? formatCurrencyVnd(p.cost_price_vnd || 0)
          : '<span class="text-muted" title="Chỉ role Admin mới có quyền xem giá vốn">Ẩn (Chỉ Admin)</span>';

        return `
          <tr>
            <td><img src="${escapeHtml(p.primary_image_url)}" alt="${escapeHtml(p.name)}" class="admin-thumb" /></td>
            <td><strong>${escapeHtml(p.sku || '—')}</strong></td>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td>${escapeHtml(p.category_name)}</td>
            <td><strong class="text-primary">${formatCurrencyVnd(p.price_vnd)}</strong></td>
            <td>${costCell}</td>
            <td><strong>${Number(p.stock_quantity).toLocaleString('vi-VN')}</strong></td>
            <td>${statusBadge}</td>
            <td>${formatDateTimeVi(p.updated_at)}</td>
            <td>
              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                <a href="product-form.html?id=${encodeURIComponent(p.id)}" class="btn btn-secondary btn-sm" style="padding: 4px 10px; font-size: 12px;">Sửa</a>
                <button
                  type="button"
                  class="btn btn-outline-gray btn-sm"
                  style="padding: 4px 10px; font-size: 12px;"
                  data-toggle-active="${escapeHtml(p.id)}"
                  data-current-active="${p.is_active ? '1' : '0'}"
                  data-prod-name="${escapeHtml(p.name)}"
                >
                  ${p.is_active ? 'Ngừng bán' : 'Mở bán lại'}
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-toggle-active]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = btn.getAttribute('data-toggle-active');
        const isCurrentlyActive = btn.getAttribute('data-current-active') === '1';
        const prodName = btn.getAttribute('data-prod-name') || 'sản phẩm';

        const ok = await confirmModal({
          title: isCurrentlyActive ? 'Ngừng kinh doanh sản phẩm?' : 'Mở bán lại sản phẩm?',
          message: isCurrentlyActive
            ? `Sản phẩm "${prodName}" sẽ chuyển sang trạng thái Ngừng bán (is_active = false) và ẩn khỏi cửa hàng nhưng vẫn giữ nguyên lịch sử đơn hàng.`
            : `Kích hoạt mở bán lại sản phẩm "${prodName}" trên cửa hàng?`,
          confirmText: isCurrentlyActive ? 'Ngừng bán' : 'Mở bán lại'
        });

        if (!ok) return;

        try {
          await toggleAdminProductActive(pid, !isCurrentlyActive);
          showToast('Đã cập nhật trạng thái kinh doanh của sản phẩm.', 'success');
          renderAdminProductsPage();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <div class="admin-filter-bar">
      <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
        <input
          type="search"
          id="admin-prod-search"
          class="form-control"
          style="width: 260px;"
          placeholder="Tìm theo tên hoặc mã SKU..."
        />
        <select id="admin-prod-status" class="form-control" style="width: 190px;">
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang bán (Còn hàng)</option>
          <option value="out">Hết hàng (Tồn = 0)</option>
          <option value="inactive">Ngừng bán (Đã ẩn)</option>
        </select>
      </div>
      <a href="product-form.html" class="btn btn-primary btn-sm">+ Thêm sản phẩm mới</a>
    </div>

    <section class="admin-panel">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>SKU</th>
              <th>Tên sản phẩm</th>
              <th>Danh mục</th>
              <th>Giá bán</th>
              <th>Giá vốn</th>
              <th>Tồn kho</th>
              <th>Trạng thái</th>
              <th>Cập nhật</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody id="admin-products-tbody"></tbody>
        </table>
      </div>
    </section>
  `;

  drawTable();

  document.getElementById('admin-prod-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    drawTable();
  });

  document.getElementById('admin-prod-status')?.addEventListener('change', (e) => {
    statusFilter = e.target.value || 'all';
    drawTable();
  });
}

/* ==========================================================================
   3. FORM THÊM / SỬA SẢN PHẨM (admin/product-form.html)
   ========================================================================== */
async function renderAdminProductFormPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';
  const editId = getQueryParam('id');
  const products = await fetchAdminProducts();
  const editingProduct = editId ? products.find((p) => String(p.id) === String(editId)) : null;

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel" style="max-width: 880px;">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">${editingProduct ? `Chỉnh sửa: ${escapeHtml(editingProduct.name)}` : 'Thêm sản phẩm mới'}</h2>
        <a href="products.html" class="btn btn-outline-gray btn-sm">&larr; Quay lại danh sách</a>
      </div>

      <div id="product-form-alert"></div>

      <form id="admin-product-form" class="admin-form-grid" novalidate>
        <div class="form-group">
          <label class="form-label" for="pf-name">Tên sản phẩm <span class="form-required">*</span></label>
          <input type="text" id="pf-name" class="form-control" value="${escapeHtml(editingProduct?.name || '')}" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-sku">Mã SKU (Duy nhất) <span class="form-required">*</span></label>
          <input type="text" id="pf-sku" class="form-control" value="${escapeHtml(editingProduct?.sku || '')}" placeholder="VD: THK-DM-011" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-slug">Slug URL (Duy nhất) <span class="form-required">*</span></label>
          <input type="text" id="pf-slug" class="form-control" value="${escapeHtml(editingProduct?.slug || '')}" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-category">Danh mục</label>
          <select id="pf-category" class="form-control">
            <option value="Chăm sóc da mặt" ${editingProduct?.category_name === 'Chăm sóc da mặt' ? 'selected' : ''}>Chăm sóc da mặt</option>
            <option value="Chăm sóc tóc" ${editingProduct?.category_name === 'Chăm sóc tóc' ? 'selected' : ''}>Chăm sóc tóc</option>
            <option value="Chăm sóc cơ thể" ${editingProduct?.category_name === 'Chăm sóc cơ thể' ? 'selected' : ''}>Chăm sóc cơ thể</option>
            <option value="Làm sạch & Sữa rửa mặt" ${editingProduct?.category_name === 'Làm sạch & Sữa rửa mặt' ? 'selected' : ''}>Làm sạch &amp; Sữa rửa mặt</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-price">Giá bán (VNĐ) <span class="form-required">*</span></label>
          <input type="number" id="pf-price" class="form-control" min="0" step="1000" value="${editingProduct?.price_vnd ?? 99000}" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-cost">Giá vốn (VNĐ) — ${isSuperAdmin ? 'Dành cho Admin' : 'Chỉ Admin được sửa'}</label>
          <input
            type="number"
            id="pf-cost"
            class="form-control"
            min="0"
            step="1000"
            value="${isSuperAdmin ? (editingProduct?.cost_price_vnd ?? 50000) : ''}"
            placeholder="${isSuperAdmin ? 'Nhập giá vốn...' : 'Ẩn đối với quyền Staff'}"
            ${isSuperAdmin ? '' : 'disabled'}
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="pf-threshold">Ngưỡng cảnh báo sắp hết hàng</label>
          <input type="number" id="pf-threshold" class="form-control" min="0" value="${editingProduct?.low_stock_threshold ?? 10}" />
        </div>

        <div class="form-group">
          <label class="form-label">Tồn kho hiện tại (Chỉ đổi tại trang Kho hàng)</label>
          <input type="text" class="form-control" value="${editingProduct ? editingProduct.stock_quantity : 0} sản phẩm" disabled />
        </div>

        <div class="form-group full-col">
          <label class="form-label" for="pf-image">Đường dẫn ảnh chính (URL hoặc đường dẫn tương đối)</label>
          <input type="text" id="pf-image" class="form-control" value="${escapeHtml(editingProduct?.primary_image_url || '../assets/images/products/kem-nghe-7g.jpg')}" />
        </div>

        <div class="form-group full-col">
          <label class="form-label" for="pf-short-desc">Mô tả ngắn</label>
          <textarea id="pf-short-desc" class="form-control" rows="2">${escapeHtml(editingProduct?.short_description || '')}</textarea>
        </div>

        <div class="form-group full-col" style="display: flex; gap: 24px; align-items: center;">
          <label class="checkbox-label">
            <input type="checkbox" id="pf-active" ${editingProduct ? (editingProduct.is_active ? 'checked' : '') : 'checked'} />
            <span>Đang kinh doanh (Hiển thị trên cửa hàng)</span>
          </label>
          <label class="checkbox-label">
            <input type="checkbox" id="pf-featured" ${editingProduct?.is_featured ? 'checked' : ''} />
            <span>Sản phẩm nổi bật</span>
          </label>
        </div>

        <div class="full-col" style="display: flex; gap: 12px;">
          <button type="submit" class="btn btn-primary">Lưu sản phẩm</button>
          <a href="products.html" class="btn btn-outline-gray">Hủy</a>
        </div>
      </form>
    </section>
  `;

  const nameInput = document.getElementById('pf-name');
  const slugInput = document.getElementById('pf-slug');
  if (nameInput && slugInput && !editingProduct) {
    nameInput.addEventListener('input', () => {
      slugInput.value = nameInput.value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    });
  }

  document.getElementById('admin-product-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById('product-form-alert');
    try {
      const result = await saveAdminProduct({
        id: editingProduct?.id || null,
        name: document.getElementById('pf-name')?.value,
        sku: document.getElementById('pf-sku')?.value,
        slug: document.getElementById('pf-slug')?.value,
        category_name: document.getElementById('pf-category')?.value,
        price_vnd: document.getElementById('pf-price')?.value,
        cost_price_vnd: isSuperAdmin ? document.getElementById('pf-cost')?.value : undefined,
        low_stock_threshold: document.getElementById('pf-threshold')?.value,
        primary_image_url: document.getElementById('pf-image')?.value,
        short_description: document.getElementById('pf-short-desc')?.value,
        is_active: document.getElementById('pf-active')?.checked,
        is_featured: document.getElementById('pf-featured')?.checked
      });

      const msg = result.isDemo
        ? 'Đã lưu vào bộ nhớ DEMO_MODE (chưa ghi vào Supabase production).'
        : 'Đã lưu sản phẩm vào Supabase thành công!';
      showToast(msg, 'success');
      setTimeout(() => {
        window.location.href = 'products.html';
      }, 600);
    } catch (err) {
      if (alertEl) {
        alertEl.innerHTML = `<div class="alert-box alert-error">${escapeHtml(err.message)}</div>`;
      }
    }
  });
}

/* ==========================================================================
   4. TRANG QUẢN LÝ KHO HÀNG (admin/inventory.html)
   ========================================================================== */
async function renderAdminInventoryPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';
  const products = await fetchAdminProducts();
  const initialFilter = getQueryParam('filter') || 'all';

  let totalUnits = 0;
  let totalCostVal = 0;
  let totalRetailVal = 0;
  let lowCount = 0;
  let outCount = 0;

  for (const p of products) {
    const qty = Number(p.stock_quantity || 0);
    const th = Number(p.low_stock_threshold ?? 10);
    totalUnits += qty;
    totalCostVal += qty * Number(p.cost_price_vnd || 0);
    totalRetailVal += qty * Number(p.price_vnd || 0);
    if (qty === 0) outCount++;
    else if (qty <= th) lowCount++;
  }

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <!-- Tổng hợp giá trị tồn kho (Mục 11.5 ADMIN_DASHBOARD.md) -->
    <div class="admin-kpi-grid">
      <article class="admin-kpi-card">
        <span class="admin-kpi-label">Tổng tồn kho hiện có (${products.length} SKU)</span>
        <div class="admin-kpi-value">${totalUnits.toLocaleString('vi-VN')} sản phẩm</div>
        <div class="admin-kpi-compare">Sắp hết: <strong class="is-warn">${lowCount} SKU</strong> &bull; Hết hàng: <strong class="is-danger">${outCount} SKU</strong></div>
      </article>

      <article class="admin-kpi-card">
        <span class="admin-kpi-label">Giá trị tồn kho theo Giá vốn</span>
        <div class="admin-kpi-value">${isSuperAdmin ? formatCurrencyVnd(totalCostVal) : 'Ẩn (Chỉ Admin)'}</div>
        <div class="admin-kpi-compare">Công thức: SUM(stock_quantity &times; cost_price_vnd)</div>
      </article>

      <article class="admin-kpi-card">
        <span class="admin-kpi-label">Giá trị tồn kho theo Giá bán</span>
        <div class="admin-kpi-value">${formatCurrencyVnd(totalRetailVal)}</div>
        <div class="admin-kpi-compare">Công thức: SUM(stock_quantity &times; price_vnd)</div>
      </article>
    </div>

    <!-- Khối Điều chỉnh tồn kho nguyên tử có ghi lịch sử inventory_movements (Mục 7.2) -->
    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Ghi nhận Nhập kho / Xuất kho / Điều chỉnh tồn kho</h2>
        <a href="inventory-history.html" class="btn btn-secondary btn-sm">Xem nhật ký kho &rarr;</a>
      </div>
      <div id="stock-adjust-alert"></div>
      <form id="stock-adjust-form" class="admin-form-grid" style="grid-template-columns: 2fr 1.3fr 1fr 2fr auto; align-items: end;">
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-product">Sản phẩm / SKU</label>
          <select id="adj-product" class="form-control" required>
            ${products
              .map(
                (p) =>
                  `<option value="${escapeHtml(p.id)}">${escapeHtml(p.sku)} — ${escapeHtml(p.name)} (Tồn: ${p.stock_quantity})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-type">Loại giao dịch</label>
          <select id="adj-type" class="form-control" required>
            <option value="purchase_in">Nhập kho mới (+)</option>
            <option value="adjustment_out">Xuất kho / Hao hụt (-)</option>
            <option value="adjustment_in">Điều chỉnh tăng (+)</option>
            <option value="customer_return">Nhận hàng trả lại (+)</option>
          </select>
        </div>
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-qty">Số lượng</label>
          <input type="number" id="adj-qty" class="form-control" min="1" value="10" required />
        </div>
        <div class="form-group" style="margin: 0;">
          <label class="form-label" for="adj-note">Lý do / Ghi chú bắt buộc</label>
          <input type="text" id="adj-note" class="form-control" placeholder="VD: Nhập lô hàng mới tháng 11..." required />
        </div>
        <button type="submit" class="btn btn-primary" style="height: 42px;">Xác nhận</button>
      </form>
    </section>

    <!-- Bộ lọc & Bảng danh sách tồn kho (Mục 7.1) -->
    <div class="admin-filter-bar">
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <input type="search" id="inv-search" class="form-control" style="width: 250px;" placeholder="Tìm SKU hoặc tên sản phẩm..." />
        <select id="inv-filter" class="form-control" style="width: 200px;">
          <option value="all" ${initialFilter === 'all' ? 'selected' : ''}>Tất cả trạng thái tồn</option>
          <option value="in" ${initialFilter === 'in' ? 'selected' : ''}>Còn hàng (&gt; ngưỡng)</option>
          <option value="low" ${initialFilter === 'low' ? 'selected' : ''}>Sắp hết (&le; ngưỡng)</option>
          <option value="out" ${initialFilter === 'out' ? 'selected' : ''}>Hết hàng (= 0)</option>
        </select>
      </div>
    </div>

    <section class="admin-panel">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>SKU</th>
              <th>Tên sản phẩm</th>
              <th>Tồn hiện tại</th>
              <th>Ngưỡng cảnh báo</th>
              <th>Bán 30 ngày</th>
              <th>Giá vốn</th>
              <th>Giá trị tồn (Giá vốn)</th>
              <th>Trạng thái tồn</th>
            </tr>
          </thead>
          <tbody id="admin-inv-tbody"></tbody>
        </table>
      </div>
    </section>
  `;

  function drawInvTable() {
    const q = (document.getElementById('inv-search')?.value || '').trim().toLowerCase();
    const flt = document.getElementById('inv-filter')?.value || 'all';
    const tbody = document.getElementById('admin-inv-tbody');
    if (!tbody) return;

    const list = products.filter((p) => {
      const matchQ = !q || p.name.toLowerCase().includes(q) || String(p.sku || '').toLowerCase().includes(q);
      if (!matchQ) return false;
      const qty = Number(p.stock_quantity || 0);
      const th = Number(p.low_stock_threshold ?? 10);
      if (flt === 'in') return qty > th;
      if (flt === 'low') return qty > 0 && qty <= th;
      if (flt === 'out') return qty === 0;
      return true;
    });

    tbody.innerHTML = list
      .map((p) => {
        const qty = Number(p.stock_quantity || 0);
        const th = Number(p.low_stock_threshold ?? 10);
        const costVal = qty * Number(p.cost_price_vnd || 0);
        const badge =
          qty === 0
            ? '<span class="admin-status-pill is-danger">Hết hàng</span>'
            : qty <= th
              ? '<span class="admin-status-pill is-warning">Sắp hết</span>'
              : '<span class="admin-status-pill is-success">Còn hàng</span>';

        return `
          <tr>
            <td><img src="${escapeHtml(p.primary_image_url)}" alt="${escapeHtml(p.name)}" class="admin-thumb" /></td>
            <td><strong>${escapeHtml(p.sku)}</strong></td>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td><strong>${qty.toLocaleString('vi-VN')}</strong></td>
            <td>${th}</td>
            <td>${Number(p.sold_30d || 0).toLocaleString('vi-VN')}</td>
            <td>${isSuperAdmin ? formatCurrencyVnd(p.cost_price_vnd || 0) : 'Ẩn'}</td>
            <td><strong>${isSuperAdmin ? formatCurrencyVnd(costVal) : 'Ẩn'}</strong></td>
            <td>${badge}</td>
          </tr>
        `;
      })
      .join('');
  }

  drawInvTable();
  document.getElementById('inv-search')?.addEventListener('input', drawInvTable);
  document.getElementById('inv-filter')?.addEventListener('change', drawInvTable);

  document.getElementById('stock-adjust-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = document.getElementById('stock-adjust-alert');
    try {
      await adjustAdminStock({
        productId: document.getElementById('adj-product')?.value,
        movementType: document.getElementById('adj-type')?.value,
        quantity: document.getElementById('adj-qty')?.value,
        note: document.getElementById('adj-note')?.value,
        actorEmail: currentAdminSession?.user?.email
      });
      showToast('Đã cập nhật tồn kho và ghi nhận vào lịch sử kho!', 'success');
      renderAdminInventoryPage();
    } catch (err) {
      if (alertBox) {
        alertBox.innerHTML = `<div class="alert-box alert-error" style="margin-bottom: 12px;">${escapeHtml(err.message)}</div>`;
      }
    }
  });
}

/* ==========================================================================
   5. TRANG LỊCH SỬ KHO (admin/inventory-history.html)
   ========================================================================== */
async function renderAdminInventoryHistoryPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const movements = await fetchAdminInventoryMovements();
  const typeLabels = {
    opening: 'Tồn đầu kỳ',
    purchase_in: 'Nhập kho mới',
    order_out: 'Xuất bán đơn hàng',
    cancel_restock: 'Hoàn tồn hủy đơn',
    adjustment_in: 'Điều chỉnh tăng',
    adjustment_out: 'Xuất kho / Hao hụt',
    customer_return: 'Nhận hàng trả lại'
  };

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <div class="admin-filter-bar">
      <div><strong>Nhật ký biến động tồn kho (<code>inventory_movements</code>)</strong></div>
      <a href="inventory.html" class="btn btn-primary btn-sm">&larr; Quay lại Quản lý kho</a>
    </div>

    <section class="admin-panel">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>SKU</th>
              <th>Sản phẩm</th>
              <th>Loại giao dịch</th>
              <th>Biến động</th>
              <th>Tồn trước</th>
              <th>Tồn sau</th>
              <th>Đơn liên quan</th>
              <th>Lý do / Ghi chú</th>
              <th>Người thực hiện</th>
            </tr>
          </thead>
          <tbody>
            ${
              movements.length === 0
                ? '<tr><td colspan="10" style="text-align:center; padding: 24px;">Chưa có lịch sử biến động kho.</td></tr>'
                : movements
                    .map((m) => {
                      const isPos = Number(m.quantity_change) > 0;
                      return `
                        <tr>
                          <td>${formatDateTimeVi(m.created_at)}</td>
                          <td><strong>${escapeHtml(m.sku)}</strong></td>
                          <td>${escapeHtml(m.product_name)}</td>
                          <td>${escapeHtml(typeLabels[m.movement_type] || m.movement_type)}</td>
                          <td>
                            <span class="admin-status-pill ${isPos ? 'is-success' : 'is-danger'}">
                              ${isPos ? '+' : ''}${m.quantity_change}
                            </span>
                          </td>
                          <td>${m.stock_before}</td>
                          <td><strong>${m.stock_after}</strong></td>
                          <td>${escapeHtml(m.related_order_code || '—')}</td>
                          <td>${escapeHtml(m.note)}</td>
                          <td>${escapeHtml(m.actor_email || '—')}</td>
                        </tr>
                      `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </section>
  `;
}

/* ==========================================================================
   6. TRANG BÁO CÁO BÁN HÀNG & XUẤT CSV (admin/reports.html)
   Tích hợp Biểu đồ Đường (Line Chart), Biểu đồ Cột (Bar Chart) và Biểu đồ Tròn (Pie/Donut Chart)
   ========================================================================== */
async function renderAdminReportsPage(viewMode = 'monthly', chartTypeFilter = 'all') {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const bundle = await fetchAdminReportBundle(viewMode);
  const rows = bundle.seriesRows;

  let totalNet = 0;
  let totalShip = 0;
  let totalCollected = 0;
  let totalOrders = 0;
  let totalUnits = 0;

  for (const r of rows) {
    totalNet += Number(r.netRevenueVnd || 0);
    totalShip += Number(r.shippingFeeVnd || 0);
    totalCollected += Number(r.totalCollectedVnd || 0);
    totalOrders += Number(r.paidOrders || 0);
    totalUnits += Number(r.unitsSold || 0);
  }
  const totalAov = totalOrders > 0 ? Math.round(totalNet / totalOrders) : 0;

  // Tổng hợp cơ cấu doanh thu theo Nhóm danh mục sản phẩm cho Biểu đồ Tròn thứ 2
  const categorySlices = [
    {
      label: 'Chăm sóc da mặt (Kem nghệ, Serum, Nước hoa hồng)',
      percentage: 52,
      revenueVnd: Math.round(totalNet * 0.52),
      countValue: Math.round(totalUnits * 0.54),
      color: '#AE1928'
    },
    {
      label: 'Chăm sóc tóc (Dầu gội Hoa Bưởi, Bồ Kết, Lotion)',
      percentage: 22,
      revenueVnd: Math.round(totalNet * 0.22),
      countValue: Math.round(totalUnits * 0.21),
      color: '#B67E53'
    },
    {
      label: 'Chăm sóc cơ thể (Kem Massage Gừng, Nứt gót chân)',
      percentage: 15,
      revenueVnd: Math.round(totalNet * 0.15),
      countValue: Math.round(totalUnits * 0.13),
      color: '#71A348'
    },
    {
      label: 'Làm sạch & Sữa rửa mặt (SRM Hạt nghệ, Mầm gạo)',
      percentage: 11,
      revenueVnd: totalNet - Math.round(totalNet * 0.52) - Math.round(totalNet * 0.22) - Math.round(totalNet * 0.15),
      countValue: Math.max(0, totalUnits - Math.round(totalUnits * 0.54) - Math.round(totalUnits * 0.21) - Math.round(totalUnits * 0.13)),
      color: '#2B6CB0'
    }
  ];

  // Quy đổi số đơn phương thức thanh toán theo kỳ lọc hiện tại
  const paymentSlicesForPeriod = bundle.paymentShare.map((pm, idx) => {
    const colors = ['#AE1928', '#B67E53', '#71A348', '#2B6CB0'];
    return {
      ...pm,
      color: colors[idx % colors.length],
      revenueVnd: Math.round((totalNet * Number(pm.percentage || 0)) / 100),
      countValue: Math.max(1, Math.round((totalOrders * Number(pm.percentage || 0)) / 100))
    };
  });

  const showLine = chartTypeFilter === 'all' || chartTypeFilter === 'line';
  const showBar = chartTypeFilter === 'all' || chartTypeFilter === 'bar';
  const showPie = chartTypeFilter === 'all' || chartTypeFilter === 'pie';

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <!-- Bộ lọc Kỳ báo cáo + Bộ chọn loại Biểu đồ (Đường / Cột / Tròn) + Xuất CSV -->
    <div class="admin-filter-bar">
      <div style="display: flex; flex-direction: column; gap: 10px;">
        <div class="admin-period-pills" role="tablist" aria-label="Chọn kỳ báo cáo">
          <span style="font-size: 12.5px; font-weight: 700; color: #6B6B6B; margin-right: 4px;">Kỳ báo cáo:</span>
          <button type="button" class="admin-period-btn ${viewMode === 'daily' ? 'is-active' : ''}" data-rep-mode="daily">Theo ngày (7 ngày)</button>
          <button type="button" class="admin-period-btn ${viewMode === 'monthly' ? 'is-active' : ''}" data-rep-mode="monthly">Theo tháng (Năm 2026 YTD)</button>
          <button type="button" class="admin-period-btn ${viewMode === 'yearly' ? 'is-active' : ''}" data-rep-mode="yearly">Theo năm (2024 – 2026 YTD)</button>
        </div>

        <div class="admin-period-pills" role="tablist" aria-label="Chọn loại biểu đồ doanh thu">
          <span style="font-size: 12.5px; font-weight: 700; color: #6B6B6B; margin-right: 4px;">Hiển thị biểu đồ:</span>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'all' ? 'is-active' : ''}" data-chart-type="all">Tất cả (Đường + Cột + Tròn)</button>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'line' ? 'is-active' : ''}" data-chart-type="line">Biểu đồ Đường (Line)</button>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'bar' ? 'is-active' : ''}" data-chart-type="bar">Biểu đồ Cột (Bar)</button>
          <button type="button" class="admin-period-btn ${chartTypeFilter === 'pie' ? 'is-active' : ''}" data-chart-type="pie">Biểu đồ Tròn (Pie/Donut)</button>
        </div>
      </div>

      <button type="button" id="btn-export-csv" class="btn btn-primary btn-sm">
        Xuất báo cáo CSV (UTF-8)
      </button>
    </div>

    <!-- Thẻ tóm tắt nhanh Doanh thu kỳ đang chọn -->
    <div class="admin-kpi-grid">
      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">Tổng Doanh thu thuần kỳ lọc</span>
          <span class="admin-kpi-icon">₫</span>
        </div>
        <div class="admin-kpi-value" style="color: #AE1928;">${formatCurrencyVnd(totalNet)}</div>
        <div class="admin-kpi-compare">Hàng hóa sau giảm giá &amp; trừ hoàn tiền</div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">Tổng tiền thực thu (Gồm phí ship)</span>
          <span class="admin-kpi-icon">+</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(totalCollected)}</div>
        <div class="admin-kpi-compare">Trong đó phí vận chuyển: <strong>${formatCurrencyVnd(totalShip)}</strong></div>
      </article>

      <article class="admin-kpi-card">
        <div class="admin-kpi-top">
          <span class="admin-kpi-label">Quy mô đơn &amp; Giá trị đơn TB</span>
          <span class="admin-kpi-icon">TB</span>
        </div>
        <div class="admin-kpi-value">${formatCurrencyVnd(totalAov)} / đơn</div>
        <div class="admin-kpi-compare"><strong>${totalOrders.toLocaleString('vi-VN')} đơn</strong> đã thanh toán (${totalUnits.toLocaleString('vi-VN')} sản phẩm)</div>
      </article>
    </div>

    <!-- Khu vực Biểu đồ Đường & Biểu đồ Cột -->
    ${
      showLine || showBar
        ? `
      <div class="admin-charts-grid" style="${showLine && showBar ? '' : 'grid-template-columns: 1fr;'}">
        ${
          showLine
            ? `
          <section class="admin-panel">
            <div class="admin-panel-header">
              <h2 class="admin-panel-title">1. Biểu đồ Đường (Line Chart) — Xu hướng biến động Doanh thu</h2>
              <span class="admin-panel-unit">Đơn vị: VNĐ &bull; Di chuột vào điểm để xem chi tiết</span>
            </div>
            ${renderRevenueLineChartHtml(rows)}
          </section>
        `
            : ''
        }

        ${
          showBar
            ? `
          <section class="admin-panel">
            <div class="admin-panel-header">
              <h2 class="admin-panel-title">2. Biểu đồ Cột (Bar Chart) — Đối chiếu Doanh thu thuần &amp; Tổng thực thu</h2>
              <span class="admin-panel-unit">Đơn vị: VNĐ theo từng mốc kỳ</span>
            </div>
            ${renderRevenueBarChartHtml(rows, 'revenue_vs_total')}
          </section>
        `
            : ''
        }
      </div>
    `
        : ''
    }

    <!-- Khu vực Bộ đôi Biểu đồ Tròn (Pie / Donut Charts) -->
    ${
      showPie
        ? `
      <div class="admin-charts-grid">
        <section class="admin-panel">
          <div class="admin-panel-header">
            <h2 class="admin-panel-title">3. Biểu đồ Tròn (Donut/Pie) — Doanh thu theo Phương thức thanh toán</h2>
            <span class="admin-panel-unit">Tỷ trọng % &amp; Giá trị VNĐ</span>
          </div>
          ${renderRevenuePieDonutChartHtml({
            slices: paymentSlicesForPeriod,
            totalVnd: totalNet,
            centerTitle: 'Doanh thu thuần',
            countHeader: 'Số đơn'
          })}
        </section>

        <section class="admin-panel">
          <div class="admin-panel-header">
            <h2 class="admin-panel-title">4. Biểu đồ Tròn (Donut/Pie) — Doanh thu theo Nhóm danh mục sản phẩm</h2>
            <span class="admin-panel-unit">Tỷ trọng % &amp; Sản lượng bán</span>
          </div>
          ${renderRevenuePieDonutChartHtml({
            slices: categorySlices,
            totalVnd: totalNet,
            centerTitle: 'Tổng danh mục',
            countHeader: 'Số SP bán'
          })}
        </section>
      </div>
    `
        : ''
    }

    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Bảng tổng hợp chi tiết doanh thu bán hàng (Chỉ tính đơn <code>paid</code>)</h2>
        <span class="admin-panel-unit">Không cộng đơn unpaid, failed hoặc cancelled</span>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Doanh thu thuần</th>
              <th>Phí vận chuyển</th>
              <th>Tổng tiền thanh toán</th>
              <th>Số đơn đã thanh toán</th>
              <th>Số lượng bán</th>
              <th>Giá trị đơn TB</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map((r) => {
                const aov = r.paidOrders > 0 ? Math.round(r.netRevenueVnd / r.paidOrders) : 0;
                return `
                  <tr>
                    <td><strong>${escapeHtml(r.period)}</strong></td>
                    <td><strong class="text-primary">${formatCurrencyVnd(r.netRevenueVnd)}</strong></td>
                    <td>${formatCurrencyVnd(r.shippingFeeVnd)}</td>
                    <td><strong>${formatCurrencyVnd(r.totalCollectedVnd)}</strong></td>
                    <td>${Number(r.paidOrders).toLocaleString('vi-VN')}</td>
                    <td>${Number(r.unitsSold).toLocaleString('vi-VN')}</td>
                    <td>${formatCurrencyVnd(aov)}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
          <tfoot>
            <tr style="background-color: #FDF3F2; font-weight: 800;">
              <td>TỔNG CỘNG KỲ LỌC</td>
              <td class="text-primary">${formatCurrencyVnd(totalNet)}</td>
              <td>${formatCurrencyVnd(totalShip)}</td>
              <td>${formatCurrencyVnd(totalCollected)}</td>
              <td>${totalOrders.toLocaleString('vi-VN')}</td>
              <td>${totalUnits.toLocaleString('vi-VN')}</td>
              <td>${formatCurrencyVnd(totalAov)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-rep-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderAdminReportsPage(btn.getAttribute('data-rep-mode') || 'monthly', chartTypeFilter);
    });
  });

  container.querySelectorAll('[data-chart-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderAdminReportsPage(viewMode, btn.getAttribute('data-chart-type') || 'all');
    });
  });

  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    exportReportRowsToCsv(rows, `bao-cao-thorakao-${viewMode}.csv`);
    showToast('Đã xuất file CSV báo cáo doanh thu!', 'success');
  });
}

/* ==========================================================================
   7. TRANG QUẢN LÝ ĐƠN HÀNG (admin/orders.html & admin/order-detail.html)
   ========================================================================== */
async function renderAdminOrdersPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const orders = await fetchAdminOrders();

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Danh sách đơn hàng (${orders.length} đơn)</h2>
        <span class="admin-panel-unit">Đối chiếu trạng thái thanh toán &amp; giao hàng</span>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Thời gian tạo</th>
              <th>Khách hàng</th>
              <th>Số SP</th>
              <th>Tổng tiền</th>
              <th>Phương thức TT</th>
              <th>Trạng thái đơn</th>
              <th>Trạng thái TT</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${
              orders.length === 0
                ? '<tr><td colspan="9" style="text-align:center; padding: 24px;">Chưa có đơn hàng nào.</td></tr>'
                : orders
                    .map((o) => {
                      const payPill =
                        o.payment_status === 'paid'
                          ? '<span class="admin-status-pill is-success">Đã thanh toán (paid)</span>'
                          : '<span class="admin-status-pill is-warning">Chưa thanh toán</span>';
                      return `
                        <tr>
                          <td><strong>${escapeHtml(o.order_code)}</strong></td>
                          <td>${formatDateTimeVi(o.created_at)}</td>
                          <td>
                            <strong>${escapeHtml(o.customer_name)}</strong><br/>
                            <span class="text-muted" style="font-size: 12px;">${escapeHtml(o.customer_phone)}</span>
                          </td>
                          <td>${o.items_count || 1}</td>
                          <td><strong class="text-primary">${formatCurrencyVnd(o.total_vnd)}</strong></td>
                          <td>${escapeHtml(String(o.payment_method || '').toUpperCase())}</td>
                          <td><span class="admin-status-pill is-muted">${escapeHtml(o.order_status)}</span></td>
                          <td>${payPill}</td>
                          <td>
                            <a href="order-detail.html?id=${encodeURIComponent(o.id)}" class="btn btn-secondary btn-sm" style="padding: 4px 10px; font-size: 12px;">
                              Chi tiết
                            </a>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </section>
  `;
}

async function renderAdminOrderDetailPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const orderId = getQueryParam('id');
  const orders = await fetchAdminOrders();
  const order = orders.find((o) => String(o.id) === String(orderId) || String(o.order_code) === String(orderId)) || orders[0];

  if (!order) {
    container.innerHTML = `<div class="admin-panel"><p>Không tìm thấy đơn hàng.</p><a href="orders.html" class="btn btn-secondary btn-sm">Quay lại</a></div>`;
    return;
  }

  const addr = order.shipping_address || {};
  const addrStr = [addr.address_line, addr.ward, addr.district, addr.province].filter(Boolean).join(', ');

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Chi tiết đơn hàng: ${escapeHtml(order.order_code)}</h2>
        <a href="orders.html" class="btn btn-outline-gray btn-sm">&larr; Danh sách đơn hàng</a>
      </div>

      <div class="admin-form-grid">
        <div>
          <h3 style="font-size: 15px; margin-bottom: 8px;">Thông tin người nhận</h3>
          <p><strong>Họ tên:</strong> ${escapeHtml(order.customer_name)}</p>
          <p><strong>Điện thoại:</strong> ${escapeHtml(order.customer_phone)}</p>
          <p><strong>Email:</strong> ${escapeHtml(order.customer_email || '—')}</p>
          <p><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(addrStr || '—')}</p>
        </div>

        <div>
          <h3 style="font-size: 15px; margin-bottom: 8px;">Cập nhật trạng thái xử lý</h3>
          <form id="admin-order-status-form" style="display: flex; flex-direction: column; gap: 10px;">
            <div>
              <label class="form-label" for="od-status">Trạng thái đơn hàng</label>
              <select id="od-status" class="form-control">
                ${['pending', 'awaiting_payment', 'confirmed', 'processing', 'shipped', 'completed', 'cancelled']
                  .map((st) => `<option value="${st}" ${order.order_status === st ? 'selected' : ''}>${st}</option>`)
                  .join('')}
              </select>
            </div>
            <div>
              <label class="form-label" for="od-pay-status">Trạng thái thanh toán (Chỉ đánh dấu paid sau khi đối soát)</label>
              <select id="od-pay-status" class="form-control">
                ${['unpaid', 'pending', 'paid', 'failed', 'refunded']
                  .map((pst) => `<option value="${pst}" ${order.payment_status === pst ? 'selected' : ''}>${pst}</option>`)
                  .join('')}
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Lưu trạng thái đơn</button>
          </form>
        </div>
      </div>

      <div class="admin-table-wrap" style="margin-top: 16px;">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Sản phẩm (Snapshot tại thời điểm mua)</th>
              <th>SKU</th>
              <th>Đơn giá</th>
              <th>Số lượng</th>
              <th>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            ${(order.order_items || [])
              .map(
                (it) => `
                <tr>
                  <td><strong>${escapeHtml(it.product_name)}</strong></td>
                  <td>${escapeHtml(it.sku || '—')}</td>
                  <td>${formatCurrencyVnd(it.unit_price_vnd)}</td>
                  <td>${it.quantity}</td>
                  <td><strong>${formatCurrencyVnd(it.line_total_vnd)}</strong></td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div style="text-align: right; margin-top: 12px;">
        <div>Tạm tính: <strong>${formatCurrencyVnd(order.subtotal_vnd)}</strong></div>
        <div>Phí vận chuyển: <strong>${formatCurrencyVnd(order.shipping_fee_vnd)}</strong></div>
        <div style="font-size: 18px; color: #AE1928; margin-top: 4px;">Tổng thanh toán: <strong>${formatCurrencyVnd(order.total_vnd)}</strong></div>
      </div>
    </section>
  `;

  document.getElementById('admin-order-status-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await updateAdminOrderStatus(order.id, {
        orderStatus: document.getElementById('od-status')?.value,
        paymentStatus: document.getElementById('od-pay-status')?.value
      });
      showToast('Đã cập nhật trạng thái đơn hàng.', 'success');
      renderAdminOrderDetailPage();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

/* ==========================================================================
   8. TRANG CÀI ĐẶT VẬN HÀNH (admin/settings.html)
   ========================================================================== */
async function renderAdminSettingsPage() {
  const container = document.getElementById('admin-page-content');
  if (!container) return;

  const isSuperAdmin = currentAdminSession?.role === 'admin';

  container.innerHTML = `
    ${renderDemoNoticeBanner()}

    <section class="admin-panel" style="max-width: 720px;">
      <div class="admin-panel-header">
        <h2 class="admin-panel-title">Cấu hình vận hành &amp; Phân quyền hệ thống</h2>
      </div>

      <div class="form-group">
        <label class="form-label">Ngưỡng miễn phí vận chuyển (VNĐ)</label>
        <input type="number" class="form-control" value="200000" ${isSuperAdmin ? '' : 'disabled'} />
      </div>

      <div class="form-group">
        <label class="form-label">Phí vận chuyển tiêu chuẩn dưới ngưỡng (VNĐ)</label>
        <input type="number" class="form-control" value="35000" ${isSuperAdmin ? '' : 'disabled'} />
      </div>

      <div class="alert-box alert-info">
        <strong>Thông tin phân quyền hiện tại (<code>public.user_roles</code>):</strong>
        <p style="margin-top: 4px; font-size: 13.5px;">
          Tài khoản đang đăng nhập: <strong>${escapeHtml(currentAdminSession.user.email)}</strong> &bull;
          Role: <strong>${escapeHtml(currentAdminSession.role.toUpperCase())}</strong>.
          ${isSuperAdmin ? 'Bạn có toàn quyền xem giá vốn, báo cáo, kho hàng và chỉnh sửa cấu hình.' : 'Tài khoản Staff được phép xem dashboard, xử lý đơn và điều chỉnh kho; không hiển thị giá vốn và không sửa cấu hình nhạy cảm.'}
        </p>
      </div>
    </section>
  `;
}

/* ==========================================================================
   KHỞI ĐỘNG & KIỂM TRA QUYỀN TRUY CẬP ADMIN (AUTH & ROLE GUARD)
   ========================================================================== */
onReady(async () => {
  const pageType = document.body.getAttribute('data-admin-page');
  if (!pageType) return;

  currentAdminSession = await getCurrentAdminSession();
  if (!currentAdminSession) {
    window.location.href = '../login.html?reason=unauthorized';
    return;
  }

  const pageTitles = {
    dashboard: 'Tổng quan Quản trị (Dashboard)',
    products: 'Quản lý Sản phẩm',
    'product-form': 'Thêm / Chỉnh sửa Sản phẩm',
    inventory: 'Quản lý Kho hàng & Tồn kho',
    'inventory-history': 'Lịch sử Nhập / Xuất / Điều chỉnh Kho',
    reports: 'Báo cáo Doanh thu & Bán hàng',
    orders: 'Quản lý Đơn hàng',
    'order-detail': 'Chi tiết & Xử lý Đơn hàng',
    settings: 'Cài đặt Vận hành Hệ thống'
  };

  renderAdminShell({
    activePage: pageType,
    pageTitle: pageTitles[pageType] || 'Quản trị Thorakao'
  });

  if (pageType === 'dashboard') await renderDashboardPage('this_month');
  else if (pageType === 'products') await renderAdminProductsPage();
  else if (pageType === 'product-form') await renderAdminProductFormPage();
  else if (pageType === 'inventory') await renderAdminInventoryPage();
  else if (pageType === 'inventory-history') await renderAdminInventoryHistoryPage();
  else if (pageType === 'reports') await renderAdminReportsPage('monthly');
  else if (pageType === 'orders') await renderAdminOrdersPage();
  else if (pageType === 'order-detail') await renderAdminOrderDetailPage();
  else if (pageType === 'settings') await renderAdminSettingsPage();
});

  })(); }
})();

