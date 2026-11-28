import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const payload = req.method === "POST" ? await req.json() : Object.fromEntries(new URL(req.url).searchParams);
    const provider = payload.provider || (payload.partnerCode ? "momo" : payload.vnp_TmnCode ? "vnpay" : null);

    if (!provider || !["momo", "vnpay"].includes(provider)) {
      return new Response(
        JSON.stringify({ error: "Không xác định được nhà cung cấp webhook thanh toán." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (provider === "momo") {
      const secretKey = Deno.env.get("MOMO_SECRET_KEY");
      const accessKey = Deno.env.get("MOMO_ACCESS_KEY");
      if (!secretKey || !accessKey) {
        return new Response(
          JSON.stringify({ error: "MoMo webhook chưa được cấu hình khóa bí mật." }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const rawSignature = `accessKey=${accessKey}&amount=${payload.amount}&extraData=${payload.extraData || ""}&message=${payload.message}&orderId=${payload.orderId}&orderInfo=${payload.orderInfo}&orderType=${payload.orderType}&partnerCode=${payload.partnerCode}&payType=${payload.payType}&requestId=${payload.requestId}&responseTime=${payload.responseTime}&resultCode=${payload.resultCode}&transId=${payload.transId}`;
      const expectedSig = await hmacSha256Hex(secretKey, rawSignature);

      if (!payload.signature || payload.signature !== expectedSig) {
        return new Response(
          JSON.stringify({ error: "Chữ ký giao dịch MoMo không hợp lệ." }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const orderCode = String(payload.orderId || "");
      const transId = String(payload.transId || "");
      const amount = Number(payload.amount || 0);
      const isSuccess = Number(payload.resultCode) === 0;

      const { data: order } = await supabaseAdmin
        .from("orders")
        .select("id, total_vnd, payment_status")
        .eq("order_code", orderCode)
        .single();

      if (!order || Number(order.total_vnd) !== amount) {
        return new Response(
          JSON.stringify({ error: "Đơn hàng hoặc số tiền giao dịch không khớp." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Idempotency: nếu đã paid thì bỏ qua không cập nhật lặp
      if (order.payment_status === "paid") {
        return new Response(JSON.stringify({ message: "Giao dịch đã được xử lý trước đó (idempotent)." }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabaseAdmin.from("payment_transactions").insert({
        order_id: order.id,
        provider: "momo",
        provider_transaction_id: transId,
        amount_vnd: amount,
        status: isSuccess ? "success" : "failed",
        provider_response: payload,
      });

      if (isSuccess) {
        await supabaseAdmin
          .from("orders")
          .update({ payment_status: "paid", order_status: "confirmed" })
          .eq("id", order.id);
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ error: "Chưa cấu hình khóa xác thực VNPay IPN." }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("payment-webhook error:", err);
    return new Response(
      JSON.stringify({ error: "Lỗi xử lý webhook thanh toán." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
