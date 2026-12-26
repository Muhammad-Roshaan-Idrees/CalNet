export type CsvColumn<TRow> = {
  header: string
  value: (row: TRow) => string | number | boolean | null | undefined
}

function escapeCell(value: string | number | boolean | null | undefined) {
  if (value === null || value === undefined) return ""
  let text = String(value)
  // Stop spreadsheet apps from running a cell as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv<TRow>(rows: TRow[], columns: CsvColumn<TRow>[]) {
  const header = columns.map((column) => escapeCell(column.header)).join(",")
  const body = rows.map((row) => columns.map((column) => escapeCell(column.value(row))).join(","))
  return [header, ...body].join("\r\n")
}

/** Saves a CSV file. The BOM makes Excel open UTF-8 (Urdu names) correctly. */
export function downloadCsv(fileName: string, csv: string) {
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function datedFileName(base: string) {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  return `calnet-${base}-${local}.csv`
}
