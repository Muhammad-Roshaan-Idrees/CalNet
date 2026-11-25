import { QueryClient } from "@tanstack/react-query"

const THIRTY_SECONDS = 30_000

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: THIRTY_SECONDS,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
