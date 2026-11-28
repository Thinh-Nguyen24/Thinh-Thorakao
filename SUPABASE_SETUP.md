# Hướng dẫn cấu hình Supabase

## 1. Tạo project

1. Đăng nhập Supabase.
2. Tạo project mới tên `thorakao-store`.
3. Chọn region gần khách hàng mục tiêu nếu có lựa chọn phù hợp.
4. Lưu database password ở nơi an toàn.
5. Mở SQL Editor và chạy schema trong `DATABASE_SCHEMA.md` sau khi rà soát.

## 2. Lấy thông tin frontend

Trong Project Settings / API (tên mục có thể thay đổi theo giao diện Supabase), lấy:

- Project URL.
- Anon key hoặc publishable key.

Tạo `.env` hoặc cấu hình tương đương cho local development:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
```

Tạo `.env.example` trong source code với placeholder. Không commit `.env`.

Vì website HTML/JS thuần chạy trực tiếp trên trình duyệt, Antigravity cần chọn một cách cấp cấu hình phù hợp:
- Dùng file `config.js` không chứa secret cho URL và public anon/publishable key, hoặc
- Dùng công cụ build/dev server tối giản chỉ để inject biến môi trường.

Không được đưa service role key vào frontend.

## 3. Supabase Auth & Phân quyền Quản trị (Admin)

- Bật Email provider trên Supabase Auth để phục vụ đăng nhập cho Quản trị viên (`admin`) và Nhân viên vận hành (`staff`).
- Không mở chức năng tự đăng ký tài khoản admin cho khách mua hàng.
- Tạo bảng `public.user_roles` (`user_id`, `role` thuộc `'admin'` hoặc `'staff'`) và hàm kiểm tra quyền `public.has_admin_access()`.
- Sau khi tạo tài khoản trong Supabase Auth, gán quyền quản trị qua Supabase SQL Editor:
  ```sql
  insert into public.user_roles (user_id, role)
  select id, 'admin'
  from auth.users
  where email = 'ADMIN_EMAIL@example.com'
  on conflict do nothing;
  ```
- Tạo trang đăng nhập quản trị (`login.html` / `/admin/login.html`) có kiểm tra role trong `public.user_roles` trước khi cho phép truy cập khu vực Admin Dashboard (`/admin/*`), kèm luồng khôi phục mật khẩu.

## 4. Supabase Storage

Tạo bucket `product-images` để chứa ảnh sản phẩm. Có thể tạo bucket public cho ảnh catalog nếu chủ website chấp thuận.

- Chỉ admin được upload, sửa hoặc xóa ảnh.
- Người dùng công khai chỉ đọc ảnh sản phẩm đang được sử dụng.
- Tối ưu ảnh WebP/AVIF khi có thể.
- Không tải ảnh sản phẩm có bản quyền khi chưa được phép.

## 5. Edge Functions cần có

### `create-order`

Tính lại giá, phí ship, tồn kho và tạo đơn. Không tin tổng tiền do browser gửi.

### `send-customer-email`

Gửi email xác nhận đăng ký/đơn hàng. Chỉ gọi từ luồng được xác thực hoặc function nội bộ; chống spam.

### `create-payment`

Tạo URL/QR thanh toán từ MoMo hoặc VNPay sau khi credentials đã được cấu hình.

### `payment-webhook`

Nhận callback/IPN từ cổng thanh toán, xác minh chữ ký và số tiền, sau đó cập nhật trạng thái thanh toán. Không tin redirect URL từ trình duyệt.

## 6. Secrets của Edge Functions

Cấu hình bằng Supabase secrets, không commit vào source:

```text
GMAIL_CLIENT_ID
GMAIL_CLIENT_SECRET
GMAIL_REFRESH_TOKEN
GMAIL_SENDER_ADDRESS
MOMO_PARTNER_CODE
MOMO_ACCESS_KEY
MOMO_SECRET_KEY
VNPAY_TMN_CODE
VNPAY_HASH_SECRET
VNPAY_RETURN_URL
SITE_URL
```

Chỉ thêm secret tương ứng với phương thức thực sự triển khai. Tên biến là gợi ý; thống nhất với mã Edge Function.

## 7. Kiểm tra trước production

- RLS bật trên tất cả bảng liên quan.
- Test bằng tài khoản anonymous và authenticated.
- Test user A không đọc được order của user B.
- Không có service role key trong DevTools/network/source map.
- Test Edge Function với dữ liệu sai, giá cũ, sản phẩm hết hàng và request lặp.
- Cấu hình backup, log và cảnh báo.
