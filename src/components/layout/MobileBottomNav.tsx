"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Bell,
  Heart,
  Home,
  LayoutDashboard,
  LogIn,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";

function MobileBottomNavItems() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const isLoggedIn = Boolean(initialized && user);

  const favoritesCount = useVeriCartStore((state) =>
    isLoggedIn && state.hydrated ? state.favorites.length : 0
  );
  const reachedAlertsCount = useVeriCartStore((state) =>
    isLoggedIn && state.hydrated
      ? state.alerts.filter((a) => a.savedBestTotal <= a.targetPrice).length
      : 0
  );

  if (!isLoggedIn) {
    const guestItems = [
      {
        href: "/",
        label: "Beranda",
        icon: Home,
        active: pathname === "/",
      },
      {
        href: "/cari",
        label: "Cari",
        icon: Search,
        active: pathname === "/cari",
      },
      {
        href: "/paket",
        label: "Paket",
        icon: Sparkles,
        active: pathname === "/paket",
      },
      {
        href: "/masuk",
        label: "Masuk",
        icon: LogIn,
        active: pathname === "/masuk" || pathname === "/daftar",
      },
    ];

    return (
      <ul className="grid grid-cols-4 gap-1">
        {guestItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-[11px] font-medium transition-colors ${
                  item.active
                    ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                    : "border border-transparent text-vc-ink hover:bg-vc-white/60"
                }`}
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  const memberItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
      count: 0,
    },
    {
      href: "/cari",
      label: "Cari",
      icon: Search,
      active: pathname === "/cari",
      count: 0,
    },
    {
      href: "/favorit",
      label: "Favorit",
      icon: Heart,
      active:
        pathname === "/favorit" ||
        (pathname === "/pantauan" && tabParam === "favorit"),
      count: favoritesCount,
    },
    {
      href: "/pantauan",
      label: "Pantauan",
      icon: Bell,
      active: pathname === "/pantauan" && tabParam !== "favorit",
      count: reachedAlertsCount,
    },
    {
      href: "/akun",
      label: "Akun",
      icon: User,
      active: pathname === "/akun",
      count: 0,
    },
  ];

  return (
    <ul className="grid grid-cols-5 gap-0.5">
      {memberItems.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full px-0.5 py-1.5 text-[10px] font-medium transition-colors ${
                item.active
                  ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                  : "border border-transparent text-vc-ink hover:bg-vc-white/60"
              }`}
            >
              <span className="relative inline-flex">
                <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                {item.count > 0 && (
                  <span
                    className={`font-num absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      item.active
                        ? "bg-vc-white text-vc-ink"
                        : "bg-vc-blue text-vc-white border border-vc-blue-dark"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full">{item.label}</span>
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
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 px-4 min-[900px]:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="vc-glass-bottom-nav pointer-events-auto mx-auto max-w-[460px] rounded-full p-1.5">
        <Suspense fallback={<div className="h-12" />}>
          <MobileBottomNavItems />
        </Suspense>
      </div>
    </nav>
  );
}
