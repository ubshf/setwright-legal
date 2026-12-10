create table if not exists public.setwright_push_config (
  id boolean primary key default true check (id),
  cron_token text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  vapid_public text,
  vapid_private text
);
insert into public.setwright_push_config(id) values (true) on conflict (id) do nothing;
alter table public.setwright_push_config enable row level security;
revoke all on public.setwright_push_config from anon, authenticated;

create table if not exists public.setwright_push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  updated_at timestamptz not null default now()
);
create index if not exists setwright_push_subscriptions_user_idx on public.setwright_push_subscriptions(user_id);
alter table public.setwright_push_subscriptions enable row level security;
revoke all on public.setwright_push_subscriptions from anon, authenticated;

create table if not exists public.setwright_push_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_key text not null,
  kind text not null check (kind in ('rest', 'workout')),
  due_at timestamptz not null,
  attempts integer not null default 0,
  primary key(user_id, job_key)
);
create index if not exists setwright_push_jobs_due_idx on public.setwright_push_jobs(due_at);
alter table public.setwright_push_jobs enable row level security;
revoke all on public.setwright_push_jobs from anon, authenticated;

create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule(
  'setwright-push-dispatch',
  '15 seconds',
  $$
    select net.http_post(
      url := 'https://vagcazatgskfdvwhbntk.supabase.co/functions/v1/push-notifications',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select cron_token from public.setwright_push_config where id = true)
      ),
      body := '{"action":"dispatch"}'::jsonb
    );
  $$
);
