import { describe, expect, it } from "vitest";
import {
  customDomainValue,
  includesCustomDomain,
  settingsPatch,
  subdomainValue,
  templateChoices,
} from "@/features/platform-website/components/website-form";
import type { WebsiteSettings } from "@/features/platform-website/types/website";

const current: WebsiteSettings = {
  apexDomain: "your.com",
  siteName: "FitMyFeat",
  supportEmail: "help@your.com",
};

describe("website settings", () => {
  it("sends only a changed apex domain and clears it with null", () => {
    expect(settingsPatch({ apexDomain: "gyms.com", siteName: "FitMyFeat", supportEmail: "help@your.com" }, current)).toEqual({
      apexDomain: "gyms.com",
    });
    expect(settingsPatch({ apexDomain: "", siteName: "FitMyFeat", supportEmail: "help@your.com" }, current)).toEqual({
      apexDomain: null,
    });
  });

  it("rejects a hostname with a scheme and a subdomain label that is reserved", () => {
    expect(settingsPatch({ apexDomain: "https://your.com", siteName: "FitMyFeat", supportEmail: "help@your.com" }, current)).toEqual({
      error: "Website values are not valid",
    });
    expect(subdomainValue("www")).toEqual({ error: "Website values are not valid" });
    expect(subdomainValue("gym-a")).toBe("gym-a");
    expect(subdomainValue("")).toBeNull();
  });

  it("rejects a custom domain that is the apex domain or a name under it", () => {
    expect(customDomainValue("your.com", "your.com")).toEqual({ error: "Website values are not valid" });
    expect(customDomainValue("gym-a.your.com", "your.com")).toEqual({ error: "Website values are not valid" });
    expect(customDomainValue("iron.example", "your.com")).toBe("iron.example");
  });

  it("keeps a deactivated current template in the assignment list", () => {
    const templates = [
      { code: "classic", name: "Classic", isActive: true },
      { code: "studio", name: "Studio", isActive: false },
    ];
    expect(templateChoices(templates, "studio").map((template) => template.code)).toEqual(["studio", "classic"]);
    expect(templateChoices(templates, "classic").map((template) => template.code)).toEqual(["classic"]);
    expect(includesCustomDomain(["custom_domain"])).toBe(true);
    expect(includesCustomDomain(["member_app"])).toBe(false);
  });
});
