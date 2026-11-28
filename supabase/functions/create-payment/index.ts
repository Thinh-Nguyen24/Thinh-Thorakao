import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { provider, order_code, lookup_token } = body || {};

    if (!provider || !["momo", "vnpay"].includes(provider)) {
      return new Response(
        JSON.stringify({ error: "Cổng thanh toán không hợp lệ (chỉ hỗ trợ momo hoặc vnpay)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (provider === "momo") {
      const partnerCode = Deno.env.get("MOMO_PARTNER_CODE");
      const accessKey = Deno.env.get("MOMO_ACCESS_KEY");
      const secretKey = Deno.env.get("MOMO_SECRET_KEY");

      if (!partnerCode || !accessKey || !secretKey) {
        return new Response(
          JSON.stringify({
            configured: false,
            provider: "momo",
            message:
              "Cổng thanh toán MoMo đang chờ cấu hình Merchant Credentials (MOMO_PARTNER_CODE, MOMO_ACCESS_KEY, MOMO_SECRET_KEY) trên Supabase Edge Functions.",
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if (provider === "vnpay") {
      const tmnCode = Deno.env.get("VNPAY_TMN_CODE");
      const hashSecret = Deno.env.get("VNPAY_HASH_SECRET");

      if (!tmnCode || !hashSecret) {
        return new Response(
          JSON.stringify({
            configured: false,
            provider: "vnpay",
            message:
              "Cổng thanh toán VNPay đang chờ cấu hình Merchant Credentials (VNPAY_TMN_CODE, VNPAY_HASH_SECRET) trên Supabase Edge Functions.",
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    if (!order_code || !lookup_token) {
      return new Response(
        JSON.stringify({ error: "Thiếu thông tin mã đơn hàng để khởi tạo giao dịch thanh toán." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("id, order_code, total_vnd, payment_status")
      .eq("order_code", order_code)
      .eq("lookup_token", lookup_token)
      .single();

    if (error || !order) {
      return new Response(
        JSON.stringify({ error: "Không tìm thấy đơn hàng hợp lệ." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (order.payment_status === "paid") {
      return new Response(
        JSON.stringify({ error: "Đơn hàng này đã được thanh toán." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Lưu bản ghi giao dịch ở trạng thái pending
    await supabaseAdmin.from("payment_transactions").insert({
      order_id: order.id,
      provider,
      amount_vnd: order.total_vnd,
      status: "pending",
    });

    return new Response(
      JSON.stringify({
        configured: true,
        provider,
        order_code: order.order_code,
        amount_vnd: order.total_vnd,
        message: "Đã khởi tạo yêu cầu thanh toán.",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("create-payment error:", err);
    return new Response(
      JSON.stringify({ error: "Lỗi máy chủ khi tạo giao dịch thanh toán." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
