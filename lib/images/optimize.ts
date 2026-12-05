export type ImageProfile = "photo" | "screenshot" | "logo" | "qr";

interface ProfileSettings {
  maxEdge: number;
  quality: number;
  lossless: boolean;
}

export const IMAGE_PROFILES: Record<ImageProfile, ProfileSettings> = {
  photo: { maxEdge: 2048, quality: 0.86, lossless: false },
  screenshot: { maxEdge: 2560, quality: 0.92, lossless: false },
  logo: { maxEdge: 1024, quality: 0.92, lossless: false },
  // QR codes are re-encoded losslessly so the code stays scannable.
  qr: { maxEdge: 1600, quality: 1, lossless: true },
};

const OPTIMIZABLE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** GIFs can be animated and other files (PDFs, SVGs) are not raster photos, so they are sent as picked. */
export function canOptimizeImage(type: string): boolean {
  return OPTIMIZABLE_TYPES.has(type);
}

/** Scales down to fit the longest edge. Never scales up. */
export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge || longest <= 0) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function keepsOptimized(originalBytes: number, optimizedBytes: number): boolean {
  return optimizedBytes > 0 && optimizedBytes < originalBytes;
}

export function optimizedFileName(name: string, type: string): string {
  const extension = EXTENSIONS[type];
  if (!extension) {
    return name;
  }
  const dot = name.lastIndexOf(".");
  const base = dot >= 0 ? name.slice(0, dot) : name;
  return `${base.length > 0 ? base : "image"}.${extension}`;
}

/**
 * Returns a smaller copy of the image, or the original file when it cannot be read, is not a
 * JPEG/PNG/WebP, or would not get smaller. Runs before the caller's size and type checks.
 */
export async function optimizeImage(file: File, profile: ImageProfile): Promise<File> {
  if (typeof document === "undefined" || typeof createImageBitmap !== "function" || !canOptimizeImage(file.type)) {
    return file;
  }
  const settings = IMAGE_PROFILES[profile];
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }
  try {
    const size = fitWithin(bitmap.width, bitmap.height, settings.maxEdge);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) {
      return file;
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    const blob = await encode(canvas, file.type, settings);
    if (!blob || !keepsOptimized(file.size, blob.size)) {
      return file;
    }
    return new File([blob], optimizedFileName(file.name, blob.type), { type: blob.type, lastModified: file.lastModified });
  } catch {
    return file;
  } finally {
    bitmap.close();
  }
}

async function encode(canvas: HTMLCanvasElement, sourceType: string, settings: ProfileSettings): Promise<Blob | null> {
  if (settings.lossless) {
    return toBlob(canvas, "image/png");
  }
  const webp = await toBlob(canvas, "image/webp", settings.quality);
  if (webp && webp.type === "image/webp") {
    return webp;
  }
  // Without WebP, a PNG source may have transparency that JPEG would fill with black.
  return sourceType === "image/png" ? toBlob(canvas, "image/png") : toBlob(canvas, "image/jpeg", settings.quality);
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
