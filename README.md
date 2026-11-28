# Thorakao — Tài liệu dự án cho Antigravity

## 1. Mục tiêu

Xây dựng website thương mại điện tử giới thiệu và bán mỹ phẩm thương hiệu **Thorakao** bằng:

- Frontend: HTML5, CSS3, JavaScript thuần (ES Modules).
- Database, xác thực và lưu trữ: Supabase.
- Không sử dụng framework frontend (React, Vue, Angular) hoặc backend server tự quản lý.
- Có thể dùng **Supabase Edge Functions** cho các tác vụ server-side cần bảo mật. Đây là serverless function do Supabase vận hành, không phải máy chủ backend do dự án tự quản lý.

## 2. Tài liệu cần đọc

Đọc theo thứ tự:

1. `ANTIGRAVITY_RULES.md` — quy tắc làm việc và yêu cầu bắt buộc.
2. `PRODUCT_REQUIREMENTS.md` — phạm vi và hành vi nghiệp vụ.
3. `DESIGN_SYSTEM.md` — màu sắc, typography, bố cục và responsive.
4. `PAGES_AND_COMPONENTS.md` — đặc tả từng trang và thành phần.
5. `DATABASE_SCHEMA.md` — dữ liệu và SQL schema.
6. `SUPABASE_SETUP.md` — cấu hình Supabase.
7. `CHECKOUT_EMAIL_PAYMENT.md` — thanh toán, phí vận chuyển và email.
8. `IMPLEMENTATION_PLAN.md` — thứ tự triển khai và tiêu chí nghiệm thu.
9. `ADMIN_DASHBOARD.md` — đặc tả xác thực quản trị viên (`admin`/`staff`) và hệ thống trang Admin Dashboard.

## 3. Cách khởi động với Antigravity

Dán nội dung sau vào Antigravity sau khi đưa toàn bộ thư mục tài liệu vào workspace:

> Hãy đọc toàn bộ file Markdown trong thư mục tài liệu dự án Thorakao. Trước tiên, phân tích yêu cầu và đề xuất cấu trúc thư mục, sau đó triển khai theo `IMPLEMENTATION_PLAN.md`. Tuân thủ `ANTIGRAVITY_RULES.md`. Dùng HTML, CSS và JavaScript thuần, Supabase làm dịch vụ dữ liệu. Không tự ý thêm framework hoặc backend server. Không hardcode API key/secret. Hãy hoàn thành từng giai đoạn, chạy kiểm tra và báo cáo các file đã tạo, cách chạy local, các biến môi trường còn thiếu và các bước cần tôi thực hiện trên Supabase.

## 4. Các quyết định kỹ thuật quan trọng

- Supabase URL và anon/publishable key có thể được dùng ở frontend khi Row Level Security (RLS) được bật và policy được cấu hình đúng.
- **Không bao giờ đưa service role key, Gmail OAuth secret, SMTP password, MoMo secret key hoặc VNPay hash secret vào JavaScript frontend.**
- Gửi email và xác thực chữ ký thanh toán cần xử lý ở môi trường server-side đáng tin cậy. Dùng Supabase Edge Functions.
- Nếu chưa có tài khoản merchant/credentials MoMo hoặc VNPay, chỉ dựng giao diện và trạng thái tích hợp chờ cấu hình; không giả lập thanh toán thành công.
- Giá, tồn kho, phí ship và tổng đơn phải được kiểm tra lại ở server-side function trước khi tạo đơn chính thức.
- Không tự bịa danh mục, công dụng, thành phần, giá hoặc chứng nhận của sản phẩm Thorakao. Dùng dữ liệu mẫu được đánh dấu rõ ràng cho đến khi chủ website cung cấp dữ liệu thật.

## 5. Hướng dẫn chạy Local & Kiến trúc Module đã triển khai

### 5.1. Cách chạy website ở Local
Do ứng dụng sử dụng **JavaScript ES Modules (`type="module"`)**, trình duyệt yêu cầu chạy qua giao thức HTTP (`http://localhost:...`) thay vì mở trực tiếp `file://`. Bạn có thể dùng một trong các cách sau:

