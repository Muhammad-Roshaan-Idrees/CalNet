-- =====================================================================================
-- CalNet · 0002 · Delete accounts that never verified their email (FR-03)
-- Needs the pg_cron extension: Supabase → Database → Extensions → enable "pg_cron".
-- Then run this once in the SQL Editor. Safe to re-run.
-- =====================================================================================

create extension if not exists pg_cron;

-- Remove any earlier version of the job before scheduling it again.
select cron.unschedule(jobid)
from cron.job
where jobname = 'calnet-delete-unverified-accounts';

-- Every day at 03:00 UTC: delete accounts created over 7 days ago that never confirmed
-- their email. Their profile and preference rows are removed by ON DELETE CASCADE.
select cron.schedule(
  'calnet-delete-unverified-accounts',
  '0 3 * * *',
  $$
    delete from auth.users
    where email_confirmed_at is null
      and created_at < now() - interval '7 days';
  $$
);
