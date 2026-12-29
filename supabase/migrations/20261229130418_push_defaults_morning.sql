alter table public.setwright_push_preferences
  alter column plan_enabled set default true,
  alter column plan_time set default '09:00',
  alter column friend_enabled set default true,
  alter column friend_time set default '09:00';

-- Existing rows still carrying the old default time use the new morning default.
update public.setwright_push_preferences set plan_time = '09:00' where plan_time = '18:00';
update public.setwright_push_preferences set friend_time = '09:00' where friend_time = '18:00';
