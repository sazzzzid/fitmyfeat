import { ApiError } from "@/lib/api/client";

export const LIST_LIMIT = 100;

const UNEXPECTED = "The server returned an unexpected response.";

/** Checks the list envelope. Extra fields are copied through. An empty cursor is null. */
export function parsePage<T>(body: unknown, key: string): { items: T[]; nextCursor: string | null } & Record<string, unknown> {
  if (!body || typeof body !== "object") {
    throw new ApiError(0, UNEXPECTED);
  }
  const record = body as Record<string, unknown>;
  const list = record[key];
  if (!Array.isArray(list)) {
    throw new ApiError(0, UNEXPECTED);
  }
  const cursor = record.nextCursor;
  if (cursor !== undefined && cursor !== null && typeof cursor !== "string") {
    throw new ApiError(0, UNEXPECTED);
  }
  const nextCursor = typeof cursor === "string" && cursor.length > 0 ? cursor : null;
  return { ...record, items: list as T[], nextCursor };
}

/** A blank cursor is the first page, so it is not sent. */
export function pageCursor(cursor?: string): string | undefined {
  const value = cursor?.trim();
  return value ? value : undefined;
}

/** `limit` is always sent. Empty and undefined filters are omitted. `cursor` is omitted on the first page. */
export function pageParams(
  filters: Record<string, string | number | undefined>,
  cursor?: string,
): Record<string, string | number> {
  const params: Record<string, string | number> = { limit: LIST_LIMIT };
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "") {
      continue;
    }
    params[key] = value;
  }
  if (cursor) {
    params.cursor = cursor;
  }
  return params;
}

/**
 * Follows `nextCursor` until it is null and concatenates `items` in order.
 * A repeated cursor stops the walk instead of requesting another page.
 */
export async function collectPages<T>(
  load: (cursor?: string) => Promise<{ items: readonly T[]; nextCursor?: string | null }>,
): Promise<T[]> {
  const collected: T[] = [];
  let cursor: string | undefined;
  const seen = new Set<string>();
  for (;;) {
    const page = await load(cursor);
    collected.push(...page.items);
    const next = page.nextCursor ?? null;
    if (!next) {
      return collected;
    }
    if (seen.has(next)) {
      throw new Error("The server repeated a page cursor.");
    }
    seen.add(next);
    cursor = next;
  }
}
