-- =====================================================================================
-- CalNet · 0010 · Nutrition tracking: my foods, food diary, meal plans, water, target history
-- Run in Supabase → SQL Editor after 0001–0009. Safe to re-run.
--
-- Backs the Nutrition tab, My foods, Food details, Meal plan and Goals & history screens.
-- Every row belongs to one user and only that user can see or change it (row level
-- security). Row ids are made by the app (uuid), so a change queued offline and sent twice
-- is stored once. Deleting the account deletes all of it (on delete cascade).
-- =====================================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- -------------------------------------------------------------------------------------
-- 1. My foods (FR 7–12). Servings are a list, nutrition per serving.
--    servings: [{"label": "1 bowl", "grams": 220, "calories": 260,
--                "protein_g": 14, "carbs_g": 30, "fat_g": 9}, …]
--    grams and the three macros may be null: "not available", never zero (FR-06).
-- -------------------------------------------------------------------------------------
create or replace function private.valid_user_servings(p_servings jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_servings) = 'array'
     and jsonb_array_length(p_servings) between 1 and 10
     and not exists (
       select 1 from jsonb_array_elements(p_servings) s
       where jsonb_typeof(s) <> 'object'
          or jsonb_typeof(s -> 'label') <> 'string'
          or char_length(trim(s ->> 'label')) not between 1 and 40
          or jsonb_typeof(s -> 'calories') <> 'number'
          or (s ->> 'calories')::numeric not between 0 and 10000
          or coalesce(jsonb_typeof(s -> 'grams'), 'null') not in ('number', 'null')
          or coalesce(jsonb_typeof(s -> 'protein_g'), 'null') not in ('number', 'null')
          or coalesce(jsonb_typeof(s -> 'carbs_g'), 'null') not in ('number', 'null')
          or coalesce(jsonb_typeof(s -> 'fat_g'), 'null') not in ('number', 'null')
          or coalesce((s ->> 'grams')::numeric, 1) <= 0
          or least(coalesce((s ->> 'protein_g')::numeric, 0), coalesce((s ->> 'carbs_g')::numeric, 0), coalesce((s ->> 'fat_g')::numeric, 0)) < 0
     );
$$;

create table if not exists public.user_foods (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 2 and 80),
  category    text not null check (category in ('breads', 'rice', 'curries', 'lentils', 'grills', 'breakfast', 'snacks', 'fruits', 'dairy', 'drinks', 'desserts')),
  servings    jsonb not null check (private.valid_user_servings(servings)),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists user_foods_user_idx on public.user_foods (user_id, name);

