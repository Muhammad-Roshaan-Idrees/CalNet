-- =====================================================================================
-- CalNet · 0005 · Admin panel (admin.calnet.tech)
-- Run in Supabase → SQL Editor after 0001–0004. Safe to re-run.
--
-- What this adds
--   1. Admin team with three access levels:
--        viewer       sees and monitors everything, can export; cannot change anything
--        editor       everything a viewer can, plus edit content and suspend users
--        super_admin  everything an editor can, plus manage the admin team
--   2. An append-only activity log of every admin change
--   3. User suspension (blocks sign-in and signs the user out everywhere)
--   4. Food and exercise catalogues the admin edits (the app can read the published rows)
--   5. App releases and site settings that calnet.tech reads
--
-- Security model
--   * Every rule is enforced here, in the database (row level security + functions that
--     check the caller's role). The admin website only hides buttons; it is never trusted.
--   * The admin website uses the public (anon/publishable) key, like the app. The
--     service-role key is never needed and must never be put in any website or app.
--   * Older tables from before CalNet's rebuild (foods, food_servings, exercises, …) are
--     left untouched. The catalogue lives in catalog_foods and catalog_exercises.
-- =====================================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- -------------------------------------------------------------------------------------
-- 1. Admin team
-- -------------------------------------------------------------------------------------
create table if not exists public.admin_members (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  full_name     text not null default '',
  role          text not null check (role in ('viewer', 'editor', 'super_admin')),
  is_active     boolean not null default true,
  added_by      uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  last_seen_at  timestamptz
);

comment on table public.admin_members is 'People who can sign in to admin.calnet.tech, and what they may do.';

drop trigger if exists admin_members_set_updated_at on public.admin_members;
create trigger admin_members_set_updated_at
  before update on public.admin_members
  for each row execute function public.set_updated_at();

-- Role helpers. SECURITY DEFINER so policies can call them without recursion.
create or replace function public.admin_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.admin_members m
  where m.user_id = auth.uid() and m.is_active;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.admin_role() is not null, false);
$$;

create or replace function public.is_admin_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.admin_role() in ('editor', 'super_admin'), false);
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.admin_role() = 'super_admin', false);
$$;

alter table public.admin_members enable row level security;

drop policy if exists "Admin members: admins can read" on public.admin_members;
create policy "Admin members: admins can read" on public.admin_members
  for select to authenticated using ((select public.is_admin()));
-- No insert/update/delete policies: the team is changed only through the functions in §8.

-- -------------------------------------------------------------------------------------
-- 2. Activity log (append-only)
-- -------------------------------------------------------------------------------------
create table if not exists public.admin_activity_log (
  id            bigint generated always as identity primary key,
  actor_id      uuid,                 -- no foreign key, so history survives account deletion
  actor_email   text,
  actor_name    text,
  action        text not null,        -- e.g. food.updated, user.suspended, admin.role_changed
  entity_type   text not null check (entity_type in ('user', 'food', 'exercise', 'release', 'settings', 'admin', 'export')),
  entity_id     text,
  entity_label  text,
  details       jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);

create index if not exists admin_activity_log_created_idx on public.admin_activity_log (created_at desc);
create index if not exists admin_activity_log_entity_idx on public.admin_activity_log (entity_type, created_at desc);

alter table public.admin_activity_log enable row level security;

drop policy if exists "Activity log: admins can read" on public.admin_activity_log;
create policy "Activity log: admins can read" on public.admin_activity_log
  for select to authenticated using ((select public.is_admin()));

-- Nobody, not even an admin through the API, may rewrite history.
create or replace function private.block_log_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'The activity log cannot be changed or deleted.' using errcode = '42501';
end;
$$;

drop trigger if exists admin_activity_log_immutable on public.admin_activity_log;
create trigger admin_activity_log_immutable
  before update or delete on public.admin_activity_log
  for each row execute function private.block_log_changes();

