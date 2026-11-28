# Kế hoạch triển khai — Thorakao

## Giai đoạn 1 — Khởi tạo

- [ ] Đọc toàn bộ tài liệu dự án.
- [ ] Tạo cấu trúc thư mục.
- [ ] Tạo các trang HTML.
- [ ] Tạo CSS variables và responsive base.
- [ ] Tạo module JavaScript dùng chung.
- [ ] Tạo `.env.example`/`config.example.js`.
- [ ] Tạo README hướng dẫn chạy local.

**Nghiệm thu:** website mở được local, điều hướng giữa các trang hoạt động, không dùng framework.

## Giai đoạn 2 — UI

- [ ] Header sticky.
- [ ] Ba banner.
- [ ] Product grid 4 cột desktop.
- [ ] Product card ảnh 270 × 270.
- [ ] Trang danh sách sản phẩm.
- [ ] Trang chi tiết sản phẩm.
- [ ] Footer.
- [ ] Responsive desktop/tablet/mobile.
- [ ] Loading, error và empty states.

**Nghiệm thu:** giao diện đồng nhất với `DESIGN_SYSTEM.md`; mọi nút có hành vi hoặc trạng thái rõ.

## Giai đoạn 3 — Supabase

- [ ] Kết nối Supabase.
- [ ] Tạo schema và index.
- [ ] Bật RLS và tạo policy.
- [ ] Tạo Storage bucket.
- [ ] Đọc danh mục, sản phẩm, hình ảnh và banner từ Supabase.
- [ ] Tạo dữ liệu demo có nhãn rõ ràng.
- [ ] Kiểm thử anonymous/authenticated access.

**Nghiệm thu:** nội dung catalog không còn phụ thuộc dữ liệu hardcode trong HTML.

## Giai đoạn 4 — Giỏ hàng, Đăng nhập Admin & Khu vực Quản trị (Admin Dashboard)

- [ ] Lưu giỏ hàng localStorage, cập nhật số lượng, xóa sản phẩm, xóa toàn bộ, gợi ý mua kèm.
- [ ] Tạo bảng phân quyền `public.user_roles` (`admin`, `staff`), bảng `public.inventory_movements` và RLS bảo vệ dữ liệu quản trị.
- [ ] Trang đăng nhập Quản trị (`login.html` / `/admin/login.html`): đăng nhập Supabase Auth, kiểm tra role trong `user_roles`, đăng xuất, quên mật khẩu.
- [ ] Trang Tổng quan Admin (`/admin/index.html`): bộ lọc thời gian `Asia/Ho_Chi_Minh`, 6 thẻ KPI, 4 biểu đồ và khối cảnh báo nhanh.
- [ ] Quản lý Sản phẩm (`/admin/products.html`, `/admin/product-form.html`): tìm kiếm, lọc, thêm/sửa sản phẩm, giá vốn (chỉ `admin`), ngừng kinh doanh.
- [ ] Quản lý Kho hàng (`/admin/inventory.html`, `/admin/inventory-history.html`): cảnh báo sắp hết/hết hàng, nhập/xuất/điều chỉnh tồn kho có lưu nhật ký.
- [ ] Báo cáo Bán hàng (`/admin/reports.html`) & Quản lý Đơn hàng (`/admin/orders.html`, `/admin/order-detail.html`): lọc theo ngày/tháng/năm, xuất CSV, cập nhật trạng thái đơn.

**Nghiệm thu:** chỉ tài khoản có role `admin` hoặc `staff` mới truy cập được khu vực quản trị; giỏ hàng hoạt động sau reload; không lưu dữ liệu nhạy cảm ở frontend.

## Giai đoạn 5 — Checkout và email

- [ ] Form thông tin người nhận.
- [ ] Tạo Edge Function `create-order`.
- [ ] Tính lại giá, tồn kho, phí ship.
- [ ] Miễn ship từ 200.000 VNĐ.
- [ ] Trang kết quả đơn hàng.
- [ ] Cấu hình email sender.
- [ ] Email sau đăng ký.
- [ ] Email xác nhận đơn hàng.

**Nghiệm thu:** tổng tiền được tính server-side; email không chứa mật khẩu; lỗi email không làm mất đơn.

## Giai đoạn 6 — Thanh toán

- [ ] COD.
- [ ] Chuyển khoản thủ công.
- [ ] MoMo sandbox (khi có merchant credentials).
- [ ] VNPay sandbox (khi có merchant credentials).
- [ ] Webhook/IPN xác minh chữ ký.
- [ ] Chống callback lặp và xử lý giao dịch idempotent.

**Nghiệm thu:** không thể tự sửa trạng thái paid từ frontend; chỉ xác nhận sau khi xác minh hợp lệ.

## Giai đoạn 7 — Hoàn thiện

- [ ] Kiểm thử các kích thước màn hình.
- [ ] Kiểm thử validation và lỗi mạng.
- [ ] Kiểm thử RLS.
- [ ] Kiểm thử tồn kho và đặt hàng đồng thời.
- [ ] Tối ưu ảnh và tốc độ tải.
- [ ] Kiểm tra SEO cơ bản.
- [ ] Kiểm tra accessibility.
- [ ] Chuẩn bị deploy static hosting.
- [ ] Viết hướng dẫn vận hành.

## Danh sách thông tin chủ website cần cung cấp

- [ ] Logo Thorakao bản được phép sử dụng.
- [ ] Ảnh banner và ảnh sản phẩm.
- [ ] Danh sách sản phẩm, SKU, giá, tồn kho.
- [ ] Mô tả/công dụng/thành phần/hướng dẫn chính thức.
- [ ] Số điện thoại đặt hàng.
- [ ] Email liên hệ.
- [ ] Địa chỉ và thông tin pháp nhân (nếu cần hiển thị).
- [ ] Phí ship tiêu chuẩn dưới 200.000 VNĐ.
- [ ] Thông tin tài khoản ngân hàng nhận chuyển khoản.
- [ ] Địa chỉ email người gửi đầy đủ.
- [ ] Quyết định dùng Gmail API hay email provider.
- [ ] Merchant credentials MoMo/VNPay khi sẵn sàng tích hợp.
- [ ] Chính sách giao hàng, đổi trả, bảo mật và điều khoản.

## Yêu cầu báo cáo sau mỗi giai đoạn

Antigravity cần báo cáo:
1. Những file đã tạo/thay đổi.
2. Những tính năng đã hoàn thành.
3. Cách chạy và kiểm thử.
4. Lỗi còn tồn tại.
5. Thông tin/credentials còn thiếu.
6. Giai đoạn tiếp theo đề xuất.
