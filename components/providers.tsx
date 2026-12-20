"use client";

import { QueryClient, defaultShouldDehydrateQuery } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { useState } from "react";
import { QUERY_CACHE_KEY } from "@/lib/query-cache";

// Cold PWA opens (icon tapped after the app's been closed a while) always
// paid a full network round-trip before Home could paint anything — no
// local cache to fall back on meanwhile. Persisting the query cache to
// localStorage lets Home render the last-known library/watched-episodes/show
// summaries instantly, while react-query refetches in the background.
const PERSIST_MAX_AGE = 30 * 24 * 60 * 60 * 1000; // 30 days
const PERSISTED_KEYS = ["library", "watched-episodes", "tv-summary"];

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            // Must be >= PERSIST_MAX_AGE. Infinity, not 30 days: setTimeout
            // overflows past ~24.8 days and would drop the data right away.
            gcTime: Infinity,
            retry: 1,
            refetchOnWindowFocus: true,
          },
        },
      })
  );

  // createSyncStoragePersister no-ops when `storage` is undefined, so this
  // is safe during SSR (no window) — same component tree on server and
  // client, no hydration mismatch.
  const [persister] = useState(() =>
    createSyncStoragePersister({
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      key: QUERY_CACHE_KEY,
    })
  );

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: PERSIST_MAX_AGE,
        // Only what Home needs to paint. Full /tmdb/* details stay out —
        // they'd bloat localStorage; "tv-summary" is the trimmed version.
        dehydrateOptions: {
          shouldDehydrateQuery: (query) =>
            defaultShouldDehydrateQuery(query) &&
            PERSISTED_KEYS.includes(query.queryKey[0] as string),
        },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
