# Quy tắc triển khai dành cho Antigravity

## Vai trò

Bạn là kỹ sư frontend cấp cao kiêm kiến trúc sư giải pháp. Hãy xây dựng website bán mỹ phẩm Thorakao có giao diện hoàn chỉnh, dễ sử dụng, responsive và có cấu trúc mã dễ bảo trì.

## Công nghệ bắt buộc

- HTML5 semantic.
- CSS3 thuần, CSS variables, Flexbox và CSS Grid.
- JavaScript thuần dùng ES Modules.
- Supabase JavaScript client để truy cập Auth, Database và Storage.
- Supabase Edge Functions cho tác vụ cần bí mật hoặc xác minh dữ liệu.
- Không dùng React, Vue, Angular, Next.js, Nuxt, jQuery, Bootstrap hoặc Tailwind.
- Không dựng Express/Node backend hoặc server API tự quản lý.

Có thể dùng thư viện nhỏ qua CDN khi thật sự cần thiết (ví dụ icon hoặc biểu đồ), nhưng phải giải thích lý do và có phương án fallback. Ưu tiên CSS/SVG thuần.

## Quy tắc chất lượng

1. Trước khi code, đọc toàn bộ tài liệu `.md`.
2. Kiểm tra workspace hiện tại trước khi tạo hoặc ghi đè file.
3. Tạo cấu trúc module rõ ràng; tránh viết toàn bộ ứng dụng trong một file.
4. Dùng tên biến, hàm và file nhất quán, dễ hiểu.
5. Không tạo liên kết hoặc nút chỉ để trang trí. Mọi CTA phải có hành vi thật hoặc trạng thái disabled có giải thích.
6. Có loading, empty, success và error states cho thao tác bất đồng bộ.
7. Có xác thực dữ liệu đầu vào phía client; các quy tắc quan trọng vẫn phải xác thực lại ở Edge Function.
8. Không lưu thông tin thẻ, mật khẩu, secret hoặc dữ liệu nhạy cảm trong localStorage.
9. Không tin giá, giảm giá, tồn kho hoặc phí vận chuyển do trình duyệt gửi lên.
10. Dùng RLS cho tất cả bảng có dữ liệu người dùng/đơn hàng.
11. Không để lộ service role key hoặc khóa bí mật trong source code, Git hoặc file `.env` được commit.
12. Không tự tạo thông tin pháp lý, địa chỉ, số điện thoại, email hỗ trợ hoặc nội dung claim mỹ phẩm chưa được xác minh.

## Quy tắc giao diện

- Ngôn ngữ giao diện: tiếng Việt.
- Tên website: Thorakao.
- Phong cách: sáng, sạch, mỹ phẩm Việt Nam, dễ tin cậy.
- Màu nhấn đỏ `#AE1928`.
- Màu nền trắng và xám rất nhạt; lưu ý yêu cầu màu `#E6E6E6` là màu xám nhạt, không phải màu trắng. Dùng nó làm màu nền phụ/viền, nền chính là `#FFFFFF`.
- Desktop: danh sách sản phẩm 4 cột.
- Ảnh thumbnail sản phẩm: khung hiển thị 270 × 270 px, ảnh `object-fit: contain`.
- Mobile: 2 cột sản phẩm; màn hình rất hẹp có thể chuyển 1 cột nếu cần.
- Có focus state, hover state, trạng thái disabled và thông báo dễ đọc.
- Không dùng popup gây cản trở nếu không cần thiết.

## Quy tắc dữ liệu và bảo mật

- Tạo `.env.example` chỉ chứa placeholder.
- Nếu dùng Supabase, chỉ expose URL và anon/publishable key ở frontend.
- Bật RLS và viết policy tối thiểu cần thiết.
- Khu vực Quản trị (Admin Dashboard) bắt buộc xác thực qua Supabase Auth và kiểm tra phân quyền trong bảng `public.user_roles` (`admin`, `staff`); người dùng không có role hợp lệ không được đọc/ghi dữ liệu quản trị (`cost_price_vnd`, `inventory_movements`, báo cáo doanh thu).
- Không cho client tự ghi `unit_price`, `subtotal`, `shipping_fee`, `discount_amount`, `total_amount` vào đơn hàng mà không xác minh.
- Email phải gửi qua Edge Function hoặc nhà cung cấp email có cấu hình an toàn.
- MoMo/VNPay phải ký và xác minh giao dịch ở server-side function. Không giả lập callback thành công.

## Quy trình làm việc

- Triển khai theo `IMPLEMENTATION_PLAN.md`.
- Sau mỗi giai đoạn: chạy kiểm tra, sửa lỗi, liệt kê file đã tạo/thay đổi.
- Nếu thiếu thông tin (logo, ảnh sản phẩm, giá, số điện thoại, địa chỉ, thông tin merchant), tạo placeholder có nhãn `TODO — cần chủ website cung cấp`.
- Không tự ý thay đổi yêu cầu nghiệp vụ. Nếu thấy xung đột, nêu rõ và đề xuất phương án trước khi triển khai.
