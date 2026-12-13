"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, X } from "lucide-react";
import { getUserInitial } from "@/lib/auth";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";
import { usePlan } from "@/lib/store/usePlanStore";

const GUEST_NAV_ITEMS = [
  { href: "/", id: "beranda", label: "Beranda" },
  { href: "/cari", id: "cari", label: "Cari" },
  { href: "/metodologi", id: "metodologi", label: "Metodologi" },
  { href: "/paket", id: "paket", label: "Paket" },
] as const;

const MEMBER_NAV_ITEMS = [
  { href: "/dashboard", id: "dashboard", label: "Dashboard" },
  { href: "/cari", id: "cari", label: "Cari" },
  { href: "/bandingkan", id: "bandingkan", label: "Bandingkan" },
  { href: "/favorit", id: "favorit", label: "Favorit" },
  { href: "/pantauan", id: "pantauan", label: "Pantauan" },
] as const;

function useNavbarState() {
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

  const isGuestItemActive = (id: (typeof GUEST_NAV_ITEMS)[number]["id"]) => {
    if (id === "beranda") return pathname === "/";
    if (id === "cari") return pathname === "/cari";
    if (id === "metodologi") return pathname === "/metodologi";
    return pathname === "/paket";
  };

  const isMemberItemActive = (id: (typeof MEMBER_NAV_ITEMS)[number]["id"]) => {
    if (id === "dashboard") return pathname === "/dashboard";
    if (id === "cari") return pathname === "/cari";
    if (id === "bandingkan") return pathname === "/bandingkan";
    if (id === "favorit") {
      return (
        pathname === "/favorit" ||
        (pathname === "/pantauan" && tabParam === "favorit")
      );
    }
    return pathname === "/pantauan" && tabParam !== "favorit";
  };

  return {
    pathname,
    user,
    isLoggedIn,
    favoritesCount,
    reachedAlertsCount,
    isGuestItemActive,
    isMemberItemActive,
  };
}

function AccountCapsuleMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const triggerId = useId();
  const menuId = useId();

  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const { config, isPlus } = usePlan();

  const [openAtPath, setOpenAtPath] = useState<string | null>(null);
  const open = openAtPath === pathname;
  const setOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setOpenAtPath((curr) => {
        const isCurrentlyOpen = curr === pathname;
        const target = typeof next === "function" ? next(isCurrentlyOpen) : next;
        return target ? pathname : null;
      });
    },
    [pathname]
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      setOpenAtPath(null);
      if (restoreFocus) {
        triggerRef.current?.focus();
      }
    },
    []
  );

  // Close on outside click or Escape key
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenAtPath(null);
      }
    };

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeMenu]);

  if (!user) return null;

  const initial = getUserInitial(user.nama);
  const planLabel = isPlus ? "Plus" : config.label;

  const focusMenuItem = (index: number) => {
    const items = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]'
    );
    if (!items || items.length === 0) return;
    const bounded = ((index % items.length) + items.length) % items.length;
    items[bounded]?.focus();
  };

  const handleTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        requestAnimationFrame(() => focusMenuItem(0));
      } else {
        focusMenuItem(0);
      }
    }
  };

  const handleMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusMenuItem(currentIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusMenuItem(currentIndex - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusMenuItem(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusMenuItem(items.length - 1);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    router.push("/");
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Menu akun ${user.nama}, paket ${planLabel}`}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`vc-control-lift inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium cursor-pointer transition-colors ${
          isPlus || open
            ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
            : "vc-control-outline bg-vc-white/80 text-vc-ink hover:bg-vc-white"
        }`}
      >
        <span className="font-bold">{initial}</span>
        <span aria-hidden="true" className="opacity-60">
          ·
        </span>
        <span>{planLabel}</span>
        <ChevronDown
          size={14}
          strokeWidth={1.75}
          aria-hidden="true"
          className={`transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[224px] overflow-hidden rounded-[24px] border border-vc-panel-border bg-vc-white/95 backdrop-blur-xl p-2 shadow-[0_18px_40px_-12px_rgba(3,30,90,0.42),0_2px_6px_rgba(3,30,90,0.12)]"
        >
          <div className="px-3 py-2 border-b border-vc-hairline mb-1">
            <p className="truncate text-[13px] font-bold text-vc-ink">
              {user.nama}
            </p>
            <p className="truncate text-[12px] font-normal text-vc-gray-dark">
              {user.email}
            </p>
          </div>

          <Link
            href="/akun"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`flex min-h-[40px] w-full items-center justify-between rounded-full px-3 text-[14px] font-medium transition-colors ${
              pathname === "/akun"
                ? "bg-vc-blue text-vc-white"
                : "text-vc-ink hover:bg-vc-blue-soft/35"
            }`}
          >
            <span>Akun</span>
          </Link>
          <Link
            href="/paket"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`flex min-h-[40px] w-full items-center justify-between rounded-full px-3 text-[14px] font-medium transition-colors ${
              pathname === "/paket"
                ? "bg-vc-blue text-vc-white"
                : "text-vc-ink hover:bg-vc-blue-soft/35"
            }`}
          >
            <span>Paket</span>
            <span className="text-[12px] opacity-80">{planLabel}</span>
          </Link>
          <Link
            href="/metodologi"
            role="menuitem"
            onClick={() => setOpen(false)}
            className={`flex min-h-[40px] w-full items-center justify-between rounded-full px-3 text-[14px] font-medium transition-colors ${
              pathname === "/metodologi"
                ? "bg-vc-blue text-vc-white"
                : "text-vc-ink hover:bg-vc-blue-soft/35"
            }`}
          >
            <span>Metodologi</span>
          </Link>

          <hr aria-hidden="true" className="my-1.5 border-vc-hairline" />

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleSignOut()}
            className="flex min-h-[40px] w-full items-center gap-2 rounded-full px-3 text-left text-[14px] font-medium text-vc-ink hover:bg-vc-blue-soft/35 cursor-pointer"
          >
            <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      )}
    </div>
  );
}

