"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { dropLegacyAccessToken } from "@/lib/auth/session";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (failureCount, error) =>
              !(
                error instanceof ApiError &&
                (error.statusCode === 400 ||
                  error.statusCode === 401 ||
                  error.statusCode === 403 ||
                  error.statusCode === 404)
              ) && failureCount < 2,
          },
        },
      }),
  );

  useEffect(() => {
    dropLegacyAccessToken();
  }, []);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
