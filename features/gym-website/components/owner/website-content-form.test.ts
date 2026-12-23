import { describe, expect, it } from "vitest";
import { contentPatch, CONTENT_INVALID } from "@/features/gym-website/components/owner/website-content-form";
import type { WebsiteContent } from "@/features/gym-website/types/gym-website";

const empty: WebsiteContent = {
  headline: null,
  intro: null,
  about: null,
  phone: null,
  email: null,
  address: null,
  mapsUrl: null,
  seoTitle: null,
  seoDescription: null,
  enquiriesEnabled: true,
  trialsEnabled: true,
  showPlans: false,
  facilities: [],
  trainerIds: [],
  productIds: [],
};

const draft = {
  headline: "",
  intro: "",
  about: "",
  phone: "",
  email: "",
  address: "",
  mapsUrl: "",
  seoTitle: "",
  seoDescription: "",
  enquiriesEnabled: true,
  trialsEnabled: true,
  showPlans: false,
  facilities: [],
  trainerIds: [],
  productIds: [],
};

describe("website content", () => {
  it("sends only a changed headline and clears it with null", () => {
    expect(contentPatch(empty, { ...draft, headline: "Train with us" })).toEqual({ headline: "Train with us" });
    expect(contentPatch({ ...empty, headline: "Train with us" }, draft)).toEqual({ headline: null });
  });

  it("rejects a map link that is not https and an empty save", () => {
    expect(contentPatch(empty, { ...draft, mapsUrl: "http://maps.example" })).toEqual({ error: CONTENT_INVALID });
    expect(contentPatch(empty, draft)).toEqual({ error: CONTENT_INVALID });
  });
});
