# CalNet Mobile

The CalNet user app (Expo + React Native + Expo Router). Users sign up, set their profile, get calorie and macro targets, log food and track workouts.

> **Status:** onboarding, auth and profile setup screens are built. The Today, Nutrition, Fitness and Profile tabs are placeholders. Data runs on **in-memory mocks**; each feature's `api/` folder is the only code that changes when Supabase is connected.

## Getting started

```bash
cp .env.example .env   # fill in the Supabase values (not read yet: the app still uses mocks)
npm install
npm start              # then press a (Android), i (iOS) or w (web)
npm run lint
npm run typecheck
```

Demo sign-in: `demo@calnet.app` (password in `src/features/auth/data/mock-users.ts`).

## Folder structure

```
assets/images/            app-icon/, brand/, onboarding/
src/
  app/                    Expo Router routes ONLY (thin files that render a feature screen)
    (auth)/               signed-out screens: welcome, onboarding, sign-in, sign-up, password reset
    (app)/(tabs)/         signed-in tabs: Today, Nutrition, Fitness, Profile
    verify-email.tsx, profile-setup.tsx, _layout.tsx (route guards)
  components/
    ui/                   shared design-system components (AppButton, AppInput, Screen…)
    brand/                logo
  features/<feature>/     everything one feature owns:
    api/                  data access (mock today, Supabase later)
    components/           feature-only components
    data/                 static seed and mock data
    lib/                  pure logic and helpers (math, storage, formatting)
    providers/            React context providers and stores
    screens/              full screens rendered by routes in src/app
    <feature>-types.ts    types
    <feature>-schema.ts   zod validation schemas
  hooks/                  shared hooks
  lib/                    shared helpers (dates, validation, mock network)
  theme/                  colors, spacing, typography, motion tokens
```

Features: `auth`, `onboarding`, `profile`, `nutrition`, `fitness`, `splash`, `app-shell`.

## Rules

- Routes in `src/app/` stay thin; screen code lives in `features/<feature>/screens/`.
- New screens should read data through `api/`, not from `data/` directly. (The nutrition provider and the signed-in layout still read seed data directly; those reads move to `api/` when Supabase is connected.)
- A feature may import another feature's public files (types, lib, providers), but never its `screens/`.
- Components are PascalCase files; everything else is kebab-case.
- See [AGENTS.md](AGENTS.md) for Expo-specific rules (always `npx expo install` for packages).
