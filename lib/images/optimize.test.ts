import { describe, expect, it } from "vitest";
import { canOptimizeImage, fitWithin, keepsOptimized, optimizeImage, optimizedFileName } from "@/lib/images/optimize";

describe("image optimization", () => {
  it("optimizes only JPEG, PNG, and WebP", () => {
    expect(canOptimizeImage("image/jpeg")).toBe(true);
    expect(canOptimizeImage("image/png")).toBe(true);
    expect(canOptimizeImage("image/webp")).toBe(true);
    expect(canOptimizeImage("image/gif")).toBe(false);
    expect(canOptimizeImage("image/svg+xml")).toBe(false);
    expect(canOptimizeImage("application/pdf")).toBe(false);
  });

  it("fits the longest edge without scaling up", () => {
    expect(fitWithin(4032, 3024, 2048)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(1080, 2400, 2048)).toEqual({ width: 922, height: 2048 });
    expect(fitWithin(800, 600, 2048)).toEqual({ width: 800, height: 600 });
  });

  it("keeps the optimized file only when it is smaller", () => {
    expect(keepsOptimized(5_000_000, 400_000)).toBe(true);
    expect(keepsOptimized(40_000, 40_000)).toBe(false);
    expect(keepsOptimized(40_000, 52_000)).toBe(false);
    expect(keepsOptimized(40_000, 0)).toBe(false);
  });

  it("renames the file for its new type", () => {
    expect(optimizedFileName("IMG_0001.HEIC.jpg", "image/webp")).toBe("IMG_0001.HEIC.webp");
    expect(optimizedFileName("photo", "image/jpeg")).toBe("photo.jpg");
    expect(optimizedFileName(".png", "image/png")).toBe("image.png");
  });

  it("returns the original file when it runs outside a browser", async () => {
    const file = new File([new Uint8Array([1, 2, 3])], "a.png", { type: "image/png" });
    expect(await optimizeImage(file, "photo")).toBe(file);
  });
});
