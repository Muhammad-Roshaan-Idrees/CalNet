const NUMBER_FORMATTER = new Intl.NumberFormat("en-PK")

const DATE_FORMATTER = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

const TIME_FORMATTER = new Intl.DateTimeFormat("en-PK", {
  hour: "numeric",
  minute: "2-digit",
})

const RELATIVE_FORMATTER = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

export function formatNumber(value: number) {
  return NUMBER_FORMATTER.format(value)
}

export function formatDate(isoDate: string) {
  return DATE_FORMATTER.format(new Date(isoDate))
}

export function formatTime(isoDate: string) {
  return TIME_FORMATTER.format(new Date(isoDate))
}

export function formatRelativeTime(isoDate: string, now = Date.now()) {
  const secondsAgo = Math.round((new Date(isoDate).getTime() - now) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ]

  for (const [unit, secondsInUnit] of units) {
    if (Math.abs(secondsAgo) >= secondsInUnit) {
      return RELATIVE_FORMATTER.format(Math.round(secondsAgo / secondsInUnit), unit)
    }
  }

  return "just now"
}

export function getInitials(fullName: string) {
  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((namePart) => namePart[0]?.toUpperCase())
    .join("")
}
