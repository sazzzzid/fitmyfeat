import { describe, expect, it } from "vitest";
import { barWidth, formatBytes, subscriptionRows } from "@/features/operations/components/operations-model";

describe("formatBytes", () => {
  it("formats stored logo bytes without showing a currency", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(10 * 1024)).toBe("10 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
  });
});

describe("subscriptionRows", () => {
  it("keeps zero-count plans and adds gyms with no subscription", () => {
    const rows = subscriptionRows({
      none: 4,
      plans: [
        { code: "basic", gymCount: 1 },
        { code: "enterprise", gymCount: 0 },
      ],
    });
    expect(rows).toEqual([
      { label: "basic", gymCount: 1 },
      { label: "enterprise", gymCount: 0 },
      { label: "No active subscription", gymCount: 4 },
    ]);
    expect(barWidth(1, rows)).toBe("25%");
    expect(barWidth(0, rows)).toBe("0%");
  });

  it("draws no bar when every count is zero", () => {
    expect(barWidth(0, [{ gymCount: 0 }])).toBe("0%");
  });
});
