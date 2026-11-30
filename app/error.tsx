"use client";

import { ErrorBlock } from "@/components/layout/page-states";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const digest = error.digest?.trim() ?? "";
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <ErrorBlock
        message="This page could not be shown."
        detail={digest.length > 0 ? `Reference: ${digest}` : undefined}
        onRetry={reset}
      />
    </div>
  );
}
