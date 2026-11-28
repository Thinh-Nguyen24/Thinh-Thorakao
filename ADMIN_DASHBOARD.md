# ADMIN DASHBOARD — THORAKAO

> Tài liệu đặc tả dành cho Antigravity. Đọc cùng các file `ANTIGRAVITY_RULES.md`, `PRODUCT_REQUIREMENTS.md`, `DATABASE_SCHEMA.md` và `DESIGN_SYSTEM.md`.

## 1. Mục tiêu

Xây dựng khu vực quản trị riêng cho website bán mỹ phẩm Thorakao, giúp chủ cửa hàng:

1. Theo dõi doanh thu, số đơn hàng và số lượng sản phẩm bán ra.
2. Xem báo cáo theo ngày, tháng, năm và khoảng thời gian tùy chọn.
3. Thêm, sửa, ẩn/xóa sản phẩm và quản lý hình ảnh, giá bán.
4. Theo dõi tồn kho, cảnh báo sắp hết hàng/hết hàng.
5. Ghi nhận nhập kho, xuất kho, điều chỉnh tồn kho và lịch sử thay đổi.
6. Xem danh sách đơn hàng để đối chiếu số liệu bán hàng.

**Công nghệ bắt buộc:** HTML5, CSS3, JavaScript thuần, Supabase Database/Auth/Storage. Không dùng React, Vue, Angular hoặc backend server tự quản lý. Dùng Supabase Edge Functions cho thao tác đặc quyền và nghiệp vụ cần bảo mật.

## 2. Quy tắc bắt buộc

- Khu vực admin phải có xác thực và phân quyền thật ở Supabase; không chỉ ẩn nút hoặc ẩn URL ở frontend.
- Người chưa đăng nhập hoặc không có role phù hợp không được truy cập dữ liệu quản trị.
- Không đưa Supabase service role key, Gmail secret, MoMo secret hay VNPay hash secret vào JavaScript frontend.
- Không cho trình duyệt tự quyết định doanh thu, tồn kho, giá vốn, số tiền thanh toán hoặc trạng thái `paid`.
- Mọi phép tổng hợp doanh thu phải dựa trên dữ liệu đơn hàng hợp lệ trong database, không dựa vào số liệu được gửi từ trình duyệt.
- Không xóa vật lý sản phẩm đã xuất hiện trong đơn hàng. Dùng `is_active = false` để ngừng kinh doanh/lưu trữ sản phẩm.
- Mọi thay đổi tồn kho phải tạo lịch sử `inventory_movements`.
- Dữ liệu demo trong tài liệu này là **số liệu giả định để dựng giao diện và kiểm thử**, không phải số liệu thật của Thorakao. Không ghi dữ liệu demo vào Supabase production.

## 3. Phạm vi trang admin

Đề xuất URL:

| Trang | URL | Mục đích |
|---|---|---|
| Đăng nhập admin | `/admin/login.html` | Xác thực tài khoản quản trị |
| Tổng quan | `/admin/index.html` | KPI, biểu đồ, cảnh báo |
| Sản phẩm | `/admin/products.html` | Danh sách, tìm kiếm, thêm/sửa/ẩn sản phẩm |
| Thêm/sửa sản phẩm | `/admin/product-form.html` | Biểu mẫu quản lý sản phẩm |
| Đơn hàng | `/admin/orders.html` | Tra cứu và xem chi tiết đơn |
| Chi tiết đơn | `/admin/order-detail.html?id=...` | Sản phẩm, khách hàng, trạng thái |
| Báo cáo bán hàng | `/admin/reports.html` | Báo cáo ngày/tháng/năm |
| Kho hàng | `/admin/inventory.html` | Tồn kho, cảnh báo, điều chỉnh |
| Lịch sử kho | `/admin/inventory-history.html` | Nhật ký nhập/xuất/điều chỉnh |
| Cài đặt | `/admin/settings.html` | Ngưỡng ship, cấu hình vận hành cơ bản |

Nếu cần giữ MVP nhỏ, triển khai lần lượt: Đăng nhập → Tổng quan → Sản phẩm → Kho hàng → Báo cáo → Đơn hàng.

## 4. Bố cục giao diện Admin

### 4.1. Layout chung

