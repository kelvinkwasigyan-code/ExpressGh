-- Express DataGh (XpressDataGh.com) Supabase Schema

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'agent', 'admin')),
  wallet_balance numeric(10, 2) not null default 0.00,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  network text not null,
  network_label text not null,
  category text not null,
  volume_label text not null,
  title text not null,
  validity text not null,
  retail_price numeric(10, 2) not null,
  agent_price numeric(10, 2) not null,
  promo_price numeric(10, 2),
  requires_smartcard boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  phone text not null,
  network text not null,
  bundle_id text references public.products(id),
  bundle_title text not null,
  volume_label text not null,
  tier text not null default 'retail' check (tier in ('retail', 'agent')),
  unit_price numeric(10, 2) not null,
  gateway_fee numeric(10, 2) not null default 0.00,
  total_paid numeric(10, 2) not null,
  method text not null check (method in ('wallet', 'momo')),
  status text not null default 'PROCESSING' check (status in ('PROCESSING', 'ON HOLD', 'DELIVERED', 'REFUNDED')),
  batch_id text,
  portal_id text,
  position integer default 1,
  portal text default 'Group Share API',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_reference on public.orders(reference);
create index if not exists idx_orders_phone on public.orders(phone);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;

-- Public read access for active catalog products
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  using (is_active = true);

-- Users can read their own profile
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Ensure Supabase API roles have table permissions
grant usage on schema public to anon, authenticated, service_role;
grant select on public.products to anon, authenticated, service_role;
grant select, insert, update on public.profiles to authenticated, service_role;
grant all on public.orders to service_role;

-- Seed Express DataGh catalog
insert into public.products (id, network, network_label, category, volume_label, title, validity, retail_price, agent_price, promo_price, sort_order) values
  ('mtn-1gb', 'YELLO', 'MTN', 'non_expiry_data', '1GB', 'MTN 1GB Non-Expiry', 'Non-Expiry', 6.00, 5.20, 4.80, 10),
  ('mtn-2gb', 'YELLO', 'MTN', 'non_expiry_data', '2GB', 'MTN 2GB Non-Expiry', 'Non-Expiry', 11.50, 10.20, 9.50, 20),
  ('mtn-3gb', 'YELLO', 'MTN', 'non_expiry_data', '3GB', 'MTN 3GB Non-Expiry', 'Non-Expiry', 16.50, 14.80, 14.00, 30),
  ('mtn-5gb', 'YELLO', 'MTN', 'non_expiry_data', '5GB', 'MTN 5GB Non-Expiry', 'Non-Expiry', 26.50, 24.00, 23.00, 40),
  ('mtn-10gb', 'YELLO', 'MTN', 'non_expiry_data', '10GB', 'MTN 10GB Non-Expiry', 'Non-Expiry', 49.00, 45.00, 44.00, 50),
  ('mtn-20gb', 'YELLO', 'MTN', 'non_expiry_data', '20GB', 'MTN 20GB Non-Expiry', 'Non-Expiry', 94.00, 87.00, 85.00, 60),
  ('mtn-50gb', 'YELLO', 'MTN', 'non_expiry_data', '50GB', 'MTN 50GB Non-Expiry', 'Non-Expiry', 220.00, 208.00, 204.00, 70),
  ('tel-5gb', 'TELECEL', 'Telecel', 'non_expiry_data', '5GB', 'Telecel 5GB Non-Expiry', 'Non-Expiry', 24.00, 21.50, 20.50, 80),
  ('tel-10gb', 'TELECEL', 'Telecel', 'non_expiry_data', '10GB', 'Telecel 10GB Non-Expiry', 'Non-Expiry', 44.00, 40.00, 39.00, 90),
  ('tel-20gb', 'TELECEL', 'Telecel', 'non_expiry_data', '20GB', 'Telecel 20GB Non-Expiry', 'Non-Expiry', 85.00, 78.00, 76.00, 100),
  ('at-2gb', 'AIRTELTIGO', 'AirtelTigo', 'non_expiry_data', '2GB', 'AirtelTigo 2GB BigTime', 'Non-Expiry', 10.00, 8.80, 8.50, 110),
  ('at-5gb', 'AIRTELTIGO', 'AirtelTigo', 'non_expiry_data', '5GB', 'AirtelTigo 5GB BigTime', 'Non-Expiry', 22.00, 19.50, 19.00, 120),
  ('at-10gb', 'AIRTELTIGO', 'AirtelTigo', 'non_expiry_data', '10GB', 'AirtelTigo 10GB BigTime', 'Non-Expiry', 41.00, 37.00, 36.00, 130)
on conflict (id) do nothing;