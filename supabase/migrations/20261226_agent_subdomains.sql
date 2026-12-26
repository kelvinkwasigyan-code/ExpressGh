-- Additive migration for Agent Sub-Websites / Subdomains & Locked-In Agent Profit
-- Safe to run multiple times (idempotent)

create table if not exists public.agent_stores (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid unique references auth.users(id) on delete cascade,
  agent_email text,
  store_slug text unique not null,
  store_name text not null,
  store_logo text,
  support_whatsapp text,
  momo_payout text,
  custom_prices jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.agent_stores add column if not exists store_logo text;
alter table public.agent_stores add column if not exists support_whatsapp text;

create index if not exists idx_agent_stores_slug on public.agent_stores(store_slug);

alter table public.orders add column if not exists agent_id uuid;
alter table public.orders add column if not exists agent_slug text;
alter table public.orders add column if not exists agent_cost numeric(10, 2);
alter table public.orders add column if not exists agent_profit numeric(10, 2);

create index if not exists idx_orders_agent_id on public.orders(agent_id);
create index if not exists idx_orders_agent_slug on public.orders(agent_slug);

alter table public.agent_stores enable row level security;

drop policy if exists "Public can read active agent stores" on public.agent_stores;
create policy "Public can read active agent stores"
  on public.agent_stores
  for select
  using (is_active = true);

grant all on public.agent_stores to service_role;
grant select on public.agent_stores to anon, authenticated;
