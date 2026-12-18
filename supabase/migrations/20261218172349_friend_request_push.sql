alter table public.setwright_push_preferences
  add column if not exists friend_request_enabled boolean not null default true;

alter table public.setwright_push_events
  drop constraint if exists setwright_push_events_category_check;
alter table public.setwright_push_events
  add constraint setwright_push_events_category_check
  check (category in ('plan', 'friend', 'friend_request', 'reaction', 'mention', 'reply'));
