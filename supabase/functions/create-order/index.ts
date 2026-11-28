import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

interface OrderItemInput {
  product_id: string;
  quantity: number;
}

function generateOrderCode(): string {
  const now = new Date();
  const ymd =
    now.getFullYear().toString().slice(-2) +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `THO-${ymd}-${rand}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const body = req.method === "POST" ? await req.json() : {};
    const action = body?.action || "create";

    // Action 1: Tra cứu đơn hàng an toàn cho trang order-success.html bằng order_code + lookup_token
    if (action === "get-order") {
      const orderCode = String(body?.order_code || "").trim();
      const lookupToken = String(body?.lookup_token || "").trim();

      if (!orderCode || !lookupToken) {
        return new Response(
          JSON.stringify({ error: "Thiếu mã đơn hàng hoặc mã tra cứu bảo mật." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: order, error } = await supabaseAdmin
        .from("orders")
        .select(
          "id, order_code, customer_name, customer_email, customer_phone, shipping_address, customer_note, subtotal_vnd, shipping_fee_vnd, discount_vnd, total_vnd, payment_method, order_status, payment_status, created_at, order_items(product_id, product_name, sku, unit_price_vnd, quantity, line_total_vnd)"
        )
        .eq("order_code", orderCode)
        .eq("lookup_token", lookupToken)
        .single();

      if (error || !order) {
        return new Response(
          JSON.stringify({ error: "Không tìm thấy đơn hàng hoặc mã tra cứu không hợp lệ." }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(JSON.stringify({ order }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action 2: Tạo đơn hàng mới (luôn xác minh giá, tồn kho, phí ship tại server)
    const {
      customer_name,
      customer_phone,
      customer_email,
      shipping_address,
      customer_note,
      payment_method,
      items,
    } = body || {};

    // 1. Validate customer info
    if (!customer_name || String(customer_name).trim().length < 2) {
      return new Response(
        JSON.stringify({ error: "Vui lòng nhập họ và tên người nhận hợp lệ." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const cleanPhone = String(customer_phone || "").trim();
    if (!/^(0|\+84)[0-9]{8,10}$/.test(cleanPhone.replace(/\s+/g, ""))) {
      return new Response(
        JSON.stringify({ error: "Số điện thoại người nhận không hợp lệ." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const cleanEmail = String(customer_email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return new Response(
        JSON.stringify({ error: "Địa chỉ email nhận xác nhận đơn hàng không hợp lệ." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (
      !shipping_address ||
      !shipping_address.province ||
      !shipping_address.district ||
      !shipping_address.ward ||
      !shipping_address.address_detail
    ) {
      return new Response(
        JSON.stringify({ error: "Vui lòng nhập đầy đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã và Địa chỉ chi tiết." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validMethods = ["cod", "bank_transfer", "momo", "vnpay"];
    if (!validMethods.includes(payment_method)) {
      return new Response(
        JSON.stringify({ error: "Phương thức thanh toán không hợp lệ." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Kiểm tra nếu khách chọn MoMo hoặc VNPay nhưng chưa cấu hình merchant credentials trên server
    if (payment_method === "momo") {
      const hasMomo =
        Boolean(Deno.env.get("MOMO_PARTNER_CODE")) &&
        Boolean(Deno.env.get("MOMO_ACCESS_KEY")) &&
        Boolean(Deno.env.get("MOMO_SECRET_KEY"));
      if (!hasMomo) {
        return new Response(
          JSON.stringify({
            error:
              "Phương thức thanh toán MoMo hiện đang được cấu hình (chưa có Merchant Credentials). Vui lòng chọn Thanh toán khi nhận hàng (COD) hoặc Chuyển khoản ngân hàng.",
            code: "PAYMENT_NOT_CONFIGURED",
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if (payment_method === "vnpay") {
      const hasVnpay =
        Boolean(Deno.env.get("VNPAY_TMN_CODE")) && Boolean(Deno.env.get("VNPAY_HASH_SECRET"));
      if (!hasVnpay) {
        return new Response(
          JSON.stringify({
            error:
              "Phương thức thanh toán VNPay hiện đang được cấu hình (chưa có Merchant Credentials). Vui lòng chọn Thanh toán khi nhận hàng (COD) hoặc Chuyển khoản ngân hàng.",
            code: "PAYMENT_NOT_CONFIGURED",
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if (!Array.isArray(items) || items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Giỏ hàng trống. Vui lòng chọn ít nhất 1 sản phẩm." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Gộp các dòng trùng product_id và kiểm tra số lượng nguyên dương
    const mergedMap = new Map<string, number>();
    for (const raw of items as OrderItemInput[]) {
      const pid = String(raw?.product_id || "").trim();
      const qty = Number(raw?.quantity || 0);
      if (!pid || !Number.isInteger(qty) || qty <= 0 || qty > 100) {
        return new Response(
          JSON.stringify({ error: "Dữ liệu sản phẩm hoặc số lượng đặt mua không hợp lệ." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      mergedMap.set(pid, (mergedMap.get(pid) || 0) + qty);
    }

    const productIds = Array.from(mergedMap.keys());

    // 2. Lấy giá và tồn kho thực tế từ database (KHÔNG tin giá từ trình duyệt)
    const { data: dbProducts, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, name, sku, price_vnd, stock_quantity, is_active")
      .in("id", productIds);

    if (prodErr || !dbProducts || dbProducts.length !== productIds.length) {
      return new Response(
        JSON.stringify({ error: "Một số sản phẩm trong giỏ không còn tồn tại trong hệ thống." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let subtotalVnd = 0;
    const verifiedItems: Array<{
      product_id: string;
      product_name: string;
      sku: string | null;
      unit_price_vnd: number;
      quantity: number;
      line_total_vnd: number;
      remaining_stock: number;
    }> = [];

    for (const prod of dbProducts) {
      const reqQty = mergedMap.get(prod.id) || 0;
      if (!prod.is_active) {
        return new Response(
          JSON.stringify({ error: `Sản phẩm "${prod.name}" hiện đang ngừng kinh doanh.` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (prod.stock_quantity < reqQty) {
        return new Response(
          JSON.stringify({
            error:
              prod.stock_quantity <= 0
                ? `Sản phẩm "${prod.name}" đã hết hàng.`
                : `Sản phẩm "${prod.name}" chỉ còn ${prod.stock_quantity} sản phẩm trong kho.`,
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const unitPrice = Number(prod.price_vnd);
      const lineTotal = unitPrice * reqQty;
      subtotalVnd += lineTotal;

      verifiedItems.push({
        product_id: prod.id,
        product_name: prod.name,
        sku: prod.sku,
        unit_price_vnd: unitPrice,
        quantity: reqQty,
        line_total_vnd: lineTotal,
        remaining_stock: prod.stock_quantity - reqQty,
      });
    }

    // 3. Lấy cấu hình phí vận chuyển từ bảng shipping_settings
    const { data: shipSetting } = await supabaseAdmin
      .from("shipping_settings")
      .select("free_shipping_threshold_vnd, standard_shipping_fee_vnd")
      .eq("id", 1)
      .single();

    const freeThreshold = Number(shipSetting?.free_shipping_threshold_vnd ?? 200000);
    const standardFee = Number(shipSetting?.standard_shipping_fee_vnd ?? 35000);
    const shippingFeeVnd = subtotalVnd >= freeThreshold ? 0 : standardFee;
    const discountVnd = 0;
    const totalVnd = subtotalVnd + shippingFeeVnd - discountVnd;

    // 4. Xác định user_id nếu khách hàng đã đăng nhập (có JWT hợp lệ)
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      const { data: authData } = await supabaseAdmin.auth.getUser(token);
      if (authData?.user?.id) {
        userId = authData.user.id;
      }
    }

    // 5. Xác định trạng thái đơn hàng & trạng thái thanh toán ban đầu
    const initialOrderStatus =
      payment_method === "cod" ? "pending" : "awaiting_payment";
    const initialPaymentStatus =
      payment_method === "cod" ? "unpaid" : "pending";

    const orderCode = generateOrderCode();

    // 6. Tạo bản ghi orders
    const { data: createdOrder, error: createOrderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        order_code: orderCode,
        user_id: userId,
        customer_name: String(customer_name).trim(),
        customer_email: cleanEmail,
        customer_phone: cleanPhone,
        shipping_address: {
          province: String(shipping_address.province).trim(),
          district: String(shipping_address.district).trim(),
          ward: String(shipping_address.ward).trim(),
          address_detail: String(shipping_address.address_detail).trim(),
        },
        customer_note: customer_note ? String(customer_note).trim() : null,
        subtotal_vnd: subtotalVnd,
        shipping_fee_vnd: shippingFeeVnd,
        discount_vnd: discountVnd,
        total_vnd: totalVnd,
        payment_method,
        order_status: initialOrderStatus,
        payment_status: initialPaymentStatus,
      })
      .select("id, order_code, lookup_token, order_status, payment_status, subtotal_vnd, shipping_fee_vnd, discount_vnd, total_vnd, payment_method, created_at")
      .single();

    if (createOrderErr || !createdOrder) {
      console.error("Insert order error:", createOrderErr);
      return new Response(
        JSON.stringify({ error: "Không thể khởi tạo đơn hàng. Vui lòng thử lại." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 7. Tạo các dòng order_items
    const orderItemsPayload = verifiedItems.map((it) => ({
      order_id: createdOrder.id,
      product_id: it.product_id,
      product_name: it.product_name,
      sku: it.sku,
      unit_price_vnd: it.unit_price_vnd,
      quantity: it.quantity,
      line_total_vnd: it.line_total_vnd,
    }));

    const { error: itemsErr } = await supabaseAdmin
      .from("order_items")
      .insert(orderItemsPayload);

    if (itemsErr) {
      console.error("Insert order_items error:", itemsErr);
      await supabaseAdmin.from("orders").delete().eq("id", createdOrder.id);
      return new Response(
        JSON.stringify({ error: "Lỗi lưu chi tiết sản phẩm trong đơn hàng." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 8. Cập nhật trừ tồn kho sản phẩm
    for (const it of verifiedItems) {
      await supabaseAdmin
        .from("products")
        .update({ stock_quantity: it.remaining_stock })
        .eq("id", it.product_id);
    }

    // 9. Gọi Edge Function send-customer-email bất đồng bộ (lỗi email không làm mất đơn)
    let emailStatus = { sent: false, reason: "not_triggered" };
    try {
      const emailResp = await fetch(`${supabaseUrl}/functions/v1/send-customer-email`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "order_confirmation",
          order_code: createdOrder.order_code,
          lookup_token: createdOrder.lookup_token,
        }),
      });
      if (emailResp.ok) {
        emailStatus = await emailResp.json();
      }
    } catch (emailErr) {
      console.warn("Non-fatal email error:", emailErr);
      emailStatus = { sent: false, reason: "network_error" };
    }

    return new Response(
      JSON.stringify({
        success: true,
        order: {
          ...createdOrder,
          customer_name: String(customer_name).trim(),
          customer_email: cleanEmail,
          customer_phone: cleanPhone,
          shipping_address,
          items: orderItemsPayload,
        },
        email_status: emailStatus,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("create-order unexpected error:", err);
    return new Response(
      JSON.stringify({ error: "Đã xảy ra lỗi máy chủ khi xử lý đơn hàng." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
