# CalNet Admin


The admin console for CalNet, served at **admin.calnet.tech** (reachable by URL only; the public site doesn't link to it). Admins manage users, the food and exercise catalogues, the app release offered on calnet.tech, the site settings and the admin team, and can review every change in the activity log.

All data comes from Supabase. The rules (who may see or change what) are enforced by the database in [`supabase/migrations/0005_admin_panel.sql`](../../supabase/migrations/0005_admin_panel.sql); this website only hides what a person can't use. See [`supabase/README.md`](../../supabase/README.md) for the one-time setup and the access levels.

## Stack

| Concern | Library |
| --- | --- |
| Build | Vite + React 19 + TypeScript |
| Data | `@supabase/supabase-js` (publishable key only) |
| UI | Tailwind CSS v4, shadcn/ui, `sidebar-07` layout block |
| Routing | React Router (data router, lazy-loaded routes, signed-in guard) |
| Server state | TanStack Query (+ Devtools in dev) |
| Forms | React Hook Form + Zod with shadcn `Field` |
| Charts | Recharts via shadcn `chart` |
| Theme | `next-themes` (light default, dark), Deep Teal & Leaf palette shared with the app and calnet.tech |

## Getting started

```bash
cp .env.example .env   # VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (publishable key)
npm install
npm run dev            # http://localhost:5173
npm run lint
npm run typecheck
npm run build
```

Sign in with a CalNet account that is on the admin team (see `supabase/README.md` → Admin panel setup). Anyone else is refused, and an admin who is disabled or removed loses access the next time a page loads.

## Access levels

| | Viewer | Editor | Super admin |
| --- | :-: | :-: | :-: |
| View and monitor everything, export CSV | ✓ | ✓ | ✓ |
| Edit catalogue, suspend users, releases, site settings | | ✓ | ✓ |
| Manage the admin team | | | ✓ |

Viewers open the same forms in read-only mode. The header always shows the signed-in access level.

## Screens

| Route | Screen | What it does |
| --- | --- | --- |
| `/` | Dashboard | 8 stat cards (users, new, active, setup, average target, unverified, suspended, catalogue), 30-day sign-ups, goals, funnel, activity levels, countries, recent activity, release, team. Refreshes every minute |
| `/users` | Users | Search, status filter (active, setup not finished, email not verified, suspended), details, suspend/restore with a reason, CSV |
| `/foods` | Food catalogue | Per-100 g nutrition with several servings, English/Urdu search, drafts, publish/unpublish, delete, CSV |
| `/exercises` | Exercise library | Muscle group, equipment, level, MET, steps, drafts, publish/unpublish, delete, CSV |
| `/releases` | App releases | Version, date, APK upload or link, size, Android version, Play Store link, notes; newest published is live on calnet.tech |
| `/settings` | Site settings | Contact, support and privacy emails, optional announcement banner on calnet.tech |
| `/activity` | Activity log | Every admin change, grouped by day, filter by area, CSV |
| `/team` | Admin team | Add by email, change level, disable/enable, remove |
| `/sign-in` | Sign in | Email and password; non-admins are refused |

Top bar: **Search** (Ctrl/⌘ K) finds any screen, user, food, exercise, release or admin; **Refresh** reloads everything on screen and re-checks your access.

Filters, search and page number live in the URL, so filtered views can be bookmarked and shared.

## Deploy (Vercel, admin.calnet.tech)

1. New Vercel project from this repository, **Root Directory `apps/admin`** (framework: Vite).
2. Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the publishable key, same values as the app).
3. Add the domain `admin.calnet.tech` (a CNAME record at your DNS provider, as Vercel shows).
4. Supabase → Authentication → URL Configuration: no change needed (the console signs in with email and password).

`vercel.json` adds the single-page-app rewrite and strict security headers (CSP allows only this site and `*.supabase.co`), and tells search engines not to index the console.

## Folder structure

```
src/
  app/                 router, providers, QueryClient
  components/
    ui/                shadcn/ui (generated, do not hand-edit)
    layout/            sidebar shell, guard, role badge, page header, error page
    data-table/        search, filters, pagination, export, skeleton/empty/error states
    form/              text, number, select and switch fields for React Hook Form
  features/<feature>/
    <feature>-schema.ts       types, zod schemas, labels
    api/<feature>-api.ts      Supabase calls, row mapping
    api/<feature>-queries.ts  query keys, queryOptions, mutations
    components/ pages/
  hooks/               shared hooks
  lib/                 supabase client, error messages, CSV, formatting, pagination
```

See [CONVENTIONS.md](CONVENTIONS.md) for naming and code rules.
