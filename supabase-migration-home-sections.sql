-- ─────────────────────────────────────────────────────────────
-- Home page sections a store owner can switch on/off
-- Run this in Supabase → SQL Editor → New Query (once).
-- ─────────────────────────────────────────────────────────────

-- "New Arrivals" on the storefront home page (Admin → Settings → Home Page)
alter table site_settings
  add column if not exists show_new_arrivals boolean not null default true;
