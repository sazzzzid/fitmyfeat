import { describe, expect, it } from "vitest";
import { collectPages, LIST_LIMIT, pageParams } from "@/lib/api/pages";

describe("pageParams", () => {
  it("sends limit and drops empty filters", () => {
    expect(pageParams({ status: "active", q: "", gymId: undefined })).toEqual({ limit: LIST_LIMIT, status: "active" });
  });

  it("adds a cursor only after the first page", () => {
    expect(pageParams({ q: "Asha" }, "cursor-2")).toEqual({ limit: LIST_LIMIT, q: "Asha", cursor: "cursor-2" });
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
