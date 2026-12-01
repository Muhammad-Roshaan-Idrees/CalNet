import { Fragment } from "react"
import { Link, Outlet, useMatches } from "react-router"

import type { RouteHandle } from "@/app/router"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { GlobalSearch } from "@/components/layout/global-search"
import { RefreshButton } from "@/components/layout/refresh-button"
import { RoleBadge } from "@/components/layout/role-badge"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"

function isRouteHandle(handle: unknown): handle is RouteHandle {
  return typeof handle === "object" && handle !== null && "breadcrumb" in handle
}

function RouteBreadcrumbs() {
  const crumbs = useMatches().filter((match) => isRouteHandle(match.handle))

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className="hidden md:block">
          <BreadcrumbLink asChild>
            <Link to="/">CalNet</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {crumbs.map((match) => (
          <Fragment key={match.id}>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>{(match.handle as RouteHandle).breadcrumb}</BreadcrumbPage>
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export function AppShell() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b bg-background/90 backdrop-blur-sm transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex flex-1 items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
            <RouteBreadcrumbs />
          </div>
          <div className="flex items-center gap-1.5 px-4">
            <GlobalSearch />
            <RefreshButton />
            <RoleBadge />
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
