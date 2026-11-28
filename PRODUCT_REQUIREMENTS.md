# Product Requirements Document — Thorakao

## 1. Tổng quan

**Tên website:** Thorakao  
**Loại website:** Website thương mại điện tử bán mỹ phẩm  
**Ngôn ngữ:** Tiếng Việt  
**Frontend:** HTML, CSS, JavaScript thuần  
**Dịch vụ dữ liệu:** Supabase  
**Backend tự quản lý:** Không có. Cho phép dùng Supabase Edge Functions cho email, tạo đơn và tích hợp cổng thanh toán.

## 2. Mục tiêu kinh doanh

- Giới thiệu thương hiệu và danh mục sản phẩm Thorakao.
- Giúp khách dễ tìm kiếm, xem thông tin và mua sản phẩm không cần tạo tài khoản phức tạp.
- Tạo trải nghiệm mua hàng đơn giản trên desktop và mobile.
- Thu thập thông tin giao hàng/đơn hàng với sự đồng ý phù hợp và gửi email xác nhận đơn hàng cho khách.
- Cung cấp khu vực Quản trị (Admin Dashboard) bảo mật cho chủ cửa hàng và nhân viên vận hành để theo dõi doanh thu, báo cáo bán hàng, quản lý sản phẩm, tồn kho và đơn hàng.

## 3. Đối tượng sử dụng

- **Khách mua hàng:** xem trang chủ, danh mục, chi tiết sản phẩm, giỏ hàng, đặt hàng nhanh (Guest Checkout) và tra cứu trạng thái đơn hàng vừa đặt.
- **Quản trị viên (`admin`) và Nhân viên vận hành (`staff`):** đăng nhập tại trang Login quản trị (`login.html` / `/admin/login.html`), được xác thực qua Supabase Auth và phân quyền qua bảng `public.user_roles` để truy cập khu vực Admin Dashboard (`/admin/index.html`, `/admin/products.html`, `/admin/inventory.html`, `/admin/reports.html`, `/admin/orders.html`, `/admin/settings.html`).

## 4. Phạm vi MVP

### Bắt buộc

- Trang chủ với topbar sticky khi scroll.
- Ba vị trí banner quảng cáo theo bố cục UX/UI.
- Danh sách sản phẩm dạng grid 4 cột trên desktop.
- Thumbnail sản phẩm hiển thị khung 270 × 270 px.
- Giá bán hiển thị rõ ràng.
- Trang chi tiết sản phẩm.
- Thêm sản phẩm vào giỏ, cập nhật số lượng, xóa từng sản phẩm và xóa toàn bộ giỏ.
- Gợi ý sản phẩm mua kèm.
- Phí vận chuyển: miễn phí khi giá trị hàng hóa từ 200.000 VNĐ; dưới ngưỡng này hiển thị phí ship được cấu hình.
- Form checkout: họ tên, số điện thoại, email, địa chỉ, ghi chú.
- Phương thức thanh toán: MoMo, Internet Banking/chuyển khoản, VNPay, COD/tiền mặt.
- Tạo đơn hàng và trang thông báo hoàn tất.
- Email xác nhận đơn hàng gửi đến email khách hàng sau khi đặt hàng, theo cấu hình.
- **Chức năng Đăng nhập Quản trị (`login.html` / `/admin/login.html`) & Khu vực Admin Quản lý (`/admin/*`):**
  - Xác thực tài khoản quản trị qua Supabase Auth + kiểm tra quyền trong `public.user_roles` (`admin`, `staff`).
  - Trang Tổng quan (Dashboard): bộ lọc thời gian theo múi giờ `Asia/Ho_Chi_Minh`, 6 thẻ KPI, biểu đồ doanh thu/sản phẩm/top bán chạy/tỷ trọng thanh toán và khối cảnh báo nhanh.
  - Quản lý sản phẩm: danh sách, tìm kiếm SKU/tên, lọc, thêm/sửa thông tin, giá bán, giá vốn (chỉ `admin`), ngừng kinh doanh (`is_active = false`).
  - Quản lý kho hàng & lịch sử kho (`inventory_movements`): theo dõi còn hàng/sắp hết/hết hàng, nhập/xuất/điều chỉnh tồn kho có ghi nhận lý do và người thực hiện.
  - Báo cáo bán hàng theo ngày/tháng/năm và xuất CSV.
  - Quản lý và đối chiếu đơn hàng.

