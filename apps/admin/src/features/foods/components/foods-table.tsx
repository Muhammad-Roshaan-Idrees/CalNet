import { EyeIcon, EyeOffIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import type { ReactNode } from "react"

import { TableEmptyRow } from "@/components/data-table/table-empty-row"
import { TableSkeletonRows } from "@/components/data-table/table-skeleton-rows"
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
import { FOOD_CATEGORY_LABELS, type Food } from "@/features/foods/food-schema"
import { formatRelativeTime } from "@/lib/format"

const COLUMN_COUNT = 9

type FoodsTableProps = {
  foods: Food[] | undefined
  isLoading: boolean
  canEdit: boolean
  emptyAction: ReactNode
  onOpen: (food: Food) => void
  onTogglePublished: (food: Food) => void
  onDelete: (food: Food) => void
}

function formatGrams(grams: number) {
  return `${Number.isInteger(grams) ? grams : grams.toFixed(1)} g`
}

export function FoodsTable({ foods, isLoading, canEdit, emptyAction, onOpen, onTogglePublished, onDelete }: FoodsTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Food</TableHead>
          <TableHead className="hidden lg:table-cell">Category</TableHead>
          <TableHead className="hidden sm:table-cell">Servings</TableHead>
          <TableHead className="text-right">kcal / 100 g</TableHead>
          <TableHead className="hidden text-right md:table-cell">Protein</TableHead>
          <TableHead className="hidden text-right md:table-cell">Carbs</TableHead>
          <TableHead className="hidden text-right md:table-cell">Fat</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? <TableSkeletonRows columnCount={COLUMN_COUNT} /> : null}
        {!isLoading && foods?.length === 0 ? (
          <TableEmptyRow
            columnCount={COLUMN_COUNT}
            title="No foods match these filters"
            description="Try another spelling or clear the filters."
            action={emptyAction}
          />
        ) : null}
        {foods?.map((food) => (
          <TableRow key={food.id} className="cursor-pointer" onClick={() => onOpen(food)}>
            <TableCell>
              <div className="grid leading-tight">
                <span className="font-medium">{food.name}</span>
                <span className="text-xs text-muted-foreground">
                  {food.urduName ? (
                    <span lang="ur" dir="rtl">
                      {food.urduName} ·{" "}
                    </span>
                  ) : food.alternateName ? (
                    `${food.alternateName} · `
                  ) : null}
                  Updated {formatRelativeTime(food.updatedAt)}
                </span>
              </div>
            </TableCell>
            <TableCell className="hidden text-muted-foreground lg:table-cell">{FOOD_CATEGORY_LABELS[food.category]}</TableCell>
            <TableCell className="hidden max-w-48 truncate text-muted-foreground sm:table-cell">
              {food.servings.map((serving) => serving.label).join(", ")}
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">{food.calories}</TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{formatGrams(food.proteinGrams)}</TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{formatGrams(food.carbsGrams)}</TableCell>
            <TableCell className="hidden text-right tabular-nums md:table-cell">{formatGrams(food.fatGrams)}</TableCell>
            <TableCell>
              <StatusBadge tone={food.isPublished ? "success" : "neutral"}>{food.isPublished ? "Published" : "Draft"}</StatusBadge>
            </TableCell>
            <TableCell onClick={(event) => event.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${food.name}`}>
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => onOpen(food)}>
                    {canEdit ? <PencilIcon /> : <EyeIcon />}
                    {canEdit ? "Edit" : "View"}
                  </DropdownMenuItem>
                  {canEdit ? (
                    <>
                      <DropdownMenuItem onSelect={() => onTogglePublished(food)}>
                        {food.isPublished ? <EyeOffIcon /> : <EyeIcon />}
                        {food.isPublished ? "Unpublish" : "Publish"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => onDelete(food)}>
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
  )
}
