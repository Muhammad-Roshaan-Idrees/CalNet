-- =====================================================================================
-- CalNet · 0013 · Training questionnaire and body measurements
-- Run in Supabase → SQL Editor after 0001–0012. Safe to re-run.
--
-- Backs the Training questionnaire (goal, days a week, session length, equipment, level,
-- limitations) and the Progress screen (log weight, waist / hips / arm).
-- =====================================================================================

-- -------------------------------------------------------------------------------------
-- 1. Training profile: one row per person, the answers to the questionnaire.
--    Answering again overwrites it (insert … on conflict (user_id) do update).
-- -------------------------------------------------------------------------------------
create table if not exists public.fit_profiles (
  user_id          uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  goal             text not null check (goal in ('lose-fat', 'build-muscle', 'get-fitter', 'stay-healthy')),
  level            text not null check (level in ('beginner', 'intermediate', 'advanced')),
  days_per_week    smallint not null check (days_per_week between 1 and 7),
  session_minutes  smallint not null check (session_minutes between 10 and 180),
  equipment        text[] not null default '{}'
                   check (equipment <@ array['none', 'dumbbells', 'barbell', 'machine', 'band']::text[]),
  limitations      text[] not null default '{}'
                   check (limitations <@ array['knees', 'lower-back', 'shoulders', 'wrists']::text[]),
  notes            text check (notes is null or char_length(notes) <= 200),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

drop trigger if exists fit_profiles_set_updated_at on public.fit_profiles;
create trigger fit_profiles_set_updated_at before update on public.fit_profiles
  for each row execute function public.set_updated_at();

alter table public.fit_profiles enable row level security;

drop policy if exists "Owner can read" on public.fit_profiles;
create policy "Owner can read" on public.fit_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Owner can add" on public.fit_profiles;
create policy "Owner can add" on public.fit_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Owner can change" on public.fit_profiles;
create policy "Owner can change" on public.fit_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Owner can remove" on public.fit_profiles;
create policy "Owner can remove" on public.fit_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.fit_profiles from anon;
grant select, insert, update, delete on public.fit_profiles to authenticated;

-- -------------------------------------------------------------------------------------
-- 2. Body measurements (table from 0004): add waist, hips and arm, and a "log" source
--    for weights logged on the Progress screen. A row needs at least one value.
-- -------------------------------------------------------------------------------------
alter table public.body_measurements add column if not exists waist_cm numeric(5, 1) check (waist_cm between 30 and 250);
alter table public.body_measurements add column if not exists hips_cm  numeric(5, 1) check (hips_cm between 30 and 250);
alter table public.body_measurements add column if not exists arm_cm   numeric(5, 1) check (arm_cm between 10 and 100);

do $$
declare
  c record;
begin
  -- Replace 0004's "weight or height" rule and its source list, whatever they were named.
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.body_measurements'::regclass
      and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%weight_kg IS NOT NULL%' or pg_get_constraintdef(oid) ilike '%source%')
  loop
    execute format('alter table public.body_measurements drop constraint %I', c.conname);
  end loop;
end;
$$;

alter table public.body_measurements
  add constraint body_measurements_source_check check (source in ('setup', 'profile', 'log')),
  add constraint body_measurements_has_value_check
    check (weight_kg is not null or height_cm is not null or waist_cm is not null or hips_cm is not null or arm_cm is not null);

-- People can correct or remove their own entries from the Progress screen.
drop policy if exists "Measurements: owner can change" on public.body_measurements;
create policy "Measurements: owner can change" on public.body_measurements
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Measurements: owner can remove" on public.body_measurements;
create policy "Measurements: owner can remove" on public.body_measurements
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.body_measurements from anon;
grant select, insert, update, delete on public.body_measurements to authenticated;

notify pgrst, 'reload schema';
