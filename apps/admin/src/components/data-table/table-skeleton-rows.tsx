import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

type TableSkeletonRowsProps = {
  columnCount: number
  rowCount?: number
}

export function TableSkeletonRows({ columnCount, rowCount = 6 }: TableSkeletonRowsProps) {
  return Array.from({ length: rowCount }, (_, rowIndex) => (
    <TableRow key={rowIndex} aria-hidden="true">
      {Array.from({ length: columnCount }, (_, columnIndex) => (
        <TableCell key={columnIndex}>
          <Skeleton className={columnIndex === 0 ? "h-4 w-40" : "h-4 w-20"} />
        </TableCell>
      ))}
    </TableRow>
  ))
}
