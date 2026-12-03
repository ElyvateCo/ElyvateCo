-- =============================================
-- MIGRATION: Logo studio (video logo + media uploads)
-- Run this in Supabase → SQL Editor → New Query
-- =============================================

-- The generated garden loop (MP4/WebM) used as the storefront logo.
-- NULL = the store keeps showing its text name / logo image.
alter table site_settings
  add column if not exists logo_video_url text default null;

-- Public bucket for merchant media uploaded through the admin panel.
-- Uploads go through /api/admin/media with the service role, so no write
-- policies are needed here — only public READ so the storefront can play it.
insert into storage.buckets (id, name, public)
values ('store-media', 'store-media', true)
on conflict (id) do update set public = true;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'store-media public read'
  ) then
    create policy "store-media public read" on storage.objects
      for select using (bucket_id = 'store-media');
  end if;
end $$;
