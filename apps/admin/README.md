# CalNet Admin

The admin console (CMS) for the CalNet apps. Admins use it to manage users, the Pakistani food catalogue, the admin team, and to review the activity log.

> **Status:** UI and data flow are complete on **fake in-memory data**. Each feature's `api/*-api.ts` file is the only place that needs to change when Supabase is connected.

## Stack

| Concern | Library |
| --- | --- |
| Build | Vite + React 19 + TypeScript |
| UI | Tailwind CSS v4, shadcn/ui (only the components in use; add more with `npx shadcn add <name>`), `sidebar-07` layout block |
| Routing | React Router (data router, lazy-loaded routes) |
| Server state | TanStack Query (+ Devtools in dev) |
| Forms | React Hook Form + Zod (`@hookform/resolvers/zod`) with shadcn `Field` |
| Charts | Recharts via shadcn `chart` |
| Theme | `next-themes` (light/dark), Forest & Sage palette shared with `apps/mobile` |

## Getting started

```bash
cp .env.example .env   # fill in the Supabase values (not read yet: the app still uses mocks)
npm install
npm run dev        # http://localhost:5173
npm run lint
npm run typecheck
npm run build
```

Sign in at `/sign-in` with any email and a 12+ character password (demo only).

## Screens

| Route | Screen | What it shows |
| --- | --- | --- |
| `/` | Dashboard | KPIs, 30-day sign-ups, goal breakdown, recent activity, drafts to review |
| `/users` | Users | Search, role/status filters, edit sheet, suspend/reactivate |
| `/foods` | Food catalogue | Search (English/Urdu), category + status filters, add/edit sheet, delete |
| `/activity` | Activity log | Every admin change grouped by day, filter by area |
| `/team` | Admin team | Viewer/Editor/Root access levels, invite dialog |
| `/sign-in` | Sign in | Zod-validated form (mock auth) |

Filters, search and page number live in the URL, so filtered views can be bookmarked and shared.

## Folder structure

```
src/
  app/                 router, providers, QueryClient
  components/
    ui/                shadcn/ui (generated, do not hand-edit)
    layout/            sidebar-07 shell, header, page header, error page
    data-table/        search, filters, pagination, skeleton/empty rows
  features/<feature>/
    <feature>-schema.ts   zod schemas, types, labels
    api/<feature>-api.ts  data access (mock today, Supabase later)
    api/<feature>-queries.ts  query keys, queryOptions, mutations
    components/          feature components
    pages/               route screens
  hooks/               shared hooks
  lib/                 formatting, pagination, mock latency
  mocks/               deterministic fake data
```

## Connecting Supabase

1. Add `@supabase/supabase-js` and a `src/lib/supabase-client.ts`.
2. Rewrite the functions in each `features/*/api/*-api.ts` (look for `TODO(supabase)`); keep the same signatures and return types, and the pages, hooks and forms keep working.
3. Replace the mock `signIn` in `features/auth/pages/sign-in-page.tsx` and add a session check loader on the shell route in `app/router.tsx`.
4. Delete `src/mocks/` and `src/lib/mock-latency.ts`.

See [CONVENTIONS.md](CONVENTIONS.md) for naming and code rules.
