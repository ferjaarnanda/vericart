"use client";

import { Suspense, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Bell, Menu, X } from "lucide-react";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";
import { usePlan } from "@/lib/store/usePlanStore";

const NAV_ITEMS = [
  { href: "/cari", id: "cari", label: "Cari" },
  { href: "/bandingkan", id: "bandingkan", label: "Bandingkan" },
  { href: "/pantauan?tab=favorit", id: "favorit", label: "Favorit" },
  { href: "/pantauan?tab=pantauan", id: "pantauan", label: "Pantauan" },
  { href: "/metodologi", id: "metodologi", label: "Metodologi" },
] as const;

function useActiveNavState() {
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

  const isItemActive = (id: (typeof NAV_ITEMS)[number]["id"]) => {
    if (id === "cari") {
      return pathname === "/cari";
    }
    if (id === "bandingkan") {
      return pathname === "/bandingkan";
    }
    if (id === "metodologi") {
      return pathname === "/metodologi";
    }
    if (id === "favorit") {
      return pathname === "/pantauan" && tabParam === "favorit";
    }
    return pathname === "/pantauan" && tabParam !== "favorit";
  };

  const getBadgeCount = (id: (typeof NAV_ITEMS)[number]["id"]) => {
    if (id === "favorit") return favoritesCount;
    if (id === "pantauan") return reachedAlertsCount;
    return 0;
  };

  return { pathname, isItemActive, getBadgeCount };
}

function PlanIndicatorPill({ onClick }: { onClick?: () => void }) {
  const pathname = usePathname();
  const { config, isPlus } = usePlan();
  const active = pathname === "/paket";

  return (
    <Link
      href="/paket"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={`Paket aktif: ${config.label}. Buka halaman Paket`}
      className={`vc-control-lift inline-flex h-8 sm:h-9 shrink-0 items-center rounded-full px-3 sm:px-3.5 text-[12px] sm:text-[13px] font-medium transition-colors ${
        active || isPlus
          ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
          : "vc-control-outline bg-vc-white/75 text-vc-ink hover:bg-vc-white"
      }`}
    >
      {config.label}
    </Link>
  );
}

