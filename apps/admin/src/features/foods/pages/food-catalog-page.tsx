import { useQuery } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { DataPanel, DataToolbar } from "@/components/data-table/data-panel"
import { ExportButton } from "@/components/data-table/export-button"
import { FilterSelect } from "@/components/data-table/filter-select"
import { QueryErrorRow } from "@/components/data-table/query-error"
import { SearchField } from "@/components/data-table/search-field"
import { TablePagination } from "@/components/data-table/table-pagination"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePermissions } from "@/features/auth/auth-context"
import { listAllFoods } from "@/features/foods/api/foods-api"
import { foodListQuery, useDeleteFood, useSetFoodPublished } from "@/features/foods/api/foods-queries"
import { FoodFormSheet } from "@/features/foods/components/food-form-sheet"
import { FoodsTable } from "@/features/foods/components/foods-table"
import { FOOD_CATEGORY_LABELS, type Food, type FoodCategory, type FoodStatus } from "@/features/foods/food-schema"
import { useUrlFilters } from "@/hooks/use-url-filters"
import type { CsvColumn } from "@/lib/csv"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const DEFAULT_FILTERS = { search: "", category: "all", status: "all" }

const CSV_COLUMNS: CsvColumn<Food>[] = [
  { header: "Name", value: (food) => food.name },
  { header: "Also known as", value: (food) => food.alternateName },
  { header: "Urdu name", value: (food) => food.urduName },
  { header: "Category", value: (food) => FOOD_CATEGORY_LABELS[food.category] },
  { header: "Calories per 100 g", value: (food) => food.calories },
  { header: "Protein g per 100 g", value: (food) => food.proteinGrams },
  { header: "Carbs g per 100 g", value: (food) => food.carbsGrams },
  { header: "Fat g per 100 g", value: (food) => food.fatGrams },
  { header: "Servings", value: (food) => food.servings.map((serving) => `${serving.label} (${serving.grams} g)`).join("; ") },
  { header: "Status", value: (food) => (food.isPublished ? "Published" : "Draft") },
  { header: "Updated", value: (food) => food.updatedAt },
]

export function FoodCatalogPage() {
  const { canEdit } = usePermissions()
  const { filters, page, setFilter, setPage } = useUrlFilters(DEFAULT_FILTERS)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [foodInForm, setFoodInForm] = useState<Food | null>(null)
  const [foodToDelete, setFoodToDelete] = useState<Food | null>(null)
  const deleteFood = useDeleteFood()
  const setPublished = useSetFoodPublished()

  const listFilters = {
    searchText: filters.search,
    category: filters.category as FoodCategory | "all",
    status: filters.status as FoodStatus | "all",
  }
  const foodsQuery = useQuery(foodListQuery({ ...listFilters, page }))

  function openForm(food: Food | null) {
    setFoodInForm(food)
    setIsFormOpen(true)
  }

  const addFoodButton = canEdit ? (
    <Button onClick={() => openForm(null)}>
      <PlusIcon data-icon="inline-start" />
      Add food
    </Button>
  ) : null

  return (
    <>
      <PageHeader
        title="Food catalogue"
        description="The foods people search when they log meals. Drafts stay hidden from the app until published."
        actions={
          <>
            <ExportButton entity="foods" columns={CSV_COLUMNS} fetchRows={() => listAllFoods(listFilters)} />
            {addFoodButton}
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
            <SearchField
              value={filters.search}
              onValueChange={(value) => setFilter("search", value)}
              placeholder="Search in English or Urdu"
            />
            <FilterSelect
              label="Filter by category"
              allLabel="All categories"
              value={listFilters.category}
              options={FOOD_CATEGORY_LABELS}
              onValueChange={(value) => setFilter("category", value)}
            />
          </div>
        </DataToolbar>

        {foodsQuery.isError ? (
          <QueryErrorRow error={foodsQuery.error} onRetry={() => foodsQuery.refetch()} />
        ) : (
          <FoodsTable
            foods={foodsQuery.data?.items}
            isLoading={foodsQuery.isPending}
            canEdit={canEdit}
            emptyAction={addFoodButton}
            onOpen={openForm}
            onTogglePublished={(food) => setPublished.mutate({ food, isPublished: !food.isPublished })}
            onDelete={setFoodToDelete}
          />
        )}

        <TablePagination
          page={page}
          pageSize={DEFAULT_PAGE_SIZE}
          total={foodsQuery.data?.total ?? 0}
          itemLabel="foods"
          onPageChange={setPage}
        />
      </DataPanel>

      <FoodFormSheet open={isFormOpen} food={foodInForm} readOnly={!canEdit} onOpenChange={setIsFormOpen} />

      <ConfirmDialog
        open={foodToDelete !== null}
        title={`Delete ${foodToDelete?.name}?`}
        description="It disappears from the app's search. Meals people already logged keep their values. To hide it for now, unpublish it instead."
        confirmLabel="Delete food"
        destructive
        onOpenChange={(open) => !open && setFoodToDelete(null)}
        onConfirm={() => foodToDelete && deleteFood.mutate(foodToDelete)}
      />
    </>
  )
}
