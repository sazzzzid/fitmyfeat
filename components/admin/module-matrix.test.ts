import { describe, expect, it } from "vitest";
import { MODULE_ORDER, modulesInCatalogOrder, planModuleBody, sourceLabel, usageLimitLabel } from "@/components/admin/module-matrix";

describe("module matrix", () => {
  it("keeps the catalog order and uses names from the response", () => {
    const ordered = modulesInCatalogOrder([
      { code: "crm", name: "From API" },
      { code: "owner_dashboard", name: "Owner Dashboard" },
    ]);
    expect(ordered.map((module) => module.code)).toEqual(["owner_dashboard", "crm"]);
    expect(ordered[0]?.name).toBe("Owner Dashboard");
    expect(MODULE_ORDER).toHaveLength(10);
  });

  it("omits an empty usage limit and rejects a value that is not a whole number", () => {
    expect(planModuleBody(false, "12")).toEqual({ enabled: false });
    expect(planModuleBody(true, "")).toEqual({ enabled: true });
    expect(planModuleBody(true, "0")).toEqual({ enabled: true, usageLimit: 0 });
    expect(planModuleBody(true, "1.5")).toEqual({ error: "Module values are not valid" });
  });

  it("labels the resolved source and an unlimited cap", () => {
    expect(sourceLabel("plan")).toBe("Plan");
    expect(sourceLabel("none")).toBe("None");
    expect(usageLimitLabel(null)).toBe("Unlimited");
    expect(usageLimitLabel(0)).toBe("0");
  });
});
