import { useQuery } from "@tanstack/react-query"
import { EyeIcon, EyeOffIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { DataPanel, DataToolbar } from "@/components/data-table/data-panel"
import { ExportButton } from "@/components/data-table/export-button"
import { FilterSelect } from "@/components/data-table/filter-select"
import { QueryErrorRow } from "@/components/data-table/query-error"
import { SearchField } from "@/components/data-table/search-field"
import { TableEmptyRow } from "@/components/data-table/table-empty-row"
import { TablePagination } from "@/components/data-table/table-pagination"
import { TableSkeletonRows } from "@/components/data-table/table-skeleton-rows"
import { PageHeader } from "@/components/layout/page-header"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePermissions } from "@/features/auth/auth-context"
import { listAllExercises } from "@/features/exercises/api/exercises-api"
import { exerciseListQuery, useDeleteExercise, useSetExercisePublished } from "@/features/exercises/api/exercises-queries"
import { ExerciseFormSheet } from "@/features/exercises/components/exercise-form-sheet"
import {
  EQUIPMENT_LABELS,
  LEVEL_LABELS,
  MUSCLE_GROUP_LABELS,
  type Exercise,
  type MuscleGroup,
} from "@/features/exercises/exercise-schema"
import { useUrlFilters } from "@/hooks/use-url-filters"
import type { CsvColumn } from "@/lib/csv"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const DEFAULT_FILTERS = { search: "", muscle: "all", status: "all" }
const COLUMN_COUNT = 7

const CSV_COLUMNS: CsvColumn<Exercise>[] = [
  { header: "Name", value: (exercise) => exercise.name },
  { header: "Muscle group", value: (exercise) => MUSCLE_GROUP_LABELS[exercise.muscleGroup] },
  { header: "Equipment", value: (exercise) => EQUIPMENT_LABELS[exercise.equipment] },
  { header: "Measured by", value: (exercise) => exercise.measure },
  { header: "Level", value: (exercise) => LEVEL_LABELS[exercise.level] },
  { header: "MET", value: (exercise) => exercise.metValue },
  { header: "Steps", value: (exercise) => exercise.instructions.join(" | ") },
  { header: "Status", value: (exercise) => (exercise.isPublished ? "Published" : "Draft") },
  { header: "Updated", value: (exercise) => exercise.updatedAt },
]

export function ExerciseLibraryPage() {
  const { canEdit } = usePermissions()
  const { filters, page, setFilter, setPage } = useUrlFilters(DEFAULT_FILTERS)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [exerciseInForm, setExerciseInForm] = useState<Exercise | null>(null)
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(null)
  const deleteExercise = useDeleteExercise()
  const setPublished = useSetExercisePublished()

  const listFilters = {
    searchText: filters.search,
    muscleGroup: filters.muscle as MuscleGroup | "all",
    status: filters.status as "published" | "draft" | "all",
  }
  const exercisesQuery = useQuery(exerciseListQuery({ ...listFilters, page }))
  const exercises = exercisesQuery.data?.items

  function openForm(exercise: Exercise | null) {
    setExerciseInForm(exercise)
    setIsFormOpen(true)
  }

  const addButton = canEdit ? (
    <Button onClick={() => openForm(null)}>
      <PlusIcon data-icon="inline-start" />
      Add exercise
    </Button>
  ) : null

  return (
    <>
      <PageHeader
        title="Exercise library"
        description="The exercises people pick when they plan and log workouts. Drafts stay hidden from the app."
        actions={
          <>
            <ExportButton entity="exercises" columns={CSV_COLUMNS} fetchRows={() => listAllExercises(listFilters)} />
            {addButton}
          </>
        }
      />

      <DataPanel>
        <DataToolbar>
          <Tabs value={filters.status} onValueChange={(value) => setFilter("status", value)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="published">Published</TabsTrigger>
              <TabsTrigger value="draft">Drafts</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <SearchField value={filters.search} onValueChange={(value) => setFilter("search", value)} placeholder="Search exercises" />
            <FilterSelect
              label="Filter by muscle group"
              allLabel="All muscle groups"
              value={listFilters.muscleGroup}
              options={MUSCLE_GROUP_LABELS}
              onValueChange={(value) => setFilter("muscle", value)}
            />
          </div>
        </DataToolbar>

        {exercisesQuery.isError ? (
          <QueryErrorRow error={exercisesQuery.error} onRetry={() => exercisesQuery.refetch()} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Exercise</TableHead>
                <TableHead className="hidden sm:table-cell">Muscle group</TableHead>
                <TableHead className="hidden lg:table-cell">Equipment</TableHead>
                <TableHead className="hidden xl:table-cell">Level</TableHead>
                <TableHead className="text-right">MET</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exercisesQuery.isPending ? <TableSkeletonRows columnCount={COLUMN_COUNT} /> : null}
              {!exercisesQuery.isPending && exercises?.length === 0 ? (
                <TableEmptyRow
                  columnCount={COLUMN_COUNT}
                  title="No exercises match these filters"
                  description="Try another name or clear the filters."
                  action={addButton}
                />
              ) : null}
              {exercises?.map((exercise) => (
                <TableRow key={exercise.id} className="cursor-pointer" onClick={() => openForm(exercise)}>
                  <TableCell>
                    <div className="grid leading-tight">
                      <span className="font-medium">{exercise.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {exercise.measure === "time" ? "Timed" : "Reps"} · {exercise.instructions.length} steps
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{MUSCLE_GROUP_LABELS[exercise.muscleGroup]}</TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">{EQUIPMENT_LABELS[exercise.equipment]}</TableCell>
                  <TableCell className="hidden text-muted-foreground xl:table-cell">{LEVEL_LABELS[exercise.level]}</TableCell>
                  <TableCell className="text-right tabular-nums">{exercise.metValue}</TableCell>
                  <TableCell>
                    <StatusBadge tone={exercise.isPublished ? "success" : "neutral"}>
                      {exercise.isPublished ? "Published" : "Draft"}
                    </StatusBadge>
                  </TableCell>
                  <TableCell onClick={(event) => event.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${exercise.name}`}>
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openForm(exercise)}>
                          {canEdit ? <PencilIcon /> : <EyeIcon />}
                          {canEdit ? "Edit" : "View"}
                        </DropdownMenuItem>
                        {canEdit ? (
                          <>
                            <DropdownMenuItem onSelect={() => setPublished.mutate({ exercise, isPublished: !exercise.isPublished })}>
                              {exercise.isPublished ? <EyeOffIcon /> : <EyeIcon />}
                              {exercise.isPublished ? "Unpublish" : "Publish"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => setExerciseToDelete(exercise)}>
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
        )}

        <TablePagination
          page={page}
          pageSize={DEFAULT_PAGE_SIZE}
          total={exercisesQuery.data?.total ?? 0}
          itemLabel="exercises"
          onPageChange={setPage}
        />
      </DataPanel>

      <ExerciseFormSheet open={isFormOpen} exercise={exerciseInForm} readOnly={!canEdit} onOpenChange={setIsFormOpen} />

      <ConfirmDialog
        open={exerciseToDelete !== null}
        title={`Delete ${exerciseToDelete?.name}?`}
        description="It disappears from the app's exercise library. Workouts people already logged are kept. To hide it for now, unpublish it instead."
        confirmLabel="Delete exercise"
        destructive
        onOpenChange={(open) => !open && setExerciseToDelete(null)}
        onConfirm={() => exerciseToDelete && deleteExercise.mutate(exerciseToDelete)}
      />
    </>
  )
}
