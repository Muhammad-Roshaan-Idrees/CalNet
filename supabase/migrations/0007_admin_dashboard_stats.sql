-- =====================================================================================
-- CalNet · 0007 · Richer admin dashboard numbers
-- Run in Supabase → SQL Editor after 0005 (and 0006). Safe to re-run.
--
-- Replaces admin_dashboard_stats() with a version that also returns activity, profile
-- and catalogue health numbers. Every key from 0005 is still returned, so the admin
-- console keeps working whether or not this has been run.
-- =====================================================================================

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    -- Accounts
    'users_total',           (select count(*) from auth.users),
    'users_verified',        (select count(*) from auth.users where email_confirmed_at is not null),
    'users_unverified',      (select count(*) from auth.users where email_confirmed_at is null),
    'users_setup_completed', (select count(*) from public.profiles where setup_completed_at is not null),
    'users_suspended',       (select count(*) from public.user_suspensions),
    'users_today',           (select count(*) from auth.users where created_at >= date_trunc('day', now())),
    'signups_7d',            (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'signups_prev_7d',       (select count(*) from auth.users where created_at >= now() - interval '14 days' and created_at < now() - interval '7 days'),
    'signups_30d',           (select count(*) from auth.users where created_at >= now() - interval '30 days'),
    'signups_prev_30d',      (select count(*) from auth.users where created_at >= now() - interval '60 days' and created_at < now() - interval '30 days'),

    -- Engagement (last time someone signed in)
    'active_7d',             (select count(*) from auth.users where last_sign_in_at >= now() - interval '7 days'),
    'active_30d',            (select count(*) from auth.users where last_sign_in_at >= now() - interval '30 days'),

    'daily_signups', (
      select coalesce(jsonb_agg(jsonb_build_object('date', d.day::date, 'signups', coalesce(c.n, 0)) order by d.day), '[]'::jsonb)
      from generate_series(current_date - 29, current_date, interval '1 day') as d(day)
      left join (
        select created_at::date as day, count(*) as n
        from auth.users
        where created_at >= current_date - 29
        group by 1
      ) c on c.day = d.day::date
    ),

    -- Profiles (only people who finished setup)
    'goals', (
      select jsonb_build_object(
        'lose',     count(*) filter (where goal = 'lose'),
        'maintain', count(*) filter (where goal = 'maintain'),
        'gain',     count(*) filter (where goal = 'gain'))
      from public.profiles where setup_completed_at is not null
    ),
    'activity_levels', (
      select jsonb_build_object(
        'sedentary',  count(*) filter (where activity_level = 'sedentary'),
        'light',      count(*) filter (where activity_level = 'light'),
        'moderate',   count(*) filter (where activity_level = 'moderate'),
        'active',     count(*) filter (where activity_level = 'active'),
        'veryActive', count(*) filter (where activity_level = 'veryActive'))
      from public.profiles where setup_completed_at is not null
    ),
    'sexes', (
      select jsonb_build_object(
        'female', count(*) filter (where sex = 'female'),
        'male',   count(*) filter (where sex = 'male'))
      from public.profiles where setup_completed_at is not null
    ),
    'avg_calorie_target', (
      select round(avg(calorie_target))::integer
      from public.profiles where setup_completed_at is not null and calorie_target is not null
    ),
    'top_countries', (
      select coalesce(jsonb_agg(jsonb_build_object('country', c.country, 'users', c.n) order by c.n desc, c.country), '[]'::jsonb)
      from (
        select trim(country) as country, count(*) as n
        from public.profiles
        where coalesce(trim(country), '') <> ''
        group by 1
        order by 2 desc, 1
        limit 5
      ) c
    ),

    -- Catalogue
    'foods_total',           (select count(*) from public.catalog_foods),
    'foods_published',       (select count(*) from public.catalog_foods where is_published),
    'exercises_total',       (select count(*) from public.catalog_exercises),
    'exercises_published',   (select count(*) from public.catalog_exercises where is_published),

    -- Website and team
    'releases_total',        (select count(*) from public.app_releases),
    'releases_published',    (select count(*) from public.app_releases where is_published),
    'admins_active',         (select count(*) from public.admin_members where is_active),
    'admins_by_role', (
      select jsonb_build_object(
        'super_admin', count(*) filter (where role = 'super_admin'),
        'editor',      count(*) filter (where role = 'editor'),
        'viewer',      count(*) filter (where role = 'viewer'))
      from public.admin_members where is_active
    ),
    'admin_events_7d',       (select count(*) from public.admin_activity_log where created_at >= now() - interval '7 days' and action <> 'admin.signed_in'),
    'latest_release', (
      select jsonb_build_object('version', r.version, 'released_at', r.released_at, 'is_published', r.is_published, 'has_apk', r.apk_url is not null)
      from public.app_releases r order by r.released_at desc, r.created_at desc limit 1
    ),
    'generated_at', now()
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.admin_dashboard_stats() from public, anon, authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;

notify pgrst, 'reload schema';
