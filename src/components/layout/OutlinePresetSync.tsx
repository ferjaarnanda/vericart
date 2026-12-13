"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

type OutlinePreset = "ink" | "fade" | "float";

const STORAGE_KEY = "vc-outline-preset";

function isOutlinePreset(value: string | null): value is OutlinePreset {
  return value === "ink" || value === "fade" || value === "float";
}

export function OutlinePresetSync() {
  const searchParams = useSearchParams();
  const queryOutline = searchParams.get("outline");

  useEffect(() => {
    let resolved: OutlinePreset = "float";

    if (isOutlinePreset(queryOutline)) {
      resolved = queryOutline;
      try {
        window.sessionStorage.setItem(STORAGE_KEY, queryOutline);
      } catch {
        // Ignore storage restrictions
      }
    } else {
      try {
        const stored = window.sessionStorage.getItem(STORAGE_KEY);
        if (isOutlinePreset(stored)) {
          resolved = stored;
        }
      } catch {
        // Ignore storage restrictions
      }
    }

    document.documentElement.dataset.outline = resolved;
  }, [queryOutline]);

  return null;
}