- Desktop: sidebar bên trái, topbar phía trên, nội dung chính bên phải.
- Mobile/tablet: sidebar thu gọn thành menu drawer.
- Topbar hiển thị tên trang, người đang đăng nhập và nút đăng xuất.
- Sidebar có logo Thorakao và các mục: Tổng quan, Sản phẩm, Đơn hàng, Báo cáo, Kho hàng, Cài đặt.
- Dùng cùng nhận diện thương hiệu:
  - Đỏ chủ đạo: `#AE1928`.
  - Nền chính: `#FFFFFF`.
  - Nền phụ: `#F7F7F7`.
  - Viền: `#E6E6E6`.
  - Chữ chính: `#222222`.
  - Cảnh báo: vàng/cam dễ nhận biết; lỗi: đỏ; thành công: xanh.
- Giao diện quản trị cần ưu tiên khả năng đọc bảng và số liệu hơn hiệu ứng trang trí.

### 4.2. Dashboard — trang Tổng quan

#### Bộ lọc thời gian

Đặt phía trên các KPI:

- Hôm nay.
- 7 ngày gần nhất.
- Tháng này.
- Tháng trước.
- Năm nay.
- Tùy chọn ngày bắt đầu và ngày kết thúc.

Mặc định chọn **Tháng này**. Hiển thị rõ múi giờ `Asia/Ho_Chi_Minh`. Các mốc ngày phải được tính theo giờ Việt Nam, không lấy nhầm ngày UTC.

#### KPI cards

Hiển thị tối thiểu 6 thẻ:

1. **Doanh thu thuần** — tổng giá trị hàng hóa sau giảm giá của đơn đã thanh toán, trừ khoản hoàn tiền đã xác nhận.
2. **Tổng đơn đã thanh toán** — số đơn có trạng thái thanh toán hợp lệ.
3. **Sản phẩm đã bán** — tổng số lượng sản phẩm trong đơn đã thanh toán.
4. **Giá trị đơn trung bình** — doanh thu thuần / số đơn đã thanh toán.
5. **Sản phẩm sắp hết hàng** — số SKU còn hàng nhưng số lượng không vượt ngưỡng cảnh báo.
6. **Sản phẩm hết hàng** — số SKU có tồn kho bằng 0 và đang được kích hoạt kinh doanh.

Mỗi thẻ có số liệu, nhãn, biểu tượng đơn giản và phần so sánh với kỳ liền trước (tăng/giảm theo %). Nếu không có dữ liệu kỳ trước, hiển thị `Chưa có dữ liệu so sánh`, không chia cho 0.

#### Biểu đồ

- Biểu đồ đường/cột **Doanh thu theo thời gian**: tự đổi trục theo bộ lọc ngày/tháng/năm.
- Biểu đồ cột **Số lượng sản phẩm bán ra** theo cùng kỳ.
- Biểu đồ thanh ngang **Top 10 sản phẩm bán chạy** theo số lượng đã bán.
- Biểu đồ tròn hoặc thanh **Tỷ trọng phương thức thanh toán**: MoMo, VNPay, chuyển khoản, COD.
- Mỗi biểu đồ có tiêu đề, đơn vị và trạng thái không có dữ liệu. Không chỉ dùng màu để phân biệt series; cần nhãn/tooltip.

#### Khối cảnh báo nhanh

- Sản phẩm dưới ngưỡng tồn kho.
- Sản phẩm đã hết hàng.
- Đơn chờ xác nhận/chờ thanh toán lâu.
- Liên kết nhanh đến trang Kho hàng hoặc Đơn hàng.

## 5. Quản lý sản phẩm

### 5.1. Danh sách sản phẩm

Bảng gồm:

| Cột | Mô tả |
|---|---|
| Ảnh | Thumbnail sản phẩm |
| SKU | Mã quản lý nội bộ |
| Tên sản phẩm | Tên hiển thị |
| Danh mục | Nhóm sản phẩm |
| Giá bán | Đơn vị VNĐ |
| Giá vốn | Chỉ admin có quyền xem |
| Tồn kho | Số lượng hiện tại |
| Trạng thái | Đang bán / Ngừng bán / Hết hàng |
| Cập nhật | Ngày cập nhật gần nhất |
| Thao tác | Xem, sửa, ẩn/ngừng bán |

