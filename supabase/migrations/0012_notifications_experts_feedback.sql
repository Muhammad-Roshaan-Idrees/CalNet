-- =====================================================================================
-- CalNet · 0012 · Notifications, expert applications, in-app feedback, email change
-- Run in Supabase → SQL Editor after 0001–0011. Safe to re-run.
--
-- Backs the Notifications inbox (and the bell on Home), Become an expert, Help & feedback
-- and Change email screens, plus two admin actions: sending an announcement to everyone
-- who opted in, and approving or rejecting an expert application.
-- =====================================================================================

-- The activity log learns two new kinds of entry.
alter table public.admin_activity_log drop constraint if exists admin_activity_log_entity_type_check;
alter table public.admin_activity_log add constraint admin_activity_log_entity_type_check
  check (entity_type in ('user', 'food', 'exercise', 'release', 'settings', 'admin', 'export', 'expert', 'announcement'));

-- -------------------------------------------------------------------------------------
-- 1. Notifications inbox. Written by the system (functions below, later the backend);
--    people read theirs and mark them read.
-- -------------------------------------------------------------------------------------
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('reminder', 'achievement', 'expert', 'announcement', 'security')),
  title       text not null check (char_length(title) between 1 and 120),
  body        text not null default '' check (char_length(body) <= 500),
  -- Screen to open when tapped, e.g. "/nutrition".
  link        text check (link is null or link ~ '^/[A-Za-z0-9/_\-\[\]?=&.]*$'),
  is_read     boolean not null default false,
  created_at  timestamptz not null default now(),
  read_at     timestamptz
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where not is_read;

alter table public.notifications enable row level security;
drop policy if exists "Owner can read" on public.notifications;
create policy "Owner can read" on public.notifications
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Owner can remove" on public.notifications;
create policy "Owner can remove" on public.notifications
  for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;

-- Internal: send one notification. Not callable through the API.
create or replace function private.notify_user(p_user_id uuid, p_kind text, p_title text, p_body text, p_link text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, kind, title, body, link) values (p_user_id, p_kind, p_title, coalesce(p_body, ''), p_link);
$$;
revoke all on function private.notify_user(uuid, text, text, text, text) from public;

-- Marks some (or, with null, all) of the caller's notifications as read.
create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;
  update public.notifications
  set is_read = true, read_at = now()
  where user_id = auth.uid() and not is_read and (p_ids is null or id = any (p_ids));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 2. Phones that can receive push notifications (Expo push tokens), one row per device.
-- -------------------------------------------------------------------------------------
create table if not exists public.push_tokens (
  token       text primary key check (char_length(token) between 10 and 300),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  platform    text not null check (platform in ('android', 'ios', 'web')),
  created_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);

alter table public.push_tokens enable row level security;
drop policy if exists "Owner can read" on public.push_tokens;
create policy "Owner can read" on public.push_tokens for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Owner can remove" on public.push_tokens;
create policy "Owner can remove" on public.push_tokens for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.push_tokens from anon, authenticated;
grant select, delete on public.push_tokens to authenticated;

-- Registers this phone for the signed-in user. A token moves with whoever signs in on it.
create or replace function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;
  insert into public.push_tokens (token, user_id, platform) values (p_token, auth.uid(), p_platform)
  on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, last_seen = now();
end;
$$;

-- -------------------------------------------------------------------------------------
-- 3. Announcements from the admin console to everyone who turned them on (FR-UA-02.3).
-- -------------------------------------------------------------------------------------
create or replace function public.admin_send_announcement(p_title text, p_body text, p_link text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_admin_editor() then
    raise exception 'Your access level can only view. Ask an editor to do this.' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_title, ''))) < 3 then
    raise exception 'Give the announcement a title.' using errcode = '22023';
  end if;

  insert into public.notifications (user_id, kind, title, body, link)
  select u.id, 'announcement', left(trim(p_title), 120), left(trim(coalesce(p_body, '')), 500), p_link
  from auth.users u
  join public.user_preferences pr on pr.user_id = u.id
  where pr.notify_announcements
    and u.email_confirmed_at is not null
    and not exists (select 1 from public.user_suspensions s where s.user_id = u.id);
  get diagnostics v_count = row_count;

  perform private.log_admin_action('announcement.sent', 'announcement', null, left(trim(p_title), 120), jsonb_build_object('recipients', v_count));
  return v_count;
