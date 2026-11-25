import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export const ALL_OPTION_VALUE = "all"

type FilterSelectProps<TValue extends string> = {
  label: string
  allLabel: string
  value: TValue | typeof ALL_OPTION_VALUE
  options: Record<TValue, string>
  onValueChange: (value: TValue | typeof ALL_OPTION_VALUE) => void
}

export function FilterSelect<TValue extends string>({
  label,
  allLabel,
  value,
  options,
  onValueChange,
}: FilterSelectProps<TValue>) {
  return (
    <Select value={value} onValueChange={(nextValue) => onValueChange(nextValue as TValue)}>
      <SelectTrigger aria-label={label} className="w-full sm:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value={ALL_OPTION_VALUE}>{allLabel}</SelectItem>
        {(Object.entries(options) as [TValue, string][]).map(([optionValue, optionLabel]) => (
          <SelectItem key={optionValue} value={optionValue}>
            {optionLabel}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
