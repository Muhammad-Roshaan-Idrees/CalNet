-- =====================================================================================
-- CalNet · 0015 · Automated notifications (FR-05)
-- Safe to re-run in Supabase → SQL Editor after 0001–0014.
-- =====================================================================================

-- 1. Security alert when account password changes.
create or replace function private.notify_password_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.encrypted_password is distinct from new.encrypted_password
     and new.encrypted_password is not null
     and old.encrypted_password is not null then
    perform private.notify_user(
      new.id,
      'security',
      'Your password was changed',
      'Your CalNet password was updated. If this wasn’t you, reset it right away.',
      '/security'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_password_changed on auth.users;
create trigger on_auth_user_password_changed
  after update of encrypted_password on auth.users
  for each row execute function private.notify_password_changed();

-- 2. Achievement alert on workout completion milestones (1, 5, 10, 25, 50, 100).
create or replace function private.notify_workout_milestone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_enabled boolean;
begin
  if new.status <> 'completed' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'completed' then
    return new;
  end if;

  select notify_workouts into v_enabled from public.profiles where id = new.user_id;
  if not coalesce(v_enabled, true) then
    return new;
  end if;

  select count(*) into v_count
  from public.fit_sessions
  where user_id = new.user_id and status = 'completed';

  if v_count in (1, 5, 10, 25, 50, 100) then
    perform private.notify_user(
      new.user_id,
      'achievement',
      case when v_count = 1 then 'First workout done!' else v_count || ' workouts completed!' end,
      'Nice consistency — keep the momentum going.',
      '/fitness/progress'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_fit_session_completed on public.fit_sessions;
create trigger on_fit_session_completed
  after insert or update of status on public.fit_sessions
  for each row execute function private.notify_workout_milestone();

-- 3. Achievement alert when a fitness goal is marked completed.
create or replace function private.notify_goal_completed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_enabled boolean;
begin
  if new.status <> 'completed' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'completed' then
    return new;
  end if;

  select notify_workouts into v_enabled from public.profiles where id = new.user_id;
  if not coalesce(v_enabled, true) then
    return new;
  end if;

  perform private.notify_user(
    new.user_id,
    'achievement',
    'Goal reached: ' || left(new.title, 80),
    'You hit your target. Set your next goal when you’re ready.',
    '/fitness/goals'
  );
  return new;
end;
$$;

drop trigger if exists on_fit_goal_completed on public.fit_goals;
create trigger on_fit_goal_completed
  after insert or update of status on public.fit_goals
  for each row execute function private.notify_goal_completed();

-- 4. Daily reminder runner (call from pg_cron; deduplicates per user per day).
create or replace function private.send_daily_reminders(p_kind text default 'all')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sent integer := 0;
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_n integer;
begin
  -- Nutrition reminder: users who opted in and have no diary entry today.
  if p_kind in ('all', 'nutrition') then
    insert into public.notifications (user_id, kind, title, body, link)
    select p.id, 'reminder', 'Time to log your meals', 'Keep today’s nutrition diary up to date.', '/nutrition'
    from public.profiles p
    where p.notify_nutrition
      and not exists (
        select 1 from public.diary_entries d
        where d.user_id = p.id and d.entry_date = v_today
      )
      and not exists (
        select 1 from public.notifications n
        where n.user_id = p.id
          and n.kind = 'reminder'
          and n.link = '/nutrition'
          and (n.created_at at time zone 'Asia/Karachi')::date = v_today
      );
    get diagnostics v_n = row_count;
    v_sent := v_sent + v_n;
  end if;

  -- Workout reminder: users who opted in and have a workout scheduled today.
  if p_kind in ('all', 'workouts') then
    insert into public.notifications (user_id, kind, title, body, link)
    select p.id, 'reminder', 'Workout scheduled today', 'Check your plan and log your session when done.', '/fitness/schedule'
    from public.profiles p
    where p.notify_workouts
      and exists (
        select 1 from public.fit_schedule s
        where s.user_id = p.id and s.scheduled_date = v_today
      )
      and not exists (
        select 1 from public.notifications n
        where n.user_id = p.id
          and n.kind = 'reminder'
          and n.link = '/fitness/schedule'
          and (n.created_at at time zone 'Asia/Karachi')::date = v_today
      );
    get diagnostics v_n = row_count;
    v_sent := v_sent + v_n;
  end if;

  return v_sent;
end;
$$;
revoke all on function private.send_daily_reminders(text) from public;