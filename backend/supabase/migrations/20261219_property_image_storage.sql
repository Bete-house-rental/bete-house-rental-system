-- Supabase Storage setup for property photos.
-- Run after the core schema and Sprint 1/2 hardening migration.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  5242880,
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Property images are publicly readable" on storage.objects;
create policy "Property images are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'property-images');

drop policy if exists "Authenticated users upload their own property images" on storage.objects;
create policy "Authenticated users upload their own property images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'property-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users update their own property images" on storage.objects;
create policy "Users update their own property images"
on storage.objects for update to authenticated
using (
  bucket_id = 'property-images'
  and owner_id = (select auth.uid())::text
)
with check (
  bucket_id = 'property-images'
  and owner_id = (select auth.uid())::text
);

drop policy if exists "Users delete their own property images" on storage.objects;
create policy "Users delete their own property images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'property-images'
  and owner_id = (select auth.uid())::text
);
