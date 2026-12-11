drop policy if exists social_profile_media_owner_list on storage.objects;
create policy social_profile_media_owner_list
on storage.objects for select to authenticated
using (
  bucket_id = 'social-profile-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
