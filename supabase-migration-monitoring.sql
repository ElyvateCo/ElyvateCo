-- Monitoring for the main admin panel (/rafiixr):
--   1. uptime_checks  — one row per check of the platform and store addresses
--   2. page_views     — first-party page views (no cookies, no third party)
-- Run this file in Supabase → SQL editor after the earlier migrations.

create table if not exists uptime_checks (
  id          bigserial primary key,
  target      text not null,
  label       text not null,
  url         text not null,
  ok          boolean not null,
  status      int,
  ms          int,
  error       text,
  checked_at  timestamptz not null default now()
);

create index if not exists uptime_checks_target_time on uptime_checks (target, checked_at desc);
create index if not exists uptime_checks_time on uptime_checks (checked_at desc);

create table if not exists page_views (
  id          bigserial primary key,
  store_id    uuid references stores(id) on delete cascade,
  host        text not null,
  path        text not null,
  referrer    text,
  device      text,
  created_at  timestamptz not null default now()
);

create index if not exists page_views_time on page_views (created_at desc);
create index if not exists page_views_store_time on page_views (store_id, created_at desc);

-- These tables are read and written only by the server (service role key).
-- RLS on with no policy means the public anon key cannot read them.
alter table uptime_checks enable row level security;
alter table page_views    enable row level security;
