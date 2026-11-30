# CalNet

CalNet helps users manage nutrition and fitness in one place: it calculates daily calorie and macro targets, tracks food and workouts, and (in part 2) connects users with experts.

## Repository layout

```
calnet/
  apps/
    mobile/     user app: Expo + React Native + Expo Router
    admin/      admin panel: React + Vite + shadcn/ui + TanStack Query (admin.calnet.tech)
    web/        public website: Astro + Tailwind (calnet.tech)
  supabase/     SQL migrations and email templates (run in the Supabase dashboard)
  docs/         setup guides (auth-setup.md: Supabase settings, APK builds, test checklist)
  .claude/      Claude Code project settings
  package.json  convenience scripts for both apps
```

Each app is independent: its own `package.json`, lockfile, `.env.example` and README.

| App | Docs |
| --- | --- |
| Mobile | [apps/mobile/README.md](apps/mobile/README.md) |
| Admin | [apps/admin/README.md](apps/admin/README.md), [apps/admin/CONVENTIONS.md](apps/admin/CONVENTIONS.md) |
| Website | [apps/web/README.md](apps/web/README.md), [docs/website-deploy.md](docs/website-deploy.md) |

## Quick start

```bash
npm run install:all   # installs both apps
npm run mobile        # Expo dev server
npm run admin         # admin panel at http://localhost:5173
npm run web           # website at http://localhost:4321
npm run lint
npm run typecheck
```

## Environment

Copy `.env.example` to `.env` in each app and fill in the Supabase project URL and publishable key (Supabase → Project Settings → API Keys). Never put the secret / `service_role` key in either app. `.env` files are git-ignored. Full auth setup: [docs/auth-setup.md](docs/auth-setup.md).

## Scope

- **Part 1 (now):** auth, profile and targets, nutrition (food catalogue, diary, daily summary), fitness (exercise library, weekly plans, workout tracking), admin panel.
- **Part 2:** expert consultation, AI food scanning, AI recommendations.
