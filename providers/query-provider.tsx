"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { shouldRetryQuery } from "@/lib/api/query-retry";
import { dropLegacyTokens } from "@/lib/session/token";
import { handleQueryError } from "@/lib/session/unauthorized";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error, query) => handleQueryError(error, query.state.data !== undefined),
        }),
        defaultOptions: {
          queries: {
            retry: shouldRetryQuery,
          },
        },
      }),
  );

  useEffect(() => {
    dropLegacyTokens();
  }, []);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
