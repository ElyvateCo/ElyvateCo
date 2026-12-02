-- =============================================
-- THEME LIBRARY — run ONCE in Supabase → SQL Editor
-- BEFORE (or right after) deploying the themes update.
--
-- Adds one column. Every existing store is set to 'classic', which is
-- exactly the design they already have — nothing changes visually until a
-- merchant picks another theme in Admin → Themes.
--
-- theme_preset (already exists) now also accepts the value 'theme', which
-- means "use the colors of the chosen theme" instead of a fixed accent.
-- =============================================
alter table site_settings
  add column if not exists theme_style text not null default 'classic';

-- Keep the value to the known theme keys (add new keys here when you add a theme
-- in lib/themes/registry.ts). Unknown values fall back to Classic in the app anyway.
alter table site_settings drop constraint if exists site_settings_theme_style_check;
alter table site_settings
  add constraint site_settings_theme_style_check
  check (theme_style in ('classic','bloom','harvest','mono','pop','atelier','volt','noir','cobalt','terra','ember','tide','orchid','saffron','pearl','blaze'));
-- (8 more themes were added later — see supabase-migration-themes-v2.sql)
