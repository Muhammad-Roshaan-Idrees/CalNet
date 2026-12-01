import { useQuery } from "@tanstack/react-query"
import {
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  MoreHorizontalIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { DataPanel } from "@/components/data-table/data-panel"
import { QueryErrorRow } from "@/components/data-table/query-error"
import { TableSkeletonRows } from "@/components/data-table/table-skeleton-rows"
import { PageHeader } from "@/components/layout/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { usePermissions } from "@/features/auth/auth-context"
import { releaseListQuery, useDeleteRelease, useSetReleasePublished } from "@/features/releases/api/releases-queries"
import { ReleaseFormSheet } from "@/features/releases/components/release-form-sheet"
import { liveRelease, type Release } from "@/features/releases/release-schema"
import { formatDate } from "@/lib/format"

const COLUMN_COUNT = 5
const WEBSITE_DOWNLOAD_URL = "https://calnet.tech/download"

export function ReleasesPage() {
  const { canEdit } = usePermissions()
  const releasesQuery = useQuery(releaseListQuery())
  const setPublished = useSetReleasePublished()
  const deleteRelease = useDeleteRelease()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [releaseInForm, setReleaseInForm] = useState<Release | null>(null)
  const [releaseToDelete, setReleaseToDelete] = useState<Release | null>(null)

  const releases = releasesQuery.data
  const live = releases ? liveRelease(releases) : null

  function openForm(release: Release | null) {
    setReleaseInForm(release)
    setIsFormOpen(true)
  }

  const addButton = canEdit ? (
    <Button onClick={() => openForm(null)}>
      <PlusIcon data-icon="inline-start" />
      Add release
    </Button>
  ) : null

  return (
    <>
      <PageHeader
        title="App releases"
        description="The Android build calnet.tech offers. The newest published release is the one people download."
        actions={
          <>
            <Button variant="outline" asChild>
              <a href={WEBSITE_DOWNLOAD_URL} target="_blank" rel="noreferrer">
                <ExternalLinkIcon data-icon="inline-start" />
                View download page
              </a>
            </Button>
            {addButton}
          </>
        }
      />

      <DataPanel>
        {releasesQuery.isError ? <QueryErrorRow error={releasesQuery.error} onRetry={() => releasesQuery.refetch()} /> : null}

        {releasesQuery.isSuccess && releases?.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PackageIcon />
              </EmptyMedia>
              <EmptyTitle>No releases yet</EmptyTitle>
              <EmptyDescription>
                Until you publish one, the website shows the version written into its code.
              </EmptyDescription>
            </EmptyHeader>
            {addButton ? <EmptyContent>{addButton}</EmptyContent> : null}
          </Empty>
        ) : null}

        {releasesQuery.isPending || (releases && releases.length > 0) ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version</TableHead>
                <TableHead className="hidden sm:table-cell">Released</TableHead>
                <TableHead className="hidden md:table-cell">Download</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {releasesQuery.isPending ? <TableSkeletonRows columnCount={COLUMN_COUNT} rowCount={3} /> : null}
              {releases?.map((release) => (
                <TableRow key={release.id} className="cursor-pointer" onClick={() => openForm(release)}>
                  <TableCell>
                    <div className="grid leading-tight">
                      <span className="flex items-center gap-2 font-medium tabular-nums">
                        {release.version}
                        {release.id === live?.id ? <Badge>Live on calnet.tech</Badge> : null}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {release.notes.length} {release.notes.length === 1 ? "note" : "notes"} · Android {release.minAndroid}+
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">{formatDate(release.releasedAt)}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {release.apkUrl ? (
                      <a
                        href={release.apkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-foreground underline-offset-4 hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        APK{release.sizeMb ? ` · ${release.sizeMb} MB` : ""}
                        <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
                      </a>
                    ) : release.playStoreUrl ? (
                      "Google Play only"
                    ) : (
                      "No file yet"
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge tone={release.isPublished ? "success" : "neutral"}>
                      {release.isPublished ? "Published" : "Draft"}
                    </StatusBadge>
                  </TableCell>
                  <TableCell onClick={(event) => event.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for version ${release.version}`}>
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openForm(release)}>
                          {canEdit ? <PencilIcon /> : <EyeIcon />}
                          {canEdit ? "Edit" : "View"}
                        </DropdownMenuItem>
                        {canEdit ? (
                          <>
                            <DropdownMenuItem onSelect={() => setPublished.mutate({ release, isPublished: !release.isPublished })}>
                              {release.isPublished ? <EyeOffIcon /> : <EyeIcon />}
                              {release.isPublished ? "Unpublish" : "Publish"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setReleaseToDelete(release)}>
                              <Trash2Icon />
                              Delete
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </DataPanel>

      <ReleaseFormSheet open={isFormOpen} release={releaseInForm} readOnly={!canEdit} onOpenChange={setIsFormOpen} />

      <ConfirmDialog
        open={releaseToDelete !== null}
        title={`Delete version ${releaseToDelete?.version}?`}
        description="It's removed from the list. If it was live, the website falls back to the next published release. An uploaded APK file stays in storage."
        confirmLabel="Delete release"
        destructive
        onOpenChange={(open) => !open && setReleaseToDelete(null)}
        onConfirm={() => releaseToDelete && deleteRelease.mutate(releaseToDelete)}
      />
    </>
  )
}
