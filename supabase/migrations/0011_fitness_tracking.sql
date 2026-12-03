-- =====================================================================================
-- CalNet · 0011 · Fitness tracking: workout plans, schedule, workouts and sets,
-- activities, fitness goals
-- Run in Supabase → SQL Editor after 0001–0010. Safe to re-run.
--
-- Backs the Fitness tab, Plan builder, Schedule, live workout, Workout history, Activities
-- and Fitness goals screens. Names start with fit_ so they never clash with the project's
-- older workout_plans / workout_sessions tables, which are left untouched.
-- Exercises are referred to by their catalogue slug (e.g. "push-up") with the name copied,
-- so history stays readable even if an exercise is later renamed or removed.
-- =====================================================================================

-- -------------------------------------------------------------------------------------
-- 1. Workout plans (FR 51–54)
-- -------------------------------------------------------------------------------------
create table if not exists public.fit_plans (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 2 and 60),
  -- Days it repeats on, Monday = 0 … Sunday = 6.
  weekdays    smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists fit_plans_user_idx on public.fit_plans (user_id);

create table if not exists public.fit_plan_exercises (
  id             uuid primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id        uuid not null references public.fit_plans (id) on delete cascade,
  position       smallint not null check (position between 0 and 49),
  exercise_slug  text not null check (char_length(exercise_slug) between 1 and 80),
  exercise_name  text not null check (char_length(exercise_name) between 1 and 80),
  sets           smallint not null check (sets between 1 and 10),
  -- Reps for a reps exercise, seconds for a timed one.
  target         smallint not null check (target between 1 and 3600),
  rest_seconds   smallint not null default 60 check (rest_seconds between 0 and 600),
  unique (plan_id, position) deferrable initially deferred
);

create index if not exists fit_plan_exercises_plan_idx on public.fit_plan_exercises (plan_id, position);

-- -------------------------------------------------------------------------------------
-- 2. Schedule (FR 55–57). Overlaps are allowed but shown as a warning, see
--    fit_schedule_overlaps() below.
-- -------------------------------------------------------------------------------------
create table if not exists public.fit_schedule (
  id              uuid primary key,
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id         uuid not null references public.fit_plans (id) on delete cascade,
  scheduled_date  date not null,
  start_minutes   smallint not null check (start_minutes between 0 and 1439),
  -- Expected length, so overlaps can be found without recalculating the plan.
  duration_minutes smallint not null default 30 check (duration_minutes between 5 and 600),
  created_at      timestamptz not null default now()
);

create index if not exists fit_schedule_user_date_idx on public.fit_schedule (user_id, scheduled_date);

