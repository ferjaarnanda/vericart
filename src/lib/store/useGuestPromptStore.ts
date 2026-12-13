"use client";

import { create } from "zustand";

interface GuestPromptState {
  open: boolean;
  nextPath: string;
  openPrompt: (nextPath?: string) => void;
  closePrompt: () => void;
}

export const useGuestPromptStore = create<GuestPromptState>()((set) => ({
  open: false,
  nextPath: "/dashboard",
  openPrompt: (nextPath) =>
    set({
      open: true,
      nextPath:
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/dashboard",
    }),
  closePrompt: () => set({ open: false }),
}));
