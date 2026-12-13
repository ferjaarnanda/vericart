"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { buildSignInRedirect } from "@/lib/auth";
import { useAuthStore } from "@/lib/store/useAuthStore";

interface RequireAuthProps {
  children: ReactNode;
}

export function RequireAuth({ children }: RequireAuthProps) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const initialized = useAuthStore((s) => s.initialized);
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    if (!initialized) {
      void init();
    }
  }, [initialized, init]);

  useEffect(() => {
    if (initialized && !loading && !user) {
      const search =
        typeof window !== "undefined" ? window.location.search : "";
      const fullPath = `${pathname || "/dashboard"}${search}`;
      router.replace(buildSignInRedirect(fullPath));
    }
  }, [initialized, loading, user, pathname, router]);

  // Show skeleton while session loads OR while redirecting guest — zero content flash
  if (!initialized || loading || !user) {
    return (
      <div
        aria-busy="true"
        aria-label="Memuat sesi akun"
        className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-8"
      >
        <div className="space-y-3 max-w-xl">
          <div className="h-9 w-56 rounded-full bg-white/25 animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded-full bg-white/15 animate-pulse" />
        </div>
        <div className="vc-panel-dense p-6 md:p-8 space-y-4">
          <div className="vc-skeleton h-6 w-48" />
          <div className="vc-skeleton h-20 w-full" />
          <div className="vc-skeleton h-20 w-full" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
