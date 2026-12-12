-- ============================================================================
-- ZeroShop — Initial Schema, Indexes, Triggers, Functions & RLS Policies
-- Migration: 001_init.sql
-- Stack: Next.js 15 + Supabase + Midtrans Snap (Sandbox)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Private schema for internal security helpers (not exposed via Data API)
-- ----------------------------------------------------------------------------
create schema if not exists private;

-- ----------------------------------------------------------------------------
-- 2. Shared updated_at trigger function
-- ----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Core Tables
-- ----------------------------------------------------------------------------

-- 3.1 Profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'customer'
    check (role in ('customer', 'admin')),
  segment text not null default 'new'
    check (segment in ('new', 'repeat', 'vip')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_segment_idx on public.profiles (segment);

-- 3.2 Drops (Limited capsule releases)
create table if not exists public.drops (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  description text,
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'live', 'paused', 'ended')),
  starts_at timestamptz,
  ends_at timestamptz,
  total_units integer not null default 0 check (total_units >= 0),
  sold_units integer not null default 0 check (sold_units >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists drops_status_idx on public.drops (status);

-- 3.3 Products
create table if not exists public.products (
  id bigint generated always as identity primary key,
  slug text not null unique,
  sku text not null unique,
  name text not null,
  category text not null
    check (category in ('tees', 'hoodies', 'mousepads', 'keychains')),
  description text not null default '',
  details text[] not null default '{}',
  price_cents integer not null check (price_cents >= 0),
  compare_at_cents integer check (compare_at_cents is null or compare_at_cents >= 0),
  status text not null default 'active'
    check (status in ('active', 'draft', 'archived')),
  badge text
    check (badge is null or badge in ('new', 'sale', 'low_stock', 'sold_out', 'limited')),
  featured boolean not null default false,
  drop_id bigint references public.drops (id) on delete set null,
  tags text[] not null default '{}',
  image_urls text[] not null default '{}',
  rating numeric(2, 1) not null default 4.9 check (rating >= 0 and rating <= 5),
  reviews_count integer not null default 0 check (reviews_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_drop_id_idx on public.products (drop_id);
create index if not exists products_status_category_idx on public.products (status, category);
create index if not exists products_featured_idx on public.products (featured) where featured = true;

-- 3.4 Product Variants (Color + Size + Stock)
create table if not exists public.product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  sku text not null unique,
  color_name text not null,
  color_hex text not null,
  size text not null,
  variant_label text not null,
  stock_on_hand integer not null default 0 check (stock_on_hand >= 0),
  stock_reserved integer not null default 0 check (stock_reserved >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, color_name, size)
);

create index if not exists product_variants_product_id_idx on public.product_variants (product_id);
create index if not exists product_variants_low_stock_idx on public.product_variants (stock_on_hand)
  where stock_on_hand <= 10;

-- 3.5 Promos
create table if not exists public.promos (
  id bigint generated always as identity primary key,
  code text not null unique,
  description text not null default '',
  discount_type text not null
    check (discount_type in ('percent', 'fixed', 'free_shipping')),
  discount_value integer not null default 0 check (discount_value >= 0),
  min_order_cents integer not null default 0 check (min_order_cents >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  vip_only boolean not null default false,
  status text not null default 'active'
    check (status in ('active', 'scheduled', 'expired')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists promos_status_idx on public.promos (status);

-- 3.6 Orders (with Midtrans Sandbox Snap tracking)
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  order_code text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  customer_name text not null,
  phone text,
  shipping_address jsonb not null default '{}'::jsonb,
  shipping_method text not null default 'standard'
    check (shipping_method in ('standard', 'express')),
  shipping_cents integer not null default 0 check (shipping_cents >= 0),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  promo_code text,
  total_cents integer not null check (total_cents >= 0),
  -- Midtrans Sandbox fields
  payment_method text not null default 'midtrans_snap',
  payment_type text,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'failed', 'expired', 'refunded')),
  midtrans_order_id text unique,
  midtrans_transaction_id text,
  midtrans_snap_token text,
  midtrans_gross_amount_idr bigint check (midtrans_gross_amount_idr is null or midtrans_gross_amount_idr >= 0),
  stock_deducted boolean not null default false,
  -- Fulfillment status
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')),
  tracking_number text,
  carrier text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_status_created_at_idx on public.orders (status, created_at desc);
create index if not exists orders_payment_status_idx on public.orders (payment_status);
create index if not exists orders_email_idx on public.orders (email);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- 3.7 Order Items
create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id bigint references public.products (id) on delete set null,
  variant_id bigint references public.product_variants (id) on delete set null,
  title text not null,
  variant_label text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);
create index if not exists order_items_variant_id_idx on public.order_items (variant_id);

-- 3.8 Newsletter Subscribers (for storefront Lilac Newsletter bar)
create table if not exists public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Triggers (updated_at + auto-create profile on auth signup)
-- ----------------------------------------------------------------------------
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists drops_set_updated_at on public.drops;
create trigger drops_set_updated_at
  before update on public.drops
  for each row execute function private.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function private.set_updated_at();

drop trigger if exists product_variants_set_updated_at on public.product_variants;
create trigger product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function private.set_updated_at();

drop trigger if exists promos_set_updated_at on public.promos;
create trigger promos_set_updated_at
  before update on public.promos
  for each row execute function private.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function private.set_updated_at();

-- Auto-create profile row when a user signs up via Supabase Auth.
-- Role is ALWAYS forced to 'customer' (never read from user_metadata).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role, segment)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'customer',
    'new'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. Security Helper Functions (in unexposed `private` schema)
-- ----------------------------------------------------------------------------

-- Check whether the currently authenticated user is an admin.
-- Placed in `private` (unexposed via PostgREST), SECURITY DEFINER to avoid
-- recursive RLS evaluation on public.profiles.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated, service_role;

-- Atomic, idempotent stock deduction called server-side (service_role only)
-- when Midtrans webhook confirms payment settlement/capture.
create or replace function public.finalize_midtrans_order_payment(
  p_midtrans_order_id text,
  p_transaction_id text,
  p_payment_type text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id bigint;
  v_already_deducted boolean;
  v_promo_code text;
begin
  -- Lock the order row to prevent concurrent webhook double-processing
  select id, stock_deducted, promo_code
    into v_order_id, v_already_deducted, v_promo_code
  from public.orders
  where midtrans_order_id = p_midtrans_order_id
  for update;

  if v_order_id is null then
    return false;
  end if;

  -- Update payment & order status
  update public.orders
  set
    payment_status = 'paid',
    payment_type = coalesce(p_payment_type, payment_type),
    midtrans_transaction_id = coalesce(p_transaction_id, midtrans_transaction_id),
    status = case when status = 'pending_payment' then 'paid' else status end,
    stock_deducted = true
  where id = v_order_id;

  -- Deduct variant stock & increment drop sold_units + promo uses_count once
  if not v_already_deducted then
    update public.product_variants pv
    set stock_on_hand = greatest(0, pv.stock_on_hand - oi.quantity)
    from public.order_items oi
    where oi.order_id = v_order_id
      and oi.variant_id = pv.id;

    update public.drops d
    set sold_units = d.sold_units + sub.qty
    from (
      select p.drop_id, sum(oi.quantity)::integer as qty
      from public.order_items oi
      join public.products p on p.id = oi.product_id
      where oi.order_id = v_order_id
        and p.drop_id is not null
      group by p.drop_id
    ) sub
    where d.id = sub.drop_id;

    if v_promo_code is not null then
      update public.promos
      set uses_count = uses_count + 1
      where upper(code) = upper(v_promo_code);
    end if;
  end if;

  return true;
end;
$$;

-- Restrict finalize_midtrans_order_payment strictly to service_role (never anon/authenticated)
revoke all on function public.finalize_midtrans_order_payment(text, text, text) from public, anon, authenticated;
grant execute on function public.finalize_midtrans_order_payment(text, text, text) to service_role;

-- ----------------------------------------------------------------------------
-- 6. Explicit Table Grants (least privilege)
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

-- Public catalog: read-only for anon, full (RLS-guarded) for authenticated
grant select on public.drops, public.products, public.product_variants, public.promos to anon;
grant select, insert, update, delete on public.drops, public.products, public.product_variants, public.promos to authenticated;

-- Orders & order_items: no direct anon access (checkout & order lookup go through server routes)
revoke all on public.orders, public.order_items from anon;
grant select, insert, update, delete on public.orders, public.order_items to authenticated;

-- Profiles: authenticated users only (RLS-guarded)
revoke all on public.profiles from anon;
grant select, update on public.profiles to authenticated;

-- Newsletter: anon & authenticated can subscribe; only admins can read/delete
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;

-- Sequences for identity columns when authenticated admins insert
grant usage, select on all sequences in schema public to authenticated, service_role;
grant usage, select on sequence public.newsletter_subscribers_id_seq to anon;

-- ----------------------------------------------------------------------------
-- 7. Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.drops enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.promos enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- 7.1 Profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (
    (select auth.uid()) = id
    or (select private.is_admin())
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    -- Prevent self-escalation to admin
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update"
  on public.profiles for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 7.2 Drops
drop policy if exists "drops_anon_select" on public.drops;
drop policy if exists "drops_public_select" on public.drops;
create policy "drops_anon_select"
  on public.drops for select
  to anon
  using (status in ('live', 'scheduled', 'ended'));

drop policy if exists "drops_authenticated_select" on public.drops;
create policy "drops_authenticated_select"
  on public.drops for select
  to authenticated
  using (
    status in ('live', 'scheduled', 'ended')
    or (select private.is_admin())
  );

drop policy if exists "drops_admin_insert" on public.drops;
create policy "drops_admin_insert"
  on public.drops for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "drops_admin_update" on public.drops;
create policy "drops_admin_update"
  on public.drops for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "drops_admin_delete" on public.drops;
create policy "drops_admin_delete"
  on public.drops for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.3 Products
drop policy if exists "products_anon_select" on public.products;
drop policy if exists "products_public_select" on public.products;
create policy "products_anon_select"
  on public.products for select
  to anon
  using (status = 'active');

drop policy if exists "products_authenticated_select" on public.products;
create policy "products_authenticated_select"
  on public.products for select
  to authenticated
  using (
    status = 'active'
    or (select private.is_admin())
  );

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.4 Product Variants
drop policy if exists "product_variants_anon_select" on public.product_variants;
drop policy if exists "product_variants_public_select" on public.product_variants;
create policy "product_variants_anon_select"
  on public.product_variants for select
  to anon
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
        and p.status = 'active'
    )
  );

drop policy if exists "product_variants_authenticated_select" on public.product_variants;
create policy "product_variants_authenticated_select"
  on public.product_variants for select
  to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
        and p.status = 'active'
    )
    or (select private.is_admin())
  );