-- Internal: write one log entry as the calling admin. Not callable through the API.
create or replace function private.log_admin_action(
  p_action        text,
  p_entity_type   text,
  p_entity_id     text,
  p_entity_label  text,
  p_details       jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_name  text;
begin
  if v_actor is null then
    return;  -- changes made in the SQL Editor (no signed-in admin) are not logged
  end if;

  select m.email, m.full_name into v_email, v_name
  from public.admin_members m where m.user_id = v_actor;

  insert into public.admin_activity_log (actor_id, actor_email, actor_name, action, entity_type, entity_id, entity_label, details)
  values (v_actor, v_email, coalesce(nullif(v_name, ''), v_email), p_action, p_entity_type, p_entity_id, p_entity_label, coalesce(p_details, '{}'::jsonb));
end;
$$;

-- -------------------------------------------------------------------------------------
-- 3. Who am I? Called by the admin website after sign-in and on every page load.
--    Returns null for anyone who is not an active admin (the website then signs out).
-- -------------------------------------------------------------------------------------
create or replace function public.my_admin_profile(p_record_sign_in boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user   uuid := auth.uid();
  v_member public.admin_members;
begin
  if v_user is null then
    return null;
  end if;

  -- Keep the stored email and name in step with the account.
  update public.admin_members m set
    last_seen_at = now(),
    email        = coalesce(u.email, m.email),
    full_name    = coalesce(nullif(p.full_name, ''), m.full_name)
  from auth.users u
  left join public.profiles p on p.id = u.id
  where m.user_id = v_user and u.id = v_user and m.is_active
  returning m.* into v_member;

  if v_member.user_id is null then
    return null;
  end if;

  if p_record_sign_in then
    perform private.log_admin_action('admin.signed_in', 'admin', v_user::text, coalesce(nullif(v_member.full_name, ''), v_member.email));
  end if;

  return jsonb_build_object(
    'user_id',   v_member.user_id,
    'email',     v_member.email,
    'full_name', v_member.full_name,
    'role',      v_member.role
  );
end;
$$;

-- Exports are read-only, but they still go in the log (who took a copy of what).
create or replace function public.admin_record_export(p_entity text, p_row_count integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  perform private.log_admin_action('data.exported', 'export', null, left(coalesce(p_entity, 'data'), 40),
    jsonb_build_object('rows', greatest(coalesce(p_row_count, 0), 0)));
end;
$$;

-- -------------------------------------------------------------------------------------
-- 4. Users: list, details and suspension
-- -------------------------------------------------------------------------------------
create table if not exists public.user_suspensions (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  reason        text not null check (char_length(reason) between 3 and 500),
  suspended_by  uuid,
  suspended_at  timestamptz not null default now()
);

alter table public.user_suspensions enable row level security;

drop policy if exists "Suspensions: admins can read" on public.user_suspensions;
create policy "Suspensions: admins can read" on public.user_suspensions
  for select to authenticated using ((select public.is_admin()));

-- One page of users with their account state. p_status: all | active | unverified | incomplete | suspended
create or replace function public.admin_list_users(
  p_search  text default '',
  p_status  text default 'all',
  p_limit   integer default 10,
  p_offset  integer default 0
)
returns table (
  id                 uuid,
  email              text,
  full_name          text,
  avatar_url         text,
  status             text,
  setup_completed    boolean,
  goal               text,
  country            text,
  city               text,
  calorie_target     integer,
  created_at         timestamptz,
  last_sign_in_at    timestamptz,
  suspended_reason   text,
  suspended_at       timestamptz,
  is_admin           boolean,
  total_count        bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_search text := lower(trim(coalesce(p_search, '')));
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;

  return query
  with users as (
    select
      u.id,
      u.email::text as email,
      coalesce(nullif(p.full_name, ''), u.raw_user_meta_data ->> 'full_name', '')::text as full_name,
      p.avatar_url::text as avatar_url,
      case
        when s.user_id is not null then 'suspended'
        when u.email_confirmed_at is null then 'unverified'
        when p.setup_completed_at is null then 'incomplete'
        else 'active'
      end as status,
      p.setup_completed_at is not null as setup_completed,
      p.goal::text as goal,
      p.country::text as country,
      p.city::text as city,
      p.calorie_target::integer as calorie_target,
      u.created_at,
      u.last_sign_in_at,
      s.reason as suspended_reason,
      s.suspended_at,
      exists (select 1 from public.admin_members m where m.user_id = u.id) as is_admin
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.user_suspensions s on s.user_id = u.id
  )
  select x.*, count(*) over () as total_count
  from users x
  where (v_search = '' or lower(x.email) like '%' || v_search || '%' or lower(x.full_name) like '%' || v_search || '%')
    and (coalesce(p_status, 'all') = 'all' or x.status = p_status)
  order by x.created_at desc
  limit least(greatest(coalesce(p_limit, 10), 1), 5000)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- Suspend (or restore) a user. Editors and super admins only; a reason is required.
-- Suspending bans the account in Supabase Auth and ends every session, so the app signs
-- them out at its next refresh and sign-in answers "account suspended".
create or replace function public.admin_set_user_suspended(p_user_id uuid, p_suspend boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_label text;
begin
  if not public.is_admin_editor() then
    raise exception 'Your access level can only view. Ask an editor to do this.' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'You cannot suspend your own account.' using errcode = '22023';
  end if;
  if exists (select 1 from public.admin_members m where m.user_id = p_user_id) then
    raise exception 'This person is on the admin team. Remove them from the team first.' using errcode = '22023';
  end if;

  select coalesce(nullif(p.full_name, ''), u.email) into v_label
  from auth.users u left join public.profiles p on p.id = u.id
  where u.id = p_user_id;
  if v_label is null then
    raise exception 'This account no longer exists.' using errcode = 'P0002';
  end if;

  if p_suspend then
    if char_length(trim(coalesce(p_reason, ''))) < 3 then
      raise exception 'Give a short reason for the suspension.' using errcode = '22023';
    end if;
    insert into public.user_suspensions (user_id, reason, suspended_by)
    values (p_user_id, left(trim(p_reason), 500), auth.uid())
    on conflict (user_id) do update set reason = excluded.reason, suspended_by = excluded.suspended_by, suspended_at = now();

    update auth.users set banned_until = now() + interval '100 years' where id = p_user_id;
    delete from auth.sessions where user_id = p_user_id;

    perform private.log_admin_action('user.suspended', 'user', p_user_id::text, v_label, jsonb_build_object('reason', left(trim(p_reason), 500)));
  else
    delete from public.user_suspensions where user_id = p_user_id;
    update auth.users set banned_until = null where id = p_user_id;
    perform private.log_admin_action('user.restored', 'user', p_user_id::text, v_label);
  end if;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 5. Food catalogue. Nutrition is stored per 100 g (like the app); servings convert it.
--    servings: [{"label": "1 plate", "grams": 250}, …]
-- -------------------------------------------------------------------------------------
create or replace function private.valid_servings(p_servings jsonb)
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
          or jsonb_typeof(s -> 'grams') <> 'number'
          or (s ->> 'grams')::numeric <= 0
          or (s ->> 'grams')::numeric > 3000
     );
$$;

create table if not exists public.catalog_foods (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name            text not null check (char_length(trim(name)) between 2 and 60),
  alternate_name  text check (char_length(alternate_name) <= 60),
  urdu_name       text check (char_length(urdu_name) <= 60),
  category        text not null check (category in ('breads', 'rice', 'curries', 'lentils', 'grills', 'breakfast', 'snacks', 'fruits', 'dairy', 'drinks', 'desserts')),
  calories_100g   numeric(6, 1) not null check (calories_100g between 0 and 900),
  protein_100g    numeric(5, 1) not null check (protein_100g between 0 and 100),
  carbs_100g      numeric(5, 1) not null check (carbs_100g between 0 and 100),
  fat_100g        numeric(5, 1) not null check (fat_100g between 0 and 100),
  servings        jsonb not null default '[{"label": "100 g", "grams": 100}]'::jsonb check (private.valid_servings(servings)),
  is_published    boolean not null default false,
  created_by      uuid,
  updated_by      uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (protein_100g + carbs_100g + fat_100g <= 100)
);

create unique index if not exists catalog_foods_name_key on public.catalog_foods (lower(name));
create index if not exists catalog_foods_category_idx on public.catalog_foods (category, name);

create table if not exists public.catalog_exercises (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null check (char_length(trim(name)) between 2 and 60),
  muscle_group  text not null check (muscle_group in ('chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio')),
  equipment     text not null default 'none' check (equipment in ('none', 'dumbbells', 'barbell', 'machine', 'band')),
  measure       text not null default 'reps' check (measure in ('reps', 'time')),
  level         text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  met_value     numeric(4, 1) not null check (met_value between 1 and 20),
  instructions  text[] not null default '{}' check (cardinality(instructions) <= 10),
  is_published  boolean not null default false,
  created_by    uuid,
  updated_by    uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create unique index if not exists catalog_exercises_name_key on public.catalog_exercises (lower(name));

-- -------------------------------------------------------------------------------------
-- 6. App releases (the APK the website offers) and site settings
-- -------------------------------------------------------------------------------------
create table if not exists public.app_releases (
  id              uuid primary key default gen_random_uuid(),
  version         text not null unique check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  released_at     date not null default current_date,
  apk_url         text check (apk_url is null or apk_url ~ '^https://'),
  size_mb         numeric(6, 1) check (size_mb is null or size_mb between 0.1 and 2000),
  min_android     text not null default '7.0' check (char_length(min_android) <= 10),
  play_store_url  text check (play_store_url is null or play_store_url ~ '^https://play\.google\.com/'),
  notes           text[] not null default '{}' check (cardinality(notes) <= 12),
  is_published    boolean not null default false,
  created_by      uuid,
  updated_by      uuid,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists app_releases_published_idx on public.app_releases (released_at desc) where is_published;

create table if not exists public.site_settings (
  id                 boolean primary key default true check (id),   -- exactly one row
  contact_email      text not null default 'hello@calnet.tech' check (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  support_email      text not null default 'support@calnet.tech' check (support_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  privacy_email      text not null default 'privacy@calnet.tech' check (privacy_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  announcement       text check (char_length(announcement) <= 160),
  updated_by         uuid,
  updated_at         timestamptz not null default now()
);

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

-- -------------------------------------------------------------------------------------
-- 7. Content tables: stamps, audit triggers and access rules
-- -------------------------------------------------------------------------------------
create or replace function private.stamp_editor()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  if tg_op = 'INSERT' and to_jsonb(new) ? 'created_by' then
    new.created_by := coalesce(new.created_by, auth.uid());
  end if;
  return new;
end;
$$;

-- One log entry per change. "published"/"unpublished" when only visibility changed.
create or replace function private.audit_content_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entity text := tg_argv[0];
  v_row    jsonb := to_jsonb(coalesce(new, old));
  v_label  text  := coalesce(v_row ->> 'name', v_row ->> 'version', 'Website settings');
  v_action text;
  v_changed text[];
begin
  if tg_op = 'INSERT' then
    v_action := 'created';
  elsif tg_op = 'DELETE' then
    v_action := 'deleted';
  else
    select array_agg(n.key order by n.key) into v_changed
    from jsonb_each(to_jsonb(new)) n
    join jsonb_each(to_jsonb(old)) o using (key)
    where n.value is distinct from o.value
      and n.key not in ('updated_at', 'updated_by');
    if v_changed is null then
      return null;  -- nothing really changed
    end if;
    if v_changed = array['is_published'] then
      v_action := case when (to_jsonb(new) ->> 'is_published')::boolean then 'published' else 'unpublished' end;
    else
      v_action := 'updated';
    end if;
  end if;

  perform private.log_admin_action(
    v_entity || '.' || v_action,
    v_entity,
    v_row ->> 'id',
    v_label,
    case when v_changed is not null then jsonb_build_object('fields', to_jsonb(v_changed)) else '{}'::jsonb end
  );
  return null;
end;
$$;

do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('catalog_foods', 'food'),
      ('catalog_exercises', 'exercise'),
      ('app_releases', 'release'),
      ('site_settings', 'settings')
    ) as v(table_name, entity)
  loop
    execute format('drop trigger if exists %I on public.%I', t.table_name || '_stamp', t.table_name);
    execute format('create trigger %I before insert or update on public.%I for each row execute function private.stamp_editor()',
      t.table_name || '_stamp', t.table_name);
    execute format('drop trigger if exists %I on public.%I', t.table_name || '_audit', t.table_name);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.audit_content_change(%L)',
      t.table_name || '_audit', t.table_name, t.entity);
  end loop;
end;
$$;

alter table public.catalog_foods     enable row level security;
alter table public.catalog_exercises enable row level security;
alter table public.app_releases      enable row level security;
alter table public.site_settings     enable row level security;

-- Foods, exercises and releases: everyone sees published rows (the app and the website),
-- admins also see drafts, editors and super admins change them.
do $$
declare
  t text;
  label text;
begin
  foreach t in array array['catalog_foods', 'catalog_exercises', 'app_releases'] loop
    label := case t when 'catalog_foods' then 'Foods' when 'catalog_exercises' then 'Exercises' else 'Releases' end;

    execute format('drop policy if exists %I on public.%I', label || ': public reads published', t);
    execute format('create policy %I on public.%I for select to anon using (is_published)', label || ': public reads published', t);

    execute format('drop policy if exists %I on public.%I', label || ': signed-in read', t);
    execute format('create policy %I on public.%I for select to authenticated using (is_published or (select public.is_admin()))', label || ': signed-in read', t);

    execute format('drop policy if exists %I on public.%I', label || ': editors insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select public.is_admin_editor()))', label || ': editors insert', t);

    execute format('drop policy if exists %I on public.%I', label || ': editors update', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select public.is_admin_editor())) with check ((select public.is_admin_editor()))', label || ': editors update', t);

    execute format('drop policy if exists %I on public.%I', label || ': editors delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select public.is_admin_editor()))', label || ': editors delete', t);
  end loop;
end;
$$;

drop policy if exists "Site settings: anyone can read" on public.site_settings;
create policy "Site settings: anyone can read" on public.site_settings
  for select to anon, authenticated using (true);

drop policy if exists "Site settings: editors update" on public.site_settings;
create policy "Site settings: editors update" on public.site_settings
  for update to authenticated
  using ((select public.is_admin_editor())) with check ((select public.is_admin_editor()));

-- Table privileges (row level security above decides which rows).
revoke all on public.admin_members, public.admin_activity_log, public.user_suspensions from anon, authenticated;
grant select on public.admin_members, public.admin_activity_log, public.user_suspensions to authenticated;

revoke all on public.catalog_foods, public.catalog_exercises, public.app_releases, public.site_settings from anon, authenticated;
grant select on public.catalog_foods, public.catalog_exercises, public.app_releases, public.site_settings to anon, authenticated;
grant insert, update, delete on public.catalog_foods, public.catalog_exercises, public.app_releases to authenticated;
grant update on public.site_settings to authenticated;

-- -------------------------------------------------------------------------------------
-- 8. Managing the admin team (super admins only)
--    New admins need a verified CalNet account first (sign up in the app, or Supabase →
--    Authentication → Add user). Then a super admin adds their email in Admin team.
-- -------------------------------------------------------------------------------------
create or replace function public.admin_add_member(p_email text, p_role text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_user  auth.users;
  v_name  text;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can manage the admin team.' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('viewer', 'editor', 'super_admin') then
    raise exception 'Choose Viewer, Editor or Super admin.' using errcode = '22023';
  end if;

  select * into v_user from auth.users u where lower(u.email) = v_email;
  if v_user.id is null then
    raise exception 'No CalNet account uses %. Ask them to sign up in the app first, then add them here.', v_email using errcode = 'P0002';
  end if;
  if v_user.email_confirmed_at is null then
    raise exception '% has not verified their email yet.', v_email using errcode = '22023';
  end if;
  if exists (select 1 from public.user_suspensions s where s.user_id = v_user.id) then
    raise exception 'This account is suspended. Restore it before adding it to the team.' using errcode = '22023';
  end if;
  if exists (select 1 from public.admin_members m where m.user_id = v_user.id) then
    raise exception '% is already on the admin team.', v_email using errcode = '23505';
  end if;

  select coalesce(nullif((select p.full_name from public.profiles p where p.id = v_user.id), ''),
                  v_user.raw_user_meta_data ->> 'full_name', '')
    into v_name;

  insert into public.admin_members (user_id, email, full_name, role, added_by)
  values (v_user.id, v_user.email, v_name, p_role, auth.uid());

  perform private.log_admin_action('admin.added', 'admin', v_user.id::text, coalesce(nullif(v_name, ''), v_user.email),
    jsonb_build_object('role', p_role));

  return jsonb_build_object('user_id', v_user.id, 'email', v_user.email, 'full_name', v_name, 'role', p_role);
end;
$$;

create or replace function public.admin_update_member(p_user_id uuid, p_role text default null, p_is_active boolean default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.admin_members;
  v_role   text;
  v_active boolean;
  v_label  text;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can manage the admin team.' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'You cannot change your own access. Ask another super admin.' using errcode = '22023';
  end if;

  select * into v_member from public.admin_members where user_id = p_user_id for update;
  if v_member.user_id is null then
    raise exception 'This person is not on the admin team.' using errcode = 'P0002';
  end if;

  v_role   := coalesce(p_role, v_member.role);
  v_active := coalesce(p_is_active, v_member.is_active);
  if v_role not in ('viewer', 'editor', 'super_admin') then
    raise exception 'Choose Viewer, Editor or Super admin.' using errcode = '22023';
  end if;

  -- There must always be at least one active super admin.
  if v_member.role = 'super_admin' and v_member.is_active and (v_role <> 'super_admin' or not v_active)
     and not exists (select 1 from public.admin_members m where m.role = 'super_admin' and m.is_active and m.user_id <> p_user_id) then
    raise exception 'CalNet needs at least one active super admin.' using errcode = '22023';
  end if;

  update public.admin_members set role = v_role, is_active = v_active where user_id = p_user_id;

  v_label := coalesce(nullif(v_member.full_name, ''), v_member.email);
  if v_role <> v_member.role then
    perform private.log_admin_action('admin.role_changed', 'admin', p_user_id::text, v_label,
      jsonb_build_object('from', v_member.role, 'to', v_role));
  end if;
  if v_active <> v_member.is_active then
    perform private.log_admin_action(case when v_active then 'admin.enabled' else 'admin.disabled' end, 'admin', p_user_id::text, v_label);
  end if;
end;
$$;

create or replace function public.admin_remove_member(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.admin_members;
begin
  if not public.is_super_admin() then
    raise exception 'Only a super admin can manage the admin team.' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'You cannot remove yourself. Ask another super admin.' using errcode = '22023';
  end if;

  select * into v_member from public.admin_members where user_id = p_user_id for update;
  if v_member.user_id is null then
    raise exception 'This person is not on the admin team.' using errcode = 'P0002';
  end if;
  if v_member.role = 'super_admin' and v_member.is_active
     and not exists (select 1 from public.admin_members m where m.role = 'super_admin' and m.is_active and m.user_id <> p_user_id) then
    raise exception 'CalNet needs at least one active super admin.' using errcode = '22023';
  end if;

  delete from public.admin_members where user_id = p_user_id;
  perform private.log_admin_action('admin.removed', 'admin', p_user_id::text, coalesce(nullif(v_member.full_name, ''), v_member.email),
    jsonb_build_object('role', v_member.role));
end;
$$;

-- -------------------------------------------------------------------------------------
-- 9. Dashboard numbers in one call
-- -------------------------------------------------------------------------------------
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
    'users_total',           (select count(*) from auth.users),
    'users_verified',        (select count(*) from auth.users where email_confirmed_at is not null),
    'users_setup_completed', (select count(*) from public.profiles where setup_completed_at is not null),
    'users_suspended',       (select count(*) from public.user_suspensions),
    'signups_7d',            (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'signups_prev_7d',       (select count(*) from auth.users where created_at >= now() - interval '14 days' and created_at < now() - interval '7 days'),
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
    'goals', (
      select jsonb_build_object(
        'lose',     count(*) filter (where goal = 'lose'),
        'maintain', count(*) filter (where goal = 'maintain'),
        'gain',     count(*) filter (where goal = 'gain'))
      from public.profiles where setup_completed_at is not null
    ),
    'foods_total',           (select count(*) from public.catalog_foods),
    'foods_published',       (select count(*) from public.catalog_foods where is_published),
    'exercises_total',       (select count(*) from public.catalog_exercises),
    'exercises_published',   (select count(*) from public.catalog_exercises where is_published),
    'admins_active',         (select count(*) from public.admin_members where is_active),
    'latest_release', (
      select jsonb_build_object('version', r.version, 'released_at', r.released_at, 'is_published', r.is_published, 'has_apk', r.apk_url is not null)
      from public.app_releases r order by r.released_at desc, r.created_at desc limit 1
    )
  ) into v_result;

  return v_result;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 10. APK uploads: a public bucket the website links to; only editors can upload.
--     Supabase's own upload size limit still applies (50 MB on the Free plan; raise it in
--     Project Settings → Storage, or paste a link to an APK hosted elsewhere instead).
-- -------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('app-releases', 'app-releases', true, 209715200, array['application/vnd.android.package-archive', 'application/octet-stream'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Releases bucket: admins can list" on storage.objects;
create policy "Releases bucket: admins can list" on storage.objects
  for select to authenticated using (bucket_id = 'app-releases' and (select public.is_admin()));

drop policy if exists "Releases bucket: editors upload" on storage.objects;
create policy "Releases bucket: editors upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'app-releases' and (select public.is_admin_editor()));

drop policy if exists "Releases bucket: editors replace" on storage.objects;
create policy "Releases bucket: editors replace" on storage.objects
  for update to authenticated using (bucket_id = 'app-releases' and (select public.is_admin_editor()));

drop policy if exists "Releases bucket: editors delete" on storage.objects;
create policy "Releases bucket: editors delete" on storage.objects
  for delete to authenticated using (bucket_id = 'app-releases' and (select public.is_admin_editor()));

-- -------------------------------------------------------------------------------------
-- 11. Function privileges
-- -------------------------------------------------------------------------------------
revoke all on function public.admin_role() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.is_admin_editor() from public, anon, authenticated;
revoke all on function public.is_super_admin() from public, anon, authenticated;
revoke all on function public.my_admin_profile(boolean) from public, anon, authenticated;
revoke all on function public.admin_record_export(text, integer) from public, anon, authenticated;
revoke all on function public.admin_list_users(text, text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_set_user_suspended(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.admin_add_member(text, text) from public, anon, authenticated;
revoke all on function public.admin_update_member(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.admin_remove_member(uuid) from public, anon, authenticated;
revoke all on function public.admin_dashboard_stats() from public, anon, authenticated;
revoke all on function private.log_admin_action(text, text, text, text, jsonb) from public, anon, authenticated;

grant execute on function public.admin_role() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_admin_editor() to anon, authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.my_admin_profile(boolean) to authenticated;
grant execute on function public.admin_record_export(text, integer) to authenticated;
grant execute on function public.admin_list_users(text, text, integer, integer) to authenticated;
grant execute on function public.admin_set_user_suspended(uuid, boolean, text) to authenticated;
grant execute on function public.admin_add_member(text, text) to authenticated;
grant execute on function public.admin_update_member(uuid, text, boolean) to authenticated;
grant execute on function public.admin_remove_member(uuid) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;

notify pgrst, 'reload schema';
