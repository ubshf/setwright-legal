drop index if exists public.social_posts_test_workout;

create unique index if not exists social_posts_test_workout_source
  on public.social_posts_test (author, (body->>'sourceWorkoutId'))
  where kind='workout' and body ? 'sourceWorkoutId';

create index if not exists social_posts_test_workout_feed
  on public.social_posts_test (created_at desc)
  where kind='workout';

create index if not exists social_posts_test_message_expiry
  on public.social_posts_test (created_at)
  where kind='message';

alter table public.setwright_push_preferences
  add column if not exists plan_names jsonb not null default '{}'::jsonb;

select cron.schedule(
  'setwright-social-message-expiry',
  '5 * * * *',
  $$
    select net.http_post(
      url := 'https://vagcazatgskfdvwhbntk.supabase.co/functions/v1/push-notifications',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select cron_token from public.setwright_push_config where id = true)
      ),
      body := '{"action":"expire-messages"}'::jsonb
    );
  $$
);
