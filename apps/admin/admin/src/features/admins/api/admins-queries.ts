import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { activityKeys } from "@/features/activity/api/activity-queries"
import { ADMIN_LEVEL_LABELS, type AdminLevel } from "@/features/admins/admin-schema"
import { changeAdminLevel, inviteAdmin, listAdmins } from "@/features/admins/api/admins-api"

export const adminKeys = {
  all: ["admins"] as const,
}

export function adminListQuery() {
  return queryOptions({ queryKey: adminKeys.all, queryFn: listAdmins })
}

function useInvalidateAdmins() {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.all }),
      queryClient.invalidateQueries({ queryKey: activityKeys.all }),
    ])
}

export function useInviteAdmin() {
  const invalidateAdmins = useInvalidateAdmins()

  return useMutation({
    mutationFn: inviteAdmin,
    onSuccess: (admin) => {
      toast.success(`Invitation sent to ${admin.email}.`)
      return invalidateAdmins()
    },
  })
}

export function useChangeAdminLevel() {
  const invalidateAdmins = useInvalidateAdmins()

  return useMutation({
    mutationFn: ({ adminId, level }: { adminId: string; level: AdminLevel }) =>
      changeAdminLevel(adminId, level),
    onSuccess: (admin) => {
      toast.success(`${admin.email} is now ${ADMIN_LEVEL_LABELS[admin.level]}.`)
      return invalidateAdmins()
    },
    onError: (error) => toast.error(error.message),
  })
}
