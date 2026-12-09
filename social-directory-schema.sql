create schema if not exists setwright_private;
create or replace function setwright_private.sync_social_username() returns trigger language plpgsql security definer set search_path = '' as $$
begin
insert into public.social_profiles_test(id,name,handle) values(new.user_id,new.username,new.username)
on conflict(id) do update set handle=excluded.handle;
return new;
end;$$;
revoke all on function setwright_private.sync_social_username() from public,anon,authenticated;
create trigger social_username_directory after insert or update of username on public.setwright_usernames for each row execute function setwright_private.sync_social_username();
insert into public.social_profiles_test(id,name,handle)
select user_id,username,username from public.setwright_usernames
on conflict(id) do update set handle=excluded.handle;
