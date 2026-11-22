# CalNet
Track your food in real portions, follow a plan made for you, and talk to verified experts.

## Project structure

npm workspaces monorepo:

```
apps/
  mobile/    React Native + Expo + TypeScript (Expo Router)
  admin/     React (Vite) + TypeScript
  api/       Express + TypeScript
packages/
  shared/    Shared TypeScript interfaces, zod schemas and constants
```

## Setup

```powershell
npm install
```

Copy each `.env.example` to `.env` in `apps/api` and `apps/mobile` and adjust the values.

## Running

```powershell
npm run api      # Express on http://localhost:4000
npm run admin    # Vite on http://localhost:5173 (proxies /api to the API)
npm run mobile   # Expo dev server
```

### Reaching the API from the mobile app

`localhost` on a phone or emulator means the device itself, not your PC. Set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env`:

| Where the app runs | URL |
|---|---|
| Web / iOS simulator | `http://localhost:4000` |
| Android emulator | `http://10.0.2.2:4000` |
| Physical phone (Expo Go) | `http://<your PC's Wi-Fi IPv4>:4000` (from `ipconfig`) |

## Checks

```powershell
npm run typecheck
npm run lint
```
