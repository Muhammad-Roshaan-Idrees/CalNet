import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import type { AdminMember } from "@/features/admins/admin-schema"
import { addAdmin, listAdmins, removeAdmin, updateAdmin } from "@/features/admins/api/admins-api"
import { ADMIN_ROLE_LABELS, type AdminRole } from "@/features/auth/auth-schema"

export const adminKeys = {
  all: ["admins"] as const,
  list: () => [...adminKeys.all, "list"] as const,
}

export function adminListQuery() {
  return queryOptions({ queryKey: adminKeys.list(), queryFn: listAdmins })
}

function useInvalidateAdmins() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.all }),
      queryClient.invalidateQueries({ queryKey: ["activity"] }),
      queryClient.invalidateQueries({ queryKey: ["users"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ])
}

export function useAddAdmin() {
  const invalidate = useInvalidateAdmins()
  return useMutation({
    mutationFn: addAdmin,
    onSuccess: (_, { email, role }) => {
      toast.success(`${email} can now sign in here as ${ADMIN_ROLE_LABELS[role]}.`)
      return invalidate()
    },
  })
}

export function useUpdateAdmin() {
  const invalidate = useInvalidateAdmins()
  return useMutation({
    mutationFn: ({ admin, role, isActive }: { admin: AdminMember; role?: AdminRole; isActive?: boolean }) =>
      updateAdmin(admin.userId, { role, isActive }),
    onSuccess: (_, { admin, role, isActive }) => {
      if (role) toast.success(`${admin.fullName} is now ${ADMIN_ROLE_LABELS[role]}.`)
      else toast.success(isActive ? `${admin.fullName} can sign in again.` : `${admin.fullName} can no longer sign in here.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useRemoveAdmin() {
  const invalidate = useInvalidateAdmins()
  return useMutation({
    mutationFn: (admin: AdminMember) => removeAdmin(admin.userId),
    onSuccess: (_, admin) => {
      toast.success(`${admin.fullName} was removed from the admin team.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}
