import { ChevronRightIcon } from "lucide-react"
import { Link, useLocation } from "react-router"

import type { NavigationGroup, NavigationItem } from "@/components/layout/navigation"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

function useIsCurrent() {
  const location = useLocation()
  const currentUrl = `${location.pathname}${location.search}`

  return {
    isCurrentPage: (url: string) => location.pathname === url.split("?")[0],
    isCurrentLink: (url: string) => currentUrl === url,
  }
}

function NavItemWithShortcuts({ item }: { item: NavigationItem }) {
  const { isCurrentPage, isCurrentLink } = useIsCurrent()
  const isActive = isCurrentPage(item.url)

  return (
    <Collapsible asChild defaultOpen={isActive} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title} isActive={isActive}>
            <item.icon />
            <span>{item.title}</span>
            <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.shortcuts?.map((shortcut) => (
              <SidebarMenuSubItem key={shortcut.url}>
                <SidebarMenuSubButton asChild isActive={isCurrentLink(shortcut.url)}>
                  <Link to={shortcut.url}>
                    <span>{shortcut.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function NavItemLink({ item }: { item: NavigationItem }) {
  const { isCurrentPage } = useIsCurrent()

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={item.title} isActive={isCurrentPage(item.url)}>
        <Link to={item.url}>
          <item.icon />
          <span>{item.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

export function NavMain({ groups }: { groups: NavigationGroup[] }) {
  return groups.map((group) => (
    <SidebarGroup key={group.label}>
      <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
      <SidebarMenu>
        {group.items.map((item) =>
          item.shortcuts ? (
            <NavItemWithShortcuts key={item.url} item={item} />
          ) : (
            <NavItemLink key={item.url} item={item} />
          )
        )}
      </SidebarMenu>
    </SidebarGroup>
  ))
}
