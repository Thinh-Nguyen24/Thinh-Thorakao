-- ==========================================================================
-- THORAKAO ADMIN DASHBOARD MIGRATION (ADMIN_DASHBOARD.md Section 10)
-- ==========================================================================

-- 1. Thêm thông tin phục vụ quản trị sản phẩm
alter table public.products
  add column if not exists cost_price_vnd bigint
    check (cost_price_vnd is null or cost_price_vnd >= 0),
  add column if not exists low_stock_threshold integer not null default 10
    check (low_stock_threshold >= 0);

-- Cập nhật giá vốn mặc định (~55% giá bán) cho các sản phẩm chưa có cost_price_vnd
update public.products
set cost_price_vnd = round(price_vnd * 0.55)
where cost_price_vnd is null;

-- 2. Thêm mốc thanh toán và số tiền hoàn trên bảng orders
alter table public.orders
  add column if not exists paid_at timestamptz,
  add column if not exists refunded_amount_vnd bigint not null default 0
    check (refunded_amount_vnd >= 0);

-- 3. Bảng phân quyền quản trị (admin / staff)
create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'staff')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.user_roles enable row level security;

-- 4. Bảng lịch sử nhập/xuất/điều chỉnh kho (inventory_movements)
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

alter table public.inventory_movements enable row level security;

create index if not exists idx_inventory_product_date
  on public.inventory_movements(product_id, created_at desc);

create index if not exists idx_orders_paid_at
  on public.orders(paid_at);

create index if not exists idx_orders_payment_status
  on public.orders(payment_status);

-- 5. Hàm kiểm tra quyền Admin / Staff (SECURITY DEFINER + search_path cố định)
create or replace function public.has_admin_access()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role in ('admin', 'staff')
  );
$$;

create or replace function public.is_super_admin_role()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'admin'
  );
$$;

-- 6. Hàm điều chỉnh tồn kho nguyên tử có kiểm tra quyền (adjust_product_stock)
create or replace function public.adjust_product_stock(
  p_product_id uuid,
  p_movement_type text,
  p_quantity integer,
  p_note text,
  p_related_order_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_before integer;
  v_after integer;
  v_delta integer;
  v_movement_id uuid;
begin
  if v_user_id is null or not public.has_admin_access() then
    raise exception 'Không có quyền thực hiện điều chỉnh tồn kho.';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Số lượng điều chỉnh phải là số nguyên dương.';
  end if;

  if coalesce(trim(p_note), '') = '' then
    raise exception 'Vui lòng nhập lý do/ghi chú điều chỉnh kho.';
  end if;

  select stock_quantity into v_before
  from public.products
  where id = p_product_id
  for update;

  if v_before is null then
    raise exception 'Không tìm thấy sản phẩm cần điều chỉnh.';
  end if;

  if p_movement_type in ('purchase_in', 'adjustment_in', 'customer_return', 'cancel_restock', 'opening') then
    v_delta := p_quantity;
  elsif p_movement_type in ('adjustment_out', 'order_out') then
    v_delta := -p_quantity;
  else
    raise exception 'Loại giao dịch kho không hợp lệ.';
  end if;

  v_after := v_before + v_delta;
  if v_after < 0 then
    raise exception 'Số lượng xuất/giảm vượt quá tồn kho hiện tại (%).', v_before;
  end if;

  update public.products
  set stock_quantity = v_after,
      updated_at = now()
  where id = p_product_id;

  insert into public.inventory_movements (
    product_id,
    movement_type,
    quantity_change,
    stock_before,
    stock_after,
    related_order_id,
    note,
    created_by
  )
  values (
    p_product_id,
    p_movement_type,
    v_delta,
    v_before,
    v_after,
    p_related_order_id,
    trim(p_note),
    v_user_id
  )
  returning id into v_movement_id;

  return jsonb_build_object(
    'movement_id', v_movement_id,
    'product_id', p_product_id,
    'stock_before', v_before,
    'stock_after', v_after,
    'quantity_change', v_delta
  );
end;
$$;
