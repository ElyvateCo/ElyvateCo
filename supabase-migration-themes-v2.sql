-- =============================================
-- THEME LIBRARY — second wave (8 more themes)
-- Run ONCE in Supabase → SQL Editor.
--
-- site_settings.theme_style has a check constraint that lists every allowed
-- theme key. Adding themes in lib/themes/registry.ts without widening this
-- constraint makes the admin accept the pick and the database reject the save.
-- This migration only replaces the constraint — no column changes, no data
-- changes. Every existing store keeps the theme it already has.
-- =============================================
alter table site_settings drop constraint if exists site_settings_theme_style_check;
alter table site_settings
  add constraint site_settings_theme_style_check
  check (theme_style in (
    -- first wave
    'classic','bloom','harvest','mono','pop','atelier','volt','noir',
    -- second wave
    'cobalt','terra','ember','tide','orchid','saffron','pearl','blaze',
    -- third wave
    'runway'
  ));
