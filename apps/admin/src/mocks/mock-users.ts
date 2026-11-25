import type { User, UserRole, UserStatus } from "@/features/users/user-schema"
import { NUTRITION_GOALS } from "@/features/users/user-schema"
import { createSeededRandom, daysAgo } from "@/mocks/seeded-random"

const USER_COUNT = 64

const FIRST_NAMES = [
  "Ayesha", "Hamza", "Fatima", "Bilal", "Zainab", "Usman", "Hira", "Ali",
  "Maryam", "Saad", "Iqra", "Ahmed", "Sana", "Hassan", "Mahnoor", "Omar",
  "Areeba", "Danish", "Noor", "Taha", "Mehwish", "Fahad", "Kinza", "Zain",
] as const

const LAST_NAMES = [
  "Khan", "Malik", "Qureshi", "Siddiqui", "Butt", "Raza", "Sheikh", "Chaudhry",
  "Mirza", "Iqbal", "Hussain", "Javed", "Abbasi", "Farooq", "Shah", "Anwar",
] as const

const CITIES = [
  "Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Sialkot",
] as const

function pickRole(roll: number): UserRole {
  if (roll < 0.04) return "admin"
  if (roll < 0.16) return "expert"
  return "customer"
}

function pickStatus(roll: number): UserStatus {
  if (roll < 0.07) return "suspended"
  if (roll < 0.18) return "unverified"
  return "active"
}

function buildMockUsers(): User[] {
  const random = createSeededRandom(2026)

  return Array.from({ length: USER_COUNT }, (_, index) => {
    const firstName = random.pick(FIRST_NAMES)
    const lastName = random.pick(LAST_NAMES)
    const joinedDaysAgo = random.integer(0, 120)
    const status = pickStatus(random.next())

    return {
      id: `usr_${String(index + 1).padStart(4, "0")}`,
      fullName: `${firstName} ${lastName}`,
      email: `${firstName}.${lastName}${index + 1}@example.com`.toLowerCase(),
      city: random.pick(CITIES),
      role: pickRole(random.next()),
      status,
      goal: random.pick(NUTRITION_GOALS),
      mealsLogged: status === "unverified" ? 0 : random.integer(3, 420),
      joinedAt: daysAgo(joinedDaysAgo, random.integer(0, 1_400)),
      lastActiveAt: daysAgo(Math.min(joinedDaysAgo, random.integer(0, 14)), random.integer(0, 1_400)),
    }
  }).sort((first, second) => second.joinedAt.localeCompare(first.joinedAt))
}

export const mockUsers: User[] = buildMockUsers()
