import type { ComponentProps } from "react"
import { Link } from "react-router"

import { CalnetLogo } from "@/components/layout/calnet-logo"
import { NavMain } from "@/components/layout/nav-main"
import { NavUser } from "@/components/layout/nav-user"
import { NAVIGATION_GROUPS } from "@/components/layout/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { CURRENT_ADMIN } from "@/mocks/mock-admins"

/** Based on the shadcn `sidebar-07` block: collapses to icons on desktop, sheet on mobile. */
export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <CalnetLogo className="size-4.5" />
                </div>
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate font-heading text-sm font-bold">CalNet</span>
                  <span className="truncate text-xs text-muted-foreground">Admin console</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={NAVIGATION_GROUPS} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={CURRENT_ADMIN} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
