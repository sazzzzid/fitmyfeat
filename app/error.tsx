"use client";

import { ErrorBlock } from "@/components/layout/page-states";
import { ApiError } from "@/lib/api/client";

/** The digest identifies a server render error. The request id links an API error to the API logs. */
function referenceText(error: Error & { digest?: string }): string | undefined {
  const parts: string[] = [];
  const digest = error.digest?.trim() ?? "";
  if (digest.length > 0) {
    parts.push(`Reference: ${digest}`);
  }
  if (error instanceof ApiError && error.requestId) {
    parts.push(`Request: ${error.requestId}`);
  }
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <ErrorBlock message="This page could not be shown." detail={referenceText(error)} onRetry={reset} />
    </div>
  );
}
