import { describe, expect, it } from "vitest";
import { changedFlags } from "@/features/staff/components/admin/template-changes";

const current = { view: true, create: true, manage: false };

describe("changedFlags", () => {
  it("returns an empty object when nothing changed", () => {
    expect(changedFlags(current, { ...current })).toEqual({});
  });

  it("returns only manage when that is the only change", () => {
    expect(changedFlags(current, { ...current, manage: true })).toEqual({ manage: true });
  });

  it("returns view and create and omits manage when those two changed", () => {
    expect(changedFlags(current, { view: false, create: false, manage: false })).toEqual({
      view: false,
      create: false,
    });
  });
});
