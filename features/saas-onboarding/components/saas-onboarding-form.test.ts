import { describe, expect, it } from "vitest";
import { onboardingParams, pipelineFinished, stageLinks } from "@/features/saas-onboarding/components/saas-onboarding-form";

describe("saas onboarding", () => {
  it("omits the complete filter unless incomplete or complete is selected", () => {
    expect(onboardingParams("all")).toEqual({});
    expect(onboardingParams("incomplete")).toEqual({ complete: "false" });
    expect(onboardingParams("complete")).toEqual({ complete: "true" });
    expect(onboardingParams("maybe")).toEqual({ error: "Onboarding values are not valid" });
  });

  it("does not treat an active gym as finished while a stage is still open", () => {
    expect(pipelineFinished({ status: "active", complete: false })).toBe(false);
    expect(pipelineFinished({ status: "pending", complete: true })).toBe(true);
  });

  it("sends login and setup to the gym owner and keeps plan assignment on the organization", () => {
    expect(stageLinks("login", "gym-1")).toEqual([]);
    expect(stageLinks("setup", "gym-1")).toEqual([]);
    expect(stageLinks("plan", "gym-1")).toEqual([{ label: "Assign a plan", href: "/admin/organizations/gym-1" }]);
  });
});
