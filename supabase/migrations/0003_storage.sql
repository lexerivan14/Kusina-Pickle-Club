-- Kusina Pickle Club: Storage buckets and policies (phase 3).
-- avatars: public read, each player writes only inside their own <uid>/ folder.
-- court-photos: public read, admin write.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
  ('court-photos', 'court-photos', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy avatars_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'avatars');

create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_update_own on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy court_photos_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'court-photos');

create policy court_photos_admin_write on storage.objects
  for all to authenticated
  using (bucket_id = 'court-photos' and (select public.is_admin()))
  with check (bucket_id = 'court-photos' and (select public.is_admin()));