Tính năng:
- Tìm kiếm theo tên hoặc SKU.
- Lọc theo danh mục và trạng thái.
- Sắp xếp theo tên, giá, tồn kho, ngày cập nhật.
- Phân trang; không tải toàn bộ sản phẩm nếu dữ liệu lớn.
- Nút **Thêm sản phẩm** nổi bật.
- Có xác nhận trước khi ngừng bán hoặc xóa.

### 5.2. Form thêm/sửa sản phẩm

Các trường:

- Tên sản phẩm — bắt buộc.
- SKU — bắt buộc, duy nhất.
- Slug — tự gợi ý từ tên, cho phép sửa, phải duy nhất.
- Danh mục.
- Mô tả ngắn.
- Giới thiệu chi tiết.
- Công dụng, tính năng, thành phần, hướng dẫn sử dụng.
- Giá bán (VNĐ) — bắt buộc, số nguyên không âm.
- Giá so sánh/giá niêm yết (không bắt buộc).
- Giá vốn (VNĐ) — chỉ role được phép.
- Ngưỡng cảnh báo tồn kho.
- Ảnh chính và thư viện ảnh.
- Trạng thái: đang bán/ngừng bán.
- Sản phẩm nổi bật: bật/tắt.

Quy tắc:
- Validate các trường bắt buộc và định dạng giá.
- Không cho SKU trùng.
- Không cho giá âm.
- Nội dung mỹ phẩm phải do chủ website cung cấp/duyệt; không tự tạo claim điều trị hoặc bảo đảm hiệu quả.
- Ảnh upload vào Supabase Storage bucket đã cấu hình.
- Lưu thông báo thành công/lỗi rõ ràng.
- Khi sửa sản phẩm, không tự ý thay đổi tồn kho qua form này. Tồn kho được thay đổi tại trang Kho hàng để bảo đảm có nhật ký.

### 5.3. Xóa sản phẩm

- Mặc định dùng **Ngừng kinh doanh/ẩn sản phẩm** (`is_active = false`).
- Chỉ cho xóa vật lý khi sản phẩm chưa được tham chiếu bởi đơn hàng, ảnh hoặc dữ liệu liên quan và người có quyền xác nhận.
- Không xóa lịch sử đơn hàng hoặc order item chỉ vì sản phẩm bị ngừng bán.

## 6. Quản lý doanh thu và báo cáo bán hàng

### 6.1. Chế độ xem

Người quản trị có thể chọn:

- Theo ngày: tổng hợp từng ngày trong khoảng chọn.
- Theo tháng: tổng hợp từng tháng.
- Theo năm: tổng hợp từng năm.
- Khoảng thời gian tùy chỉnh.

Bảng báo cáo gồm:

| Cột | Nội dung |
|---|---|
| Thời gian | Ngày/tháng/năm |
| Doanh thu thuần | Hàng hóa sau giảm giá và trừ hoàn tiền |
| Phí vận chuyển | Phí ship đã thu |
| Tổng tiền thanh toán | Số tiền khách đã thanh toán, gồm ship |
| Số đơn | Đơn đã thanh toán |
| Số lượng bán | Tổng đơn vị sản phẩm đã bán |
| Giá trị đơn TB | Doanh thu thuần / số đơn |

Cho phép xuất CSV theo bộ lọc đang chọn. CSV cần có tiêu đề cột, mã hóa UTF-8 và số tiền là số nguyên VNĐ.

### 6.2. Định nghĩa số liệu để tránh sai lệch

Dùng định nghĩa thống nhất sau:

- **Đơn hợp lệ để tính doanh thu:** `payment_status = 'paid'`, có `paid_at` trong khoảng lọc, không phải đơn hủy. Đơn COD chỉ được tính sau khi nhân viên xác nhận đã thu tiền.
- **Doanh thu thuần sản phẩm:** `subtotal_vnd - discount_vnd - refunded_amount_vnd` (không thấp hơn 0). Đây là chỉ số quản trị bán hàng, chưa thay thế báo cáo kế toán/thuế.
- **Phí vận chuyển:** tổng `shipping_fee_vnd` của đơn đã thanh toán.
- **Tổng tiền đã thu:** tổng số tiền thực thu từ khách; cần đối chiếu với refund và dữ liệu cổng thanh toán.
- **Số lượng bán:** tổng `order_items.quantity` của đơn đã thanh toán. Nếu hệ thống triển khai trả hàng theo từng mặt hàng, phải trừ số lượng được hoàn/nhận trả tương ứng.
- **Giá trị đơn trung bình:** doanh thu thuần / số đơn đã thanh toán.
- **Không cộng đơn** đang chờ thanh toán, thất bại hoặc đã hủy vào doanh thu.
- Ngày báo cáo dựa trên `paid_at`, không dựa trên ngày khách bắt đầu checkout hoặc ngày tạo đơn.

