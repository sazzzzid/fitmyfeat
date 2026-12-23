import { describe, expect, it } from "vitest";
import {
  gymFormSchema,
  isGymEmail,
  isMapsUrl,
  missingGymFields,
  submitApprovalAction,
  toGymFormValues,
  toGymUpdates,
  type GymFormValues,
} from "@/features/gym-setup/schemas/gym-form-schema";
import type { Gym } from "@/features/gym-setup/types/gym";

const gym: Gym = {
  id: "gym-1",
  status: "setup_in_progress",
  gymName: "Iron Works",
  address: "Om Vihar",
  contact: "8287321504",
  timing: "10:00 AM – 2:00 PM",
  logoValue: "/uploads/gym-logos/gym-1.png",
  gymCode: "0042",
  contactEmail: null,
  description: null,
  mapsUrl: null,
};

const withOptional: Gym = {
  ...gym,
  contactEmail: "hello@iron.test",
  description: "Strength and conditioning.",
  mapsUrl: "https://maps.example.com/iron",
};

function values(overrides: Partial<GymFormValues> = {}, source: Gym = gym): GymFormValues {
  return { ...toGymFormValues(source), ...overrides };
}

describe("gymFormSchema", () => {
  it("accepts a fully filled form", () => {
    expect(gymFormSchema.safeParse(values()).success).toBe(true);
  });

  it.each(["gymName", "address", "contact", "timing"] as const)("requires %s", (field) => {
    expect(gymFormSchema.safeParse(values({ [field]: "" })).success).toBe(false);
  });

  it("allows the three optional fields to be empty", () => {
    expect(gymFormSchema.safeParse(values({ contactEmail: "", description: "", mapsUrl: "" })).success).toBe(true);
  });

  it("checks the optional fields only when they are filled", () => {
    expect(gymFormSchema.safeParse(values({ contactEmail: "not-an-email" })).success).toBe(false);
    expect(gymFormSchema.safeParse(values({ mapsUrl: "http://maps.example.com" })).success).toBe(false);
    expect(gymFormSchema.safeParse(values({ description: "d".repeat(501) })).success).toBe(false);
    expect(gymFormSchema.safeParse(values({ description: "d".repeat(500) })).success).toBe(true);
  });
});

describe("isGymEmail", () => {
  it("accepts one @ with text on both sides, without trimming or changing case", () => {
    expect(isGymEmail("Hello@Iron.test")).toBe(true);
    expect(isGymEmail("a@b")).toBe(true);
  });

  it.each(["", "ab", "@b.com", "a@", "a@@b.com", "a@b@c.com", "a b@c.com", " a@b.com", "a@b.com ", `${"a".repeat(252)}@b.c`])(
    "rejects %j",
    (value) => {
      expect(isGymEmail(value)).toBe(false);
    },
  );
});

describe("isMapsUrl", () => {
  it("accepts an https URL with a host", () => {
    expect(isMapsUrl("https://maps.example.com/place?q=iron")).toBe(true);
  });

  it.each(["", "http://maps.example.com", "javascript:alert(1)", "data:text/html,hi", "maps.example.com", "https://", `https://a.test/${"p".repeat(2048)}`])(
    "rejects %j",
    (value) => {
      expect(isMapsUrl(value)).toBe(false);
    },
  );
});

describe("toGymFormValues", () => {
  it("turns missing values into empty strings", () => {
    const empty: Gym = { ...gym, gymName: null, address: null, contact: null, timing: null, logoValue: null };
    expect(toGymFormValues(empty)).toEqual({
      gymName: "",
      address: "",
      contact: "",
      timing: "",
      contactEmail: "",
      description: "",
      mapsUrl: "",
    });
  });
});

describe("toGymUpdates", () => {
  it("sends nothing when nothing changed", () => {
    expect(toGymUpdates(values(), gym)).toEqual({ profile: null, setup: null });
    expect(toGymUpdates(values({}, withOptional), withOptional)).toEqual({ profile: null, setup: null });
  });

  it("sends only the changed profile fields", () => {
    expect(toGymUpdates(values({ address: "New Road" }), gym)).toEqual({
      profile: { address: "New Road" },
      setup: null,
    });
  });

  it("sends opening hours as setup, separately from the profile", () => {
    expect(toGymUpdates(values({ timing: "6 AM – 9 PM", gymName: "Iron Works 2" }), gym)).toEqual({
      profile: { gymName: "Iron Works 2" },
      setup: { timing: "6 AM – 9 PM" },
    });
  });

  it("sends a newly filled optional field in the profile patch only", () => {
    expect(toGymUpdates(values({ contactEmail: "hello@iron.test" }), gym)).toEqual({
      profile: { contactEmail: "hello@iron.test" },
      setup: null,
    });
  });

  it("omits an optional field that is blank and was already empty", () => {
    expect(toGymUpdates(values({ contactEmail: "", description: "", mapsUrl: "" }), gym)).toEqual({
      profile: null,
      setup: null,
    });
  });

  it("clears a stored optional field with null, and leaves the others out", () => {
    expect(toGymUpdates(values({ description: "" }, withOptional), withOptional)).toEqual({
      profile: { description: null },
      setup: null,
    });
    expect(toGymUpdates(values({ contactEmail: "", mapsUrl: "" }, withOptional), withOptional)).toEqual({
      profile: { contactEmail: null, mapsUrl: null },
      setup: null,
    });
  });

  it("never puts the optional fields in the setup patch", () => {
    const result = toGymUpdates(values({ contactEmail: "x@y.test", description: "d", mapsUrl: "https://a.test", timing: "late" }), gym);
    expect(result.setup).toEqual({ timing: "late" });
  });
});

describe("missingGymFields", () => {
  it("lists every empty required detail", () => {
    expect(missingGymFields({ ...gym, address: null, timing: "" })).toEqual(["Address", "Opening hours"]);
  });

  it("is empty when the five required details are filled, even without the optional ones", () => {
    expect(missingGymFields(gym)).toEqual([]);
  });

  it("treats a text logo as missing until an image is uploaded", () => {
    expect(missingGymFields({ ...gym, logoValue: "IW" })).toEqual(["Logo"]);
    expect(missingGymFields({ ...gym, logoValue: null })).toEqual(["Logo"]);
  });
});

describe("submitApprovalAction", () => {
  it("enables submit only when setup is in progress and nothing required is missing", () => {
    expect(submitApprovalAction("setup_in_progress", 0)).toEqual({ shown: true, enabled: true });
  });

  it("keeps the action visible but disabled while required details are missing", () => {
    expect(submitApprovalAction("setup_in_progress", 2)).toEqual({ shown: true, enabled: false });
  });

  it("hides the action once the gym is pending or active", () => {
    expect(submitApprovalAction("pending", 0)).toEqual({ shown: false, enabled: false });
    expect(submitApprovalAction("active", 0)).toEqual({ shown: false, enabled: false });
    expect(submitApprovalAction("pending", 3)).toEqual({ shown: false, enabled: false });
  });
});
