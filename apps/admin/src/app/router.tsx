import { createBrowserRouter } from "react-router"

import { AppLoadingScreen } from "@/components/layout/app-loading-screen"
import { AppShell } from "@/components/layout/app-shell"
import { RouteErrorPage } from "@/components/layout/route-error-page"

export type RouteHandle = { breadcrumb: string }

// Pages are lazy-loaded so each screen ships as its own chunk.
// TODO(supabase): add a loader on the shell route that redirects to /sign-in without a session.
export const router = createBrowserRouter([
  {
    path: "/sign-in",
    HydrateFallback: AppLoadingScreen,
    lazy: async () => ({ Component: (await import("@/features/auth/pages/sign-in-page")).SignInPage }),
  },
  {
    path: "/",
    Component: AppShell,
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
        path: "foods",
        handle: { breadcrumb: "Food catalogue" },
        lazy: async () => ({
          Component: (await import("@/features/foods/pages/food-catalog-page")).FoodCatalogPage,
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
