"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Bell, BookOpen, Heart, Search } from "lucide-react";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";

function MobileBottomNavItems() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const favoritesCount = useVeriCartStore((state) =>
    state.hydrated ? state.favorites.length : 0
  );
  const reachedAlertsCount = useVeriCartStore((state) =>
    state.hydrated
      ? state.alerts.filter((a) => a.savedBestTotal <= a.targetPrice).length
      : 0
  );

  const items = [
    {
      href: "/cari",
      label: "Cari",
      icon: Search,
      active: pathname === "/cari",
      count: 0,
    },
    {
      href: "/pantauan?tab=favorit",
      label: "Favorit",
      icon: Heart,
      active: pathname === "/pantauan" && tabParam === "favorit",
      count: favoritesCount,
    },
    {
      href: "/pantauan?tab=pantauan",
      label: "Pantauan",
      icon: Bell,
      active: pathname === "/pantauan" && tabParam !== "favorit",
      count: reachedAlertsCount,
    },
    {
      href: "/metodologi",
      label: "Metodologi",
      icon: BookOpen,
      active: pathname === "/metodologi",
      count: 0,
    },
  ];

  return (
    <ul className="grid grid-cols-4 gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[11px] font-medium transition-colors ${
                item.active
                  ? "bg-vc-blue text-vc-white border-[1.5px] border-vc-ink"
                  : "border-[1.5px] border-transparent text-vc-ink hover:bg-vc-white/60"
              }`}
            >
              <span className="relative inline-flex">
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                {item.count > 0 && (
                  <span
                    className={`font-num absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      item.active
                        ? "bg-vc-white text-vc-ink"
                        : "bg-vc-blue text-vc-white border border-vc-ink"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Menu bawah"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 px-4 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="vc-glass-bottom-nav pointer-events-auto mx-auto max-w-[420px] rounded-full p-1.5">
        <Suspense fallback={<div className="h-12" />}>
          <MobileBottomNavItems />
        </Suspense>
      </div>
    </nav>
  );
}
