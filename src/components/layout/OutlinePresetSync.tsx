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
  const queryCapture = searchParams.get("capture");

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

  useEffect(() => {
    const isCapture = queryCapture === "1";
    if (!isCapture) {
      delete document.documentElement.dataset.capture;
      return;
    }

    document.documentElement.dataset.capture = "1";

    const forceEager = () => {
      document.querySelectorAll("img").forEach((img) => {
        if (img.loading === "lazy") img.loading = "eager";
        img.decoding = "sync";
      });
    };

    forceEager();
    const observer = new MutationObserver(forceEager);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      delete document.documentElement.dataset.capture;
    };
  }, [queryCapture]);

  return null;
}
