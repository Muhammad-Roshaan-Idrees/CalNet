-- =====================================================================================
-- CalNet · 0004 · Profile setup, measurement history, avatars, account deletion
-- Run in Supabase → SQL Editor after 0001–0003. Safe to re-run.
--
-- The app writes profiles only through the functions below. They act on the caller's own
-- row (auth.uid()), validate every value, and explain what is wrong in plain words, so
-- older table rules can no longer make a save fail silently.
-- =====================================================================================

-- -------------------------------------------------------------------------------------
-- 1. Extra profile columns: how the targets were produced, so they can be recalculated.
-- -------------------------------------------------------------------------------------
alter table public.profiles add column if not exists gender               text;
alter table public.profiles add column if not exists bmr_kcal             integer;
alter table public.profiles add column if not exists maintenance_kcal     integer;
alter table public.profiles add column if not exists targets_source       text not null default 'recommended';
alter table public.profiles add column if not exists targets_updated_at   timestamptz;
alter table public.profiles add column if not exists formula_version      text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_targets_source_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_targets_source_check check (targets_source in ('recommended', 'custom'));
  end if;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 2. Body measurement history (FR-UA-01.9): every weight/height entry is kept, so updating
--    the profile never rewrites the past. `id` comes from the app, so a change queued
--    offline and sent twice is stored once.
-- -------------------------------------------------------------------------------------
create table if not exists public.body_measurements (
  id           uuid primary key,
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  weight_kg    numeric(5, 1) check (weight_kg between 30 and 300),
  height_cm    numeric(5, 1) check (height_cm between 100 and 250),
  recorded_at  timestamptz not null default now(),
  source       text not null default 'profile' check (source in ('setup', 'profile')),
  created_at   timestamptz not null default now(),
  check (weight_kg is not null or height_cm is not null)
);

create index if not exists body_measurements_user_recorded_idx
  on public.body_measurements (user_id, recorded_at desc);

alter table public.body_measurements enable row level security;

