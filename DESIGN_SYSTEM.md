# Design System — Thorakao

## 1. Định hướng

Giao diện thương mại điện tử mỹ phẩm theo phong cách sạch, sáng, thân thiện và đáng tin cậy. Ưu tiên ảnh sản phẩm, giá và CTA mua hàng. Không làm giao diện quá nhiều màu hoặc quá nhiều hiệu ứng.

## 2. Màu sắc

```css
:root {
  --color-primary: #AE1928;
  --color-primary-hover: #8F1421;
  --color-background: #FFFFFF;
  --color-surface: #F7F7F7;
  --color-gray: #E6E6E6;
  --color-text: #222222;
  --color-text-muted: #6B6B6B;
  --color-border: #E6E6E6;
  --color-success: #237A4B;
  --color-error: #B42318;

  --container-width: 1200px;
  --header-height: 72px;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --shadow-card: 0 4px 18px rgba(0, 0, 0, 0.06);
}
```

`#E6E6E6` là màu xám nhạt, không phải màu trắng. Dùng cho đường viền, nền phụ và vùng phân tách. Nền chính dùng `#FFFFFF`.

## 3. Typography

- Ưu tiên font hệ thống: `Arial`, `Helvetica`, sans-serif; có thể dùng Google Font nếu được chấp thuận.
- Body: 16px, line-height 1.5.
- Heading trang: 28–36px desktop, 24–28px mobile.
- Tên sản phẩm: 15–16px.
- Giá bán: 17–19px, đậm, màu đỏ chủ đạo.
- Giá cũ (nếu có dữ liệu thật): 13–14px, màu xám, gạch ngang.

## 4. Layout

- Container tối đa khoảng 1200px, căn giữa.
- Padding ngang desktop 24px; tablet 20px; mobile 16px.
- Khoảng cách section 48–64px desktop, 32–40px mobile.
- Grid sản phẩm: 4 cột desktop, 3 cột tablet ngang, 2 cột mobile.
- Ảnh sản phẩm: khung 270 × 270px trên desktop; responsive theo chiều rộng card trên mobile, giữ tỷ lệ 1:1.
- Ảnh sản phẩm dùng `object-fit: contain`, nền trắng hoặc xám rất nhạt.

## 5. Header / Topbar

- Header sticky ở đầu trang khi cuộn: `position: sticky; top: 0; z-index` đủ cao.
- Nền trắng, border-bottom màu xám nhạt, có shadow nhẹ khi scroll nếu cần.
- Desktop: logo, điều hướng, tìm kiếm, liên kết Quản trị (Admin), giỏ hàng.
- Mobile: logo, icon tìm kiếm, giỏ hàng, nút menu.
- Giỏ hàng hiển thị số lượng mặt hàng.
- Không để header che nội dung khi dùng anchor navigation.
- Đối với khu vực Quản trị (`/admin/*`): sử dụng bố cục Sidebar bên trái + Topbar phía trên + Vùng nội dung chính bên phải theo đặc tả trong `ADMIN_DASHBOARD.md`, ưu tiên khả năng đọc bảng dữ liệu, thẻ KPI và biểu đồ.

## 6. Ba khu vực banner

1. **Hero banner chính:** nằm ngay dưới header; một banner lớn, có ảnh, tiêu đề ngắn, mô tả và CTA.
2. **Banner danh mục/giải pháp chăm sóc:** đặt giữa trang, sau phần giới thiệu hoặc danh mục nổi bật; nội dung dẫn đến nhóm sản phẩm.
3. **Banner khuyến mại/ưu đãi:** đặt trước khu vực sản phẩm nổi bật hoặc gần cuối nội dung; chỉ hiển thị khuyến mại có thật và còn hiệu lực.

Yêu cầu:
- Dùng ảnh có bản quyền/được chủ website cung cấp.
- Ảnh responsive, có `alt` mô tả.
- Text trên ảnh phải có độ tương phản; nếu cần dùng overlay.
- Không nhồi quá nhiều nội dung vào banner.
- Trên mobile, crop ảnh có chủ đích và đảm bảo CTA còn nhìn thấy.

## 7. Product card

- Ảnh 1:1, khung 270 × 270px trên desktop.
- Tên sản phẩm tối đa 2 dòng.
- Giá bán nổi bật; format `vi-VN` và hậu tố `₫`.
- CTA “Xem chi tiết” hoặc “Thêm vào giỏ”.
- Có trạng thái hết hàng.
- Không hiển thị rating, nhãn “bán chạy” hoặc giảm giá nếu chưa có dữ liệu xác thực.

## 8. Button

- Primary: nền `#AE1928`, chữ trắng.
- Hover: `#8F1421`.
- Secondary: nền trắng, viền đỏ, chữ đỏ.
- Disabled: xám, không tương tác.
- Kích thước vùng bấm tối thiểu 44 × 44px trên mobile.
- CTA chính dùng động từ cụ thể: “Mua ngay”, “Thêm vào giỏ hàng”, “Tiến hành đặt hàng”.

## 9. Footer

- Nền xám rất nhạt hoặc trắng, border-top.
- Các nhóm: giới thiệu, liên hệ, hỗ trợ mua hàng, chính sách.
- Hiển thị số điện thoại đặt hàng và email chỉ khi chủ website cung cấp thông tin đã xác nhận.
- Số điện thoại dùng liên kết `tel:`.
- Không tự bịa địa chỉ hoặc thông tin pháp nhân.

## 10. Accessibility

- Dùng semantic HTML: `header`, `nav`, `main`, `section`, `footer`.
- Ảnh có `alt`; input có label.
- Có keyboard focus rõ ràng.
- Màu chữ/nền đảm bảo tương phản.
- Không chỉ dùng màu sắc để truyền đạt lỗi hoặc trạng thái.
- Modal/menu có thể thao tác bằng bàn phím và đóng được.
