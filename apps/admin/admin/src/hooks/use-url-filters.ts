import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router"

/**
 * Keeps list filters in the URL so filtered views can be bookmarked, shared and
 * restored with the back button. Changing any filter returns to page 1.
 */
export function useUrlFilters<TFilters extends Record<string, string>>(defaults: TFilters) {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = useMemo(() => {
    const resolvedFilters = { ...defaults }
    for (const key of Object.keys(defaults) as (keyof TFilters)[]) {
      const urlValue = searchParams.get(String(key))
      if (urlValue !== null) resolvedFilters[key] = urlValue as TFilters[typeof key]
    }
    return resolvedFilters
    // `defaults` is a module constant at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const page = Math.max(1, Number(searchParams.get("page")) || 1)

  const setFilter = useCallback(
    (key: keyof TFilters, value: string) => {
      setSearchParams(
        (currentParams) => {
          const nextParams = new URLSearchParams(currentParams)
          if (value === defaults[key]) nextParams.delete(String(key))
          else nextParams.set(String(key), value)
          nextParams.delete("page")
          return nextParams
        },
        { replace: true }
      )
    },
    [defaults, setSearchParams]
  )

  const setPage = useCallback(
    (nextPage: number) => {
      setSearchParams((currentParams) => {
        const nextParams = new URLSearchParams(currentParams)
        if (nextPage <= 1) nextParams.delete("page")
        else nextParams.set("page", String(nextPage))
        return nextParams
      })
    },
    [setSearchParams]
  )

  return { filters, page, setFilter, setPage }
}
