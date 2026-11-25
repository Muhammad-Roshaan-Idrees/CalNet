-- =====================================================================================
-- CalNet · 0003 · Align an older `profiles` table with the app, and fix sign-up
--
-- Why: this project already had a `profiles` table (id, full_name, email, avatar_url,
-- date_of_birth, gender, role, country, city, …) before 0001 ran, so 0001's
-- "create table if not exists" skipped it. The sign-up trigger then failed on it, and
-- Supabase answered "Database error saving new user".
--
-- This keeps every existing column and row, adds the missing ones, and makes the trigger
-- fill all required columns. Safe on a fresh project too, and safe to re-run.
-- Run in Supabase → SQL Editor after 0001 and 0002.
-- =====================================================================================

-- 1. Add the columns the app needs (existing columns such as gender and role are kept).
alter table public.profiles add column if not exists full_name          text not null default '';
alter table public.profiles add column if not exists email              text;
alter table public.profiles add column if not exists date_of_birth      date;
alter table public.profiles add column if not exists sex                text;
alter table public.profiles add column if not exists height_cm          numeric(5, 1);
alter table public.profiles add column if not exists weight_kg          numeric(5, 1);
alter table public.profiles add column if not exists activity_level     text;
alter table public.profiles add column if not exists goal               text;
alter table public.profiles add column if not exists calorie_target     integer;
alter table public.profiles add column if not exists protein_target_g   integer;
alter table public.profiles add column if not exists carbs_target_g     integer;
alter table public.profiles add column if not exists fat_target_g       integer;
alter table public.profiles add column if not exists country            text;
alter table public.profiles add column if not exists city               text;
alter table public.profiles add column if not exists phone              text;
alter table public.profiles add column if not exists avatar_url         text;
alter table public.profiles add column if not exists setup_completed_at timestamptz;
alter table public.profiles add column if not exists created_at         timestamptz not null default now();
alter table public.profiles add column if not exists updated_at         timestamptz not null default now();

-- 2. Value checks for the new columns (added only if missing).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_sex_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_sex_check check (sex in ('female', 'male'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_height_cm_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_height_cm_check check (height_cm between 100 and 250);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_weight_kg_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_weight_kg_check check (weight_kg between 30 and 300);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_activity_level_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_activity_level_check
      check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'veryActive'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_goal_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_goal_check check (goal in ('lose', 'maintain', 'gain'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_calorie_target_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_calorie_target_check check (calorie_target between 800 and 6000);
  end if;
end;
$$;

-- 3. Older columns that are NOT NULL without a default would make every sign-up fail,
--    because the trigger cannot know their values. Relax only those (data is untouched).
do $$
declare
  col record;
begin
  for col in
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and is_nullable = 'NO'
      and column_default is null
      and column_name not in ('id', 'full_name')
  loop
    execute format('alter table public.profiles alter column %I drop not null', col.column_name);
    raise notice 'profiles.% no longer required at sign-up', col.column_name;
  end loop;
end;
$$;

-- 4. Sign-up trigger: fill id, name and email; ignore anything already there.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 80), new.email)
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

-- 5. Row security on the existing table (same rules as 0001).
alter table public.profiles enable row level security;

drop policy if exists "Profiles: owner can read" on public.profiles;
create policy "Profiles: owner can read" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Profiles: owner can insert" on public.profiles;
create policy "Profiles: owner can insert" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Profiles: owner can update" on public.profiles;
create policy "Profiles: owner can update" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 6. Make the API see the new columns immediately.
notify pgrst, 'reload schema';

-- 7. Check: any OTHER trigger on auth.users can also break sign-up. This lists them all;
--    only "on_auth_user_created" should be CalNet's. Paste the result to us if sign-up still fails.
select tgname as trigger_name, p.proname as function_name
from pg_trigger t
join pg_proc p on p.oid = t.tgfoid
where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal;
