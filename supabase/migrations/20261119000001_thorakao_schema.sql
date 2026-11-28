-- =============================================================================
-- THORAKAO E-COMMERCE — SUPABASE SCHEMA & RLS MIGRATION
-- =============================================================================
create extension if not exists pgcrypto;

-- 1. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  default_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Categories table
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Products table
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
  caution_notes text,
  price_vnd bigint not null check (price_vnd >= 0),
  compare_at_price_vnd bigint check (compare_at_price_vnd is null or compare_at_price_vnd >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Product Images table
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Banners table
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text,
  subtitle text,
  cta_text text,
  image_url text not null,
  alt_text text,
  target_url text,
  placement text not null check (placement in ('hero', 'middle', 'promotion')),
  is_active boolean not null default true,
  is_demo boolean not null default false,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. Shipping settings table
create table if not exists public.shipping_settings (
  id integer primary key default 1 check (id = 1),
  free_shipping_threshold_vnd bigint not null default 200000,
  standard_shipping_fee_vnd bigint not null default 35000,
  updated_at timestamptz not null default now()
);

-- 7. Orders table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  lookup_token text not null default encode(gen_random_bytes(16), 'hex'),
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Order Items table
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

-- 9. Payment Transactions table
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

-- Indexes
create index if not exists idx_products_active on public.products(is_active);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_product_images_product on public.product_images(product_id);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_created on public.orders(created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_product on public.order_items(product_id);
create index if not exists idx_payment_transactions_order on public.payment_transactions(order_id);

-- Updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.banners enable row level security;
alter table public.shipping_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_transactions enable row level security;

-- RLS Policies
create policy "Public can read active categories"
on public.categories for select
to anon, authenticated
using (is_active = true);

create policy "Public can read active products"
on public.products for select
to anon, authenticated
using (is_active = true);

create policy "Public can read images of active products"
on public.product_images for select
to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_images.product_id and p.is_active = true
  )
);

create policy "Public can read active banners"
on public.banners for select
to anon, authenticated
using (is_active = true);

create policy "Public can read shipping settings"
on public.shipping_settings for select
to anon, authenticated
using (true);

create policy "Users can read own profile"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can insert own profile"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Users can read own orders"
on public.orders for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can read items of own orders"
on public.order_items for select
to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = (select auth.uid())
  )
);

create policy "Users can read payment transactions of own orders"
on public.payment_transactions for select
to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = payment_transactions.order_id and o.user_id = (select auth.uid())
  )
);

-- Data API Grants
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_images, public.banners, public.shipping_settings to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.orders, public.order_items, public.payment_transactions to authenticated;
