"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Minus } from "lucide-react";
import { formatRupiah } from "@/lib/engine";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";
import { usePlan } from "@/lib/store/usePlanStore";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ProductImage } from "@/components/ui/ProductImage";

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

function getMovementDelta(
  currentTotal: number,
  previousBestTotal: number | undefined,
  delta3Days: number
): number {
  if (
    typeof previousBestTotal === "number" &&
    previousBestTotal !== currentTotal
  ) {
    return currentTotal - previousBestTotal;
  }
  return delta3Days;
}

function DashboardContent({ catalog }: DashboardClientProps) {
  const user = useAuthStore((s) => s.user);
  const favorites = useVeriCartStore((s) => s.favorites);
  const alerts = useVeriCartStore((s) => s.alerts);

  const { usedChecksToday, limits } = usePlan();

  const catalogMap = useMemo(() => {
    const map: Record<string, DashboardCatalogItem> = {};
    for (const item of catalog) {
      map[item.slug] = item;
    }
    return map;
  }, [catalog]);

  // Reached targets first, then closest gap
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

  const dailyLimit = limits.dailyProductCheckLimit;
  const quotaPct =
    dailyLimit === null
      ? 100
      : Math.min(
          100,
          Math.round((usedChecksToday / Math.max(1, dailyLimit)) * 100)
        );

  const displayName = user?.nama.trim() || "Pengguna";

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-8">
      {/* One-line greeting, no subtitle */}
      <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
        Halo, {displayName}
      </h1>

      {/* Asymmetric two-column layout */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left wide panel: Pantauan */}
        <section
          aria-labelledby="dashboard-watches-heading"
          className="vc-panel-dense lg:col-span-8 min-w-0 p-6 md:p-8 space-y-4"
        >
          <div className="flex items-center justify-between gap-3 border-b border-vc-hairline pb-3.5">
            <h2
              id="dashboard-watches-heading"
              className="text-[18px] font-bold text-vc-ink"
            >
              Pantauan
            </h2>
            <Link
              href="/pantauan"
              className="text-[13px] font-medium text-vc-blue hover:underline shrink-0"
            >
              Kelola
            </Link>
          </div>

          {sortedWatches.length === 0 ? (
            <div className="py-3 flex flex-wrap items-center justify-between gap-4">
              <p className="text-[14px] font-normal text-vc-gray-dark">
                Belum ada pantauan
              </p>
              <Link href="/cari" className="vc-btn-primary px-5 text-[14px]">
                Cari produk
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-vc-hairline">
              {sortedWatches.map((alert) => {
                const live = catalogMap[alert.productSlug];
                const currentTotal = live?.bestTotal ?? alert.savedBestTotal;
                const delta = getMovementDelta(
                  currentTotal,
                  alert.previousBestTotal,
                  live?.delta3Days ?? 0
                );
                const reached = currentTotal <= alert.targetPrice;
                const progressPct = Math.max(
                  8,
                  Math.min(
                    96,
                    Math.round(
                      (alert.targetPrice / Math.max(1, currentTotal)) * 100
                    )
                  )
                );

                return (
                  <li
                    key={alert.id}
                    className="py-4 first:pt-1 last:pb-1 flex items-center gap-3.5 sm:gap-4 min-w-0"
                  >
                    <Link
                      href={`/produk/${alert.productSlug}`}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <ProductImage
                        slug={alert.productSlug}
                        alt={alert.productName}
                        size="sm"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Link
                        href={`/produk/${alert.productSlug}`}
                        title={alert.productName}
                        className="block truncate text-[15px] font-bold text-vc-ink hover:text-vc-blue"
                      >
                        {alert.productName}
                      </Link>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          aria-label={
                            delta < 0
                              ? `Turun ${formatRupiah(Math.abs(delta))}`
                              : delta > 0
                                ? `Naik ${formatRupiah(delta)}`
                                : "Stabil"
                          }
                          className="font-num inline-flex items-center gap-0.5 text-[12px] font-medium text-vc-ink"
                        >
                          {delta < 0 ? (
                            <ChevronDown
                              size={14}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          ) : delta > 0 ? (
                            <ChevronUp
                              size={14}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          ) : (
                            <Minus
                              size={13}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          )}
                          <span>{formatRupiah(Math.abs(delta))}</span>
                        </span>

                        {reached ? (
                          <span className="inline-flex items-center rounded-full border border-vc-blue-dark bg-vc-blue px-2.5 py-0.5 text-[11px] font-medium text-vc-white">
                            Tercapai
                          </span>
                        ) : (
                          <div
                            role="progressbar"
                            aria-label={`Progres target ${alert.productName}`}
                            aria-valuenow={progressPct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="vc-control-outline h-1.5 w-24 sm:w-28 overflow-hidden rounded-full bg-vc-white"
                          >
                            <div
                              className="h-full rounded-full bg-vc-blue"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`font-num text-[20px] font-bold leading-none ${
                          reached ? "text-vc-blue" : "text-vc-ink"
                        }`}
                      >
                        {formatRupiah(currentTotal)}
                      </p>
                      <p className="font-num mt-1 text-[12px] font-normal text-vc-gray-dark whitespace-nowrap">
                        target {formatRupiah(alert.targetPrice)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right column: Kuota hari ini + Favorit thumbnail grid */}
        <aside className="lg:col-span-4 min-w-0 space-y-6">
          {/* Kuota hari ini (no duplicated plan label) */}
          <section
            aria-labelledby="dashboard-quota-heading"
            className="vc-panel-dense p-6 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="dashboard-quota-heading"
                className="text-[15px] font-bold text-vc-ink"
              >
                Kuota hari ini
              </h2>
              <Link
                href="/paket"
                className="text-[13px] font-medium text-vc-blue hover:underline shrink-0"
              >
                Paket
              </Link>
            </div>

            <p className="font-num text-[28px] font-bold leading-none text-vc-ink">
              {dailyLimit === null ? "∞" : `${usedChecksToday}/${dailyLimit}`}
            </p>

            <div
              role="progressbar"
              aria-label="Kuota cek hari ini"
              aria-valuenow={quotaPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="vc-control-outline h-2 w-full overflow-hidden rounded-full bg-vc-white"
            >
              <div
                className="h-full rounded-full bg-vc-blue transition-[width] duration-200"
                style={{
                  width: `${Math.max(quotaPct, usedChecksToday > 0 ? 6 : 0)}%`,
                }}
              />
            </div>
          </section>

          {/* Favorit: 3-column thumbnail grid with price underneath */}
          <section
            aria-labelledby="dashboard-favorites-heading"
            className="vc-panel-dense p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-vc-hairline pb-3">
              <h2
                id="dashboard-favorites-heading"
                className="text-[15px] font-bold text-vc-ink"
              >
                Favorit
              </h2>
              <Link
                href="/favorit"
                className="text-[13px] font-medium text-vc-blue hover:underline shrink-0"
              >
                Semua
              </Link>
            </div>

            {favoriteItems.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Belum ada favorit
                </p>
                <Link
                  href="/cari"
                  className="vc-btn-secondary min-h-[38px] px-4 text-[13px]"
                >
                  Cari produk
                </Link>
              </div>
            ) : (
              <ul className="grid grid-cols-3 gap-3">
                {favoriteItems.slice(0, 6).map((item) => (
                  <li key={item.slug} className="min-w-0">
                    <Link
                      href={`/produk/${item.slug}`}
                      title={item.name}
                      aria-label={`${item.name} — ${formatRupiah(item.bestTotal)}`}
                      className="group block space-y-1.5 text-center"
                    >
                      <ProductImage
                        slug={item.slug}
                        alt={item.name}
                        size="fluid"
                        className="group-hover:border-vc-blue transition-colors"
                      />
                      <span className="font-num block truncate text-[12px] font-bold text-vc-ink group-hover:text-vc-blue">
                        {formatRupiah(item.bestTotal)}
                      </span>
                    </Link>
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
