alter table public.catalog_exercises
  add column if not exists demo_video_url text,
  add column if not exists demo_thumb_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'exercise-media',
  'exercise-media',
  true,
  5242880,
  array['video/mp4', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "exercise-media: public read" on storage.objects;
create policy "exercise-media: public read" on storage.objects
  for select using (bucket_id = 'exercise-media');

drop policy if exists "exercise-media: editors insert" on storage.objects;
create policy "exercise-media: editors insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'exercise-media' and (select public.is_admin_editor()));

drop policy if exists "exercise-media: editors update" on storage.objects;
create policy "exercise-media: editors update" on storage.objects
  for update to authenticated
  using (bucket_id = 'exercise-media' and (select public.is_admin_editor()))
  with check (bucket_id = 'exercise-media' and (select public.is_admin_editor()));

drop policy if exists "exercise-media: editors delete" on storage.objects;
create policy "exercise-media: editors delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'exercise-media' and (select public.is_admin_editor()));