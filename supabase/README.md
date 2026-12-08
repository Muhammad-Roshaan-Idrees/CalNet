# CalNet backend (Supabase)

Everything the server does lives here as plain SQL: tables, security rules, server functions and starter data. The apps (`apps/mobile`, `apps/admin`, `apps/web`) only ever use the **public publishable/anon key**; the database decides what each person may do. Never put the `service_role` / secret key in any app or website.

```
supabase/
  migrations/   run in order, once each (all are safe to re-run)
  snippets/     one-off scripts you edit before running
  templates/    email templates (paste into Supabase → Authentication → Emails)
```

## How to run a script

Supabase dashboard → **SQL Editor** → **New query** → paste the whole file → **Run**.

## Migrations

| File | What it does |
| --- | --- |
| `0001_auth_and_profiles.sql` | Profiles, preferences, sign-up trigger, 5-attempt login lockout |
| `0002_cleanup_unverified_accounts.sql` | Daily job that removes accounts never verified (needs the `pg_cron` extension) |
| `0003_align_existing_profiles.sql` | Makes the older `profiles` table work with sign-up |
| `0004_profile_setup_history_and_account.sql` | Profile setup, measurement history, avatars, account deletion |
| **`0005_admin_panel.sql`** | **Admin panel:** admin team and roles, activity log, user suspension, food and exercise catalogue, app releases, site settings, APK storage bucket |
| **`0006_seed_catalogue.sql`** | **Starter data:** the 33 foods and 18 exercises the app ships with, published |
| **`0007_admin_dashboard_stats.sql`** | **Dashboard numbers:** active users, funnel, activity levels, countries, average target, team activity |
<<<<<<< Updated upstream
=======
| **`0008_website_forms.sql`** | **Website forms:** release wishlist (`waitlist_signups`) and feedback (`site_feedback`); visitors can only add, admins can read. Stores entries, does not send emails |
| **`0009_flexibility_exercises.sql`** | **Stretches:** adds the `flexibility` muscle group and 3 starter stretches |
| **`0010_nutrition_tracking.sql`** | **Nutrition:** personal foods, food diary, meal plans (copy a day, add to diary once), water, nutrition target history |
| **`0011_fitness_tracking.sql`** | **Fitness:** workout plans and exercises, schedule (with overlap check), sessions and sets, activities, goals, personal records view |
| **`0012_notifications_experts_feedback.sql`** | **Notifications and experts:** in-app notifications, push tokens, admin announcements, expert applications (private `expert-documents` bucket, admin review), in-app feedback, email change sync |
| **`0013_training_profile_measurements.sql`** | **Training questionnaire and measurements:** `fit_profiles` (goal, level, days a week, session length, equipment, limitations) and waist / hips / arm on `body_measurements`, with weights logged from Progress |

Run 0009 → 0013 in order after 0008. Each one is safe to run again.

## Change-email setup (once, after 0012)

1. Supabase → **Authentication → Sign In / Providers → Email**: turn on **Secure email change** (a code goes to both the old and the new address).
2. **Authentication → Emails → Change Email Address**: subject `Confirm your new CalNet email`, paste `templates/change-email.html` as the body. It shows the 6-digit code (`{{ .Token }}`), which the app asks for.
>>>>>>> Stashed changes

## Admin panel setup (once)

1. Run `migrations/0005_admin_panel.sql`, then `migrations/0006_seed_catalogue.sql`, then `migrations/0007_admin_dashboard_stats.sql`.
2. Make yourself the first super admin:
   - Sign up in the CalNet app with the email you'll use for the admin panel and verify it.
   - Open `snippets/make-first-super-admin.sql`, replace `you@example.com` (in the `where` line) with that email, and run it. The last query should list your email as `super_admin`.
3. Sign in at admin.calnet.tech (or `npm run admin` locally) with that email and password.
4. Add everyone else from **Admin team → Add admin**. Each person needs a verified CalNet account first.

## Access levels

| | Viewer | Editor | Super admin |
| --- | :-: | :-: | :-: |
| See dashboard, users, catalogue, releases, settings, activity log | ✓ | ✓ | ✓ |
| Export to CSV (each export is logged) | ✓ | ✓ | ✓ |
| Add, edit, publish and delete foods and exercises | | ✓ | ✓ |
| Suspend and restore users | | ✓ | ✓ |
| Publish app releases, upload APKs, edit site settings | | ✓ | ✓ |
| Add admins, change their level, disable or remove them | | | ✓ |

Rules the database enforces no matter what the website does:

- Admins can't change their own access or remove themselves; there is always at least one active super admin.
- Admins can't be suspended (remove them from the team first). Suspending needs a reason.
- A suspended user is banned in Supabase Auth and signed out on every device; the app shows "This account has been suspended". Restoring lifts it. Their data is kept.
- The activity log is append-only: nobody can edit or delete entries, not even through the SQL Editor's API.
- Anyone (the app, the website) can read only **published** foods, exercises and releases, and the site settings. Drafts and everything else are admins-only.

## What the website reads

calnet.tech reads the newest published row in `app_releases` and the single row in `site_settings` when a page loads (see `apps/web/src/scripts/live-content.ts`). Until 0005 is run, or if the request fails, it shows the values in `apps/web/src/data`.

## APK uploads

0005 creates a public storage bucket `app-releases`. Only editors and super admins can upload. Supabase's upload limit applies (50 MB on the Free plan; Project Settings → Storage to raise it). For a larger APK, host it elsewhere (for example the EAS build link or a GitHub release) and paste the https link in the release form.

## Tested

The scripts were run against a real Postgres engine with Supabase's `auth` and `storage` schemas stubbed (0001, 0003, 0004 and 0005–0007, the new ones twice), checking 93 rules: every access level, suspension, team safeguards, log immutability, what anonymous visitors can read, and re-running safely on existing data.
