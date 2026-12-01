import { useMutation, useQueryClient } from "@tanstack/react-query"
import { DownloadIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { datedFileName, downloadCsv, toCsv, type CsvColumn } from "@/lib/csv"
import { supabase } from "@/lib/supabase"

type ExportButtonProps<TRow> = {
  /** Short name for the file and the activity log, e.g. "users". */
  entity: string
  /** Every row matching the current filters (not just the visible page). */
  fetchRows: () => Promise<TRow[]>
  columns: CsvColumn<TRow>[]
}

/** CSV export, available to every admin level. Each export is written to the activity log. */
export function ExportButton<TRow>({ entity, fetchRows, columns }: ExportButtonProps<TRow>) {
  const queryClient = useQueryClient()
  const exportMutation = useMutation({
    mutationFn: async () => {
      const rows = await fetchRows()
      downloadCsv(datedFileName(entity), toCsv(rows, columns))
      await supabase.rpc("admin_record_export", { p_entity: entity, p_row_count: rows.length })
      return rows.length
    },
    onSuccess: (rowCount) => {
      toast.success(`Exported ${rowCount} ${rowCount === 1 ? "row" : "rows"}.`)
      return queryClient.invalidateQueries({ queryKey: ["activity"] })
    },
    onError: (error) => toast.error(error.message),
  })

  return (
    <Button variant="outline" onClick={() => exportMutation.mutate()} disabled={exportMutation.isPending}>
      {exportMutation.isPending ? <Spinner data-icon="inline-start" /> : <DownloadIcon data-icon="inline-start" />}
      Export CSV
    </Button>
  )
}
