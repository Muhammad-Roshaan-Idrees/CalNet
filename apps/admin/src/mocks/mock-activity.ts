import type { ActivityAction, ActivityEntry } from "@/features/activity/activity-schema"
import { mockFoods } from "@/mocks/mock-foods"
import { mockUsers } from "@/mocks/mock-users"
import { createSeededRandom, daysAgo } from "@/mocks/seeded-random"

const ACTIVITY_COUNT = 56
const ACTORS = ["Roshaan Idrees", "Hira Siddiqui", "Usman Raza"] as const

const WEIGHTED_ACTIONS: ActivityAction[] = [
  "food.created", "food.updated", "food.updated", "food.published", "food.deleted",
  "user.updated", "user.suspended", "user.reactivated", "admin.signed_in", "admin.signed_in",
]

function buildMockActivity(): ActivityEntry[] {
  const random = createSeededRandom(77)

  return Array.from({ length: ACTIVITY_COUNT }, (_, index) => {
    const action = random.pick(WEIGHTED_ACTIONS)
    const actorName = random.pick(ACTORS)
    const targetLabel = action.startsWith("food")
      ? random.pick(mockFoods).name
      : action.startsWith("user")
        ? random.pick(mockUsers).fullName
        : "Admin panel"

    return {
      id: `act_${String(index + 1).padStart(4, "0")}`,
      actorName,
      action,
      targetLabel,
      createdAt: daysAgo(Math.floor(index / 5), random.integer(0, 600)),
    }
  }).sort((first, second) => second.createdAt.localeCompare(first.createdAt))
}

export const mockActivity: ActivityEntry[] = buildMockActivity()
