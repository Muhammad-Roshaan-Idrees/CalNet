import {
  ActivityIcon,
  LayoutDashboardIcon,
  ShieldCheckIcon,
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
  /** Shortcut links into filtered views of the same page (sidebar-07 sub-menu). */
  shortcuts?: NavigationLink[]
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
        shortcuts: [
          { title: "All users", url: "/users" },
          { title: "Experts", url: "/users?role=expert" },
          { title: "Suspended", url: "/users?status=suspended" },
        ],
      },
      {
        title: "Food catalogue",
        url: "/foods",
        icon: UtensilsIcon,
        shortcuts: [
          { title: "All foods", url: "/foods" },
          { title: "Drafts", url: "/foods?status=draft" },
        ],
      },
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
