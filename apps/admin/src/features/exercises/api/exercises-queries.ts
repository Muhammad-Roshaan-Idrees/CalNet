import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import {
  createExercise,
  deleteExercise,
  listExercises,
  setExercisePublished,
  updateExercise,
  type ExerciseListParams,
} from "@/features/exercises/api/exercises-api"
import type { Exercise, ExerciseFormValues } from "@/features/exercises/exercise-schema"

export const exerciseKeys = {
  all: ["exercises"] as const,
  list: (params: ExerciseListParams) => [...exerciseKeys.all, "list", params] as const,
}

export function exerciseListQuery(params: ExerciseListParams) {
  return queryOptions({
    queryKey: exerciseKeys.list(params),
    queryFn: () => listExercises(params),
    placeholderData: keepPreviousData,
  })
}

function useInvalidateExercises() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: exerciseKeys.all }),
      queryClient.invalidateQueries({ queryKey: ["activity"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ])
}

export function useSaveExercise() {
  const invalidate = useInvalidateExercises()
  return useMutation({
    mutationFn: ({ exerciseId, values }: { exerciseId?: string; values: ExerciseFormValues }) =>
      exerciseId ? updateExercise(exerciseId, values) : createExercise(values),
    onSuccess: (exercise, { exerciseId }) => {
      toast.success(exerciseId ? `Saved ${exercise.name}.` : `Added ${exercise.name}${exercise.isPublished ? "" : " as a draft"}.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useSetExercisePublished() {
  const invalidate = useInvalidateExercises()
  return useMutation({
    mutationFn: ({ exercise, isPublished }: { exercise: Exercise; isPublished: boolean }) =>
      setExercisePublished(exercise.id, isPublished),
    onSuccess: (_, { exercise, isPublished }) => {
      toast.success(isPublished ? `${exercise.name} is live in the app.` : `${exercise.name} is hidden from the app.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useDeleteExercise() {
  const invalidate = useInvalidateExercises()
  return useMutation({
    mutationFn: (exercise: Exercise) => deleteExercise(exercise.id),
    onSuccess: (_, exercise) => {
      toast.success(`Deleted ${exercise.name}.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}