end;
$$;

-- -------------------------------------------------------------------------------------
-- 4. Expert applications (FR 86–91, 180–182). Documents go to a private storage bucket.
-- -------------------------------------------------------------------------------------
create table if not exists public.expert_applications (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profession        text not null check (profession in ('nutritionist', 'trainer', 'both')),
  qualification     text not null check (char_length(trim(qualification)) between 3 and 200),
  years_experience  smallint not null check (years_experience between 0 and 60),
  specializations   text[] not null check (cardinality(specializations) between 1 and 12),
  -- Paths inside the expert-documents bucket: "<user id>/<file>".
  documents         text[] not null check (cardinality(documents) between 1 and 10),
  status            text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  rejection_reason  text check (char_length(rejection_reason) <= 500),
  reviewed_by       uuid,
  reviewed_at       timestamptz,
  submitted_at      timestamptz not null default now(),
  check (status <> 'rejected' or rejection_reason is not null)
);

-- One open application at a time.
create unique index if not exists expert_applications_one_pending on public.expert_applications (user_id) where status = 'pending';
create index if not exists expert_applications_status_idx on public.expert_applications (status, submitted_at);

alter table public.expert_applications enable row level security;
drop policy if exists "Owner or admins can read" on public.expert_applications;
create policy "Owner or admins can read" on public.expert_applications
  for select to authenticated using ((select auth.uid()) = user_id or (select public.is_admin()));
revoke all on public.expert_applications from anon, authenticated;
grant select on public.expert_applications to authenticated;

