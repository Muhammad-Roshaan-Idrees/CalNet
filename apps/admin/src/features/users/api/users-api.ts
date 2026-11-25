import { recordActivity } from "@/features/activity/api/activity-api"
import type {
  User,
  UserRole,
  UserStatus,
  UserUpdateInput,
} from "@/features/users/user-schema"
import { simulateLatency } from "@/lib/mock-latency"
import { includesText, paginate } from "@/lib/pagination"
import { mockUsers } from "@/mocks/mock-users"

// TODO(supabase): replace with `profiles` queries; keep the same function signatures.
const usersTable = [...mockUsers]

export type UserListParams = {
  searchText: string
  role: UserRole | "all"
  status: UserStatus | "all"
  page: number
  pageSize?: number
}

export async function listUsers({ searchText, role, status, page, pageSize }: UserListParams) {
  await simulateLatency()

  const matchingUsers = usersTable.filter(
    (user) =>
      (role === "all" || user.role === role) &&
      (status === "all" || user.status === status) &&
      (includesText(user.fullName, searchText) || includesText(user.email, searchText))
  )

  return paginate(matchingUsers, page, pageSize)
}

export async function updateUser(userId: string, changes: UserUpdateInput): Promise<User> {
  await simulateLatency()

  const userIndex = usersTable.findIndex((user) => user.id === userId)
  const existingUser = usersTable[userIndex]
  if (!existingUser) throw new Error("This user no longer exists.")

  const updatedUser: User = { ...existingUser, ...changes }
  usersTable[userIndex] = updatedUser

  if (existingUser.status !== "suspended" && changes.status === "suspended") {
    recordActivity("user.suspended", updatedUser.fullName)
  } else if (existingUser.status === "suspended" && changes.status !== "suspended") {
    recordActivity("user.reactivated", updatedUser.fullName)
  } else {
    recordActivity("user.updated", updatedUser.fullName)
  }

  return updatedUser
}

export async function setUserSuspended(userId: string, suspended: boolean) {
  const user = usersTable.find((candidate) => candidate.id === userId)
  if (!user) throw new Error("This user no longer exists.")

  return updateUser(userId, {
    fullName: user.fullName,
    role: user.role,
    status: suspended ? "suspended" : "active",
  })
}

export type UserStats = {
  totalUsers: number
  activeUsers: number
  expertCount: number
  signupsLast7Days: number
  signupsPrevious7Days: number
  mealsLogged: number
  dailySignups: { date: string; signups: number }[]
  goalBreakdown: Record<User["goal"], number>
}

const SIGNUP_CHART_DAYS = 30
const MILLISECONDS_PER_DAY = 86_400_000

export async function getUserStats(): Promise<UserStats> {
  await simulateLatency()

  const now = Date.now()
  const daysSinceJoined = (user: User) =>
    Math.floor((now - new Date(user.joinedAt).getTime()) / MILLISECONDS_PER_DAY)

  const dailySignups = Array.from({ length: SIGNUP_CHART_DAYS }, (_, index) => {
    const daysAgo = SIGNUP_CHART_DAYS - 1 - index
    return {
      date: new Date(now - daysAgo * MILLISECONDS_PER_DAY).toISOString(),
      signups: usersTable.filter((user) => daysSinceJoined(user) === daysAgo).length,
    }
  })

  const goalBreakdown = { lose_weight: 0, maintain: 0, gain_muscle: 0 }
  for (const user of usersTable) goalBreakdown[user.goal] += 1

  return {
    totalUsers: usersTable.length,
    activeUsers: usersTable.filter((user) => user.status === "active").length,
    expertCount: usersTable.filter((user) => user.role === "expert").length,
    signupsLast7Days: usersTable.filter((user) => daysSinceJoined(user) < 7).length,
    signupsPrevious7Days: usersTable.filter((user) => {
      const days = daysSinceJoined(user)
      return days >= 7 && days < 14
    }).length,
    mealsLogged: usersTable.reduce((total, user) => total + user.mealsLogged, 0),
    dailySignups,
    goalBreakdown,
  }
}
