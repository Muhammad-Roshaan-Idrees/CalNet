import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { deleteRelease, listReleases, saveRelease, setReleasePublished } from "@/features/releases/api/releases-api"
import type { Release, ReleaseFormValues } from "@/features/releases/release-schema"

export const releaseKeys = {
  all: ["releases"] as const,
  list: () => [...releaseKeys.all, "list"] as const,
}

export function releaseListQuery() {
  return queryOptions({ queryKey: releaseKeys.list(), queryFn: listReleases })
}

function useInvalidateReleases() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: releaseKeys.all }),
      queryClient.invalidateQueries({ queryKey: ["activity"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ])
}

export function useSaveRelease() {
  const invalidate = useInvalidateReleases()
  return useMutation({
    mutationFn: ({ releaseId, values }: { releaseId?: string; values: ReleaseFormValues }) => saveRelease(releaseId, values),
    onSuccess: (release, { releaseId }) => {
      toast.success(releaseId ? `Saved version ${release.version}.` : `Added version ${release.version}${release.isPublished ? "" : " as a draft"}.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useSetReleasePublished() {
  const invalidate = useInvalidateReleases()
  return useMutation({
    mutationFn: ({ release, isPublished }: { release: Release; isPublished: boolean }) => setReleasePublished(release.id, isPublished),
    onSuccess: (_, { release, isPublished }) => {
      toast.success(isPublished ? `Version ${release.version} is published.` : `Version ${release.version} is hidden from the website.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useDeleteRelease() {
  const invalidate = useInvalidateReleases()
  return useMutation({
    mutationFn: (release: Release) => deleteRelease(release.id),
    onSuccess: (_, release) => {
      toast.success(`Deleted version ${release.version}.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}
