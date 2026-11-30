"use client";

import { Button } from "@/components/ui/button";

export function PageControls({
  cursor,
  nextCursor,
  onFirst,
  onNext,
}: {
  cursor: string;
  nextCursor: string | null | undefined;
  onFirst: () => void;
  onNext: () => void;
}) {
  const next = typeof nextCursor === "string" && nextCursor.length > 0 ? nextCursor : null;
  if (cursor.length === 0 && !next) {
    return null;
  }
  return (
    <div className="flex gap-2">
      {cursor.length > 0 ? (
        <Button type="button" variant="outline" onClick={onFirst}>
          First
        </Button>
      ) : null}
      {next ? (
        <Button type="button" variant="outline" onClick={() => onNext()}>
          Next
        </Button>
      ) : null}
    </div>
  );
}
