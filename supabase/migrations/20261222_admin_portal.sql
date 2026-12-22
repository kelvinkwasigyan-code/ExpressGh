-- Additive migration for XpressDataGH Admin Portal
-- Safe to run multiple times (idempotent)

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text,
  target_id text,
  reason text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_created_at on public.admin_audit_logs(created_at desc);

create table if not exists public.webhook_logs (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_type text not null,
  reference text,
  status text not null default 'received',
  payload jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_webhook_logs_created_at on public.webhook_logs(created_at desc);

create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_percent numeric(5, 2) not null default 5.00,
  max_uses integer not null default 100,
  uses_count integer not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references public.profiles(id) on delete cascade,
  agent_email text,
  momo_number text not null,
  amount numeric(10, 2) not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'PAID', 'REJECTED')),
  transfer_reference text,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;
alter table public.webhook_logs enable row level security;
alter table public.promo_codes enable row level security;
alter table public.platform_settings enable row level security;
alter table public.withdrawals enable row level security;

grant all on public.admin_audit_logs to service_role;
grant all on public.webhook_logs to service_role;
grant all on public.promo_codes to service_role;
grant all on public.platform_settings to service_role;
grant all on public.withdrawals to service_role;
