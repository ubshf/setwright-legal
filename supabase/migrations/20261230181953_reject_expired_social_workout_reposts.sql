create or replace function public.setwright_skip_expired_workout_post()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.kind = 'workout' and nullif(new.body->>'completedAt', '') is not null then
    begin
      if (new.body->>'completedAt')::timestamptz < now() - interval '7 days' then
        return null;
      end if;
    exception when invalid_datetime_format or datetime_field_overflow then
      return null;
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists setwright_skip_expired_workout_post on public.social_posts_test;
create trigger setwright_skip_expired_workout_post
before insert or update of body on public.social_posts_test
for each row execute function public.setwright_skip_expired_workout_post();
