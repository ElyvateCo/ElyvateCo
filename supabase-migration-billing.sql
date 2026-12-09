-- Merchant subscriptions: paid Pro / Business passes with UddoktaPay.
-- Run this once in Supabase (SQL editor). Safe to run more than once.

-- 1. When the paid plan ends (null = no end, e.g. a manual grant)
alter table stores add column if not exists plan_expires_at timestamptz;

-- 2. Every payment a merchant starts for a paid plan
create table if not exists plan_orders (
  id              uuid primary key default gen_random_uuid(),
  store_id        uuid not null references stores(id) on delete cascade,
  plan            text not null check (plan in ('pro', 'business')),
  days            int  not null check (days between 1 and 3650),
  amount          numeric(10,2) not null check (amount > 0),
  status          text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  invoice_id      text,
  transaction_id  text,
  sender_number   text,
  payment_method  text,
  created_at      timestamptz not null default now(),
  paid_at         timestamptz
);
create unique index if not exists plan_orders_invoice_idx on plan_orders (invoice_id) where invoice_id is not null;
create index if not exists plan_orders_store_idx on plan_orders (store_id, created_at desc);
alter table plan_orders enable row level security;   -- server only, no policies

-- 3. A log of every plan change (paid or set by hand in /rafiixr)
create table if not exists plan_events (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references stores(id) on delete cascade,
  plan        text not null,
  days        int  not null default 0,
  amount      numeric(10,2) not null default 0,
  kind        text not null default 'payment' check (kind in ('payment', 'manual')),
  invoice_id  text,
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists plan_events_store_idx on plan_events (store_id, created_at desc);
alter table plan_events enable row level security;    -- server only, no policies

-- 4. Prices set in /rafiixr → Billing. These are the values the code reads.
insert into platform_settings (key, value) values
  ('plan_prices', '{"pro": 499, "business": 1499, "pro_days": 30, "business_days": 30}')
on conflict (key) do nothing;
