import { describe, expect, it } from "vitest";
import { gymInitials, logoFileError, logoImageUrl } from "@/components/owner/gym-identity";

const origin = "http://localhost:3000";

describe("logoImageUrl", () => {
  it("joins an uploaded path to the API origin", () => {
    expect(logoImageUrl("/uploads/gym-logos/gym-1.png", origin)).toBe(
      "http://localhost:3000/uploads/gym-logos/gym-1.png",
    );
    expect(logoImageUrl("/uploads/gym-logos/gym-1.png", "http://localhost:3000/")).toBe(
      "http://localhost:3000/uploads/gym-logos/gym-1.png",
    );
  });

  it("ignores text, remote URLs, and unsafe paths", () => {
    expect(logoImageUrl("IW", origin)).toBeNull();
    expect(logoImageUrl("https://cdn.example.com/logo.png", origin)).toBeNull();
    expect(logoImageUrl("javascript:alert(1)", origin)).toBeNull();
    expect(logoImageUrl("/uploads/../secret", origin)).toBeNull();
    expect(logoImageUrl('/uploads/gym-logos/a".png', origin)).toBeNull();
    expect(logoImageUrl(null, origin)).toBeNull();
    expect(logoImageUrl("/uploads/gym-logos/gym-1.png", "")).toBeNull();
  });
});

describe("logoFileError", () => {
  it("accepts the four image types within 2 MB", () => {
    expect(logoFileError({ type: "image/png", size: 2_000_000 })).toBeNull();
    expect(logoFileError({ type: "image/jpeg", size: 1 })).toBeNull();
    expect(logoFileError({ type: "image/webp", size: 10 })).toBeNull();
    expect(logoFileError({ type: "image/gif", size: 10 })).toBeNull();
  });

  it("rejects the wrong type, an empty file, and a file over 2 MB", () => {
    expect(logoFileError({ type: "image/svg+xml", size: 10 })).toBe("Choose a PNG, JPEG, WEBP, or GIF image.");
    expect(logoFileError({ type: "", size: 10 })).toBe("Choose a PNG, JPEG, WEBP, or GIF image.");
    expect(logoFileError({ type: "image/png", size: 0 })).toBe("The image must be 2 MB or smaller.");
    expect(logoFileError({ type: "image/png", size: 2_000_001 })).toBe("The image must be 2 MB or smaller.");
  });
});

describe("gymInitials", () => {
  it("uses the first letters of the first two words", () => {
    expect(gymInitials("Dole Waala GYM")).toBe("DW");
    expect(gymInitials("iron works")).toBe("IW");
    expect(gymInitials("  Iron  ")).toBe("I");
  });

  it("falls back to G when there is no name", () => {
    expect(gymInitials(null)).toBe("G");
    expect(gymInitials("   ")).toBe("G");
  });
});
