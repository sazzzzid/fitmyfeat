"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** The `cursor` search param for a table page. First deletes it. Next writes the server cursor. */
export function useListCursor() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const cursor = searchParams.get("cursor") ?? "";

  function setCursor(next: string | null) {
    const params = new URLSearchParams(searchParams);
    if (next && next.length > 0) {
      params.set("cursor", next);
    } else {
      params.delete("cursor");
    }
    const value = params.toString();
    router.replace(value.length === 0 ? pathname : `${pathname}?${value}`, { scroll: false });
  }

  return { cursor, setCursor };
}
