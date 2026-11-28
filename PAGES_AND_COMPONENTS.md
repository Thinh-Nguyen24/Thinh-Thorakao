# Đặc tả trang và component — Thorakao

## 1. Cấu trúc trang

### Khu vực khách mua hàng (Storefront)
- `/` — Trang chủ.
- `/products.html` — Danh sách sản phẩm.
- `/product.html?id={product_id}` — Chi tiết sản phẩm.
- `/cart.html` — Giỏ hàng.
- `/checkout.html` — Thông tin giao hàng và thanh toán.
- `/order-success.html?order={order_code}` — Kết quả tạo đơn.

### Khu vực quản trị (Admin Dashboard)
- `/login.html` & `/admin/login.html` — Đăng nhập tài khoản quản trị (`admin` / `staff`).
- `/admin/index.html` — Tổng quan KPI, bộ lọc thời gian, biểu đồ doanh thu và cảnh báo.
- `/admin/products.html` — Quản lý danh sách sản phẩm, tìm kiếm SKU/tên, lọc và ngừng bán.
- `/admin/product-form.html` — Biểu mẫu thêm/sửa sản phẩm, hình ảnh, giá bán và giá vốn.
- `/admin/orders.html` — Quản lý và tra cứu danh sách đơn hàng.
- `/admin/order-detail.html?id={order_id}` — Chi tiết đơn hàng, sản phẩm, khách hàng và cập nhật trạng thái.
- `/admin/reports.html` — Báo cáo doanh thu bán hàng theo ngày/tháng/năm và xuất CSV.
- `/admin/inventory.html` — Theo dõi tồn kho, cảnh báo sắp hết/hết hàng và điều chỉnh tồn kho.
- `/admin/inventory-history.html` — Nhật ký nhập/xuất/điều chỉnh tồn kho (`inventory_movements`).
- `/admin/settings.html` — Cấu hình ngưỡng miễn phí vận chuyển, phí ship tiêu chuẩn và chế độ vận hành.

Dùng JavaScript để điều hướng và đọc query string; không cần router framework.

## 2. Trang chủ

### Header sticky

- Logo Thorakao.
- Menu: Trang chủ, Sản phẩm, Giới thiệu, Liên hệ.
- Ô tìm kiếm.
- Liên kết truy cập Khu vực Quản trị / Đăng nhập Admin (`login.html` / `/admin/index.html`).
- Giỏ hàng kèm badge số lượng.
- Header luôn ở trên khi scroll.

### Banner

- Banner 1: hero lớn ngay dưới header.
- Banner 2: banner danh mục hoặc thông điệp thương hiệu.
- Banner 3: banner ưu đãi/khuyến mại.
- Nội dung, hình ảnh và URL điều hướng lấy từ bảng `banners` nếu có dữ liệu; nếu chưa có, dùng placeholder có nhãn rõ.

### Sản phẩm

- Khu vực sản phẩm nổi bật/mới.
- 4 sản phẩm mỗi hàng ở desktop.
- Ảnh 270 × 270px.
- Tên, giá, trạng thái tồn kho.
- CTA xem chi tiết/thêm vào giỏ.
- Có “Xem tất cả sản phẩm”.

### Footer

- Thông tin liên hệ.
- Hotline đặt hàng (TODO).
- Email hỗ trợ (TODO).
- Chính sách giao hàng, đổi trả, bảo mật (TODO).
- Copyright.

## 3. Trang danh sách sản phẩm

- Breadcrumb.
- Tiêu đề danh mục.
- Tìm kiếm theo tên.
- Lọc danh mục.
- Sắp xếp: mặc định, giá tăng dần, giá giảm dần.
- Grid responsive.
- Phân trang hoặc nút tải thêm.
- Empty state khi không có sản phẩm.

## 4. Trang chi tiết sản phẩm

- Breadcrumb.
- Gallery ảnh sản phẩm; ảnh chính và thumbnails.
- Tên sản phẩm.
- Giá bán; giá cũ/chương trình giảm giá chỉ khi dữ liệu hợp lệ.
- Trạng thái còn hàng/hết hàng.
- Chọn số lượng.
- CTA nổi bật “Mua ngay”.
- CTA phụ “Thêm vào giỏ hàng”.
- Tabs/sections: Giới thiệu, Công dụng, Tính năng, Thành phần, Hướng dẫn sử dụng, Lưu ý.
- Nội dung công dụng/thành phần phải lấy từ dữ liệu được chủ website xác nhận. Không tự suy diễn claim điều trị hoặc cam kết hiệu quả.
- Sản phẩm liên quan/mua kèm.

## 5. Trang giỏ hàng

- Danh sách sản phẩm: ảnh, tên, đơn giá, số lượng, thành tiền.
- Cho phép tăng/giảm số lượng và xóa từng sản phẩm.
- Nút “Xóa toàn bộ giỏ hàng” có hộp xác nhận.
- Khối gợi ý sản phẩm mua kèm/khuyến mại.
- Tạm tính.
- Phí vận chuyển:
  - Từ 200.000 VNĐ: miễn phí.
  - Dưới 200.000 VNĐ: hiển thị mức phí đã cấu hình.
- Tổng thanh toán.
- CTA “Tiếp tục mua sắm” và “Tiến hành đặt hàng”.
- Giỏ trống có thông báo và CTA quay lại mua sắm.
- Khách chưa đăng nhập vẫn được mua hàng; giỏ lưu localStorage. Không lưu dữ liệu thanh toán nhạy cảm.