drop policy if exists "product_variants_admin_insert" on public.product_variants;
create policy "product_variants_admin_insert"
  on public.product_variants for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "product_variants_admin_update" on public.product_variants;
create policy "product_variants_admin_update"
  on public.product_variants for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "product_variants_admin_delete" on public.product_variants;
create policy "product_variants_admin_delete"
  on public.product_variants for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.5 Promos
drop policy if exists "promos_anon_select_active" on public.promos;
drop policy if exists "promos_public_select_active" on public.promos;
create policy "promos_anon_select_active"
  on public.promos for select
  to anon
  using (status = 'active');

drop policy if exists "promos_authenticated_select" on public.promos;
create policy "promos_authenticated_select"
  on public.promos for select
  to authenticated
  using (
    status = 'active'
    or (select private.is_admin())
  );

drop policy if exists "promos_admin_insert" on public.promos;
create policy "promos_admin_insert"
  on public.promos for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "promos_admin_update" on public.promos;
create policy "promos_admin_update"
  on public.promos for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "promos_admin_delete" on public.promos;
create policy "promos_admin_delete"
  on public.promos for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.6 Orders
-- Guest checkout & Midtrans webhooks execute server-side using service_role.
-- Authenticated customers can view only their own orders; admins can manage all.
drop policy if exists "orders_select_own_or_admin" on public.orders;
create policy "orders_select_own_or_admin"
  on public.orders for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_admin())
  );

