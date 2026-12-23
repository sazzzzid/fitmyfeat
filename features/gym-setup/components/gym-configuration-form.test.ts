import { describe, expect, it } from "vitest";
import {
  CONFIG_INVALID,
  NO_CHANGES,
  branchBody,
  branchesIncluded,
  configurationPatch,
  draftFromConfiguration,
  holidayBody,
} from "@/features/gym-setup/components/gym-configuration-form";
import type { GymConfiguration } from "@/features/gym-setup/types/gym-configuration";

function configuration(partial: Partial<GymConfiguration> = {}): GymConfiguration {
  return {
    gymId: "gym-1",
    gymName: "North",
    description: null,
    contact: null,
    contactEmail: null,
    address: null,
    mapsUrl: null,
    timing: null,
    logoValue: null,
    phone: null,
    publicEmail: null,
    openingTime: null,
    closingTime: null,
    primaryColor: "#111827",
    accentColor: "#2563eb",
    policies: null,
    facilities: [],
    settings: {},
    holidays: [],
    branches: [],
    maxBranches: null,
    ...partial,
  };
}

describe("gym configuration form", () => {
  it("sends only a changed field and clears an emptied phone", () => {
    const current = configuration({ phone: "555" });
    const draft = draftFromConfiguration(current);
    expect(configurationPatch(draft, current)).toEqual({ error: NO_CHANGES });
    expect(configurationPatch({ ...draft, phone: "" }, current)).toEqual({ phone: null });
    expect(configurationPatch({ ...draft, publicEmail: "owner@gym.test" }, current)).toEqual({
      publicEmail: "owner@gym.test",
    });
  });

  it("rejects an invalid value and stores a changed color in lowercase", () => {
    const current = configuration();
    const draft = draftFromConfiguration(current);
    expect(configurationPatch({ ...draft, phone: " " }, current)).toEqual({ error: CONFIG_INVALID });
    expect(configurationPatch({ ...draft, openingTime: "25:00" }, current)).toEqual({ error: CONFIG_INVALID });
    expect(configurationPatch({ ...draft, primaryColor: "#AABBCC" }, current)).toEqual({ primaryColor: "#aabbcc" });
    expect(configurationPatch({ ...draft, primaryColor: "#111827" }, current)).toEqual({ error: NO_CHANGES });
  });

  it("replaces facilities and settings only when they change", () => {
    const current = configuration({ facilities: ["Pool"], settings: { wifi: "guest" } });
    const draft = draftFromConfiguration(current);
    expect(configurationPatch({ ...draft, facilities: ["Pool", "Pool"] }, current)).toEqual({ error: CONFIG_INVALID });
    expect(configurationPatch({ ...draft, facilities: ["Sauna"] }, current)).toEqual({ facilities: ["Sauna"] });
    expect(configurationPatch({ ...draft, settings: [{ key: "WiFi", value: "guest" }] }, current)).toEqual({
      error: CONFIG_INVALID,
    });
    expect(configurationPatch({ ...draft, settings: [] }, current)).toEqual({ settings: {} });
  });

  it("omits an empty holiday note and an empty branch phone", () => {
    expect(holidayBody({ name: "Diwali", holidayOn: "2026-11-08", note: "" })).toEqual({
      name: "Diwali",
      holidayOn: "2026-11-08",
    });
    expect(holidayBody({ name: " ", holidayOn: "2026-02-31", note: "" })).toEqual({ error: CONFIG_INVALID });
    expect(branchBody({ name: "East", address: "12 Road", phone: "", isPrimary: true })).toEqual({
      name: "East",
      address: "12 Road",
      isPrimary: true,
    });
    expect(branchesIncluded(0)).toBe(false);
    expect(branchesIncluded(null)).toBe(true);
  });
});