import { keepPreviousData, useQuery } from "@tanstack/react-query"
import {
  DumbbellIcon,
  PackageIcon,
  SearchIcon,
  ShieldCheckIcon,
  UserIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router"

import { NAVIGATION_GROUPS } from "@/components/layout/navigation"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import { Kbd } from "@/components/layout/kbd"
import { Spinner } from "@/components/ui/spinner"
import { globalSearchQuery, type SearchResult, type SearchResults } from "@/features/search/search-api"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

const PAGES = NAVIGATION_GROUPS.flatMap((group) => group.items)

const RESULT_GROUPS: { key: keyof SearchResults; heading: string; icon: LucideIcon }[] = [
  { key: "users", heading: "Users", icon: UserIcon },
  { key: "foods", heading: "Foods", icon: UtensilsIcon },
  { key: "exercises", heading: "Exercises", icon: DumbbellIcon },
  { key: "releases", heading: "Releases", icon: PackageIcon },
  { key: "admins", heading: "Admin team", icon: ShieldCheckIcon },
]

const isMac = typeof navigator !== "undefined" && /mac/i.test(navigator.platform)

/** Ctrl/⌘ K: jump to any screen, user, food, exercise, release or admin. */
export function GlobalSearch() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState("")
  const debouncedTerm = useDebouncedValue(term.trim(), 250)
  const searchQuery = useQuery({ ...globalSearchQuery(debouncedTerm), placeholderData: keepPreviousData })

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((isOpen) => !isOpen)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) setTerm("")
  }

  function go(url: string) {
    handleOpenChange(false)
    navigate(url)
  }

  const lowerTerm = term.trim().toLowerCase()
  const pages = PAGES.filter((page) => !lowerTerm || page.title.toLowerCase().includes(lowerTerm))
  const isSearching = debouncedTerm.length >= 2
  const results = isSearching ? searchQuery.data : undefined
  const resultCount = results ? RESULT_GROUPS.reduce((total, group) => total + results[group.key].length, 0) : 0
  const isWaiting = term.trim().length >= 2 && (term.trim() !== debouncedTerm || searchQuery.isFetching)

  return (
    <>
      <Button
        variant="outline"
        className="h-9 justify-start gap-2 rounded-full px-3 text-muted-foreground max-md:size-9 max-md:justify-center max-md:px-0 md:w-56 lg:w-72"
        onClick={() => setOpen(true)}
        aria-label="Search the admin console"
      >
        <SearchIcon />
        <span className="hidden flex-1 text-left font-normal md:inline">Search users, foods…</span>
        <Kbd className="hidden md:inline-flex">{isMac ? "⌘" : "Ctrl"} K</Kbd>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Search"
        description="Search users, foods, exercises, releases and admins"
        className="sm:max-w-xl"
      >
        <Command shouldFilter={false}>
          <CommandInput value={term} onValueChange={setTerm} placeholder="Search users, foods, exercises, releases, admins…" />
          <CommandList className="max-h-[min(60vh,28rem)]">
            {isWaiting && resultCount === 0 ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Spinner /> Searching…
              </div>
            ) : null}
            {!isWaiting && isSearching && resultCount === 0 && pages.length === 0 ? (
              <CommandEmpty>Nothing matches “{term.trim()}”.</CommandEmpty>
            ) : null}

            {pages.length > 0 ? (
              <CommandGroup heading="Go to">
                {pages.map((page) => (
                  <CommandItem key={page.url} value={`page-${page.url}`} onSelect={() => go(page.url)}>
                    <page.icon />
                    {page.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {results
              ? RESULT_GROUPS.map(({ key, heading, icon: Icon }) =>
                  results[key].length > 0 ? (
                    <CommandGroup key={key} heading={heading}>
                      {results[key].map((result: SearchResult) => (
                        <CommandItem key={`${key}-${result.id}`} value={`${key}-${result.id}`} onSelect={() => go(result.url)}>
                          <Icon />
                          <div className="grid min-w-0 flex-1 leading-tight">
                            <span className="truncate">{result.title}</span>
                            <span className="truncate text-xs text-muted-foreground">{result.subtitle}</span>
                          </div>
                          <CommandShortcut>Open</CommandShortcut>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ) : null
                )
              : null}

            {!isSearching ? (
              <p className="px-4 py-3 text-xs text-muted-foreground">Type at least 2 letters to search records.</p>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
