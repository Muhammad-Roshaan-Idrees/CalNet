import type { ReactNode } from "react"

import { TableCell, TableRow } from "@/components/ui/table"

type TableEmptyRowProps = {
  columnCount: number
  title: string
  description: string
  action?: ReactNode
}

export function TableEmptyRow({ columnCount, title, description, action }: TableEmptyRowProps) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={columnCount} className="h-48 text-center whitespace-normal">
        <div className="mx-auto flex max-w-sm flex-col items-center gap-1">
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </TableCell>
    </TableRow>
  )
}
