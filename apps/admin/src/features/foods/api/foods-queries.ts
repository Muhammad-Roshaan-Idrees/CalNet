import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import {
  createFood,
  deleteFood,
  listFoods,
  setFoodPublished,
  updateFood,
  type FoodListParams,
} from "@/features/foods/api/foods-api"
import type { Food, FoodFormValues } from "@/features/foods/food-schema"

export const foodKeys = {
  all: ["foods"] as const,
  list: (params: FoodListParams) => [...foodKeys.all, "list", params] as const,
}

export function foodListQuery(params: FoodListParams) {
  return queryOptions({
    queryKey: foodKeys.list(params),
    queryFn: () => listFoods(params),
    placeholderData: keepPreviousData,
  })
}

function useInvalidateFoods() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: foodKeys.all }),
      queryClient.invalidateQueries({ queryKey: ["activity"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ])
}

export function useSaveFood() {
  const invalidate = useInvalidateFoods()
  return useMutation({
    mutationFn: ({ foodId, values }: { foodId?: string; values: FoodFormValues }) =>
      foodId ? updateFood(foodId, values) : createFood(values),
    onSuccess: (food, { foodId }) => {
      toast.success(foodId ? `Saved ${food.name}.` : `Added ${food.name}${food.isPublished ? "" : " as a draft"}.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useSetFoodPublished() {
  const invalidate = useInvalidateFoods()
  return useMutation({
    mutationFn: ({ food, isPublished }: { food: Food; isPublished: boolean }) => setFoodPublished(food.id, isPublished),
    onSuccess: (_, { food, isPublished }) => {
      toast.success(isPublished ? `${food.name} is live in the app.` : `${food.name} is hidden from the app.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}

export function useDeleteFood() {
  const invalidate = useInvalidateFoods()
  return useMutation({
    mutationFn: (food: Food) => deleteFood(food.id),
    onSuccess: (_, food) => {
      toast.success(`Deleted ${food.name}.`)
      return invalidate()
    },
    onError: (error) => toast.error(error.message),
  })
}
