-- =====================================================================================
-- CalNet · 0001 · Auth, profiles and preferences
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to re-run: every statement is idempotent.
-- =====================================================================================

-- -------------------------------------------------------------------------------------
-- Shared helper: keep updated_at current on every UPDATE.
-- -------------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -------------------------------------------------------------------------------------
-- profiles: one row per user, created automatically at sign-up.
-- Health fields stay null until the user finishes profile setup.
-- -------------------------------------------------------------------------------------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  full_name           text not null default '' check (char_length(full_name) <= 80),
  date_of_birth       date check (date_of_birth <= current_date),
  sex                 text check (sex in ('female', 'male')),
  height_cm           numeric(5, 1) check (height_cm between 100 and 250),
  weight_kg           numeric(5, 1) check (weight_kg between 30 and 300),
  activity_level      text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'veryActive')),
  goal                text check (goal in ('lose', 'maintain', 'gain')),
  calorie_target      integer check (calorie_target between 800 and 6000),
  protein_target_g    integer check (protein_target_g between 0 and 500),
  carbs_target_g      integer check (carbs_target_g between 0 and 1000),
  fat_target_g        integer check (fat_target_g between 0 and 500),
  country             text check (char_length(country) <= 60),
  city                text check (char_length(city) <= 60),
  phone               text check (char_length(phone) <= 20),
  avatar_url          text,
  setup_completed_at  timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

comment on table public.profiles is 'Personal profile and daily nutrition targets. One row per auth user.';

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "Profiles: owner can read" on public.profiles;
create policy "Profiles: owner can read" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Profiles: owner can insert" on public.profiles;
create policy "Profiles: owner can insert" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Profiles: owner can update" on public.profiles;
create policy "Profiles: owner can update" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- -------------------------------------------------------------------------------------
-- user_preferences: units, appearance and notification choices (FR-UA-02).
-- Defaults follow the FRs; appearance starts on light.
-- -------------------------------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id                    uuid primary key references auth.users (id) on delete cascade,
  measurement_units          text not null default 'metric' check (measurement_units in ('metric', 'imperial')),
  appearance                 text not null default 'light' check (appearance in ('light', 'dark', 'system')),
  notify_nutrition           boolean not null default true,
  notify_workouts            boolean not null default true,
  notify_consultations       boolean not null default true,
  notify_expert_messages     boolean not null default true,
  notify_announcements       boolean not null default false,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

drop policy if exists "Preferences: owner can read" on public.user_preferences;
create policy "Preferences: owner can read" on public.user_preferences
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Preferences: owner can insert" on public.user_preferences;
create policy "Preferences: owner can insert" on public.user_preferences
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Preferences: owner can update" on public.user_preferences;
create policy "Preferences: owner can update" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- -------------------------------------------------------------------------------------
-- Create the profile and preference rows the moment an account is created.
-- The full name comes from sign-up metadata (options.data.full_name).
-- -------------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 80))
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill rows for any accounts that existed before this script ran.
insert into public.profiles (id, full_name)
select u.id, left(coalesce(trim(u.raw_user_meta_data ->> 'full_name'), ''), 80)
from auth.users u
on conflict (id) do nothing;

insert into public.user_preferences (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

-- -------------------------------------------------------------------------------------
-- Login lockout (FR-07): 5 consecutive failed sign-ins lock the account for 15 minutes.
-- Attempts live in a private schema the API cannot read; the app talks to it only
-- through the three functions below.
-- -------------------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.login_attempts (
  email           text primary key,
  failed_count    integer not null default 0,
  locked_until    timestamptz,
  last_failed_at  timestamptz
);

-- Returns when the lock ends, or null if the email can sign in now.
create or replace function public.login_lock_status(p_email text)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select a.locked_until
  from private.login_attempts a
  where a.email = lower(trim(p_email))
    and a.locked_until > now();
$$;

-- Records one failed sign-in. Returns when the lock ends if this failure triggered (or
-- falls inside) a lock, otherwise null.
create or replace function public.record_failed_login(p_email text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_row private.login_attempts;
begin
  if v_email is null or v_email = '' or char_length(v_email) > 254 or position('@' in v_email) = 0 then
    return null;
  end if;

  insert into private.login_attempts as a (email, failed_count, last_failed_at)
  values (v_email, 1, now())
  on conflict (email) do update set
    -- An expired lock starts a fresh count.
    failed_count   = case when a.locked_until is not null and a.locked_until <= now() then 1 else a.failed_count + 1 end,
    locked_until   = case when a.locked_until is not null and a.locked_until <= now() then null else a.locked_until end,
    last_failed_at = now()
  returning * into v_row;

  if v_row.locked_until is null and v_row.failed_count >= 5 then
    update private.login_attempts
    set locked_until = now() + interval '15 minutes'
    where email = v_email
    returning * into v_row;
  end if;

  return case when v_row.locked_until > now() then v_row.locked_until else null end;
end;
$$;

-- Clears the counter after a successful sign-in (signed-in user only, own email only).
create or replace function public.clear_failed_logins()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.login_attempts
  where email = lower(auth.jwt() ->> 'email');
$$;

revoke all on function public.login_lock_status(text) from public;
revoke all on function public.record_failed_login(text) from public;
revoke all on function public.clear_failed_logins() from public;
grant execute on function public.login_lock_status(text) to anon, authenticated;
grant execute on function public.record_failed_login(text) to anon, authenticated;
grant execute on function public.clear_failed_logins() to authenticated;
