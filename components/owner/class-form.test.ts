import { describe, expect, it } from "vitest";
import { classCreate, classRange, CLASS_INVALID, slotsBody } from "@/components/owner/class-form";

describe("class form", () => {
  it("omits an empty description and trainer", () => {
    expect(classCreate({ name: "Morning yoga", description: "", capacity: "12", trainerId: "" })).toEqual({
      name: "Morning yoga",
      capacity: 12,
    });
    expect(classCreate({ name: " ", description: "", capacity: "0", trainerId: "" })).toEqual({ error: CLASS_INVALID });
  });

  it("replaces the week and rejects a repeated start", () => {
    expect(slotsBody([{ weekday: "1", starts: "06:00", ends: "07:00" }])).toEqual({
      slots: [{ weekday: 1, starts: "06:00", ends: "07:00" }],
    });
    expect(slotsBody([])).toEqual({ slots: [] });
    expect(
      slotsBody([
        { weekday: "1", starts: "06:00", ends: "07:00" },
        { weekday: "1", starts: "06:00", ends: "08:00" },
      ]),
    ).toEqual({ error: CLASS_INVALID });
  });

  it("allows at most 31 days", () => {
    expect(classRange("2026-11-01", "2026-12-01")).toEqual({ from: "2026-11-01", to: "2026-12-01" });
    expect(classRange("2026-11-01", "2026-12-02")).toEqual({ error: CLASS_INVALID });
  });
});
