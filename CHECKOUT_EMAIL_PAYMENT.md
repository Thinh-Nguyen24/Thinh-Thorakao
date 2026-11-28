# Checkout, email và thanh toán

## 1. Luồng checkout

1. Khách thêm sản phẩm vào giỏ. Giỏ có thể lưu trong localStorage để giữ lại khi reload.
2. Khách mở checkout, nhập thông tin giao hàng.
3. Frontend gửi `product_id`, `quantity`, thông tin người nhận và phương thức thanh toán đến Edge Function `create-order`.
4. Function tự đọc giá hiện tại từ Supabase, kiểm tra tồn kho và tính lại tiền.
5. Function tính phí ship:
   - Subtotal từ 200.000 VNĐ trở lên: miễn phí.
   - Dưới 200.000 VNĐ: dùng `standard_shipping_fee_vnd` từ `shipping_settings`.
6. Function tạo đơn và trả về mã đơn.
7. Frontend chuyển đến trang kết quả với trạng thái thật từ server.
8. Email xác nhận được gửi bất đồng bộ.

## 2. Phương thức thanh toán

### COD / tiền mặt khi nhận hàng

- Có thể triển khai trước.
- Đơn ở trạng thái `pending` hoặc `confirmed` tùy quy trình vận hành.
- `payment_status = unpaid` cho đến khi thu tiền và được xác nhận.

### Internet Banking / chuyển khoản

- MVP có thể hiển thị thông tin tài khoản ngân hàng do chủ website cung cấp và hướng dẫn ghi mã đơn hàng vào nội dung chuyển khoản.
- Không tự bịa số tài khoản/ngân hàng/chủ tài khoản.
- Đơn ở trạng thái chờ xác nhận chuyển khoản.
- Chỉ đánh dấu đã thanh toán sau khi đối soát thủ công hoặc tích hợp đối tác xác nhận giao dịch.

### MoMo và VNPay

- Cần đăng ký merchant account và lấy credentials từ nhà cung cấp.
- Tạo yêu cầu thanh toán và ký request ở Edge Function.
- Nhận IPN/webhook và xác minh chữ ký ở Edge Function.
- Kiểm tra merchant, mã đơn, số tiền, currency và trạng thái giao dịch.
- Chỉ cập nhật `payment_status = paid` sau xác minh hợp lệ.
- Không để secret key trong frontend.
- Nếu chưa có credentials, giao diện phải báo “Phương thức đang được cấu hình” và không được giả vờ thanh toán thành công.

## 3. Email gửi từ Gmail

Địa chỉ người gửi mong muốn: `huuthinhit2203@gmail...`

**Cần xác nhận địa chỉ đầy đủ.** Chuỗi người dùng cung cấp có vẻ thiếu phần domain sau dấu `@`; không được tự đoán.

Không thể gửi email an toàn chỉ bằng HTML/JavaScript chạy trên browser. Không đặt Gmail password hoặc OAuth secret trong frontend.

Các phương án:

### Phương án A — Gmail API (nếu bắt buộc gửi từ Gmail cá nhân)

- Tạo project trên Google Cloud.
- Bật Gmail API.
- Tạo OAuth client và cấp quyền gửi email cho đúng mailbox.
- Lấy refresh token bằng quy trình OAuth an toàn.
- Lưu client secret và refresh token trong Supabase Edge Function secrets.
- Edge Function gửi email qua Gmail API.
- Cần lưu ý giới hạn gửi, chính sách Google và việc refresh token có thể bị thu hồi.

### Phương án B — Email provider chuyên dụng

Dùng dịch vụ email transactional (ví dụ Resend, Brevo hoặc tương đương) qua Edge Function. Cần xác minh domain gửi email để tăng độ tin cậy. Nếu muốn địa chỉ Gmail cá nhân là From, nhà cung cấp có thể không cho phép hoặc email dễ bị đánh dấu spam; phải tuân theo quy tắc xác minh sender của dịch vụ.

**Khuyến nghị:** nếu yêu cầu bắt buộc là gửi từ Gmail cá nhân, chọn Gmail API qua Edge Function. Nếu ưu tiên độ ổn định cho website thương mại điện tử, dùng email theo domain riêng đã xác minh.

## 4. Các email cần có

### Email xác nhận đơn hàng

- Subject: `Thorakao — Xác nhận đơn hàng {order_code}`
- Mã đơn hàng.
- Danh sách sản phẩm, số lượng, đơn giá.
- Tạm tính, phí ship, giảm giá (nếu có), tổng tiền.
- Địa chỉ nhận hàng.
- Phương thức và trạng thái thanh toán.
- Hotline hỗ trợ đã được chủ website xác nhận.

### Email cập nhật trạng thái đơn hàng từ trang Admin

Khi Quản trị viên (`admin` / `staff`) xác nhận đơn hàng, cập nhật trạng thái giao hàng hoặc xác nhận thanh toán trên trang Admin Dashboard (`/admin/orders.html`), hệ thống có thể gửi email thông báo trạng thái mới cho khách hàng.

## 5. Bảo vệ email và chống lạm dụng

- Không cho client gửi email tùy ý đến bất kỳ địa chỉ nào.
- Email người nhận phải gắn với đăng ký hoặc đơn hàng hợp lệ.
- Rate limit theo IP/user và giới hạn số lần gửi.
- Sanitize nội dung do người dùng nhập.
- Không đưa dữ liệu cá nhân không cần thiết vào log.
- Nếu email gửi lỗi, đơn hàng vẫn được lưu; hiển thị thông báo phù hợp và ghi log lỗi an toàn.
