import {
  ActivityIcon,
  DumbbellIcon,
  InboxIcon,
  LayoutDashboardIcon,
  PackageIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UsersIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"

export type NavigationLink = {
  title: string
  url: string
}

export type NavigationItem = NavigationLink & {
  icon: LucideIcon
}

export type NavigationGroup = {
  label: string
  items: NavigationItem[]
}

export const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", url: "/", icon: LayoutDashboardIcon }],
  },
  {
    label: "Manage",
    items: [
      {
        title: "Users",
        url: "/users",
        icon: UsersIcon,
      },
      {
        title: "Inbox",
        url: "/inbox",
        icon: InboxIcon,
      },
      {
        title: "Food catalogue",
        url: "/foods",
        icon: UtensilsIcon,
      },
      { title: "Exercise library", url: "/exercises", icon: DumbbellIcon },
    ],
  },
  {
    label: "Website",
    items: [
      { title: "App releases", url: "/releases", icon: PackageIcon },
      { title: "Site settings", url: "/settings", icon: SlidersHorizontalIcon },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Activity log", url: "/activity", icon: ActivityIcon },
      { title: "Admin team", url: "/team", icon: ShieldCheckIcon },
    ],
  },
]