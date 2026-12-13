"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  formatFullDateId,
  formatRupiah,
  MARKETPLACE_LABELS,
} from "@/lib/engine";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";
import { usePlan } from "@/lib/store/usePlanStore";
import { RequireAuth } from "@/components/auth/RequireAuth";

export interface DashboardCatalogItem {
  slug: string;
  name: string;
  categoryLabel: string;
  bestTotal: number;
  bestStoreName: string;
  bestMarketplace: "shopee" | "tokopedia" | "global";
  delta3Days: number; // current - 3 days ago (negative = price dropped)
}

interface DashboardClientProps {
  catalog: DashboardCatalogItem[];
}

function formatMovementLine(
  currentTotal: number,
  previousBestTotal: number | undefined,
  delta3Days: number
): string {
  if (
    typeof previousBestTotal === "number" &&
    previousBestTotal !== currentTotal
  ) {
    const diff = currentTotal - previousBestTotal;
    if (diff < 0) {
      return `turun ${formatRupiah(Math.abs(diff))} sejak pemeriksaan terakhir`;
    }
    return `naik ${formatRupiah(diff)} sejak pemeriksaan terakhir`;
  }

  if (delta3Days < 0) {
    return `turun ${formatRupiah(Math.abs(delta3Days))} sejak 3 hari lalu`;
  }
  if (delta3Days > 0) {
    return `naik ${formatRupiah(delta3Days)} sejak 3 hari lalu`;
  }
  return "stabil sejak 3 hari lalu";
}

function formatCompactChange(delta3Days: number): string {
  if (delta3Days < 0) return `turun ${formatRupiah(Math.abs(delta3Days))}`;
  if (delta3Days > 0) return `naik ${formatRupiah(delta3Days)}`;
  return "stabil";
}

