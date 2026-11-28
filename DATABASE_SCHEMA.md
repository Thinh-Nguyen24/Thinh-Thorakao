# Supabase Database Schema — Thorakao

## 1. Nguyên tắc

- Dùng PostgreSQL của Supabase.
- Giá tiền dùng `integer` hoặc `bigint` theo VNĐ, không dùng floating point.
- Bật RLS cho các bảng có dữ liệu người dùng.
- Dữ liệu đơn hàng phải là snapshot tại thời điểm đặt hàng để không bị thay đổi khi giá sản phẩm cập nhật.
- Chỉ Edge Function/service role được phép thực hiện các thao tác đặc quyền.

## 2. SQL schema đề xuất

Chạy trong Supabase SQL Editor sau khi rà soát:

```sql
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  sku text unique,
  short_description text,
  description text,
  benefits text,
  features text,
  ingredients text,
  usage_instructions text,
  price_vnd bigint not null check (price_vnd >= 0),
  compare_at_price_vnd bigint check (compare_at_price_vnd is null or compare_at_price_vnd >= 0),
  cost_price_vnd bigint check (cost_price_vnd is null or cost_price_vnd >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text,
  subtitle text,
  image_url text not null,
  alt_text text,
  target_url text,
  placement text not null check (placement in ('hero', 'middle', 'promotion')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.shipping_settings (
  id integer primary key default 1 check (id = 1),
  free_shipping_threshold_vnd bigint not null default 200000,
  standard_shipping_fee_vnd bigint not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address jsonb not null,
  customer_note text,
  subtotal_vnd bigint not null check (subtotal_vnd >= 0),
  shipping_fee_vnd bigint not null check (shipping_fee_vnd >= 0),
  discount_vnd bigint not null default 0 check (discount_vnd >= 0),
  total_vnd bigint not null check (total_vnd >= 0),
  payment_method text not null check (
    payment_method in ('momo', 'bank_transfer', 'vnpay', 'cod')
  ),
  order_status text not null default 'pending' check (
    order_status in ('pending', 'awaiting_payment', 'confirmed', 'processing',
                     'shipped', 'completed', 'cancelled')
  ),
  payment_status text not null default 'unpaid' check (
    payment_status in ('unpaid', 'pending', 'paid', 'failed', 'refunded')
  ),
  paid_at timestamptz,
  refunded_amount_vnd bigint not null default 0 check (refunded_amount_vnd >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'staff')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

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

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  unit_price_vnd bigint not null check (unit_price_vnd >= 0),
  quantity integer not null check (quantity > 0),
  line_total_vnd bigint not null check (line_total_vnd >= 0)
);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('momo', 'vnpay', 'bank_transfer')),
  provider_transaction_id text,
  amount_vnd bigint not null check (amount_vnd >= 0),
  status text not null default 'pending' check (
    status in ('pending', 'success', 'failed', 'cancelled')
  ),
  provider_response jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_active on public.products(is_active);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_created on public.orders(created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
```

## 3. RLS cơ bản

```sql
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.banners enable row level security;
alter table public.shipping_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_transactions enable row level security;

create policy "Public can read active categories"
on public.categories for select
using (is_active = true);

create policy "Public can read active products"
on public.products for select
using (is_active = true);

create policy "Public can read images of active products"
on public.product_images for select
using (
  exists (
    select 1 from public.products p
    where p.id = product_images.product_id and p.is_active = true
  )
);

create policy "Public can read active banners"
on public.banners for select
using (is_active = true);

create policy "Public can read shipping settings"
on public.shipping_settings for select
using (true);

create policy "Users can read own profile"
on public.profiles for select
to authenticated
using (auth.uid() = id);

create policy "Users can update own profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

alter table public.user_roles enable row level security;
alter table public.inventory_movements enable row level security;

create policy "Users can read their own roles"
on public.user_roles for select
to authenticated
using (user_id = auth.uid());

create or replace function public.has_admin_access()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
      and role in ('admin', 'staff')
  );
$$;

create policy "Admin and staff can read all orders"
on public.orders for select
to authenticated
using (public.has_admin_access());

create policy "Admin and staff can update orders"
on public.orders for update
to authenticated
using (public.has_admin_access())
with check (public.has_admin_access());

create policy "Admin and staff can read all order items"
on public.order_items for select
to authenticated
using (public.has_admin_access());

create policy "Admin and staff can manage products"
on public.products for all
to authenticated
using (public.has_admin_access())
with check (public.has_admin_access());

create policy "Admin and staff can read inventory movements"
on public.inventory_movements for select
to authenticated
using (public.has_admin_access());

create policy "Admin and staff can insert inventory movements"
on public.inventory_movements for insert
to authenticated
with check (public.has_admin_access());
```

## 4. Quan trọng về tạo đơn

Không tạo đơn bằng cách cho frontend insert tùy ý vào `orders` và `order_items`. Hãy tạo Supabase Edge Function `create-order`:

1. Nhận thông tin người nhận, phương thức thanh toán và danh sách `{ product_id, quantity }`.
2. Xác thực dữ liệu đầu vào.
3. Đọc giá, trạng thái hoạt động và tồn kho hiện tại từ database.
4. Tính subtotal và phí ship theo ngưỡng 200.000 VNĐ.
5. Kiểm tra số lượng tồn kho.
6. Tạo `orders` và `order_items` trong transaction/logic nguyên tử phù hợp.
7. Trả về mã đơn và trạng thái ban đầu.
8. Gọi chức năng gửi email sau khi tạo đơn thành công; lỗi email không được làm mất đơn đã tạo.

Đối với đơn guest, cần chống spam và hạn chế quyền truy cập. Không tạo policy public cho phép đọc tất cả đơn hàng. Có thể dùng mã tra cứu ngẫu nhiên/token riêng, hoặc yêu cầu đăng nhập để xem chi tiết đơn.

## 5. Lưu ý

- SQL ở trên là schema khởi điểm; cần bổ sung trigger `updated_at`, quản lý role admin và transaction/stock locking trước khi chạy production.
- Không tạo policy ghi công khai cho `products`, `orders`, `payment_transactions`.
- Chỉ admin/service role được quản lý sản phẩm và cập nhật trạng thái thanh toán.
- Cần thêm migration và kiểm thử RLS trước khi đưa website vào hoạt động.
