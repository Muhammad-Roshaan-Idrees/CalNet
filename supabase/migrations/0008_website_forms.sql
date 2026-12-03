-- =====================================================================================
-- CalNet · 0008 · Website forms: release wishlist and feedback (calnet.tech)
-- Run in Supabase → SQL Editor after 0005. Safe to re-run.
--
-- Visitors can only ADD entries, through the two functions below, which validate every
-- value and limit how often one visitor can submit. Nobody can read the entries with the
-- public key; only people on the admin team can.
--
-- Read them in Supabase → Table Editor → waitlist_signups / site_feedback.
-- This script stores who wants to be told about a release. It does not send emails.
-- =====================================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.waitlist_signups (
  id           uuid primary key default gen_random_uuid(),
  email        text not null unique check (email = lower(email) and char_length(email) <= 254),
  name         text check (char_length(name) <= 80),
  interests    text[] not null default '{}',
  wish         text check (char_length(wish) <= 500),
  notified_at  timestamptz,   -- fill in when the release email has been sent
  created_at   timestamptz not null default now()
);

create table if not exists public.site_feedback (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('idea', 'problem', 'praise', 'other')),
  rating      smallint check (rating between 1 and 5),
  message     text not null check (char_length(message) between 5 and 1000),
  email       text check (char_length(email) <= 254),
  created_at  timestamptz not null default now()
);

create index if not exists site_feedback_created_idx on public.site_feedback (created_at desc);

alter table public.waitlist_signups enable row level security;
alter table public.site_feedback    enable row level security;

drop policy if exists "Waitlist: admins can read" on public.waitlist_signups;
create policy "Waitlist: admins can read" on public.waitlist_signups
  for select to authenticated using ((select public.is_admin()));

drop policy if exists "Feedback: admins can read" on public.site_feedback;
create policy "Feedback: admins can read" on public.site_feedback
  for select to authenticated using ((select public.is_admin()));

revoke all on public.waitlist_signups, public.site_feedback from anon, authenticated;
grant select on public.waitlist_signups, public.site_feedback to authenticated;

-- -------------------------------------------------------------------------------------
-- Spam limit: 10 submissions an hour per visitor, 300 an hour in total. Only a hash of
-- the visitor's IP address is kept, for one day at most after the next submission.
-- -------------------------------------------------------------------------------------
create table if not exists private.form_submissions (
  visitor_hash  text not null,
  created_at    timestamptz not null default now()
);
create index if not exists form_submissions_created_idx on private.form_submissions (created_at);

create or replace function private.check_form_limit()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_headers jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_ip      text  := coalesce(v_headers ->> 'cf-connecting-ip', split_part(v_headers ->> 'x-forwarded-for', ',', 1), 'unknown');
  v_hash    text  := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex');
begin
  delete from private.form_submissions where created_at < now() - interval '1 day';

  if (select count(*) from private.form_submissions f where f.visitor_hash = v_hash and f.created_at > now() - interval '1 hour') >= 10
     or (select count(*) from private.form_submissions f where f.created_at > now() - interval '1 hour') >= 300 then
    raise exception 'Too many submissions. Please try again in an hour.' using errcode = 'P0001';
  end if;

  insert into private.form_submissions (visitor_hash) values (v_hash);
end;
$$;

revoke all on function private.check_form_limit() from public, anon, authenticated;

-- -------------------------------------------------------------------------------------
-- Join the wishlist. Joining twice adds the new interests and never overwrites the
-- earlier name or wish. The answer is the same either way, so it can't be used to find
-- out whether an email is on the list.
-- -------------------------------------------------------------------------------------
create or replace function public.join_waitlist(p_email text, p_name text default null, p_interests text[] default '{}', p_wish text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email     text := lower(trim(coalesce(p_email, '')));
  v_interests text[];
begin
  if char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address.' using errcode = '22023';
  end if;

  select coalesce(array_agg(distinct i order by i), '{}') into v_interests
  from unnest(coalesce(p_interests, '{}')) i
  where i in ('nutrition', 'fitness', 'experts', 'ai_scan', 'iphone');

  perform private.check_form_limit();

  insert into public.waitlist_signups as w (email, name, interests, wish)
  values (v_email, nullif(left(trim(p_name), 80), ''), v_interests, nullif(left(trim(p_wish), 500), ''))
  on conflict (email) do update set
    interests = (select coalesce(array_agg(distinct i order by i), '{}') from unnest(w.interests || excluded.interests) i),
    name      = coalesce(w.name, excluded.name),
    wish      = coalesce(w.wish, excluded.wish);
end;
$$;

create or replace function public.submit_feedback(p_category text, p_message text, p_rating integer default null, p_email text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email   text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_message text := trim(coalesce(p_message, ''));
begin
  if p_category is null or p_category not in ('idea', 'problem', 'praise', 'other') then
    raise exception 'Choose what your feedback is about.' using errcode = '22023';
  end if;
  if char_length(v_message) not between 5 and 1000 then
    raise exception 'Write between 5 and 1000 characters.' using errcode = '22023';
  end if;
  if p_rating is not null and p_rating not between 1 and 5 then
    raise exception 'Choose a rating from 1 to 5.' using errcode = '22023';
  end if;
  if v_email is not null and (char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'Enter a valid email address, or leave it empty.' using errcode = '22023';
  end if;

  perform private.check_form_limit();

  insert into public.site_feedback (category, rating, message, email)
  values (p_category, p_rating, v_message, v_email);
end;
$$;

revoke all on function public.join_waitlist(text, text, text[], text) from public;
revoke all on function public.submit_feedback(text, text, integer, text) from public;
grant execute on function public.join_waitlist(text, text, text[], text) to anon, authenticated;
grant execute on function public.submit_feedback(text, text, integer, text) to anon, authenticated;

notify pgrst, 'reload schema';