drop policy if exists "Measurements: owner can read" on public.body_measurements;
create policy "Measurements: owner can read" on public.body_measurements
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Measurements: owner can insert" on public.body_measurements;
create policy "Measurements: owner can insert" on public.body_measurements
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- -------------------------------------------------------------------------------------
-- 3. Finish profile setup in one step: details, recommended targets and the first
--    measurement. Re-sending the same call is harmless.
-- -------------------------------------------------------------------------------------
create or replace function public.complete_profile_setup(
  p_date_of_birth     date,
  p_sex               text,
  p_height_cm         numeric,
  p_weight_kg         numeric,
  p_activity_level    text,
  p_goal              text,
  p_bmr_kcal          integer,
  p_maintenance_kcal  integer,
  p_calorie_target    integer,
  p_protein_target_g  integer,
  p_carbs_target_g    integer,
  p_fat_target_g      integer,
  p_measurement_id    uuid,
  p_formula_version   text default 'mifflin-st-jeor-v1'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Sign in to save your profile.' using errcode = '28000';
  end if;
  if p_date_of_birth is null or p_date_of_birth > current_date - interval '13 years' or p_date_of_birth < current_date - interval '100 years' then
    raise exception 'Date of birth must make you between 13 and 100 years old.' using errcode = '22023';
  end if;
  if p_sex not in ('female', 'male') then
    raise exception 'Choose female or male.' using errcode = '22023';
  end if;
  if p_height_cm is null or p_height_cm not between 100 and 250 then
    raise exception 'Height must be between 100 and 250 cm.' using errcode = '22023';
  end if;
  if p_weight_kg is null or p_weight_kg not between 30 and 300 then
    raise exception 'Weight must be between 30 and 300 kg.' using errcode = '22023';
  end if;
  if p_activity_level not in ('sedentary', 'light', 'moderate', 'active', 'veryActive') then
    raise exception 'Choose an activity level.' using errcode = '22023';
  end if;
  if p_goal not in ('lose', 'maintain', 'gain') then
    raise exception 'Choose a goal.' using errcode = '22023';
  end if;
  if p_calorie_target not between 800 and 6000 then
    raise exception 'Calorie target must be between 800 and 6000 kcal.' using errcode = '22023';
  end if;

  insert into public.profiles as p (id, full_name, email)
  select v_user,
         left(coalesce(trim(u.raw_user_meta_data ->> 'full_name'), ''), 80),
         u.email
  from auth.users u
  where u.id = v_user
  on conflict (id) do nothing;

  update public.profiles set
    date_of_birth      = p_date_of_birth,
    sex                = p_sex,
    height_cm          = p_height_cm,
    weight_kg          = p_weight_kg,
    activity_level     = p_activity_level,
    goal               = p_goal,
    bmr_kcal           = p_bmr_kcal,
    maintenance_kcal   = p_maintenance_kcal,
    calorie_target     = p_calorie_target,
    protein_target_g   = p_protein_target_g,
    carbs_target_g     = p_carbs_target_g,
    fat_target_g       = p_fat_target_g,
    targets_source     = 'recommended',
    targets_updated_at = now(),
    formula_version    = p_formula_version,
    setup_completed_at = coalesce(setup_completed_at, now())
  where id = v_user;

  insert into public.body_measurements (id, user_id, weight_kg, height_cm, source)
  values (p_measurement_id, v_user, p_weight_kg, p_height_cm, 'setup')
  on conflict (id) do nothing;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 4. Update the caller's profile. Only the listed keys are accepted; anything else is
--    ignored. A new weight or height is also added to the measurement history.
-- -------------------------------------------------------------------------------------
create or replace function public.update_my_profile(p_changes jsonb, p_measurement_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Sign in to save your profile.' using errcode = '28000';
  end if;
  if p_changes ? 'full_name' and char_length(trim(p_changes ->> 'full_name')) < 2 then
    raise exception 'Enter your full name.' using errcode = '22023';
  end if;
  if p_changes ? 'country' and coalesce(trim(p_changes ->> 'country'), '') = '' then
    raise exception 'Choose your country.' using errcode = '22023';
  end if;

  update public.profiles set
    full_name          = case when p_changes ? 'full_name' then left(trim(p_changes ->> 'full_name'), 80) else full_name end,
    date_of_birth      = case when p_changes ? 'date_of_birth' then (p_changes ->> 'date_of_birth')::date else date_of_birth end,
    gender             = case when p_changes ? 'gender' then nullif(p_changes ->> 'gender', '') else gender end,
    phone              = case when p_changes ? 'phone' then nullif(trim(p_changes ->> 'phone'), '') else phone end,
    country            = case when p_changes ? 'country' then trim(p_changes ->> 'country') else country end,
    city               = case when p_changes ? 'city' then nullif(trim(p_changes ->> 'city'), '') else city end,
    avatar_url         = case when p_changes ? 'avatar_url' then nullif(p_changes ->> 'avatar_url', '') else avatar_url end,
    sex                = case when p_changes ? 'sex' then p_changes ->> 'sex' else sex end,
    height_cm          = case when p_changes ? 'height_cm' then (p_changes ->> 'height_cm')::numeric else height_cm end,
    weight_kg          = case when p_changes ? 'weight_kg' then (p_changes ->> 'weight_kg')::numeric else weight_kg end,
    activity_level     = case when p_changes ? 'activity_level' then p_changes ->> 'activity_level' else activity_level end,
    goal               = case when p_changes ? 'goal' then p_changes ->> 'goal' else goal end,
    bmr_kcal           = case when p_changes ? 'bmr_kcal' then (p_changes ->> 'bmr_kcal')::integer else bmr_kcal end,
    maintenance_kcal   = case when p_changes ? 'maintenance_kcal' then (p_changes ->> 'maintenance_kcal')::integer else maintenance_kcal end,
    calorie_target     = case when p_changes ? 'calorie_target' then (p_changes ->> 'calorie_target')::integer else calorie_target end,
    protein_target_g   = case when p_changes ? 'protein_target_g' then (p_changes ->> 'protein_target_g')::integer else protein_target_g end,
    carbs_target_g     = case when p_changes ? 'carbs_target_g' then (p_changes ->> 'carbs_target_g')::integer else carbs_target_g end,
    fat_target_g       = case when p_changes ? 'fat_target_g' then (p_changes ->> 'fat_target_g')::integer else fat_target_g end,
    targets_source     = case when p_changes ? 'targets_source' then p_changes ->> 'targets_source' else targets_source end,
    targets_updated_at = case when p_changes ? 'calorie_target' then now() else targets_updated_at end
  where id = v_user;

  if p_measurement_id is not null and (p_changes ? 'weight_kg' or p_changes ? 'height_cm') then
    insert into public.body_measurements (id, user_id, weight_kg, height_cm, source)
    values (
      p_measurement_id,
      v_user,
      (p_changes ->> 'weight_kg')::numeric,
      (p_changes ->> 'height_cm')::numeric,
      'profile'
    )
    on conflict (id) do nothing;
  end if;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 5. Preferences (units, appearance, notifications) for the caller.
-- -------------------------------------------------------------------------------------
create or replace function public.update_my_preferences(p_changes jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Sign in to save your settings.' using errcode = '28000';
  end if;

  insert into public.user_preferences (user_id) values (v_user) on conflict (user_id) do nothing;

  update public.user_preferences set
    measurement_units      = coalesce(p_changes ->> 'measurement_units', measurement_units),
    appearance             = coalesce(p_changes ->> 'appearance', appearance),
    notify_nutrition       = coalesce((p_changes ->> 'notify_nutrition')::boolean, notify_nutrition),
    notify_workouts        = coalesce((p_changes ->> 'notify_workouts')::boolean, notify_workouts),
    notify_consultations   = coalesce((p_changes ->> 'notify_consultations')::boolean, notify_consultations),
    notify_expert_messages = coalesce((p_changes ->> 'notify_expert_messages')::boolean, notify_expert_messages),
    notify_announcements   = coalesce((p_changes ->> 'notify_announcements')::boolean, notify_announcements)
  where user_id = v_user;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 6. Account deletion (FR-UA-03). The app confirms the password and removes the profile
--    photo (through the Storage API) first; this removes the auth user, and ON DELETE
--    CASCADE removes the profile, preferences and measurement history.
--    Signs the user out everywhere because their sessions are deleted with them.
-- -------------------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Sign in to delete your account.' using errcode = '28000';
  end if;
  delete from auth.users where id = v_user;
end;
$$;

revoke all on function public.complete_profile_setup(date, text, numeric, numeric, text, text, integer, integer, integer, integer, integer, integer, uuid, text) from public;
revoke all on function public.update_my_profile(jsonb, uuid) from public;
revoke all on function public.update_my_preferences(jsonb) from public;
revoke all on function public.delete_my_account() from public;
grant execute on function public.complete_profile_setup(date, text, numeric, numeric, text, text, integer, integer, integer, integer, integer, integer, uuid, text) to authenticated;
grant execute on function public.update_my_profile(jsonb, uuid) to authenticated;
grant execute on function public.update_my_preferences(jsonb) to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- -------------------------------------------------------------------------------------
-- 7. Profile photos (FR-UA-01.3): public bucket, JPG/PNG up to 5 MB, each user writes
--    only inside their own folder "<user id>/…".
-- -------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Listing (to replace or clean up old photos) needs read access to your own folder.
drop policy if exists "Avatars: owner can list" on storage.objects;
create policy "Avatars: owner can list" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Avatars: owner can upload" on storage.objects;
create policy "Avatars: owner can upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Avatars: owner can replace" on storage.objects;
create policy "Avatars: owner can replace" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Avatars: owner can delete" on storage.objects;
create policy "Avatars: owner can delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

notify pgrst, 'reload schema';