function DesktopNavContent() {
  const {
    pathname,
    isLoggedIn,
    favoritesCount,
    reachedAlertsCount,
    isGuestItemActive,
    isMemberItemActive,
  } = useNavbarState();

  if (!isLoggedIn) {
    return (
      <>
        <ul className="hidden min-[900px]:flex items-center gap-1">
          {GUEST_NAV_ITEMS.map((item) => {
            const active = isGuestItemActive(item.id);
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex h-9 items-center rounded-full px-3.5 text-[14px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                      : "border border-transparent text-vc-ink hover:bg-vc-white/60"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <span
          aria-hidden="true"
          className="hidden min-[900px]:inline-block h-5 w-px bg-vc-hairline mx-1"
        />

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/masuk"
            aria-current={pathname === "/masuk" ? "page" : undefined}
            className={`vc-control-lift inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
              pathname === "/masuk"
                ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                : "vc-control-outline bg-vc-white/80 text-vc-ink hover:bg-vc-white"
            }`}
          >
            Masuk
          </Link>
          <Link
            href="/daftar"
            aria-current={pathname === "/daftar" ? "page" : undefined}
            className={`vc-control-lift hidden sm:inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-colors ${
              pathname === "/masuk"
                ? "vc-control-outline bg-vc-white/80 text-vc-ink hover:bg-vc-white"
                : "border border-vc-blue-dark bg-vc-blue text-vc-white hover:bg-vc-blue-hover"
            }`}
          >
            Daftar
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <ul className="hidden min-[900px]:flex items-center gap-0.5 lg:gap-1">
        {MEMBER_NAV_ITEMS.map((item) => {
          const active = isMemberItemActive(item.id);
          const badgeCount =
            item.id === "favorit"
              ? favoritesCount
              : item.id === "pantauan"
                ? reachedAlertsCount
                : 0;

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 lg:px-3.5 text-[13px] lg:text-[14px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                    : "border border-transparent text-vc-ink hover:bg-vc-white/60"
                }`}
              >
                {item.id === "pantauan" && (
                  <Bell size={14} strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{item.label}</span>
                {badgeCount > 0 && (
                  <span
                    aria-label={
                      item.id === "pantauan"
                        ? `${badgeCount} target tercapai`
                        : `${badgeCount} favorit`
                    }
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
      </ul>

      <span
        aria-hidden="true"
        className="hidden min-[900px]:inline-block h-5 w-px bg-vc-hairline mx-1"
      />

      <AccountCapsuleMenu />
    </>
  );
}

function MobileDrawerLinks({ onNavigate }: { onNavigate: () => void }) {
  const router = useRouter();
  const {
    pathname,
    user,
    isLoggedIn,
    favoritesCount,
    reachedAlertsCount,
    isGuestItemActive,
    isMemberItemActive,
  } = useNavbarState();
  const signOut = useAuthStore((s) => s.signOut);
  const { config, isPlus } = usePlan();

  if (!isLoggedIn) {
    return (
      <div className="space-y-5">
        <ul className="space-y-1.5">
          {GUEST_NAV_ITEMS.map((item) => {
            const active = isGuestItemActive(item.id);
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center rounded-full px-4 py-2 text-[15px] font-medium transition-colors ${
                    active
                      ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                      : "border border-transparent text-vc-ink hover:border-vc-control-border hover:bg-vc-white/70"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-vc-hairline pt-4 space-y-2.5">
          <Link
            href="/daftar"
            onClick={onNavigate}
            className="vc-btn-primary w-full px-5 text-[14px]"
          >
            Daftar gratis
          </Link>
          <Link
            href="/masuk"
            onClick={onNavigate}
            className="vc-btn-secondary w-full px-5 text-[14px]"
          >
            Masuk
          </Link>
        </div>
      </div>
    );
  }

  const handleSignOut = async () => {
    onNavigate();
    await signOut();
    router.push("/");
  };

  return (
    <div className="space-y-5">
      {user && (
        <div className="border-b border-vc-hairline pb-4">
          <p className="text-[14px] font-bold text-vc-ink">{user.nama}</p>
          <p className="text-[12px] font-normal text-vc-gray-dark">
            {user.email} · Paket {isPlus ? "Plus" : config.label}
          </p>
        </div>
      )}

      <ul className="space-y-1.5">
        {MEMBER_NAV_ITEMS.map((item) => {
          const active = isMemberItemActive(item.id);
          const badgeCount =
            item.id === "favorit"
              ? favoritesCount
              : item.id === "pantauan"
                ? reachedAlertsCount
                : 0;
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
      </ul>

      <ul className="border-t border-vc-hairline pt-3 space-y-1.5">
        <li>
          <Link
            href="/akun"
            onClick={onNavigate}
            aria-current={pathname === "/akun" ? "page" : undefined}
            className={`flex min-h-[44px] items-center rounded-full px-4 py-2 text-[15px] font-medium ${
              pathname === "/akun"
                ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                : "text-vc-ink hover:bg-vc-blue-soft/30"
            }`}
          >
            Akun
          </Link>
        </li>
        <li>
          <Link
            href="/paket"
            onClick={onNavigate}
            aria-current={pathname === "/paket" ? "page" : undefined}
            className={`flex min-h-[44px] items-center justify-between rounded-full px-4 py-2 text-[15px] font-medium ${
              pathname === "/paket"
                ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                : "text-vc-ink hover:bg-vc-blue-soft/30"
            }`}
          >
            <span>Paket</span>
            <span className="text-[12px] opacity-80">
              {isPlus ? "Plus" : config.label}
            </span>
          </Link>
        </li>
        <li>
          <Link
            href="/metodologi"
            onClick={onNavigate}
            aria-current={pathname === "/metodologi" ? "page" : undefined}
            className={`flex min-h-[44px] items-center rounded-full px-4 py-2 text-[15px] font-medium ${
              pathname === "/metodologi"
                ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                : "text-vc-ink hover:bg-vc-blue-soft/30"
            }`}
          >
            Metodologi
          </Link>
        </li>
        <li>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex min-h-[44px] w-full items-center gap-2 rounded-full px-4 py-2 text-left text-[15px] font-medium text-vc-ink hover:bg-vc-blue-soft/30 cursor-pointer"
          >
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </li>
      </ul>
    </div>
  );
}

function BrandLogoLink({ onClick }: { onClick?: () => void }) {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const href = initialized && user ? "/dashboard" : "/";
  const label =
    initialized && user ? "Dashboard VeriCart" : "Beranda VeriCart";

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={label}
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
        <BrandLogoLink />

        <nav
          aria-label="Utama"
          className="flex items-center gap-1.5 lg:gap-2 min-w-0"
        >
          <Suspense
            fallback={
              <div className="flex items-center gap-2">
                <span className="h-9 w-16 rounded-full bg-vc-white/50" />
              </div>
            }
          >
            <DesktopNavContent />
          </Suspense>

          <button
            type="button"
            onClick={openMenu}
            aria-label="Buka menu navigasi"
            aria-controls="mobile-nav-drawer"
            className="vc-control-outline inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-vc-white/75 text-vc-ink hover:bg-vc-white cursor-pointer min-[900px]:hidden"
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
        {...({ closedby: "any" } as Record<string, string>)}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeMenu();
          }
        }}
        className="vc-mobile-drawer pointer-events-auto"
      >
        <div className="ml-auto flex h-full w-[min(320px,84dvw)] flex-col justify-between border-l border-vc-panel-border bg-vc-white p-6 overflow-y-auto">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-vc-hairline pb-4">
              <BrandLogoLink onClick={closeMenu} />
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
          </div>

          <p className="pt-6 text-[13px] font-normal text-vc-gray-dark">
            Bandingkan total bayar dan cek keaslian ulasan toko sebelum checkout.
          </p>
        </div>
      </dialog>
    </header>
  );
}
