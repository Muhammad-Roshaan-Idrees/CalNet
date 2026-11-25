import { useQuery } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmDialog } from "@/components/confirm-dialog"
import { DataPanel, DataToolbar } from "@/components/data-table/data-panel"
import { FilterSelect } from "@/components/data-table/filter-select"
import { SearchField } from "@/components/data-table/search-field"
import { TablePagination } from "@/components/data-table/table-pagination"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { foodListQuery, useDeleteFood } from "@/features/foods/api/foods-queries"
import { FoodFormSheet } from "@/features/foods/components/food-form-sheet"
import { FoodsTable } from "@/features/foods/components/foods-table"
import {
  FOOD_CATEGORY_LABELS,
  type Food,
  type FoodCategory,
  type FoodStatus,
} from "@/features/foods/food-schema"
import { useUrlFilters } from "@/hooks/use-url-filters"
import { DEFAULT_PAGE_SIZE } from "@/lib/pagination"

const DEFAULT_FILTERS = { search: "", category: "all", status: "all" }

export function FoodCatalogPage() {
  const { filters, page, setFilter, setPage } = useUrlFilters(DEFAULT_FILTERS)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [foodBeingEdited, setFoodBeingEdited] = useState<Food | null>(null)
  const [foodToDelete, setFoodToDelete] = useState<Food | null>(null)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const deleteFood = useDeleteFood()

  const foodsQuery = useQuery(
    foodListQuery({
      searchText: filters.search,
      category: filters.category as FoodCategory | "all",
      status: filters.status as FoodStatus | "all",
      page,
    })
  )

  function openForm(food: Food | null) {
    setFoodBeingEdited(food)
    setIsFormOpen(true)
  }

  const addFoodButton = (
    <Button onClick={() => openForm(null)}>
      <PlusIcon data-icon="inline-start" />
      Add food
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Food catalogue"
        description="The Pakistani food database people search when they log meals. Drafts stay hidden from the app until you publish them."
        actions={addFoodButton}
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
              value={filters.category as FoodCategory | "all"}
              options={FOOD_CATEGORY_LABELS}
              onValueChange={(value) => setFilter("category", value)}
            />
          </div>
        </DataToolbar>

        <FoodsTable
          foods={foodsQuery.data?.items}
          isLoading={foodsQuery.isPending}
          emptyAction={addFoodButton}
          onEdit={openForm}
          onDelete={(food) => {
            setFoodToDelete(food)
            setIsDeleteOpen(true)
          }}
        />

        <TablePagination
          page={page}
          pageSize={DEFAULT_PAGE_SIZE}
          total={foodsQuery.data?.total ?? 0}
          itemLabel="foods"
          onPageChange={setPage}
        />
      </DataPanel>

      <FoodFormSheet open={isFormOpen} food={foodBeingEdited} onOpenChange={setIsFormOpen} />

      <ConfirmDialog
        open={isDeleteOpen}
        title={`Delete ${foodToDelete?.name}?`}
        description="It disappears from search right away. Meals people already logged keep their nutrition values."
        confirmLabel="Delete food"
        destructive
        onOpenChange={setIsDeleteOpen}
        onConfirm={() => foodToDelete && deleteFood.mutate(foodToDelete.id)}
      />
    </>
  )
}