-- Sends (or, after a rejection, re-sends) an application.
create or replace function public.submit_expert_application(
  p_profession text, p_qualification text, p_years integer, p_specializations text[], p_documents text[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id   uuid;
begin
  if v_user is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;
  if exists (select 1 from public.expert_applications where user_id = v_user and status = 'pending') then
    raise exception 'You already have an application under review.' using errcode = '22023';
  end if;
  if exists (select 1 from public.expert_applications where user_id = v_user and status = 'approved') then
    raise exception 'You are already an approved expert.' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(coalesce(p_documents, '{}')) d where split_part(d, '/', 1) <> v_user::text) then
    raise exception 'Upload documents to your own folder.' using errcode = '42501';
  end if;

  insert into public.expert_applications (user_id, profession, qualification, years_experience, specializations, documents)
  values (v_user, p_profession, trim(p_qualification), p_years, p_specializations, p_documents)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.withdraw_expert_application()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.expert_applications set status = 'withdrawn' where user_id = auth.uid() and status = 'pending';
$$;

-- Admin decision with a recorded reason (FR-181, FR-182); the applicant is notified (FR-89).
create or replace function public.admin_review_expert_application(p_application_id uuid, p_approve boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_app   public.expert_applications;
  v_label text;
begin
  if not public.is_admin_editor() then
    raise exception 'Your access level can only view. Ask an editor to do this.' using errcode = '42501';
  end if;
  select * into v_app from public.expert_applications where id = p_application_id for update;
  if v_app.id is null or v_app.status <> 'pending' then
    raise exception 'This application is no longer waiting for review.' using errcode = '22023';
  end if;
  if not p_approve and char_length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Tell the applicant why, so they can fix it.' using errcode = '22023';
  end if;

  update public.expert_applications
  set status = case when p_approve then 'approved' else 'rejected' end,
      rejection_reason = case when p_approve then null else left(trim(p_reason), 500) end,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_application_id;

  perform private.notify_user(
    v_app.user_id, 'expert',
    case when p_approve then 'You’re now a CalNet expert' else 'Your expert application needs changes' end,
    case when p_approve then 'Set up your profile, fees and availability to start taking consultations.' else left(trim(p_reason), 500) end,
    '/account/expert'
  );

  select coalesce(nullif(p.full_name, ''), u.email) into v_label from auth.users u left join public.profiles p on p.id = u.id where u.id = v_app.user_id;
  perform private.log_admin_action(case when p_approve then 'expert.approved' else 'expert.rejected' end, 'expert', p_application_id::text, v_label,
    case when p_approve then '{}'::jsonb else jsonb_build_object('reason', left(trim(p_reason), 500)) end);
end;
$$;

-- Private bucket for degrees and certificates: the applicant writes into their own
-- folder, admins can read everything. 10 MB per file, images and PDF.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expert-documents', 'expert-documents', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Expert documents: owner or admins read" on storage.objects;
create policy "Expert documents: owner or admins read" on storage.objects
  for select to authenticated
  using (bucket_id = 'expert-documents' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

drop policy if exists "Expert documents: owner uploads" on storage.objects;
create policy "Expert documents: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'expert-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Expert documents: owner removes" on storage.objects;
create policy "Expert documents: owner removes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'expert-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- -------------------------------------------------------------------------------------
-- 5. Feedback from inside the app (Help & feedback). Lands in the same table as the
--    website's feedback form (0008), marked with where it came from and who sent it.
-- -------------------------------------------------------------------------------------
alter table public.site_feedback add column if not exists source text not null default 'website';
alter table public.site_feedback add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.site_feedback drop constraint if exists site_feedback_source_check;
alter table public.site_feedback add constraint site_feedback_source_check check (source in ('website', 'app'));

create or replace function public.submit_app_feedback(p_category text, p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message text := trim(coalesce(p_message, ''));
begin
  if auth.uid() is null then
    raise exception 'Sign in first.' using errcode = '28000';
  end if;
  if p_category is null or p_category not in ('idea', 'problem', 'praise', 'other') then
    raise exception 'Choose what your feedback is about.' using errcode = '22023';
  end if;
  if char_length(v_message) not between 5 and 1000 then
    raise exception 'Write between 5 and 1000 characters.' using errcode = '22023';
  end if;
  perform private.check_form_limit();
  insert into public.site_feedback (category, message, email, source, user_id)
  select p_category, v_message, u.email, 'app', u.id from auth.users u where u.id = auth.uid();
end;
$$;

-- -------------------------------------------------------------------------------------
-- 6. Change email (FR-12). Supabase Auth does the change and the code check; this keeps
--    the profile's copy of the address in step, and tells the user it happened.
--    Settings needed: Authentication → Providers → Email → "Secure email change" on, and
--    the "Change email address" template showing {{ .Token }} (see templates/).
-- -------------------------------------------------------------------------------------
create or replace function private.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
    update public.admin_members set email = new.email where user_id = new.id;
    perform private.notify_user(new.id, 'security', 'Your email was changed', 'Sign in with ' || new.email || ' from now on. If this wasn’t you, contact support right away.', '/security');
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function private.sync_profile_email();

-- -------------------------------------------------------------------------------------
-- 7. Function privileges
-- -------------------------------------------------------------------------------------
revoke all on function public.mark_notifications_read(uuid[]) from public, anon, authenticated;
revoke all on function public.register_push_token(text, text) from public, anon, authenticated;
revoke all on function public.admin_send_announcement(text, text, text) from public, anon, authenticated;
revoke all on function public.submit_expert_application(text, text, integer, text[], text[]) from public, anon, authenticated;
revoke all on function public.withdraw_expert_application() from public, anon, authenticated;
revoke all on function public.admin_review_expert_application(uuid, boolean, text) from public, anon, authenticated;
revoke all on function public.submit_app_feedback(text, text) from public, anon, authenticated;

grant execute on function public.mark_notifications_read(uuid[]) to authenticated;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.admin_send_announcement(text, text, text) to authenticated;
grant execute on function public.submit_expert_application(text, text, integer, text[], text[]) to authenticated;
grant execute on function public.withdraw_expert_application() to authenticated;
grant execute on function public.admin_review_expert_application(uuid, boolean, text) to authenticated;
grant execute on function public.submit_app_feedback(text, text) to authenticated;

notify pgrst, 'reload schema';
