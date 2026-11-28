/**
 * Module Dịch vụ Đơn hàng & Thanh toán (js/services/order-service.js)
 * - Tạo đơn hàng qua Supabase Edge Function `create-order` (tính lại giá, tồn kho, phí ship ở server).
 * - Lưu token tra cứu đơn vừa tạo vào sessionStorage để trang order-success.html hiển thị trạng thái thật.
 */
import { supabase, invokeEdgeFunction } from '../supabase-client.js';

const LAST_ORDER_SESSION_KEY = 'thorakao_last_order_ref';

/**
 * Gửi yêu cầu đặt hàng lên Edge Function `create-order`
 */
export async function submitOrder({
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
export async function fetchVerifiedOrder({ orderCode, lookupToken }) {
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
export async function getAuthenticatedUserOrders() {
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
