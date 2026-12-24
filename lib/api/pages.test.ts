import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { collectPages, LIST_LIMIT, pageParams, parsePage } from "@/lib/api/pages";

describe("pageParams", () => {
  it("sends limit and drops empty filters", () => {
    expect(pageParams({ status: "active", q: "", gymId: undefined })).toEqual({ limit: LIST_LIMIT, status: "active" });
  });

  it("adds a cursor only after the first page", () => {
    expect(pageParams({ q: "Asha" }, "cursor-2")).toEqual({ limit: LIST_LIMIT, q: "Asha", cursor: "cursor-2" });
  });
});

describe("parsePage", () => {
  it("reads the named array and the cursor", () => {
    expect(parsePage({ members: [{ id: "a" }], nextCursor: "next" }, "members")).toMatchObject({
      items: [{ id: "a" }],
      nextCursor: "next",
    });
  });

  it("treats a missing cursor as the last page and keeps extra fields", () => {
    const page = parsePage({ members: [], totalAmount: 500 }, "members");
    expect(page.nextCursor).toBeNull();
    expect(page.items).toEqual([]);
    expect(page.totalAmount).toBe(500);
  });

  it("rejects a missing array", () => {
    expect(() => parsePage({ nextCursor: null }, "members")).toThrow(ApiError);
  });

  it("rejects a numeric cursor", () => {
    expect(() => parsePage({ members: [], nextCursor: 2 }, "members")).toThrow(ApiError);
  });
});

describe("collectPages", () => {
  it("concatenates pages until nextCursor is null", async () => {
    const calls: Array<string | undefined> = [];
    const items = await collectPages(async (cursor) => {
      calls.push(cursor);
      if (!cursor) {
        return { items: ["a"], nextCursor: "next" };
      }
      return { items: ["b"], nextCursor: null };
    });
    expect(calls).toEqual([undefined, "next"]);
    expect(items).toEqual(["a", "b"]);
  });

  it("treats a missing nextCursor as the last page", async () => {
    const items = await collectPages(async () => ({ items: [1] }));
    expect(items).toEqual([1]);
  });

  it("stops when a cursor repeats", async () => {
    await expect(
      collectPages(async () => ({ items: ["a"], nextCursor: "same" })),
    ).rejects.toThrow("The server repeated a page cursor.");
  });
});
