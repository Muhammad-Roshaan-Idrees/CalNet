-- =====================================================================================
-- CalNet · Make the first super admin (run once, after 0005)
--
-- 1. Sign up in the CalNet app with the email you want to use for the admin panel and
--    verify it with the 6-digit code (or create the user in Supabase → Authentication →
--    Add user, with "Auto confirm user" ticked).
-- 2. Replace you@example.com below with that email, then run this in the SQL Editor.
-- 3. Sign in at admin.calnet.tech with the same email and password.
--
-- After this, add everyone else from the admin panel (Admin team → Add admin).
-- =====================================================================================

insert into public.admin_members (user_id, email, full_name, role)
select u.id,
       u.email,
       coalesce(nullif(p.full_name, ''), u.raw_user_meta_data ->> 'full_name', ''),
       'super_admin'
from auth.users u
left join public.profiles p on p.id = u.id
where lower(u.email) = lower('you@example.com')
on conflict (user_id) do update set role = 'super_admin', is_active = true;

-- Should list your email with role super_admin. If it returns no rows, the email has no
-- CalNet account yet (step 1).
select email, role, is_active from public.admin_members order by created_at;
