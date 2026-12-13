"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { GuestPromptDialog } from "@/components/ui/GuestPromptDialog";

export function AuthBootstrap() {
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  return <GuestPromptDialog />;
}