1. **Dùng VS Code Live Server (Khuyến nghị):**
   - Cài extension **Live Server** trong VS Code.
   - Nhấp chuột phải vào [index.html](file:///C:/Users/Admin/Desktop/DoAn/Prd-Thorakao/index.html) và chọn **"Open with Live Server"** (mặc định tại `http://127.0.0.1:5500/index.html`).
2. **Dùng Python HTTP Server (nếu máy có cài Python):**
   ```bash
   python -m http.server 5500
   ```
   Sau đó mở trình duyệt tại `http://localhost:5500`.
3. **Dùng Node.js `npx serve`:**
   ```bash
   npx serve -l 5500 .
   ```

### 5.2. Danh sách Module độc lập (Dễ bảo trì & sửa lỗi)
- **Cấu hình & Kết nối:**
  - `js/config.js` & `js/config.example.js`: Chứa cấu hình Supabase URL, Publishable Key và thông tin hiển thị công khai.
  - `js/supabase-client.js`: Khởi tạo Supabase client và hàm `invokeEdgeFunction()` gọi serverless function.
- **Tiện ích (`js/utils/`):**
  - `js/utils/format.js`: Định dạng tiền tệ VNĐ (`vi-VN`), ngày giờ, chống XSS (`escapeHtml`), kiểm tra email/SĐT/mật khẩu.
  - `js/utils/demo-data.js`: Dữ liệu dự phòng gắn nhãn `[DỮ LIỆU MẪU]` khi mất kết nối mạng.
- **Dịch vụ nghiệp vụ (`js/services/` & `js/admin/`):**
  - `js/services/product-service.js`: Truy vấn danh mục, sản phẩm, bộ lọc, tìm kiếm, sắp xếp, phân trang, ảnh và banner từ Supabase.
  - `js/services/cart-service.js`: Quản lý giỏ hàng `localStorage` (`{ productId, quantity }`), đồng bộ giá & tồn kho thực từ Supabase, tính phí vận chuyển (`>= 200.000 ₫` miễn phí; `< 200.000 ₫` phí `35.000 ₫`).
  - `js/services/auth-service.js`: Xác thực đăng nhập Quản trị viên (`admin` / `staff`) qua Supabase Auth kết hợp kiểm tra phân quyền trên bảng `public.user_roles` (không cho phép người dùng tự đăng ký làm admin).
  - `js/services/order-service.js`: Tạo đơn qua Edge Function `create-order`, tra cứu đơn hàng xác thực cho khách mua hàng.
  - `js/admin/mock-data.js`: Bộ số liệu giả định có gắn nhãn **DỮ LIỆU DEMO** phục vụ kiểm thử Dashboard, báo cáo doanh thu, sản phẩm và tồn kho theo `ADMIN_DASHBOARD.md`.
  - `js/admin/admin-service.js` & `js/admin/admin-app.js`: Logic bảo vệ route Admin (Auth Guard + Role Guard), tổng hợp KPI, biểu đồ, CRUD sản phẩm, điều chỉnh kho nguyên tử (`inventory_movements`), báo cáo doanh thu xuất CSV và quản lý đơn hàng.
- **UI Components (`js/components/`):**
  - `header.js`, `footer.js`, `product-card.js`, `quantity-selector.js`, `shipping-notice.js`, `toast.js`, `loading.js`, `modal-confirm.js`.
- **Page Controllers (`js/pages/` & `admin/`):**
  - Storefront cho khách hàng: `home.js`, `products.js`, `product-detail.js`, `cart.js`, `checkout.js`, `order-success.js`.
  - Khu vực Quản trị (Admin): `login.html` / `admin/login.html` (`js/pages/login.js`), `admin/index.html`, `admin/products.html`, `admin/product-form.html`, `admin/orders.html`, `admin/order-detail.html`, `admin/reports.html`, `admin/inventory.html`, `admin/inventory-history.html`, `admin/settings.html`.
- **Supabase Edge Functions (`supabase/functions/`):**
  - `create-order`: Kiểm tra giá, tồn kho, tính phí ship 35.000 ₫ (miễn phí từ 200.000 ₫), trừ tồn kho, tạo đơn nguyên tử và gọi gửi email.
  - `send-customer-email`: Gửi email từ `huuthinhit2203@gmail.com` qua Gmail API (OAuth2) kèm fallback qua Resend API.
  - `create-payment` & `payment-webhook`: Khung tích hợp ký số và xác minh IPN/webhook cho MoMo và VNPay.

