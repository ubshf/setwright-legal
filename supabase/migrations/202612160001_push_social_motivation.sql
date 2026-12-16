create table if not exists public.setwright_push_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_enabled boolean not null default false,
  plan_time text not null default '18:00' check (plan_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  plan_days smallint[] not null default '{}',
  timezone text not null default 'Europe/Berlin',
  friend_enabled boolean not null default false,
  friend_mode text not null default 'immediate' check (friend_mode in ('immediate','daily')),
  friend_time text not null default '18:00' check (friend_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  reaction_enabled boolean not null default true,
  mention_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.setwright_push_preferences enable row level security;
revoke all on public.setwright_push_preferences from anon, authenticated;

create table if not exists public.setwright_push_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null,
  category text not null check (category in ('plan','friend','reaction','mention','reply')),
  title text not null,
  body text not null,
  due_at timestamptz not null,
  attempts integer not null default 0,
  sent_at timestamptz,
  primary key (user_id,event_key)
);
create index if not exists setwright_push_events_due_idx on public.setwright_push_events(due_at) where sent_at is null;
alter table public.setwright_push_events enable row level security;
revoke all on public.setwright_push_events from anon, authenticated;
