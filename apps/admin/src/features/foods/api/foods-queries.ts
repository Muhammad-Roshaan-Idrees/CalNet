import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import { activityKeys } from "@/features/activity/api/activity-queries"
import {
  createFood,
  deleteFood,
  getFoodStats,
  listFoods,
  updateFood,
  type FoodListParams,
} from "@/features/foods/api/foods-api"
import type { FoodFormValues } from "@/features/foods/food-schema"

export const foodKeys = {
  all: ["foods"] as const,
  list: (params: FoodListParams) => [...foodKeys.all, "list", params] as const,
  stats: () => [...foodKeys.all, "stats"] as const,
}

export function foodListQuery(params: FoodListParams) {
  return queryOptions({
    queryKey: foodKeys.list(params),
    queryFn: () => listFoods(params),
    placeholderData: keepPreviousData,
  })
}

export function foodStatsQuery() {
  return queryOptions({ queryKey: foodKeys.stats(), queryFn: getFoodStats })
}

function useInvalidateFoods() {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: foodKeys.all }),
      queryClient.invalidateQueries({ queryKey: activityKeys.all }),
    ])
}

export function useSaveFood() {
  const invalidateFoods = useInvalidateFoods()

  return useMutation({
    mutationFn: ({ foodId, values }: { foodId?: string; values: FoodFormValues }) =>
      foodId ? updateFood(foodId, values) : createFood(values),
    onSuccess: (food, { foodId }) => {
      toast.success(foodId ? `Saved ${food.name}.` : `Added ${food.name} to the catalogue.`)
      return invalidateFoods()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useDeleteFood() {
  const invalidateFoods = useInvalidateFoods()

  return useMutation({
    mutationFn: deleteFood,
    onSuccess: (food) => {
      toast.success(`Deleted ${food.name}.`)
      return invalidateFoods()
    },
    onError: (error) => toast.error(error.message),
  })
}
