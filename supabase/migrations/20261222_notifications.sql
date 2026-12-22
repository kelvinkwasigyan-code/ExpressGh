-- Additive migration for XpressDataGH Notification System & Anti-Spam Low-Balance State
-- Safe to run multiple times (idempotent)

create table if not exists public.notification_state (
  id text primary key default 'default',
  low_balance_alert_state text not null default 'ok' check (low_balance_alert_state in ('ok', 'warning', 'critical')),
  low_balance_alert_updated_at timestamptz not null default now(),
  warning_balance_threshold numeric(10, 2) not null default 150.00,
  critical_balance_threshold numeric(10, 2) not null default 50.00,
  admin_alert_email text,
  last_known_stock_balance numeric(12, 2),
  updated_at timestamptz not null default now()
);

insert into public.notification_state (id, low_balance_alert_state, warning_balance_threshold, critical_balance_threshold)
values ('default', 'ok', 150.00, 50.00)
on conflict (id) do nothing;

create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  recipient text not null,
  subject text not null,
  status text not null default 'sent' check (status in ('sent', 'failed', 'skipped')),
  error_message text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_notification_logs_created_at on public.notification_logs(created_at desc);

alter table public.notification_state enable row level security;
alter table public.notification_logs enable row level security;

grant all on public.notification_state to service_role;
grant all on public.notification_logs to service_role;