drop policy if exists "orders_admin_insert" on public.orders;
create policy "orders_admin_insert"
  on public.orders for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "orders_admin_delete" on public.orders;
create policy "orders_admin_delete"
  on public.orders for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.7 Order Items
drop policy if exists "order_items_select_own_or_admin" on public.order_items;
create policy "order_items_select_own_or_admin"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.user_id = (select auth.uid())
    )
    or (select private.is_admin())
  );

drop policy if exists "order_items_admin_insert" on public.order_items;
create policy "order_items_admin_insert"
  on public.order_items for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "order_items_admin_update" on public.order_items;
create policy "order_items_admin_update"
  on public.order_items for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "order_items_admin_delete" on public.order_items;
create policy "order_items_admin_delete"
  on public.order_items for delete
  to authenticated
  using ((select private.is_admin()));

-- 7.8 Newsletter Subscribers
drop policy if exists "newsletter_public_insert" on public.newsletter_subscribers;
create policy "newsletter_public_insert"
  on public.newsletter_subscribers for insert
  to anon, authenticated
  with check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

drop policy if exists "newsletter_admin_select" on public.newsletter_subscribers;
create policy "newsletter_admin_select"
  on public.newsletter_subscribers for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "newsletter_admin_delete" on public.newsletter_subscribers;
create policy "newsletter_admin_delete"
  on public.newsletter_subscribers for delete
  to authenticated
  using ((select private.is_admin()));