-- -------------------------------------------------------------------------------------
-- 2. Food diary (FR 13–25). Name, serving and nutrition are copied when logged, so the
--    diary stays right even if the food is later edited or deleted.
-- -------------------------------------------------------------------------------------
create table if not exists public.diary_entries (
  id               uuid primary key,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date       date not null,
  meal             text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snacks')),
  source           text not null default 'catalogue' check (source in ('catalogue', 'personal', 'scan', 'plan')),
  catalog_food_id  uuid references public.catalog_foods (id) on delete set null,
  user_food_id     uuid references public.user_foods (id) on delete set null,
  food_name        text not null check (char_length(food_name) between 1 and 120),
  serving_label    text not null check (char_length(serving_label) between 1 and 60),
  quantity         numeric(6, 2) not null check (quantity > 0 and quantity <= 100),
  calories         numeric(7, 1) not null check (calories between 0 and 20000),
  protein_g        numeric(6, 1) check (protein_g between 0 and 2000),
  carbs_g          numeric(6, 1) check (carbs_g between 0 and 2000),
  fat_g            numeric(6, 1) check (fat_g between 0 and 2000),
  logged_at        timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists diary_entries_user_date_idx on public.diary_entries (user_id, entry_date);

-- -------------------------------------------------------------------------------------
-- 3. Meal plans (FR 31–38). A day's plan is moved to the diary once only.
-- -------------------------------------------------------------------------------------
create table if not exists public.meal_plan_days (
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_date           date not null,
  added_to_diary_at   timestamptz,
  created_at          timestamptz not null default now(),
  primary key (user_id, plan_date)
);

create table if not exists public.meal_plan_items (
  id               uuid primary key,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_date        date not null,
  meal             text not null check (meal in ('breakfast', 'lunch', 'dinner', 'snacks')),
  catalog_food_id  uuid references public.catalog_foods (id) on delete set null,
  user_food_id     uuid references public.user_foods (id) on delete set null,
  food_name        text not null check (char_length(food_name) between 1 and 120),
  serving_label    text not null check (char_length(serving_label) between 1 and 60),
  quantity         numeric(6, 2) not null check (quantity > 0 and quantity <= 100),
  calories         numeric(7, 1) not null check (calories between 0 and 20000),
  protein_g        numeric(6, 1) check (protein_g between 0 and 2000),
  carbs_g          numeric(6, 1) check (carbs_g between 0 and 2000),
  fat_g            numeric(6, 1) check (fat_g between 0 and 2000),
  created_at       timestamptz not null default now()
);

create index if not exists meal_plan_items_user_date_idx on public.meal_plan_items (user_id, plan_date);

-- -------------------------------------------------------------------------------------
-- 4. Water (glasses per day)
-- -------------------------------------------------------------------------------------
create table if not exists public.water_logs (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date    date not null,
  glasses     smallint not null default 0 check (glasses between 0 and 30),
  updated_at  timestamptz not null default now(),
  primary key (user_id, log_date)
);

-- -------------------------------------------------------------------------------------
-- 5. Target history (FR-29): a row every time the daily targets change.
-- -------------------------------------------------------------------------------------
create table if not exists public.nutrition_target_history (
  id                bigint generated always as identity primary key,
  user_id           uuid not null references auth.users (id) on delete cascade,
  calories          integer not null,
  protein_g         integer,
  carbs_g           integer,
  fat_g             integer,
  source            text not null default 'recommended' check (source in ('recommended', 'custom')),
  goal              text,
  weight_kg         numeric(5, 1),
  changed_at        timestamptz not null default now()
);

create index if not exists nutrition_target_history_user_idx on public.nutrition_target_history (user_id, changed_at desc);

create or replace function private.record_target_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.calorie_target is null then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and new.calorie_target is not distinct from old.calorie_target
     and new.protein_target_g is not distinct from old.protein_target_g
     and new.carbs_target_g is not distinct from old.carbs_target_g
     and new.fat_target_g is not distinct from old.fat_target_g then
    return new;
  end if;
  insert into public.nutrition_target_history (user_id, calories, protein_g, carbs_g, fat_g, source, goal, weight_kg)
  values (new.id, new.calorie_target, new.protein_target_g, new.carbs_target_g, new.fat_target_g,
          coalesce(new.targets_source, 'recommended'), new.goal, new.weight_kg);
  return new;
end;
$$;

drop trigger if exists profiles_record_target_change on public.profiles;
create trigger profiles_record_target_change
  after insert or update on public.profiles
  for each row execute function private.record_target_change();

-- Today's targets become the first history row for existing accounts.
insert into public.nutrition_target_history (user_id, calories, protein_g, carbs_g, fat_g, source, goal, weight_kg, changed_at)
select p.id, p.calorie_target, p.protein_target_g, p.carbs_target_g, p.fat_target_g,
       coalesce(p.targets_source, 'recommended'), p.goal, p.weight_kg, coalesce(p.targets_updated_at, p.setup_completed_at, now())
from public.profiles p
where p.calorie_target is not null
  and not exists (select 1 from public.nutrition_target_history h where h.user_id = p.id);

-- -------------------------------------------------------------------------------------
-- 6. updated_at, row level security, privileges
-- -------------------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['user_foods', 'diary_entries'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_set_updated_at', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
  end loop;

  -- Owner-only access: read, add, change and remove your own rows.
  foreach t in array array['user_foods', 'diary_entries', 'meal_plan_days', 'meal_plan_items', 'water_logs'] loop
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

-- History is written by the trigger only; people read their own.
alter table public.nutrition_target_history enable row level security;
drop policy if exists "Owner can read" on public.nutrition_target_history;
create policy "Owner can read" on public.nutrition_target_history
  for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.nutrition_target_history from anon, authenticated;
grant select on public.nutrition_target_history to authenticated;

-- -------------------------------------------------------------------------------------
-- 7. Meal plan actions, in one step each so they can't half-happen
-- -------------------------------------------------------------------------------------

-- Copies a day's plan to another date as its own editable plan (FR-36). Replaces any plan
-- already on the target date. Returns how many items were copied.
create or replace function public.copy_meal_plan(p_from date, p_to date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_count integer;
begin
  if v_user is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;
  if p_from = p_to then
    raise exception 'Choose a different day to copy to.' using errcode = '22023';
  end if;
  if exists (select 1 from public.meal_plan_days d where d.user_id = v_user and d.plan_date = p_to and d.added_to_diary_at is not null) then
    raise exception 'That day''s plan is already in your diary.' using errcode = '22023';
  end if;

  delete from public.meal_plan_items where user_id = v_user and plan_date = p_to;
  insert into public.meal_plan_days (user_id, plan_date) values (v_user, p_to) on conflict do nothing;
  insert into public.meal_plan_items (id, user_id, plan_date, meal, catalog_food_id, user_food_id, food_name, serving_label, quantity, calories, protein_g, carbs_g, fat_g)
  select gen_random_uuid(), v_user, p_to, meal, catalog_food_id, user_food_id, food_name, serving_label, quantity, calories, protein_g, carbs_g, fat_g
  from public.meal_plan_items where user_id = v_user and plan_date = p_from;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Moves a day's plan into the diary as eaten (FR-37), once only (FR-38).
create or replace function public.add_meal_plan_to_diary(p_date date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_count integer;
begin
  if v_user is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;

  insert into public.meal_plan_days (user_id, plan_date) values (v_user, p_date) on conflict do nothing;
  -- Lock the day so two taps at once can't both add it.
  perform 1 from public.meal_plan_days where user_id = v_user and plan_date = p_date for update;
  if exists (select 1 from public.meal_plan_days where user_id = v_user and plan_date = p_date and added_to_diary_at is not null) then
    raise exception 'This plan is already in your diary.' using errcode = '22023';
  end if;

  insert into public.diary_entries (id, user_id, entry_date, meal, source, catalog_food_id, user_food_id, food_name, serving_label, quantity, calories, protein_g, carbs_g, fat_g)
  select gen_random_uuid(), v_user, p_date, meal, 'plan', catalog_food_id, user_food_id, food_name, serving_label, quantity, calories, protein_g, carbs_g, fat_g
  from public.meal_plan_items where user_id = v_user and plan_date = p_date;
  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'There''s nothing planned for this day.' using errcode = '22023';
  end if;

  update public.meal_plan_days set added_to_diary_at = now() where user_id = v_user and plan_date = p_date;
  return v_count;
end;
$$;

revoke all on function public.copy_meal_plan(date, date) from public, anon, authenticated;
revoke all on function public.add_meal_plan_to_diary(date) from public, anon, authenticated;
grant execute on function public.copy_meal_plan(date, date) to authenticated;
grant execute on function public.add_meal_plan_to_diary(date) to authenticated;

notify pgrst, 'reload schema';
