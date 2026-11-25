import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import { activityKeys } from "@/features/activity/api/activity-queries"
import {
  getUserStats,
  listUsers,
  setUserSuspended,
  updateUser,
  type UserListParams,
} from "@/features/users/api/users-api"
import type { UserUpdateInput } from "@/features/users/user-schema"

export const userKeys = {
  all: ["users"] as const,
  list: (params: UserListParams) => [...userKeys.all, "list", params] as const,
  stats: () => [...userKeys.all, "stats"] as const,
}

export function userListQuery(params: UserListParams) {
  return queryOptions({
    queryKey: userKeys.list(params),
    queryFn: () => listUsers(params),
    placeholderData: keepPreviousData,
  })
}

export function userStatsQuery() {
  return queryOptions({ queryKey: userKeys.stats(), queryFn: getUserStats })
}

function useInvalidateUsers() {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: userKeys.all }),
      queryClient.invalidateQueries({ queryKey: activityKeys.all }),
    ])
}

export function useUpdateUser() {
  const invalidateUsers = useInvalidateUsers()

  return useMutation({
    mutationFn: ({ userId, changes }: { userId: string; changes: UserUpdateInput }) =>
      updateUser(userId, changes),
    onSuccess: (user) => {
      toast.success(`Saved changes to ${user.fullName}.`)
      return invalidateUsers()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useSetUserSuspended() {
  const invalidateUsers = useInvalidateUsers()

  return useMutation({
    mutationFn: ({ userId, suspended }: { userId: string; suspended: boolean }) =>
      setUserSuspended(userId, suspended),
    onSuccess: (user) => {
      toast.success(
        user.status === "suspended"
          ? `${user.fullName} is suspended and can't sign in.`
          : `${user.fullName} can sign in again.`
      )
      return invalidateUsers()
    },
    onError: (error) => toast.error(error.message),
  })
}
