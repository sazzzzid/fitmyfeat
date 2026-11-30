import { describe, expect, it } from "vitest";
import { gymSiteUrl, gymSubdomain, isGymSiteLive } from "@/lib/gym-host";

const APEX = ["fitmyfeat.com", "localhost"];

describe("gymSubdomain", () => {
  it("reads the gym from its hostname", () => {
    expect(gymSubdomain("dolewalagym.fitmyfeat.com", APEX)).toBe("dolewalagym");
    expect(gymSubdomain("DolewalaGym.fitmyfeat.com", APEX)).toBe("dolewalagym");
    expect(gymSubdomain("dolewalagym.localhost:3001", APEX)).toBe("dolewalagym");
  });

  it("ignores app hosts, reserved names, and other domains", () => {
    expect(gymSubdomain("fitmyfeat.com", APEX)).toBeNull();
    expect(gymSubdomain("app.fitmyfeat.com", APEX)).toBeNull();
    expect(gymSubdomain("admin.fitmyfeat.com", APEX)).toBeNull();
    expect(gymSubdomain("localhost:3001", APEX)).toBeNull();
    expect(gymSubdomain("a.b.fitmyfeat.com", APEX)).toBeNull();
    expect(gymSubdomain("dolewalagym.evil.com", APEX)).toBeNull();
    expect(gymSubdomain(null, APEX)).toBeNull();
  });
});

describe("gymSiteUrl", () => {
  const site = { subdomain: "dolewalagym", hostname: "dolewalagym.fitmyfeat.com" };

  it("links to the local subdomain while running locally", () => {
    expect(gymSiteUrl(site, { hostname: "localhost", port: "3001", protocol: "http:" })).toBe(
      "http://dolewalagym.localhost:3001",
    );
  });

  it("links to the https hostname in production", () => {
    expect(gymSiteUrl(site, { hostname: "app.fitmyfeat.com", port: "", protocol: "https:" })).toBe(
      "https://dolewalagym.fitmyfeat.com",
    );
  });

  it("has no link without a subdomain", () => {
    expect(gymSiteUrl({ subdomain: null, hostname: null }, { hostname: "localhost", port: "3001", protocol: "http:" })).toBeNull();
  });

  it("is live only when published and the subdomain is active", () => {
    expect(isGymSiteLive({ published: true, subdomainActive: true })).toBe(true);
    expect(isGymSiteLive({ published: true, subdomainActive: false })).toBe(false);
    expect(isGymSiteLive({ published: false, subdomainActive: true })).toBe(false);
  });
});
