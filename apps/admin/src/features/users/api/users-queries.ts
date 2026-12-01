import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { listUsers, setUserSuspended, type UserListParams } from "@/features/users/api/users-api"

export const userKeys = {
  all: ["users"] as const,
  list: (params: UserListParams) => [...userKeys.all, "list", params] as const,
}

export function userListQuery(params: UserListParams) {
  return queryOptions({
    queryKey: userKeys.list(params),
    queryFn: () => listUsers(params),
    placeholderData: keepPreviousData,
  })
}

export function useSetUserSuspended() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, suspend, reason }: { userId: string; suspend: boolean; reason?: string; name: string }) =>
      setUserSuspended(userId, suspend, reason),
    onSuccess: (_, { suspend, name }) => {
      toast.success(suspend ? `${name} is suspended and signed out everywhere.` : `${name} can sign in again.`)
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: userKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["activity"] }),
      ])
    },
    onError: (error) => toast.error(error.message),
  })
}
