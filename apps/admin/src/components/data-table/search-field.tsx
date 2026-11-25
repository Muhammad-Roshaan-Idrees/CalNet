import { SearchIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { cn } from "@/lib/utils"

type SearchFieldProps = {
  value: string
  onValueChange: (value: string) => void
  placeholder: string
  className?: string
}

/** Debounced search box; `value` comes from the URL, typing stays local until it settles. */
export function SearchField({ value, onValueChange, placeholder, className }: SearchFieldProps) {
  const [draftValue, setDraftValue] = useState(value)
  const [previousValue, setPreviousValue] = useState(value)
  const debouncedValue = useDebouncedValue(draftValue)

  // Sync when the URL changes from outside (back button, sidebar shortcut).
  if (value !== previousValue) {
    setPreviousValue(value)
    setDraftValue(value)
  }

  useEffect(() => {
    if (debouncedValue !== value) onValueChange(debouncedValue)
    // Only push settled input, never echo URL changes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedValue])

  return (
    <InputGroup className={cn("w-full sm:max-w-xs", className)}>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={draftValue}
        onChange={(event) => setDraftValue(event.target.value)}
      />
    </InputGroup>
  )
}