function DashboardContent({ catalog }: DashboardClientProps) {
  const user = useAuthStore((s) => s.user);
  const favorites = useVeriCartStore((s) => s.favorites);
  const alerts = useVeriCartStore((s) => s.alerts);

  const {
    isPlus,
    trialEndsAt,
    usedChecksToday,
    limits,
    config,
  } = usePlan();

  const catalogMap = useMemo(() => {
    const map: Record<string, DashboardCatalogItem> = {};
    for (const item of catalog) {
      map[item.slug] = item;
    }
    return map;
  }, [catalog]);

  // Sort watches: reached targets first, then by closest gap
  const sortedWatches = useMemo(() => {
    return [...alerts].sort((a, b) => {
      const aCur = catalogMap[a.productSlug]?.bestTotal ?? a.savedBestTotal;
      const bCur = catalogMap[b.productSlug]?.bestTotal ?? b.savedBestTotal;
      const aReached = aCur <= a.targetPrice ? 0 : 1;
      const bReached = bCur <= b.targetPrice ? 0 : 1;
      if (aReached !== bReached) return aReached - bReached;
      return aCur - a.targetPrice - (bCur - b.targetPrice);
    });
  }, [alerts, catalogMap]);

  const favoriteItems = useMemo(
    () =>
      favorites
        .map((slug) => catalogMap[slug])
        .filter((item): item is DashboardCatalogItem => Boolean(item)),
    [favorites, catalogMap]
  );

  const formattedTrialEnd = trialEndsAt
    ? formatFullDateId(trialEndsAt.slice(0, 10))
    : null;

  const dailyLimit = limits.dailyProductCheckLimit;
  const quotaPct =
    dailyLimit === null
      ? 100
      : Math.min(100, Math.round((usedChecksToday / Math.max(1, dailyLimit)) * 100));

  const firstName = user?.nama.trim() || "Pengguna";

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-10">
      {/* Greeting directly on fixed wallpaper */}
      <header className="space-y-2 max-w-2xl">
        <h1 className="text-[32px] sm:text-[42px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
          Halo, {firstName}
        </h1>
        <p className="text-[15px] font-normal leading-[1.6] text-white/85">
          Pantauan target harga, kuota cek hari ini, dan produk favorit yang
          kamu simpan.
        </p>
      </header>

      {/* Asymmetric two-column layout (NOT equal KPI cards) */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left wide column (8 cols): Pantauan harga ledger */}
        <section
          aria-labelledby="dashboard-watches-heading"
          className="vc-panel-dense lg:col-span-8 min-w-0 p-6 md:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-vc-hairline pb-4">
            <div className="space-y-0.5">
              <h2
                id="dashboard-watches-heading"
                className="text-[20px] font-bold text-vc-ink"
              >
                Pantauan harga
              </h2>
              <p className="font-num text-[13px] font-normal text-vc-gray-dark">
                {sortedWatches.length} dari {limits.maxWatches} slot aktif
              </p>
            </div>
            <Link
              href="/pantauan"
              className="inline-flex items-center gap-1 text-[14px] font-medium text-vc-blue hover:underline shrink-0"
            >
              <span>Kelola pantauan</span>
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>

          {sortedWatches.length === 0 ? (
            <div className="py-4 space-y-4">
              <p className="text-[15px] font-normal text-vc-gray-dark">
                Belum ada produk yang dipantau. Pasang target total bayar agar
                perubahan harga langsung muncul di sini.
              </p>
              <Link href="/cari" className="vc-btn-primary px-5 text-[14px]">
                Cari produk untuk dipantau
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-vc-hairline">
              {sortedWatches.map((alert) => {
                const live = catalogMap[alert.productSlug];
                const currentTotal = live?.bestTotal ?? alert.savedBestTotal;
                const delta3Days = live?.delta3Days ?? 0;
                const reached = currentTotal <= alert.targetPrice;
                const gap = currentTotal - alert.targetPrice;
                const movement = formatMovementLine(
                  currentTotal,
                  alert.previousBestTotal,
                  delta3Days
                );

                return (
                  <li
                    key={alert.id}
                    className="py-5 first:pt-1 last:pb-1 space-y-3"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[12px]">
                          <span className="font-medium text-vc-ink">
                            {reached ? "Tercapai" : "Belum tercapai"}
                          </span>
                          <span aria-hidden="true" className="text-vc-gray">
                            ·
                          </span>
                          <span className="font-normal text-vc-gray-dark">
                            {live
                              ? `${live.bestStoreName} (${MARKETPLACE_LABELS[live.bestMarketplace]})`
                              : alert.categoryLabel}
                          </span>
                        </div>
                        <h3 className="text-[16px] font-bold leading-snug text-vc-ink">
                          <Link
                            href={`/produk/${alert.productSlug}`}
                            className="hover:text-vc-blue"
                          >
                            {alert.productName}
                          </Link>
                        </h3>
                        <p className="font-num text-[13px] font-normal text-vc-gray-dark">
                          {movement}
                        </p>
                      </div>

                      <div className="shrink-0 sm:text-right">
                        <p
                          className={`font-num text-[22px] font-bold leading-none ${
                            reached ? "text-vc-blue" : "text-vc-ink"
                          }`}
                        >
                          {formatRupiah(currentTotal)}
                        </p>
                        <p className="font-num mt-1.5 text-[13px] font-normal text-vc-gray-dark">
                          Target {formatRupiah(alert.targetPrice)}
                        </p>
                        <p className="font-num mt-0.5 text-[12px] font-normal text-vc-gray-dark">
                          {gap <= 0
                            ? `${formatRupiah(Math.abs(gap))} di bawah target`
                            : `+${formatRupiah(gap)} di atas target`}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right slim column (4 cols): Kuota cek hari ini + Favorit */}
        <aside className="lg:col-span-4 min-w-0 space-y-6">
          {/* Kuota cek hari ini */}
          <section
            aria-labelledby="dashboard-quota-heading"
            className="vc-panel-dense p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2
                id="dashboard-quota-heading"
                className="text-[16px] font-bold text-vc-ink"
              >
                Kuota cek hari ini
              </h2>
              {dailyLimit === null ? (
                <p className="font-num text-[24px] font-bold leading-tight text-vc-blue">
                  Tanpa batas
                </p>
              ) : (
                <p className="font-num text-[24px] font-bold leading-tight text-vc-ink">
                  {usedChecksToday} dari {dailyLimit}
                </p>
              )}
              <p className="text-[13px] font-normal text-vc-gray-dark">
                {dailyLimit === null
                  ? `${usedChecksToday} produk dibuka hari ini.`
                  : "Produk berbeda yang dibuka hari ini."}
              </p>
            </div>

            {/* Thin pill progress bar */}
            <div
              role="progressbar"
              aria-label="Penggunaan kuota cek produk hari ini"
              aria-valuenow={quotaPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="vc-control-outline h-2.5 w-full overflow-hidden rounded-full bg-vc-white"
            >
              <div
                className="h-full rounded-full bg-vc-blue transition-[width] duration-200"
                style={{ width: `${Math.max(quotaPct, usedChecksToday > 0 ? 6 : 0)}%` }}
              />
            </div>

            <div className="border-t border-vc-hairline pt-4 flex items-center justify-between gap-2 text-[13px]">
              <span className="font-medium text-vc-ink">
                {isPlus
                  ? `Plus aktif${formattedTrialEnd ? ` sampai ${formattedTrialEnd}` : ""}`
                  : `Paket ${config.label}`}
              </span>
              <Link
                href="/paket"
                className="font-medium text-vc-blue hover:underline shrink-0"
              >
                {isPlus ? "Kelola paket" : "Lihat paket"}
              </Link>
            </div>
          </section>

          {/* Favorit */}
          <section
            aria-labelledby="dashboard-favorites-heading"
            className="vc-panel-dense p-6 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-2 border-b border-vc-hairline pb-3">
              <h2
                id="dashboard-favorites-heading"
                className="text-[16px] font-bold text-vc-ink"
              >
                Favorit
              </h2>
              <Link
                href="/favorit"
                className="text-[13px] font-medium text-vc-blue hover:underline shrink-0"
              >
                Semua ({favoriteItems.length})
              </Link>
            </div>

            {favoriteItems.length === 0 ? (
              <div className="space-y-3">
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Belum ada produk favorit tersimpan.
                </p>
                <Link href="/cari" className="vc-btn-secondary px-4 text-[13px]">
                  Jelajahi katalog
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-vc-hairline">
                {favoriteItems.slice(0, 5).map((item) => (
                  <li
                    key={item.slug}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/produk/${item.slug}`}
                        className="block text-[14px] font-medium leading-snug text-vc-ink hover:text-vc-blue"
                      >
                        {item.name}
                      </Link>
                      <p className="font-num text-[12px] font-normal text-vc-gray-dark">
                        {formatCompactChange(item.delta3Days)}
                      </p>
                    </div>
                    <span className="font-num shrink-0 text-[14px] font-bold text-vc-ink">
                      {formatRupiah(item.bestTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export function DashboardClient({ catalog }: DashboardClientProps) {
  return (
    <RequireAuth>
      <DashboardContent catalog={catalog} />
    </RequireAuth>
  );
}
