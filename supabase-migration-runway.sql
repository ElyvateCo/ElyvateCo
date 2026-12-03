-- =============================================
-- THEME LIBRARY — Runway (the interactive wardrobe rail)
-- Run ONCE in Supabase → SQL Editor.
--
-- The Runway theme puts the new "rail" home section first. site_settings
-- has a check constraint listing every allowed theme_style key, so without
-- this the admin accepts the pick and the database rejects the save.
-- No column changes, no data changes; every store keeps its theme.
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