Nếu schema hiện tại chưa có `paid_at` và `refunded_amount_vnd`, Antigravity phải tạo migration bổ sung trước khi làm báo cáo.

### 6.3. Đối chiếu và hiệu năng

- Dữ liệu báo cáo nên được tổng hợp ở SQL view/RPC hoặc Edge Function; không tải hàng chục nghìn order items về browser để cộng bằng JavaScript.
- Cần index cho `orders.paid_at`, `orders.payment_status`, `orders.order_status`, `order_items.order_id`.
- Có thể cache kết quả dashboard ngắn hạn nhưng phải có nút làm mới và không hiển thị cache như dữ liệu realtime.
- Các bảng và biểu đồ phải dùng chung một bộ lọc thời gian để số liệu không mâu thuẫn.

## 7. Quản lý kho hàng

### 7.1. Danh sách tồn kho

Hiển thị:

- Ảnh và tên sản phẩm.
- SKU.
- Tồn kho hiện tại.
- Ngưỡng cảnh báo.
- Số lượng đã bán trong 30 ngày.
- Giá vốn.
- Giá trị tồn kho theo giá vốn.
- Trạng thái tồn kho.

Trạng thái:
- **Còn hàng:** tồn kho lớn hơn ngưỡng cảnh báo.
- **Sắp hết:** tồn kho lớn hơn 0 và nhỏ hơn hoặc bằng ngưỡng cảnh báo.
- **Hết hàng:** tồn kho bằng 0.

Bộ lọc: tất cả, còn hàng, sắp hết, hết hàng, danh mục. Có tìm SKU/tên sản phẩm.

### 7.2. Điều chỉnh tồn kho

Hỗ trợ các thao tác:

- Nhập kho.
- Xuất kho/hao hụt.
- Điều chỉnh tăng.
- Điều chỉnh giảm.
- Nhận hàng trả lại từ khách (chỉ khi nhân viên đã kiểm tra hàng và xác nhận nhập lại).

Mỗi lần điều chỉnh bắt buộc có:
- Sản phẩm/SKU.
- Loại giao dịch.
- Số lượng.
- Tồn kho trước.
- Tồn kho sau.
- Lý do/ghi chú.
- Người thực hiện.
- Thời gian.
- Mã đơn hàng liên quan nếu có.

Không cho điều chỉnh số lượng âm hoặc làm tồn kho cuối âm. Thao tác phải chạy ở Edge Function/SQL function có kiểm tra quyền và xử lý nguyên tử.

### 7.3. Quy tắc tồn kho gắn với đơn hàng

- Khi đơn được tạo hợp lệ, hệ thống cần giữ/giảm tồn kho theo một quy tắc nhất quán để tránh bán vượt tồn. Với MVP, có thể trừ tồn khi đơn được tiếp nhận và hoàn lại tồn khi đơn bị hủy.
- Mỗi lần trừ tồn phải có movement liên kết đơn hàng.
- Khi đơn bị hủy, chỉ hoàn lại đúng số lượng đã trừ và bảo đảm không xử lý trùng.
- Callback thanh toán lặp không được trừ tồn nhiều lần.
- Đơn trả hàng chỉ tăng tồn khi hàng được kiểm tra và chấp nhận nhập lại.
- Báo cáo số lượng bán phải dựa vào đơn đã thanh toán; lịch sử xuất kho và số lượng bán là hai chỉ số khác nhau.

### 7.4. Cảnh báo

- Sắp hết hàng: `stock_quantity <= low_stock_threshold` và `stock_quantity > 0`.
- Hết hàng: `stock_quantity = 0`.
- Có thể hiển thị badge màu và lọc nhanh.
- Không tự động đặt mua hoặc gửi thông báo cho nhà cung cấp trong MVP.

