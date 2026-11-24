"use client";

import { useLayoutEffect } from "react";
import { applyTheme, getStoredTheme, watchTheme } from "@/lib/theme";

export function ThemeSync() {
  useLayoutEffect(() => {
    // In development, Strict Mode's remount resets <html> to its JSX classes,
    // undoing the head script. Re-apply before paint. No-op in production.
    applyTheme(getStoredTheme());
    return watchTheme();
  }, []);

  return null;
}
