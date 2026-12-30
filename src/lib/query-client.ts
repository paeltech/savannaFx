import { QueryClient } from "@tanstack/react-query";
import { setWriteListener } from "./data-writes";

/** One cache for the whole app, kept across page changes. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Returning to a page reuses what was just fetched. Any write marks it stale.
      staleTime: 30 * 1000,
      gcTime: 15 * 60 * 1000,
    },
  },
});

/** Marks every cached result stale, so the next page that reads it fetches again. */
export function markQueriesStale() {
  queryClient.invalidateQueries({ refetchType: "none" });
}

setWriteListener(markQueriesStale);