## 8. Xem và quản lý đơn hàng

Bảng đơn hàng:
- Mã đơn.
- Thời gian tạo.
- Khách hàng.
- Số lượng sản phẩm.
- Tổng tiền.
- Phương thức thanh toán.
- Trạng thái đơn.
- Trạng thái thanh toán.

Bộ lọc:
- Khoảng ngày.
- Trạng thái đơn.
- Trạng thái thanh toán.
- Phương thức thanh toán.
- Tìm theo mã đơn, tên hoặc số điện thoại.

Chi tiết đơn:
- Thông tin người nhận.
- Danh sách sản phẩm và snapshot giá tại thời điểm mua.
- Tạm tính, giảm giá, phí ship và tổng tiền.
- Lịch sử cập nhật trạng thái.
- Giao dịch thanh toán liên quan.

Chỉ role phù hợp mới được cập nhật trạng thái. Không cho admin frontend tự gán `paid` nếu chưa có đối soát giao dịch hoặc xác nhận COD thực thu. Mọi thay đổi trạng thái phải lưu người thao tác và thời gian.

## 9. Phân quyền Admin

Tối thiểu có 2 role:

| Role | Quyền |
|---|---|
| `admin` | Toàn quyền quản lý sản phẩm, đơn hàng, báo cáo, kho và cấu hình |
| `staff` | Xem dashboard, xử lý đơn và điều chỉnh kho theo quyền được cấp; không quản lý role hoặc cấu hình nhạy cảm |

Không cho người dùng tự đăng ký thành admin. Role được gán thủ công bởi chủ hệ thống qua Supabase SQL Editor hoặc quy trình quản trị an toàn.

### Gợi ý bảng phân quyền

Tạo bảng `public.user_roles` gồm:
- `user_id uuid` tham chiếu `auth.users.id`.
- `role text` chỉ nhận `admin` hoặc `staff`.
- Khóa chính kết hợp `user_id, role` hoặc một role chính cho mỗi user.

Bật RLS. Người dùng chỉ có thể đọc role của chính mình; không có policy cho phép client insert/update/delete role. Dùng SQL function bảo mật `has_admin_access()` hoặc Edge Function để kiểm tra role ở server-side.

**Không coi việc kiểm tra role trong JavaScript là lớp bảo mật duy nhất.** Các policy RLS và Edge Function phải tự kiểm tra quyền trước khi đọc/ghi dữ liệu nhạy cảm.

## 10. Bổ sung database đề xuất

Schema chính trong `DATABASE_SCHEMA.md` cần được mở rộng bằng migration:

```sql
-- Thêm thông tin phục vụ quản trị sản phẩm
alter table public.products
  add column if not exists cost_price_vnd bigint
    check (cost_price_vnd is null or cost_price_vnd >= 0),
  add column if not exists low_stock_threshold integer not null default 10
    check (low_stock_threshold >= 0);

-- Thêm mốc thanh toán và số tiền hoàn
alter table public.orders
  add column if not exists paid_at timestamptz,
  add column if not exists refunded_amount_vnd bigint not null default 0
    check (refunded_amount_vnd >= 0);

-- Phân quyền quản trị
create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'staff')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.user_roles enable row level security;

create policy "Users can read their own roles"
on public.user_roles
for select
to authenticated
using (user_id = auth.uid());

-- Không tạo policy insert/update/delete cho authenticated trên user_roles.
-- Gán role bằng Supabase SQL Editor sau khi tài khoản đã đăng ký.
```

Bảng lịch sử kho:

```sql
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  movement_type text not null check (
    movement_type in (
      'opening', 'purchase_in', 'order_out', 'cancel_restock',
      'adjustment_in', 'adjustment_out', 'customer_return'
    )
  ),
  quantity_change integer not null check (quantity_change <> 0),
  stock_before integer not null check (stock_before >= 0),
  stock_after integer not null check (stock_after >= 0),
  related_order_id uuid references public.orders(id) on delete set null,
  note text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_product_date
  on public.inventory_movements(product_id, created_at desc);

create index if not exists idx_orders_paid_at
  on public.orders(paid_at);

create index if not exists idx_orders_payment_status
  on public.orders(payment_status);
```