function DesktopNavLinks() {
  const { isItemActive, getBadgeCount } = useActiveNavState();

  return (
    <ul className="hidden md:flex items-center gap-0.5 lg:gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isItemActive(item.id);
        const badgeCount = getBadgeCount(item.id);

        return (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-9 lg:h-10 items-center gap-1 lg:gap-1.5 rounded-full px-2.5 lg:px-3.5 text-[13px] lg:text-[14px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                  : "border border-transparent text-vc-ink hover:bg-vc-white/60"
              }`}
            >
              {item.id === "pantauan" && (
                <Bell
                  size={14}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="hidden lg:inline-block"
                />
              )}
              <span>{item.label}</span>
              {badgeCount > 0 && (
                <span
                  aria-label={
                    item.id === "pantauan"
                      ? `${badgeCount} target tercapai`
                      : `${badgeCount} favorit`
                  }
                  className={`font-num inline-flex h-4.5 min-w-4.5 lg:h-5 lg:min-w-5 items-center justify-center rounded-full px-1 lg:px-1.5 text-[10px] lg:text-[11px] font-bold ${
                    active
                      ? "bg-vc-white text-vc-ink"
                      : "bg-vc-blue text-vc-white border border-vc-blue-dark"
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function MobileDrawerLinks({ onNavigate }: { onNavigate: () => void }) {
  const { pathname, isItemActive, getBadgeCount } = useActiveNavState();
  const { config } = usePlan();

  return (
    <ul className="space-y-2">
      {NAV_ITEMS.map((item) => {
        const active = isItemActive(item.id);
        const badgeCount = getBadgeCount(item.id);
        return (
          <li key={item.id}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[44px] items-center justify-between rounded-full px-4 py-2 text-[15px] font-medium transition-colors ${
                active
                  ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                  : "border border-transparent text-vc-ink hover:border-vc-control-border hover:bg-vc-white/70"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {item.id === "pantauan" && (
                  <Bell size={15} strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`font-num inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                    active
                      ? "bg-vc-white text-vc-ink"
                      : "bg-vc-blue text-vc-white border border-vc-blue-dark"
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </Link>
          </li>
        );
      })}
      <li>
        <Link
          href="/paket"
          onClick={onNavigate}
          aria-current={pathname === "/paket" ? "page" : undefined}
          className={`flex min-h-[44px] items-center justify-between rounded-full px-4 py-2 text-[15px] font-medium transition-colors ${
            pathname === "/paket"
              ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
              : "border border-transparent text-vc-ink hover:border-vc-control-border hover:bg-vc-white/70"
          }`}
        >
          <span>Paket</span>
          <span className="text-[12px] font-medium opacity-80">
            {config.label}
          </span>
        </Link>
      </li>
    </ul>
  );
}

export function Navbar() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const openMenu = () => {
    dialogRef.current?.showModal();
    closeBtnRef.current?.focus();
  };

  const closeMenu = () => {
    dialogRef.current?.close();
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-40 px-4 sm:px-6">
      <div className="vc-glass-nav pointer-events-auto mx-auto flex h-[56px] max-w-[1100px] items-center justify-between gap-2 lg:gap-3 rounded-full px-3.5 sm:px-4 lg:px-5">
        <Link
          href="/"
          aria-label="Beranda VeriCart"
          className="inline-flex shrink-0 items-center rounded-full py-1"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon/logo.svg"
            alt="VeriCart"
            width={137}
            height={32}
            className="h-6.5 w-auto lg:h-8"
          />
        </Link>

        <nav aria-label="Utama" className="flex items-center gap-1.5 lg:gap-2 min-w-0">
          <Suspense
            fallback={
              <ul className="hidden md:flex items-center gap-1">
                {NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="inline-flex h-9 lg:h-10 items-center rounded-full px-2.5 lg:px-3.5 text-[13px] lg:text-[14px] font-medium text-vc-ink"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            }
          >
            <DesktopNavLinks />
          </Suspense>

          <span
            aria-hidden="true"
            className="hidden lg:inline-block h-5 w-px bg-vc-hairline mx-0.5"
          />

          <PlanIndicatorPill />

          <button
            type="button"
            onClick={openMenu}
            aria-label="Buka menu navigasi"
            aria-controls="mobile-nav-drawer"
            className="vc-control-outline inline-flex h-10 w-10 items-center justify-center rounded-full bg-vc-white/75 text-vc-ink hover:bg-vc-white cursor-pointer md:hidden"
          >
            <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </nav>
      </div>

      {/* Native top-layer modal <dialog> drawer */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="Menu navigasi"
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeMenu();
          }
        }}
        className="vc-mobile-drawer pointer-events-auto"
      >
        <div className="ml-auto flex h-full w-[min(320px,84dvw)] flex-col justify-between border-l border-vc-panel-border bg-vc-white p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-vc-hairline pb-4">
              <Link href="/" onClick={closeMenu} aria-label="Beranda VeriCart">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icon/logo.svg"
                  alt="VeriCart"
                  width={120}
                  height={28}
                  className="h-7 w-auto"
                />
              </Link>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeMenu}
                aria-label="Tutup menu"
                className="vc-control-outline inline-flex h-10 w-10 items-center justify-center rounded-full bg-vc-white text-vc-ink hover:bg-vc-blue-soft/40 cursor-pointer"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Menu mobile">
              <Suspense fallback={null}>
                <MobileDrawerLinks onNavigate={closeMenu} />
              </Suspense>
            </nav>

            <div className="border-t border-vc-hairline pt-5 space-y-2.5">
              <p className="text-[13px] font-medium text-vc-gray-dark">
                Sorotan kasus
              </p>
              <Link
                href="/produk/bantalan-sony-wh1000xm4"
                onClick={closeMenu}
                className="vc-btn-secondary w-full px-4 text-[14px]"
              >
                Etalase murah vs total bayar
              </Link>
              <Link
                href="/toko/toko-bintangjaya-gadget"
                onClick={closeMenu}
                className="vc-btn-secondary w-full px-4 text-[14px]"
              >
                Audit toko bintang 4,9
              </Link>
            </div>
          </div>

          <p className="text-[13px] font-normal text-vc-gray-dark">
            Bandingkan total bayar dan cek keaslian ulasan toko sebelum checkout.
          </p>
        </div>
      </dialog>
    </header>
  );
}
