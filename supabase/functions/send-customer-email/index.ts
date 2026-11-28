import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function escapeHtml(input: string): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Number(amount || 0)) + " ₫";
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sendViaGmailApi(to: string, subject: string, htmlBody: string) {
  const clientId = Deno.env.get("GMAIL_CLIENT_ID");
  const clientSecret = Deno.env.get("GMAIL_CLIENT_SECRET");
  const refreshToken = Deno.env.get("GMAIL_REFRESH_TOKEN");
  const senderAddress = Deno.env.get("GMAIL_SENDER_ADDRESS") || "huuthinhit2203@gmail.com";

  if (!clientId || !clientSecret || !refreshToken) {
    return {
      sent: false,
      provider: "gmail_api",
      reason: "pending_configuration",
      message: "Chưa cấu hình GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN trong Supabase Edge Function Secrets.",
    };
  }

  const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!tokenResp.ok) {
    return {
      sent: false,
      provider: "gmail_api",
      reason: "oauth_token_error",
      message: "Không thể lấy access token từ Gmail OAuth2.",
    };
  }

  const tokenData = await tokenResp.json();
  const encodedSubject = "=?UTF-8?B?" + btoa(String.fromCharCode(...new TextEncoder().encode(subject))) + "?=";
  const rawMime = [
    `From: Thorakao Store <${senderAddress}>`,
    `To: ${to}`,
    `Subject: ${encodedSubject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "",
    htmlBody,
  ].join("\r\n");

  const gmailResp = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: encodeBase64Url(rawMime) }),
  });

  if (!gmailResp.ok) {
    return {
      sent: false,
      provider: "gmail_api",
      reason: "gmail_send_failed",
      message: "Gmail API từ chối gửi email.",
    };
  }

  return { sent: true, provider: "gmail_api", sender: senderAddress };
}

async function sendViaResendFallback(to: string, subject: string, htmlBody: string) {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const senderAddress = Deno.env.get("GMAIL_SENDER_ADDRESS") || "huuthinhit2203@gmail.com";
  if (!resendKey) return null;

  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `Thorakao <onboarding@resend.dev>`,
      reply_to: senderAddress,
      to: [to],
      subject,
      html: htmlBody,
    }),
  });

  if (!resp.ok) {
    return { sent: false, provider: "resend", reason: "resend_send_failed" };
  }
  return { sent: true, provider: "resend", reply_to: senderAddress };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const body = await req.json();
    const { type, email, full_name, order_code, lookup_token } = body || {};

    let recipientEmail = "";
    let subject = "";
    let htmlBody = "";

    if (type === "welcome") {
      if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return new Response(
          JSON.stringify({ error: "Địa chỉ email không hợp lệ." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      recipientEmail = email.trim().toLowerCase();
      const safeName = escapeHtml(full_name || "Quý khách");
      subject = "Chào mừng bạn đến với Thorakao";
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #E6E6E6; border-radius: 10px; overflow: hidden;">
          <div style="background: #AE1928; color: #FFFFFF; padding: 20px 24px;">
            <h2 style="margin: 0;">THORAKAO</h2>
          </div>
          <div style="padding: 24px; color: #222222; line-height: 1.6;">
            <p>Xin chào <strong>${safeName}</strong>,</p>
            <p>Cảm ơn bạn đã đăng ký tài khoản tại website mỹ phẩm <strong>Thorakao</strong>.</p>
            <p>Nếu hệ thống yêu cầu xác minh email, vui lòng kiểm tra hộp thư để hoàn tất kích hoạt tài khoản. Vì lý do bảo mật, Thorakao không bao giờ gửi mật khẩu của bạn qua email.</p>
            <p style="margin-top: 24px; color: #6B6B6B; font-size: 13px;">Email hỗ trợ: huuthinhit2203@gmail.com</p>
          </div>
        </div>
      `;
    } else if (type === "order_confirmation") {
      if (!order_code) {
        return new Response(
          JSON.stringify({ error: "Thiếu mã đơn hàng." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: order, error: orderErr } = await supabaseAdmin
        .from("orders")
        .select("*, order_items(*)")
        .eq("order_code", order_code)
        .single();

      if (orderErr || !order) {
        return new Response(
          JSON.stringify({ error: "Không tìm thấy đơn hàng hợp lệ để gửi email." }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (lookup_token && order.lookup_token !== lookup_token) {
        return new Response(
          JSON.stringify({ error: "Mã xác thực đơn hàng không khớp." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      recipientEmail = order.customer_email;
      subject = `Thorakao — Xác nhận đơn hàng ${order.order_code}`;

      const itemsRows = (order.order_items || [])
        .map(
          (item: { product_name: string; quantity: number; unit_price_vnd: number; line_total_vnd: number }) => `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #E6E6E6;">${escapeHtml(item.product_name)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #E6E6E6; text-align: center;">${Number(item.quantity)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #E6E6E6; text-align: right;">${formatVnd(item.unit_price_vnd)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #E6E6E6; text-align: right;">${formatVnd(item.line_total_vnd)}</td>
          </tr>
        `
        )
        .join("");

      const addr = order.shipping_address || {};
      const fullAddr = [addr.address_detail, addr.ward, addr.district, addr.province]
        .filter(Boolean)
        .map(escapeHtml)
        .join(", ");

      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; border: 1px solid #E6E6E6; border-radius: 10px; overflow: hidden;">
          <div style="background: #AE1928; color: #FFFFFF; padding: 20px 24px;">
            <h2 style="margin: 0;">THORAKAO — Xác nhận đơn hàng</h2>
          </div>
          <div style="padding: 24px; color: #222222; line-height: 1.6;">
            <p>Xin chào <strong>${escapeHtml(order.customer_name)}</strong>,</p>
            <p>Đơn hàng <strong>${escapeHtml(order.order_code)}</strong> của bạn đã được hệ thống Thorakao tiếp nhận.</p>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
              <thead>
                <tr style="background: #F7F7F7;">
                  <th style="padding: 8px; text-align: left;">Sản phẩm</th>
                  <th style="padding: 8px; text-align: center;">SL</th>
                  <th style="padding: 8px; text-align: right;">Đơn giá</th>
                  <th style="padding: 8px; text-align: right;">Thành tiền</th>
                </tr>
              </thead>
              <tbody>${itemsRows}</tbody>
            </table>
            <p style="margin: 4px 0;">Tạm tính: <strong>${formatVnd(order.subtotal_vnd)}</strong></p>
            <p style="margin: 4px 0;">Phí vận chuyển: <strong>${order.shipping_fee_vnd === 0 ? "Miễn phí (0 ₫)" : formatVnd(order.shipping_fee_vnd)}</strong></p>
            <p style="margin: 8px 0; font-size: 16px; color: #AE1928;">Tổng thanh toán: <strong>${formatVnd(order.total_vnd)}</strong></p>
            <hr style="border: none; border-top: 1px solid #E6E6E6; margin: 16px 0;" />
            <p style="margin: 4px 0;"><strong>Địa chỉ nhận hàng:</strong> ${fullAddr}</p>
            <p style="margin: 4px 0;"><strong>Số điện thoại:</strong> ${escapeHtml(order.customer_phone)}</p>
            <p style="margin: 4px 0;"><strong>Phương thức thanh toán:</strong> ${escapeHtml(order.payment_method)}</p>
            <p style="margin: 4px 0;"><strong>Trạng thái thanh toán:</strong> ${escapeHtml(order.payment_status)}</p>
            <p style="margin-top: 20px; color: #6B6B6B; font-size: 13px;">Liên hệ hỗ trợ: huuthinhit2203@gmail.com | Hotline: [TODO — Cần chủ website xác nhận]</p>
          </div>
        </div>
      `;
    } else {
      return new Response(
        JSON.stringify({ error: "Loại email không hợp lệ (chỉ hỗ trợ welcome hoặc order_confirmation)." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Phương án A: Gmail API (huuthinhit2203@gmail.com)
    let result = await sendViaGmailApi(recipientEmail, subject, htmlBody);

    // Fallback Phương án B: Resend API nếu Gmail OAuth chưa cấu hình nhưng có RESEND_API_KEY
    if (!result.sent) {
      const fallback = await sendViaResendFallback(recipientEmail, subject, htmlBody);
      if (fallback) result = fallback;
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("send-customer-email error:", err);
    return new Response(
      JSON.stringify({ sent: false, error: "Lỗi xử lý gửi email xác nhận." }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
