import { StatusBadge, type StatusTone } from "@/components/status-badge"
import { USER_STATUS_LABELS, type UserStatus } from "@/features/users/user-schema"

const STATUS_TONES: Record<UserStatus, StatusTone> = {
  active: "success",
  incomplete: "neutral",
  unverified: "warning",
  suspended: "danger",
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <StatusBadge tone={STATUS_TONES[status]}>{USER_STATUS_LABELS[status]}</StatusBadge>
}
