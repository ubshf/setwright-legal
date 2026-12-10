create policy posts_guest_messages on public.social_posts_test for select to anon using(kind='message');
grant select on public.social_posts_test to anon;
create policy profiles_guest_message_authors on public.social_profiles_test for select to anon using(exists(select 1 from public.social_posts_test p where p.author=social_profiles_test.id and p.kind='message'));
grant select(id,name,handle,avatar,banner) on public.social_profiles_test to anon;
insert into storage.buckets(id,name,public,file_size_limit) values('social-message-files','social-message-files',false,10485760);
create policy social_attachment_upload on storage.objects for insert to authenticated with check(bucket_id='social-message-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy social_attachment_remove on storage.objects for delete to authenticated using(bucket_id='social-message-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy social_attachment_read on storage.objects for select to anon,authenticated using(bucket_id='social-message-files' and ((storage.foldername(name))[1]=(select auth.uid())::text or exists(select 1 from public.social_posts_test p cross join lateral jsonb_array_elements(coalesce(p.body->'attachments','[]'::jsonb)) a where p.kind='message' and a->>'path'=storage.objects.name and (storage.foldername(storage.objects.name))[1]=p.author::text)));

