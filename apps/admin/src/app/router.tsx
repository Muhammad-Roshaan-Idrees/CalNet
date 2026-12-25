import { createBrowserRouter } from "react-router"

import { AppLoadingScreen } from "@/components/layout/app-loading-screen"
import { GuardedShell } from "@/components/layout/guarded-shell"
import { RouteErrorPage } from "@/components/layout/route-error-page"

export type RouteHandle = { breadcrumb: string }

// Pages are lazy-loaded so each screen ships as its own chunk. Everything under "/" needs
// a signed-in admin; the database checks the role again on every request.
export const router = createBrowserRouter([
  {
    path: "/sign-in",
    HydrateFallback: AppLoadingScreen,
    lazy: async () => ({ Component: (await import("@/features/auth/pages/sign-in-page")).SignInPage }),
  },
  {
    path: "/",
    Component: GuardedShell,
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: AppLoadingScreen,
    children: [
      {
        index: true,
        handle: { breadcrumb: "Dashboard" },
        lazy: async () => ({
          Component: (await import("@/features/dashboard/pages/dashboard-page")).DashboardPage,
        }),
      },
      {
        path: "users",
        handle: { breadcrumb: "Users" },
        lazy: async () => ({ Component: (await import("@/features/users/pages/users-page")).UsersPage }),
      },
      {
        path: "inbox",
        handle: { breadcrumb: "Inbox" },
        lazy: async () => ({
          Component: (await import("@/features/inbox/pages/inbox-page")).InboxPage,
        }),
      },
      {
        path: "foods",
        handle: { breadcrumb: "Food catalogue" },
        lazy: async () => ({
          Component: (await import("@/features/foods/pages/food-catalog-page")).FoodCatalogPage,
        }),
      },
      {
        path: "exercises",
        handle: { breadcrumb: "Exercise library" },
        lazy: async () => ({
          Component: (await import("@/features/exercises/pages/exercise-library-page")).ExerciseLibraryPage,
        }),
      },
      {
        path: "releases",
        handle: { breadcrumb: "App releases" },
        lazy: async () => ({
          Component: (await import("@/features/releases/pages/releases-page")).ReleasesPage,
        }),
      },
      {
        path: "settings",
        handle: { breadcrumb: "Site settings" },
        lazy: async () => ({
          Component: (await import("@/features/settings/pages/site-settings-page")).SiteSettingsPage,
        }),
      },
      {
        path: "activity",
        handle: { breadcrumb: "Activity log" },
        lazy: async () => ({
          Component: (await import("@/features/activity/pages/activity-log-page")).ActivityLogPage,
        }),
      },
      {
        path: "team",
        handle: { breadcrumb: "Admin team" },
        lazy: async () => ({
          Component: (await import("@/features/admins/pages/admin-team-page")).AdminTeamPage,
        }),
      },
      { path: "*", Component: RouteErrorPage, handle: { breadcrumb: "Not found" } },
    ],
  },
])