-- -------------------------------------------------------------------------------------
-- 3. Workouts done and their sets (FR 58–64)
--    Only "completed" workouts count in progress statistics (FR-85).
-- -------------------------------------------------------------------------------------
create table if not exists public.fit_sessions (
  id                uuid primary key,
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_id           uuid references public.fit_plans (id) on delete set null,
  schedule_id       uuid references public.fit_schedule (id) on delete set null,
  plan_name         text not null check (char_length(plan_name) between 1 and 60),
  session_date      date not null,
  started_at        timestamptz not null,
  ended_at          timestamptz,
  duration_seconds  integer not null default 0 check (duration_seconds between 0 and 86400),
  calories          integer not null default 0 check (calories between 0 and 20000),
  status            text not null default 'completed' check (status in ('completed', 'incomplete', 'cancelled')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (ended_at is null or ended_at >= started_at)
);

create index if not exists fit_sessions_user_date_idx on public.fit_sessions (user_id, session_date desc);

create table if not exists public.fit_session_sets (
  id                uuid primary key,
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id        uuid not null references public.fit_sessions (id) on delete cascade,
  exercise_slug     text not null check (char_length(exercise_slug) between 1 and 80),
  exercise_name     text not null check (char_length(exercise_name) between 1 and 80),
  set_number        smallint not null check (set_number between 1 and 50),
  reps              smallint check (reps between 0 and 1000),
  weight_kg         numeric(5, 1) check (weight_kg between 0 and 500),
  duration_seconds  integer check (duration_seconds between 0 and 86400),
  is_done           boolean not null default true
);

create index if not exists fit_session_sets_session_idx on public.fit_session_sets (session_id);
create index if not exists fit_session_sets_exercise_idx on public.fit_session_sets (user_id, exercise_slug);

-- -------------------------------------------------------------------------------------
-- 4. Activities: walks, runs, rides, swims and anything else (FR 65–71)
-- -------------------------------------------------------------------------------------
create table if not exists public.fit_activities (
  id             uuid primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind           text not null check (kind in ('walk', 'run', 'cycling', 'swim', 'other')),
  name           text check (char_length(name) <= 60),
  activity_date  date not null,
  minutes        smallint not null check (minutes between 1 and 1440),
  distance_km    numeric(6, 2) check (distance_km between 0 and 1000),
  calories       integer not null default 0 check (calories between 0 and 20000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (kind <> 'other' or name is not null)
);

create index if not exists fit_activities_user_date_idx on public.fit_activities (user_id, activity_date desc);

-- -------------------------------------------------------------------------------------
-- 5. Fitness goals (FR 72–77): several at once, each with a target and optional date.
-- -------------------------------------------------------------------------------------
create table if not exists public.fit_goals (
  id             uuid primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind           text not null check (kind in ('weight', 'workouts', 'distance', 'lift')),
  title          text not null check (char_length(trim(title)) between 2 and 80),
  exercise_slug  text,   -- for "lift" goals
  start_value    numeric(8, 2) not null default 0,
  current_value  numeric(8, 2) not null default 0,
  target_value   numeric(8, 2) not null check (target_value > 0),
  target_date    date,
  status         text not null default 'active' check (status in ('active', 'paused', 'completed', 'cancelled')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists fit_goals_user_idx on public.fit_goals (user_id, status);

-- -------------------------------------------------------------------------------------
-- 6. updated_at, row level security, privileges
-- -------------------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['fit_plans', 'fit_sessions', 'fit_activities', 'fit_goals'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_set_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
  end loop;

  foreach t in array array['fit_plans', 'fit_plan_exercises', 'fit_schedule', 'fit_sessions', 'fit_session_sets', 'fit_activities', 'fit_goals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', 'Owner can read', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)', 'Owner can read', t);
    execute format('drop policy if exists %I on public.%I', 'Owner can add', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', 'Owner can add', t);
    execute format('drop policy if exists %I on public.%I', 'Owner can change', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', 'Owner can change', t);
    execute format('drop policy if exists %I on public.%I', 'Owner can remove', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', 'Owner can remove', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-- A child row must point at a parent that belongs to the same person.
create or replace function private.check_fitness_parent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  if tg_table_name = 'fit_session_sets' then
    select user_id into v_owner from public.fit_sessions where id = new.session_id;
  else
    select user_id into v_owner from public.fit_plans where id = new.plan_id;
  end if;
  if v_owner is distinct from new.user_id then
    raise exception 'That plan or workout doesn''t belong to you.' using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['fit_plan_exercises', 'fit_schedule', 'fit_session_sets'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_check_parent', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function private.check_fitness_parent()', t || '_check_parent', t);
  end loop;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 7. Helpers the app calls
-- -------------------------------------------------------------------------------------

-- Saves a plan and its exercise list in one step (the list is replaced as a whole).
-- p_exercises: [{"id": uuid, "exercise_slug": "push-up", "exercise_name": "Push-up",
--                "sets": 3, "target": 10, "rest_seconds": 60}, …] in order.
create or replace function public.save_fit_plan(p_plan_id uuid, p_name text, p_weekdays smallint[], p_exercises jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;
  if jsonb_typeof(p_exercises) <> 'array' or jsonb_array_length(p_exercises) = 0 then
    raise exception 'Add at least one exercise.' using errcode = '22023';
  end if;
  if exists (select 1 from public.fit_plans where id = p_plan_id and user_id <> v_user) then
    raise exception 'That plan doesn''t belong to you.' using errcode = '42501';
  end if;

  insert into public.fit_plans (id, user_id, name, weekdays)
  values (p_plan_id, v_user, trim(p_name), coalesce(p_weekdays, '{}'))
  on conflict (id) do update set name = excluded.name, weekdays = excluded.weekdays;

  delete from public.fit_plan_exercises where plan_id = p_plan_id;
  insert into public.fit_plan_exercises (id, user_id, plan_id, position, exercise_slug, exercise_name, sets, target, rest_seconds)
  select coalesce((e.value ->> 'id')::uuid, gen_random_uuid()), v_user, p_plan_id, (e.ordinality - 1)::smallint,
         e.value ->> 'exercise_slug', e.value ->> 'exercise_name',
         (e.value ->> 'sets')::smallint, (e.value ->> 'target')::smallint, coalesce((e.value ->> 'rest_seconds')::smallint, 60)
  from jsonb_array_elements(p_exercises) with ordinality as e(value, ordinality);
end;
$$;

-- Workouts already on a day that would overlap a new one (FR-57). Empty means no clash.
create or replace function public.fit_schedule_overlaps(p_date date, p_start_minutes integer, p_duration_minutes integer, p_ignore_id uuid default null)
returns table (schedule_id uuid, plan_name text, start_minutes smallint)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.id, p.name, s.start_minutes
  from public.fit_schedule s
  join public.fit_plans p on p.id = s.plan_id
  where s.user_id = auth.uid()
    and s.scheduled_date = p_date
    and s.id is distinct from p_ignore_id
    and p_start_minutes < s.start_minutes + s.duration_minutes
    and s.start_minutes < p_start_minutes + p_duration_minutes
  order by s.start_minutes;
$$;

-- Best set of each exercise (personal records), from completed workouts only.
create or replace view public.fit_personal_records
with (security_invoker = true)
as
select distinct on (st.user_id, st.exercise_slug)
  st.user_id,
  st.exercise_slug,
  st.exercise_name,
  st.weight_kg,
  st.reps,
  st.duration_seconds,
  se.session_date
from public.fit_session_sets st
join public.fit_sessions se on se.id = st.session_id
where st.is_done and se.status = 'completed'
order by st.user_id, st.exercise_slug, st.weight_kg desc nulls last, st.reps desc nulls last, st.duration_seconds desc nulls last, se.session_date desc;

revoke all on public.fit_personal_records from anon;
grant select on public.fit_personal_records to authenticated;

revoke all on function public.save_fit_plan(uuid, text, smallint[], jsonb) from public, anon, authenticated;
revoke all on function public.fit_schedule_overlaps(date, integer, integer, uuid) from public, anon, authenticated;
grant execute on function public.save_fit_plan(uuid, text, smallint[], jsonb) to authenticated;
grant execute on function public.fit_schedule_overlaps(date, integer, integer, uuid) to authenticated;

notify pgrst, 'reload schema';
