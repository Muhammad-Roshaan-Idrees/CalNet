import { useEffect, useState } from "react"

const DEFAULT_DELAY_MS = 300

export function useDebouncedValue<TValue>(value: TValue, delayMs = DEFAULT_DELAY_MS) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedValue(value), delayMs)
    return () => clearTimeout(timeoutId)
  }, [value, delayMs])

  return debouncedValue
}
