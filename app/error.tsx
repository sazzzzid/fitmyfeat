"use client";

import { ErrorBlock } from "@/components/layout/page-states";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <ErrorBlock message="This page could not be shown." onRetry={reset} />
    </div>
  );
}