Lưu ý:
- Đoạn SQL trên là migration khởi điểm, Antigravity cần rà soát RLS và quyền trước khi áp dụng.
- `cost_price_vnd` không được trả về cho khách mua hàng.
- Không cho client tự insert inventory movement hoặc tự update `stock_quantity`.
- Tạo Edge Function ví dụ `adjust-stock` để kiểm tra role, số lượng, trạng thái sản phẩm, cập nhật tồn và ghi movement trong cùng quy trình nguyên tử.
- Tạo `has_admin_access()`/RLS policy hoặc kiểm tra role trong Edge Function để bảo vệ dữ liệu admin. Không chỉ dựa vào việc giấu trang.
- Khi tạo function `SECURITY DEFINER`, phải cố định `search_path`, giới hạn quyền execute và kiểm thử kỹ.

### Gán admin đầu tiên

Sau khi user quản trị đã đăng ký Supabase Auth, chạy câu lệnh dưới đây trong SQL Editor và thay email placeholder bằng email thật:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where email = 'ADMIN_EMAIL@example.com'
on conflict do nothing;
```

Không đưa email/mật khẩu admin vào mã nguồn.

## 11. Bộ số liệu giả định để dựng Dashboard

**Đây là dữ liệu demo do dự án giả định, không phải số liệu bán hàng thực tế.** Dùng làm mock data ở local/staging để Antigravity xây dựng biểu đồ, thẻ KPI và bảng. Khi kết nối production, phải thay bằng truy vấn Supabase thật.

### 11.1. KPI mẫu tại ngày 28/11/2026

| Chỉ số | Giá trị giả định |
|---|---:|
| Doanh thu thuần hôm nay | 12.480.000 ₫ |
| Đơn đã thanh toán hôm nay | 32 |
| Sản phẩm bán hôm nay | 67 |
| Giá trị đơn trung bình hôm nay | 390.000 ₫ |
| Doanh thu thuần tháng 11/2026 (lũy kế đến 28/11) | 286.450.000 ₫ |
| Đơn đã thanh toán tháng 11/2026 (lũy kế đến 28/11) | 742 |
| Sản phẩm bán tháng 11/2026 (lũy kế đến 28/11) | 1.586 |
| Tổng SKU trong danh mục demo | 10 |
| Tổng tồn kho demo | 528 sản phẩm |
| SKU sắp hết hàng demo | 3 |
| SKU hết hàng demo | 1 |
| Giá trị tồn kho theo giá vốn demo | 23.217.000 ₫ |
| Giá trị tồn kho theo giá bán demo | 48.996.000 ₫ |

Giá trị đơn trung bình hôm nay được giả định là `12.480.000 / 32 = 390.000 ₫`.

### 11.2. Dữ liệu bán hàng theo ngày — 7 ngày mẫu

| Ngày | Doanh thu thuần | Đơn đã thanh toán | Số lượng bán |
|---|---:|---:|---:|
| 22/11/2026 | 8.950.000 ₫ | 23 | 51 |
| 23/11/2026 | 10.200.000 ₫ | 26 | 60 |
| 24/11/2026 | 9.650.000 ₫ | 25 | 54 |
| 25/11/2026 | 11.400.000 ₫ | 29 | 63 |
| 26/11/2026 | 10.850.000 ₫ | 28 | 58 |
| 27/11/2026 | 13.600.000 ₫ | 35 | 74 |
| 28/11/2026 | 12.480.000 ₫ | 32 | 67 |
| **Tổng 7 ngày** | **77.130.000 ₫** | **198** | **427** |

### 11.3. Dữ liệu bán hàng theo tháng — năm 2026

Số liệu tháng 11 là lũy kế đến hết ngày 28/11/2026, không bao gồm các ngày tương lai.

| Tháng | Doanh thu thuần giả định | Đơn đã thanh toán | Số lượng bán |
|---|---:|---:|---:|
| 01/2026 | 155.000.000 ₫ | 410 | 900 |
| 02/2026 | 142.000.000 ₫ | 380 | 820 |
| 03/2026 | 188.000.000 ₫ | 462 | 990 |
| 04/2026 | 176.000.000 ₫ | 440 | 930 |
| 05/2026 | 205.000.000 ₫ | 490 | 1.060 |
| 06/2026 | 218.000.000 ₫ | 515 | 1.150 |
| 07/2026 | 231.000.000 ₫ | 540 | 1.210 |
| 08/2026 | 245.000.000 ₫ | 565 | 1.270 |
| 09/2026 | 252.000.000 ₫ | 580 | 1.310 |
| 10/2026 | 275.000.000 ₫ | 640 | 1.420 |
| 11/2026 | 286.450.000 ₫ | 742 | 1.586 |
| **Tổng 01/01–28/11/2026** | **2.373.450.000 ₫** | **5.764** | **12.646** |

### 11.4. So sánh doanh thu theo năm

| Năm | Doanh thu thuần giả định | Ghi chú |
|---|---:|---|
| 2024 | 1.650.000.000 ₫ | Cả năm |
| 2025 | 2.080.000.000 ₫ | Cả năm |
| 2026 | 2.373.450.000 ₫ | Từ 01/01 đến 28/11/2026 trong bộ dữ liệu demo |

Không so sánh năm 2026 chưa đủ 12 tháng với cả năm 2024/2025 mà không ghi rõ nhãn **YTD / lũy kế đến ngày**.

### 11.5. Danh sách sản phẩm và tồn kho giả định

Tất cả tên, SKU, giá, giá vốn và số lượng dưới đây là dữ liệu minh họa; không phải catalog hay giá bán chính thức của Thorakao.

| SKU demo | Tên sản phẩm demo | Giá bán | Giá vốn | Tồn kho | Ngưỡng cảnh báo | Bán 30 ngày |
|---|---|---:|---:|---:|---:|---:|
| THK-DM-001 | Kem dưỡng da Demo 01 | 129.000 ₫ | 75.000 ₫ | 45 | 10 | 125 |
| THK-DM-002 | Serum dưỡng da Demo 02 | 189.000 ₫ | 105.000 ₫ | 8 | 12 | 96 |
| THK-DM-003 | Son dưỡng Demo 03 | 99.000 ₫ | 45.000 ₫ | 120 | 20 | 240 |
| THK-DM-004 | Sữa rửa mặt Demo 04 | 115.000 ₫ | 62.000 ₫ | 14 | 15 | 82 |
| THK-DM-005 | Mặt nạ dưỡng da Demo 05 | 79.000 ₫ | 36.000 ₫ | 6 | 15 | 68 |
| THK-DM-006 | Toner Demo 06 | 149.000 ₫ | 85.000 ₫ | 32 | 10 | 54 |
| THK-DM-007 | Sữa dưỡng thể Demo 07 | 159.000 ₫ | 92.000 ₫ | 0 | 10 | 90 |
| THK-DM-008 | Dầu gội Demo 08 | 89.000 ₫ | 40.000 ₫ | 75 | 15 | 110 |
| THK-DM-009 | Nước hoa hồng Demo 09 | 69.000 ₫ | 28.000 ₫ | 210 | 30 | 300 |
| THK-DM-010 | Bộ chăm sóc da Demo 10 | 99.000 ₫ | 51.000 ₫ | 18 | 10 | 43 |
| **Tổng** | **10 SKU** | — | — | **528** | — | **1.208** |

Theo quy tắc cảnh báo nêu trên, tồn kho demo có:
- 3 SKU sắp hết: THK-DM-002, THK-DM-004, THK-DM-005.
- 1 SKU hết hàng: THK-DM-007.
- Giá trị tồn kho theo giá vốn: **23.217.000 ₫**.
- Giá trị tồn kho theo giá bán: **48.996.000 ₫**.

Công thức:
- Giá trị tồn kho theo giá vốn = `SUM(stock_quantity × cost_price_vnd)`.
- Giá trị tồn kho theo giá bán = `SUM(stock_quantity × price_vnd)`.
- Đây là giá trị ước tính của lượng hàng hiện có, không phải doanh thu.

### 11.6. Top sản phẩm bán chạy demo

Dùng cột `Bán 30 ngày` ở bảng sản phẩm để vẽ biểu đồ top 10. Sắp xếp giảm dần theo số lượng:
1. THK-DM-009 — 300 sản phẩm.
2. THK-DM-003 — 240 sản phẩm.
3. THK-DM-001 — 125 sản phẩm.
4. THK-DM-008 — 110 sản phẩm.
5. THK-DM-002 — 96 sản phẩm.
6. THK-DM-007 — 90 sản phẩm.
7. THK-DM-004 — 82 sản phẩm.
8. THK-DM-005 — 68 sản phẩm.
9. THK-DM-006 — 54 sản phẩm.
10. THK-DM-010 — 43 sản phẩm.

## 12. Hành vi demo và dữ liệu thật

- Khi `DEMO_MODE = true`, cho phép dashboard dùng mock data trong một file riêng như `js/admin/mock-data.js`.
- Hiển thị badge **DỮ LIỆU DEMO** rõ ràng ở đầu dashboard.
- Các form CRUD có thể thao tác trong mock state để trình diễn, nhưng phải thông báo rõ dữ liệu chưa lưu vào Supabase.
- Khi `DEMO_MODE = false`, tất cả dữ liệu phải được tải từ Supabase/Edge Functions.
- Không trộn mock data với dữ liệu thật.
- Không seed các giao dịch demo vào project Supabase production.
- Nếu dữ liệu thật chưa có, hiển thị empty state thay vì tiếp tục hiển thị số giả.

## 13. Tiêu chí nghiệm thu

### Bảo mật
- [ ] Admin page yêu cầu đăng nhập.
- [ ] User thường không thể đọc dữ liệu admin.
- [ ] RLS được bật trên bảng liên quan.
- [ ] Không có service role key trong frontend.
- [ ] Người dùng không thể tự nâng quyền thành admin.
- [ ] Giá vốn chỉ hiển thị cho role được phép.
- [ ] Cập nhật tồn kho chạy qua function có kiểm tra quyền.

### Sản phẩm
- [ ] Thêm sản phẩm thành công.
- [ ] Sửa thông tin và giá thành công.
- [ ] Upload/xóa ảnh đúng quyền.
- [ ] SKU trùng bị từ chối.
- [ ] Ngừng bán sản phẩm không làm mất lịch sử đơn hàng.
- [ ] Tồn kho chỉ thay đổi qua quy trình có log.

### Báo cáo
- [ ] Lọc được ngày, tháng, năm và khoảng tùy chọn.
- [ ] Doanh thu không cộng đơn unpaid, failed hoặc cancelled.
- [ ] Số lượng bán chỉ tính đơn đã thanh toán theo định nghĩa.
- [ ] Biểu đồ và bảng dùng cùng điều kiện lọc.
- [ ] CSV đúng dữ liệu đang lọc.
- [ ] Không nhầm YTD với cả năm.

### Kho hàng
- [ ] Hiển thị đúng còn hàng/sắp hết/hết hàng.
- [ ] Điều chỉnh kho có lý do và người thực hiện.
- [ ] Không cho tồn kho âm.
- [ ] Không trừ/hoàn kho hai lần khi callback hoặc thao tác lặp.
- [ ] Lịch sử kho truy vết được sản phẩm, thời gian và đơn liên quan.

### Giao diện
- [ ] Responsive desktop/tablet/mobile.
- [ ] Có loading, error, empty và success states.
- [ ] Bảng có tìm kiếm, lọc và phân trang.
- [ ] Có xác nhận trước thao tác quan trọng.
- [ ] Các số tiền hiển thị theo định dạng `vi-VN` và đơn vị VNĐ.

## 14. Prompt giao cho Antigravity

Sau khi thêm file này vào workspace, gửi prompt:

> Hãy đọc `ADMIN_DASHBOARD.md` cùng toàn bộ tài liệu Thorakao hiện có. Hãy tích hợp khu vực Admin vào cấu trúc dự án mà không làm hỏng website khách hàng. Trước tiên triển khai giao diện Admin bằng HTML/CSS/JavaScript thuần với mock data đúng theo file này và gắn nhãn DỮ LIỆU DEMO. Sau đó tạo migration Supabase, RLS và Edge Functions cần thiết. Triển khai lần lượt Dashboard, CRUD sản phẩm, báo cáo theo ngày/tháng/năm, kho hàng và lịch sử kho. Không đưa secret vào frontend, không cho client tự sửa doanh thu hoặc tồn kho. Sau mỗi giai đoạn hãy kiểm tra, báo cáo file đã tạo, cách chạy và các bước cấu hình còn thiếu.