## 6. Trang checkout

### Thông tin người nhận

- Họ và tên (bắt buộc).
- Số điện thoại (bắt buộc).
- Email (bắt buộc để nhận xác nhận đơn).
- Tỉnh/thành, quận/huyện, phường/xã, địa chỉ chi tiết (bắt buộc theo mô hình địa chỉ được chọn).
- Ghi chú (không bắt buộc).

### Phương thức thanh toán

- MoMo.
- Internet Banking/chuyển khoản ngân hàng.
- VNPay.
- COD/tiền mặt khi nhận hàng.

Mỗi lựa chọn cần mô tả ngắn. Chỉ cho phép thanh toán online thực sự khi đã cấu hình merchant credentials và Edge Function.

### Tóm tắt đơn hàng

- Sản phẩm, số lượng, đơn giá.
- Tạm tính.
- Phí ship.
- Tổng tiền.
- CTA “Đặt hàng”.

## 7. Trang kết quả đặt hàng

- Thông báo đơn hàng đã được tiếp nhận.
- Mã đơn hàng.
- Tóm tắt số tiền và phương thức thanh toán.
- Trạng thái thanh toán chính xác: chờ thanh toán, chờ xác nhận hoặc đã thanh toán.
- Không hiển thị “thanh toán thành công” chỉ dựa vào việc quay về trang này.
- CTA về trang chủ/tiếp tục mua sắm.

## 8. Đăng nhập Quản trị & Khu vực Admin Quản lý

### 8.1. Trang Đăng nhập Quản trị (`login.html` & `/admin/login.html`)

- Dành riêng cho tài khoản **Quản trị viên (`admin`)** và **Nhân viên vận hành (`staff`)**. Không mở chức năng tự đăng ký admin cho khách hàng.
- Trường nhập: Email quản trị và Mật khẩu.
- Hỗ trợ chức năng Quên mật khẩu (gửi email đặt lại mật khẩu qua Supabase Auth).
- Quy trình xác thực 2 bước:
  1. Xác thực thông tin đăng nhập qua `supabase.auth.signInWithPassword`.
  2. Kiểm tra quyền trong bảng `public.user_roles` (`role in ('admin', 'staff')`). Nếu tài khoản không có quyền `admin` hoặc `staff`, lập tức đăng xuất phiên và hiển thị thông báo từ chối truy cập.
- Thông báo lỗi đăng nhập trung lập, không tiết lộ tài khoản có tồn tại hay không.
- Sau khi xác thực thành công, chuyển hướng đến `/admin/index.html`.

### 8.2. Bố cục và các trang Quản trị (`/admin/*`)

- **Layout chung:** Sidebar bên trái (Logo Thorakao + menu Tổng quan, Sản phẩm, Đơn hàng, Báo cáo, Kho hàng, Cài đặt), Topbar phía trên (tên trang, badge chế độ dữ liệu, email & role người đang đăng nhập, nút Đăng xuất), vùng nội dung chính bên phải.
- **Tổng quan (`/admin/index.html`):** Bộ lọc thời gian theo múi giờ `Asia/Ho_Chi_Minh` (Hôm nay, 7 ngày gần nhất, Tháng này, Tháng trước, Năm nay, Tùy chọn), 6 thẻ KPI (Doanh thu thuần, Tổng đơn đã thanh toán, Sản phẩm đã bán, Giá trị đơn TB, Sản phẩm sắp hết hàng, Sản phẩm hết hàng), 4 biểu đồ trực quan và khối cảnh báo nhanh.
- **Quản lý sản phẩm (`/admin/products.html`, `/admin/product-form.html`):** Tìm kiếm theo tên/SKU, lọc danh mục/trạng thái, sắp xếp, phân trang; thêm/sửa sản phẩm, giá bán, giá vốn (chỉ role `admin`), ngưỡng cảnh báo tồn kho, upload ảnh và ngừng bán (`is_active = false`).
- **Quản lý kho hàng (`/admin/inventory.html`, `/admin/inventory-history.html`):** Theo dõi tồn kho, giá trị tồn kho theo giá vốn/giá bán, trạng thái Còn hàng/Sắp hết/Hết hàng; thực hiện Nhập kho, Xuất kho, Điều chỉnh tăng/giảm, Nhận hàng trả lại kèm lý do bắt buộc và lưu lịch sử `inventory_movements`.
- **Báo cáo bán hàng (`/admin/reports.html`):** Xem báo cáo doanh thu thuần, phí ship, tổng thanh toán, số đơn, số lượng bán và giá trị đơn trung bình theo Ngày/Tháng/Năm; hỗ trợ xuất file CSV chuẩn UTF-8.
- **Quản lý đơn hàng (`/admin/orders.html`, `/admin/order-detail.html`):** Lọc và tìm kiếm đơn hàng theo mã đơn/khách hàng/SĐT/trạng thái, xem chi tiết snapshot sản phẩm và cập nhật trạng thái xử lý đơn hàng.

## 9. Component dùng chung

- `SiteHeader`
- `SiteFooter`
- `ProductCard`
- `ProductGrid`
- `PriceDisplay`
- `QuantitySelector`
- `CartBadge`
- `CartItem`
- `ShippingNotice`
- `Toast`
- `LoadingState`
- `EmptyState`
- `FormField`
- `ModalConfirm`

Tách component bằng các module JavaScript có hàm render hoặc custom element nhẹ; không cần framework.