### Chưa thuộc MVP

- Đăng ký/đăng nhập tài khoản thành viên cho khách mua lẻ và tích điểm thành viên.
- Tích hợp hãng vận chuyển và tracking tự động.
- Voucher phức tạp, đánh giá sản phẩm.
- Đồng bộ tồn kho với hệ thống bán hàng khác.
- Chat trực tuyến.

## 5. Quy tắc nghiệp vụ

### Giá và giỏ hàng

- Giá sản phẩm lưu bằng số nguyên VNĐ.
- Mỗi dòng giỏ hàng có product ID và quantity.
- Không dùng giá trong localStorage làm giá cuối cùng khi đặt hàng.
- Khi checkout, Edge Function lấy giá hiện tại từ database để tính lại tổng.
- Sản phẩm hết hàng không được đặt mua; quantity không vượt tồn kho.

### Phí vận chuyển

- `subtotal >= 200000`: phí ship = 0 VNĐ.
- `subtotal < 200000`: áp dụng mức phí ship được cấu hình trong bảng settings hoặc biến cấu hình server-side.
- Mức phí ship cụ thể phải do chủ website xác nhận. Không tự đặt con số cố định trong giao diện.
- Hiển thị điều kiện miễn phí ship gần tổng tiền và trong giỏ hàng.

### Đăng nhập & Phân quyền Quản trị (Admin Login & RBAC)

- Trang đăng nhập (`login.html` và `/admin/login.html`) dành riêng cho **Quản trị viên (`admin`)** và **Nhân viên vận hành (`staff`)**.
- Trường bắt buộc: Email quản trị và Mật khẩu, hỗ trợ yêu cầu đặt lại mật khẩu qua email.
- Dùng Supabase Auth kết hợp kiểm tra role trong bảng `public.user_roles` (`role in ('admin', 'staff')`).
- Không cho phép người dùng tự đăng ký thành admin trên giao diện web; role được gán thủ công bởi chủ hệ thống trong Supabase SQL Editor.
- Nếu tài khoản đăng nhập hợp lệ trên Supabase Auth nhưng không có bản ghi quyền `admin` hoặc `staff` trong `public.user_roles`, hệ thống phải lập tức đăng xuất phiên đó và từ chối truy cập khu vực quản trị.
- Sau khi xác thực quyền thành công, chuyển hướng người dùng vào trang Tổng quan quản trị (`/admin/index.html`).

### Đơn hàng

- Tạo đơn ở trạng thái `pending` trước khi thanh toán.
- COD/chuyển khoản thủ công có thể chuyển sang `awaiting_payment` hoặc `pending_confirmation`.
- Chỉ đánh dấu `paid` sau khi xác minh giao dịch từ cổng thanh toán hoặc quản trị viên xác nhận chuyển khoản.
- Trang thành công không đồng nghĩa giao dịch đã thanh toán thành công.

## 6. Tiêu chí nghiệm thu tổng quát

- Các trang hiển thị tốt ở desktop, tablet và mobile.
- Điều hướng, CTA, giỏ hàng và form hoạt động.
- Không có dữ liệu sản phẩm giả mạo được trình bày như dữ liệu thật.
- RLS hoạt động; người dùng không xem được đơn hàng người khác.
- Không có secret trong mã frontend.
- Tổng đơn và phí ship được xác minh ở server-side.
- Có trạng thái lỗi rõ ràng nếu Supabase/email/payment chưa cấu hình.
