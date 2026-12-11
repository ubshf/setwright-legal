insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'social-profile-media',
  'social-profile-media',
  true,
  3145728,
  array['image/gif', 'image/webp', 'image/jpeg', 'image/png', 'image/avif']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists social_profile_media_owner_upload on storage.objects;
create policy social_profile_media_owner_upload
on storage.objects for insert to authenticated
with check (
  bucket_id = 'social-profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists social_profile_media_owner_remove on storage.objects;
create policy social_profile_media_owner_remove
on storage.objects for delete to authenticated
using (
  bucket_id = 'social-profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
