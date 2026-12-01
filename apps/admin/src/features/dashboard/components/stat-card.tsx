import { TrendingDownIcon, TrendingUpIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"

import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

type StatCardProps = {
  label: string
  icon: LucideIcon
  value: number | null | undefined
  /** Shown after the number, e.g. "kcal" or "%". */
  unit?: string
  detail?: ReactNode
  /** Makes the whole card a link to the related list. */
  to?: string
  tone?: "default" | "warning" | "danger"
}

const TONES = {
  default: "bg-primary/10 text-primary",
  warning: "bg-warning/12 text-warning",
  danger: "bg-destructive/10 text-destructive",
} as const

export function StatCard({ label, icon: Icon, value, unit, detail, to, tone = "default" }: StatCardProps) {
  const body = (
    <Card
      size="sm"
      className={cn(
        "h-full gap-3 px-5 py-4 transition-[box-shadow,transform] duration-200",
        to && "hover:-translate-y-0.5 hover:shadow-md"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className={cn("flex size-8 items-center justify-center rounded-lg", TONES[tone])}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="font-heading text-2xl font-bold tabular-nums">
        {value === undefined ? (
          <Skeleton className="h-7 w-16" />
        ) : value === null ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <>
            {formatNumber(value)}
            {unit ? <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span> : null}
          </>
        )}
      </div>
      <div className="min-h-4 text-xs text-muted-foreground">{value === undefined ? <Skeleton className="h-3 w-24" /> : detail}</div>
    </Card>
  )

  return to ? (
    <Link to={to} className="rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  )
}

/** "+3 vs the week before", coloured by direction. */
export function Trend({ current, previous, period }: { current: number; previous: number; period: string }) {
  const difference = current - previous
  const isUp = difference >= 0
  const TrendIcon = isUp ? TrendingUpIcon : TrendingDownIcon
  return (
    <span className="inline-flex items-center gap-1">
      <TrendIcon className={cn("size-3.5", isUp ? "text-success" : "text-destructive")} aria-hidden="true" />
      <span className="tabular-nums">
        {isUp ? "+" : "−"}
        {Math.abs(difference)}
      </span>
      vs {period}
    </span>
  )
}
