import { describe, expect, it } from "vitest";
import { safeExternalUrl, safeHexColor } from "@/features/gym-website/components/public/public-content";

describe("safeHexColor", () => {
  it("keeps #rrggbb and drops anything else", () => {
    expect(safeHexColor("#C7FF3D")).toBe("#C7FF3D");
    expect(safeHexColor("#fff")).toBeUndefined();
    expect(safeHexColor("red")).toBeUndefined();
    expect(safeHexColor("#000000;background:url(x)")).toBeUndefined();
    expect(safeHexColor(null)).toBeUndefined();
  });
});

describe("safeExternalUrl", () => {
  it("keeps an absolute https link only", () => {
    expect(safeExternalUrl("https://maps.example/a?b=1")).toBe("https://maps.example/a?b=1");
    expect(safeExternalUrl("http://maps.example")).toBeNull();
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,<script>")).toBeNull();
    expect(safeExternalUrl("//maps.example")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });
});
