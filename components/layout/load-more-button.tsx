"use client";

import { Button } from "@/components/ui/button";

export function LoadMoreButton({ loading = false, onClick }: { loading?: boolean; onClick: () => void }) {
  return (
    <div className="flex justify-center">
      <Button type="button" variant="outline" disabled={loading} onClick={onClick}>
        {loading ? "Loading" : "Load more"}
      </Button>
    </div>
  );
}
