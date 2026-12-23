import { describe, expect, it } from "vitest";
import { ATTENDANCE_INVALID, correctionRequest, isUtcDay, isUtcMonth, utcMonth, utcToday } from "@/features/attendance/components/attendance-form";

describe("attendance form", () => {
  it("uses UTC for the default day and month", () => {
    expect(utcToday(new Date("2026-11-29T23:30:00.000Z"))).toBe("2026-11-29");
    expect(utcMonth(new Date("2026-11-29T23:30:00.000Z"))).toBe("2026-11");
    expect(isUtcDay("2026-02-29")).toBe(false);
    expect(isUtcDay("2026-11-29")).toBe(true);
    expect(isUtcMonth("2026-13")).toBe(false);
    expect(isUtcMonth("2026-11")).toBe(true);
  });

  it("sends only the correction fields that changed", () => {
    expect(
      correctionRequest({
        checkedIn: "2026-11-29T10:00:00.000Z",
        checkedOut: "",
        clearCheckedOut: true,
        note: "   late   ",
        clearNote: false,
      }),
    ).toEqual({
      checkedInAt: "2026-11-29T10:00:00.000Z",
      checkedOutAt: null,
      note: "   late   ",
    });
  });

  it("rejects an empty correction and a check-out before check-in", () => {
    const empty = correctionRequest({
      checkedIn: "",
      checkedOut: "",
      clearCheckedOut: false,
      note: "",
      clearNote: false,
    });
    expect(empty).toEqual({ error: ATTENDANCE_INVALID });
    const reversed = correctionRequest({
      checkedIn: "2026-11-29T12:00:00.000Z",
      checkedOut: "2026-11-29T11:00:00.000Z",
      clearCheckedOut: false,
      note: "",
      clearNote: false,
    });
    expect(reversed).toEqual({ error: ATTENDANCE_INVALID });
  });
});
