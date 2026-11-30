import { describe, expect, it } from "vitest";
import { leaveBody, profilePatch, shiftsBody, STAFF_INVALID } from "@/components/owner/staff-management-form";

describe("staff management form", () => {
  it("sends a cleared phone and a new bio", () => {
    expect(profilePatch({ phone: "555", bio: null }, { phone: "", bio: "Morning coach" })).toEqual({
      phone: null,
      bio: "Morning coach",
    });
  });

  it("rejects a blank profile save and a whitespace bio", () => {
    expect(profilePatch({ phone: null, bio: null }, { phone: "", bio: "" })).toEqual({ error: STAFF_INVALID });
    expect(profilePatch({ phone: null, bio: null }, { phone: "", bio: "   " })).toEqual({ error: STAFF_INVALID });
  });

  it("replaces the week and can clear it", () => {
    expect(
      shiftsBody([
        { weekday: 1, enabled: true, starts: "06:00", ends: "14:00" },
        { weekday: 2, enabled: false, starts: "09:00", ends: "17:00" },
      ]),
    ).toEqual({ shifts: [{ weekday: 1, starts: "06:00", ends: "14:00" }] });
    expect(shiftsBody([{ weekday: 1, enabled: false, starts: "09:00", ends: "17:00" }])).toEqual({ shifts: [] });
    expect(shiftsBody([{ weekday: 1, enabled: true, starts: "14:00", ends: "06:00" }])).toEqual({ error: STAFF_INVALID });
  });

  it("requires a real leave range and a reason", () => {
    expect(leaveBody({ startsOn: "2026-11-29", endsOn: "2026-11-30", reason: "Travel" })).toEqual({
      startsOn: "2026-11-29",
      endsOn: "2026-11-30",
      reason: "Travel",
    });
    expect(leaveBody({ startsOn: "2026-11-30", endsOn: "2026-11-29", reason: "Travel" })).toEqual({ error: STAFF_INVALID });
    expect(leaveBody({ startsOn: "2026-11-29", endsOn: "2026-11-29", reason: " " })).toEqual({ error: STAFF_INVALID });
  });
});
