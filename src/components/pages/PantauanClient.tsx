"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BellRing, Plus, RefreshCw } from "lucide-react";
import {
  formatRupiah,
  type SearchProductResult,
} from "@/lib/engine";
import type { SearchResponse } from "@/lib/providers";
import { canAddPriceWatch } from "@/lib/plans";
import { usePlan } from "@/lib/store/usePlanStore";
import { useVeriCartStore } from "@/lib/store/useVeriCartStore";
import { TrustScoreBadge } from "@/components/ui/TrustScoreBadge";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import { LockedFeature } from "@/components/ui/LockedFeature";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ProductImage } from "@/components/ui/ProductImage";
import {
  CatalogCombobox,
  type CatalogComboboxItem,
} from "@/components/ui/CatalogCombobox";

interface PantauanClientProps {
  initialCatalog: SearchProductResult[];
  defaultTab?: "pantauan" | "favorit";
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function PantauanContent({
  initialCatalog,
  defaultTab = "pantauan",
}: PantauanClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { plan, config, isPlus, limits } = usePlan();

  const tabQuery = searchParams.get("tab");
  const activeTab: "pantauan" | "favorit" =
    tabQuery === "favorit"
      ? "favorit"
      : tabQuery === "pantauan"
        ? "pantauan"
        : defaultTab;

  const [catalogMap, setCatalogMap] = useState<
    Record<string, SearchProductResult>
  >(() =>
    Object.fromEntries(initialCatalog.map((item) => [item.product.slug, item]))
  );
  const [checking, setChecking] = useState(false);
  const [lastCheckedLabel, setLastCheckedLabel] = useState<string>(() =>
    formatNowTime()
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [quickSlug, setQuickSlug] = useState<string>(
    initialCatalog[0]?.product.slug ?? ""
  );
  const [capLockVisible, setCapLockVisible] = useState(false);

  const hydrated = useVeriCartStore((s) => s.hydrated);
  const favorites = useVeriCartStore((s) => s.favorites);
  const alerts = useVeriCartStore((s) => s.alerts);
  const addOrUpdateAlert = useVeriCartStore((s) => s.addOrUpdateAlert);
  const removeAlert = useVeriCartStore((s) => s.removeAlert);
  const updateTargetPrice = useVeriCartStore((s) => s.updateTargetPrice);
  const syncAlertTotals = useVeriCartStore((s) => s.syncAlertTotals);

  const runLivePriceCheck = useCallback(async () => {
    if (alerts.length === 0) return;
    setChecking(true);
    setStatusMessage(null);

    try {
      const [res] = await Promise.all([
        fetch("/api/search?sort=total_asc"),
        new Promise((resolve) => setTimeout(resolve, 450)),
      ]);
      if (!res.ok) {
        setStatusMessage("Gagal mengecek harga.");
        return;
      }
      const data = (await res.json()) as SearchResponse;
      const nextMap: Record<string, SearchProductResult> = {};
      const totalsBySlug: Record<string, number> = {};
      for (const item of data.results) {
        nextMap[item.product.slug] = item;
        totalsBySlug[item.product.slug] = item.bestOffer.cost.totalPrice;
      }
      setCatalogMap(nextMap);
      syncAlertTotals(totalsBySlug);

      const nowStr = formatNowTime();
      setLastCheckedLabel(nowStr);

      const reachedNow = alerts.filter((a) => {
        const cur = totalsBySlug[a.productSlug] ?? a.savedBestTotal;
        return cur <= a.targetPrice;
      }).length;

      setStatusMessage(`${alerts.length} dicek, ${reachedNow} tercapai`);
    } catch {
      setStatusMessage("Gagal mengecek harga.");
    } finally {
      setChecking(false);
    }
  }, [alerts, syncAlertTotals]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/search?sort=total_asc");
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as SearchResponse;
        if (cancelled) return;
        const nextMap: Record<string, SearchProductResult> = {};
        const totalsBySlug: Record<string, number> = {};
        for (const item of data.results) {
          nextMap[item.product.slug] = item;
          totalsBySlug[item.product.slug] = item.bestOffer.cost.totalPrice;
        }
        setCatalogMap(nextMap);
        syncAlertTotals(totalsBySlug);
        setLastCheckedLabel(formatNowTime());
      } catch {
        // Keep initial prices
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, syncAlertTotals]);

  const switchTab = (tab: "pantauan" | "favorit") => {
    router.replace(tab === "favorit" ? "/favorit" : "/pantauan", {
      scroll: false,
    });
  };

  const sortedAlerts = useMemo(() => {
    if (!hydrated) return [];
    return [...alerts].sort((a, b) => {
      const aTotal =
        catalogMap[a.productSlug]?.bestOffer.cost.totalPrice ??
        a.savedBestTotal;
      const bTotal =
        catalogMap[b.productSlug]?.bestOffer.cost.totalPrice ??
        b.savedBestTotal;
      const aMet = aTotal <= a.targetPrice ? 0 : 1;
      const bMet = bTotal <= b.targetPrice ? 0 : 1;
      if (aMet !== bMet) return aMet - bMet;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [hydrated, alerts, catalogMap]);

  const triggeredAlerts = useMemo(
    () =>
      sortedAlerts.filter((alert) => {
        const current = catalogMap[alert.productSlug];
        const total =
          current?.bestOffer.cost.totalPrice ?? alert.savedBestTotal;
        return total <= alert.targetPrice;
      }),
    [sortedAlerts, catalogMap]
  );

  const favoriteItems = hydrated
    ? favorites
        .map((slug) => catalogMap[slug])
        .filter((item): item is SearchProductResult => Boolean(item))
    : [];

  const unwatchedCatalog = useMemo(() => {
    const watchedSet = new Set(alerts.map((a) => a.productSlug));
    return initialCatalog.filter((item) => !watchedSet.has(item.product.slug));
  }, [alerts, initialCatalog]);

  const unwatchedComboboxItems = useMemo<CatalogComboboxItem[]>(
    () =>
      unwatchedCatalog.map((item) => ({
        id: item.product.slug,
        label: item.product.name,
        group: item.product.categoryLabel,
        priceLabel: formatRupiah(item.bestOffer.cost.totalPrice),
        imageSlug: item.product.slug,
      })),
    [unwatchedCatalog]
  );

  const effectiveQuickSlug = useMemo(() => {
    if (unwatchedCatalog.some((c) => c.product.slug === quickSlug)) {
      return quickSlug;
    }
    return unwatchedCatalog[0]?.product.slug ?? "";
  }, [unwatchedCatalog, quickSlug]);

  const tryAddWatch = (
    item: SearchProductResult,
    customTarget?: number
  ) => {
    const isExisting = alerts.some((a) => a.productSlug === item.product.slug);
    const allowed = canAddPriceWatch(plan, alerts.length, isExisting);
    if (!allowed) {
      setCapLockVisible(true);
      return;
    }

    setCapLockVisible(false);
    const target =
      customTarget ??
      Math.max(
        10000,
        Math.round((item.bestOffer.cost.totalPrice * 0.95) / 5000) * 5000
      );
    addOrUpdateAlert({
      productSlug: item.product.slug,
      productName: item.product.name,
      categoryLabel: item.product.categoryLabel,
      targetPrice: target,
      savedBestTotal: item.bestOffer.cost.totalPrice,
      channel: "in_app",
    });
    setLastCheckedLabel(formatNowTime());
    setStatusMessage(`Ditambahkan · target ${formatRupiah(target)}`);
  };

  const handleAddSampleAlert = () => {
    const sample = catalogMap["bantalan-sony-wh1000xm4"];
    if (!sample) return;
    tryAddWatch(sample, 130000);
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item = catalogMap[effectiveQuickSlug];
    if (!item) return;
    tryAddWatch(item);
  };

  const hasWatches = hydrated && alerts.length > 0;
  const atWatchCap = hydrated && alerts.length >= limits.maxWatches;

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-8">
      {/* Compact Header — no intro paragraph */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
          {activeTab === "favorit" ? "Favorit" : "Pantauan"}
        </h1>

        {activeTab === "pantauan" && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void runLivePriceCheck()}
              disabled={checking || !hasWatches}
              aria-label="Periksa harga sekarang"
              className="vc-btn-secondary px-4 text-[13px]"
            >
              <RefreshCw
                size={14}
                strokeWidth={1.75}
                aria-hidden="true"
                className={checking ? "animate-spin" : ""}
              />
              <span>{checking ? "Mengecek..." : "Cek"}</span>
            </button>
            {hasWatches && (
              <span className="font-num text-[13px] font-normal text-white/80">
                {lastCheckedLabel}
              </span>
            )}
          </div>
        )}
      </header>

      <div className="space-y-6">
        {/* Live status / reached strip */}
        <div aria-live="polite" className="space-y-3">
          {statusMessage && (
            <div
              role="status"
              className="vc-panel px-5 py-3 text-[13px] font-medium text-vc-ink"
            >
              {statusMessage}
            </div>
          )}

          {activeTab === "pantauan" &&
            hydrated &&
            triggeredAlerts.length > 0 && (
              <div
                role="status"
                className="vc-panel-dense px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 text-[14px] font-bold text-vc-ink">
                  <BellRing
                    size={16}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0 text-vc-blue"
                  />
                  <span>{triggeredAlerts.length} tercapai</span>
                </div>
                <Link
                  href={`/produk/${triggeredAlerts[0].productSlug}`}
                  className="vc-btn-primary min-h-[38px] px-4 text-[13px] shrink-0"
                >
                  Lihat
                </Link>
              </div>
            )}
        </div>

        {/* Capsule Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Bagian pantauan dan favorit"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              switchTab(activeTab === "pantauan" ? "favorit" : "pantauan");
            }
          }}
          className="vc-control-outline inline-flex rounded-full bg-vc-white/80 p-1 backdrop-blur-md"
        >
          <button
            type="button"
            role="tab"
            id="tab-pantauan"
            aria-selected={activeTab === "pantauan"}
            tabIndex={activeTab === "pantauan" ? 0 : -1}
            onClick={() => switchTab("pantauan")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors cursor-pointer ${
              activeTab === "pantauan"
                ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                : "border border-transparent text-vc-ink hover:bg-vc-white"
            }`}
          >
            <span>Pantauan</span>
            <span
              className={`font-num rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeTab === "pantauan"
                  ? "bg-vc-white text-vc-ink"
                  : "bg-vc-ink/10 text-vc-ink"
              }`}
            >
              {hydrated ? alerts.length : 0}/{limits.maxWatches}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-favorit"
            aria-selected={activeTab === "favorit"}
            tabIndex={activeTab === "favorit" ? 0 : -1}
            onClick={() => switchTab("favorit")}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors cursor-pointer ${
              activeTab === "favorit"
                ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                : "border border-transparent text-vc-ink hover:bg-vc-white"
            }`}
          >
            <span>Favorit</span>
            <span
              className={`font-num rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeTab === "favorit"
                  ? "bg-vc-white text-vc-ink"
                  : "bg-vc-ink/10 text-vc-ink"
              }`}
            >
              {hydrated ? favorites.length : 0}
            </span>
          </button>
        </div>

        {/* TAB 1: PANTAUAN */}
        {activeTab === "pantauan" && (
          <div
            role="tabpanel"
            aria-labelledby="tab-pantauan"
            className="grid gap-6 lg:grid-cols-12 lg:items-start"
          >
            <div className="lg:col-span-8 min-w-0 space-y-6">
              {!hydrated ? (
                <div className="vc-panel-dense p-6 space-y-4">
                  <div className="vc-skeleton h-6 w-48" />
                  <div className="vc-skeleton h-20 w-full" />
                </div>
              ) : sortedAlerts.length === 0 ? (
                <div className="vc-panel p-6 md:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[15px] font-medium text-vc-ink">
                    Belum ada pantauan
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <Link
                      href="/cari"
                      className="vc-btn-primary px-5 text-[14px]"
                    >
                      Cari produk
                    </Link>
                    <button
                      type="button"
                      onClick={handleAddSampleAlert}
                      className="vc-btn-secondary px-4 text-[14px]"
                    >
                      Pantau XM4
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="vc-panel-dense overflow-hidden">
                    <ul className="divide-y divide-vc-hairline">
                      {sortedAlerts.map((alert) => {
                        const live = catalogMap[alert.productSlug];
                        const currentTotal =
                          live?.bestOffer.cost.totalPrice ??
                          alert.savedBestTotal;
                        const targetMet = currentTotal <= alert.targetPrice;
                        const isEditing = editingSlug === alert.productSlug;

                        return (
                          <li key={alert.id} className="p-5 sm:p-6 space-y-4">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between min-w-0">
                              <div className="flex items-center gap-3.5 min-w-0 flex-1">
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

                                <div className="min-w-0 flex-1 space-y-1">
                                  <h2 className="min-w-0 text-[16px] font-bold text-vc-ink">
                                    <Link
                                      href={`/produk/${alert.productSlug}`}
                                      title={alert.productName}
                                      className="block truncate hover:text-vc-blue"
                                    >
                                      {alert.productName}
                                    </Link>
                                  </h2>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                        targetMet
                                          ? "border border-vc-blue-dark bg-vc-blue text-vc-white"
                                          : "vc-control-outline bg-vc-white/75 text-vc-ink"
                                      }`}
                                    >
                                      {targetMet ? "Tercapai" : "Aktif"}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                                <div className="sm:text-right">
                                  <p
                                    className={`font-num text-[20px] font-bold leading-none ${
                                      targetMet
                                        ? "text-vc-blue"
                                        : "text-vc-ink"
                                    }`}
                                  >
                                    {formatRupiah(currentTotal)}
                                  </p>
                                  <p className="font-num mt-1 text-[12px] font-normal text-vc-gray-dark whitespace-nowrap">
                                    target {formatRupiah(alert.targetPrice)}
                                  </p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSlug(alert.productSlug);
                                      setEditValue(String(alert.targetPrice));
                                    }}
                                    className="vc-btn-secondary min-h-[38px] px-3.5 text-[13px]"
                                  >
                                    Ubah
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      removeAlert(alert.productSlug);
                                      setCapLockVisible(false);
                                      setStatusMessage("Pantauan dihapus.");
                                    }}
                                    className="vc-btn-secondary min-h-[38px] px-3.5 text-[13px]"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </div>
                            </div>

                            {isEditing && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const num = Number(editValue);
                                  if (!Number.isNaN(num) && num >= 10000) {
                                    updateTargetPrice(
                                      alert.productSlug,
                                      Math.round(num)
                                    );
                                    setEditingSlug(null);
                                    setStatusMessage(
                                      `Target ${formatRupiah(Math.round(num))}`
                                    );
                                  }
                                }}
                                className="flex flex-wrap items-center gap-2.5 border-t border-vc-hairline pt-4"
                              >
                                <label
                                  htmlFor={`edit-${alert.productSlug}`}
                                  className="visually-hidden"
                                >
                                  Target baru
                                </label>
                                <input
                                  id={`edit-${alert.productSlug}`}
                                  type="number"
                                  min={10000}
                                  step={5000}
                                  required
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="vc-input font-num min-h-[40px] w-44 px-4 text-[14px] font-medium"
                                />
                                <button
                                  type="submit"
                                  className="vc-btn-primary min-h-[40px] px-4 text-[13px]"
                                >
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingSlug(null)}
                                  className="vc-btn-secondary min-h-[40px] px-4 text-[13px]"
                                >
                                  Batal
                                </button>
                              </form>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* Quick-Add Watch Bar */}
                  {unwatchedCatalog.length > 0 && (
                    <div className="vc-panel p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-bold text-vc-ink">
                          Tambah
                        </h3>
                        <span className="font-num text-[12px] font-normal text-vc-gray-dark">
                          {alerts.length}/{limits.maxWatches}
                        </span>
                      </div>

                      <LockedFeature
                        locked={atWatchCap || capLockVisible}
                        title={`Batas ${limits.maxWatches} pantauan ${config.label}`}
                        ctaLabel={isPlus ? "Paket" : "Buka Plus"}
                        className="rounded-[18px]"
                      >
                        <form
                          onSubmit={handleQuickAddSubmit}
                          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center min-w-0"
                        >
                          <div className="w-full min-w-0 sm:w-auto sm:flex-1 sm:basis-[220px]">
                            <CatalogCombobox
                              items={unwatchedComboboxItems}
                              selectedId={effectiveQuickSlug}
                              onSelect={(item) => setQuickSlug(item.id)}
                              label="Pilih produk untuk dipantau"
                              placeholder="Cari produk..."
                              grouped
                              hideLabel
                            />
                          </div>
                          <button
                            type="submit"
                            className="vc-btn-primary px-5 text-[14px] shrink-0 w-full sm:w-auto"
                          >
                            <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                            <span>Tambah</span>
                          </button>
                        </form>
                      </LockedFeature>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Slim Sidebar: Kanal only (no duplicate plan card) */}
            <aside className="lg:col-span-4 min-w-0 vc-panel p-6 space-y-3">
              <h2 className="text-[16px] font-bold text-vc-ink">Kanal</h2>

              <ul className="divide-y divide-vc-hairline border-t border-vc-hairline text-[14px]">
                <li className="flex items-center justify-between gap-3 py-3">
                  <span className="inline-flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-grid h-4 w-4 place-content-center rounded-full border-[1.5px] border-vc-control-border bg-vc-white"
                    >
                      <span className="h-2 w-2 rounded-full bg-vc-blue" />
                    </span>
                    <span className="font-medium text-vc-ink">Aplikasi</span>
                  </span>
                  <span className="text-[12px] font-medium text-vc-blue">
                    Aktif
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 py-3 opacity-60">
                  <span className="inline-flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-4 rounded-full border-[1.5px] border-vc-control-border bg-vc-white"
                    />
                    <span className="font-normal text-vc-ink">Telegram</span>
                  </span>
                  <span className="text-[12px] font-normal text-vc-gray-dark">
                    Segera
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 py-3 opacity-60">
                  <span className="inline-flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-4 rounded-full border-[1.5px] border-vc-control-border bg-vc-white"
                    />
                    <span className="font-normal text-vc-ink">WhatsApp</span>
                  </span>
                  <span className="text-[12px] font-normal text-vc-gray-dark">
                    Segera
                  </span>
                </li>
              </ul>
            </aside>
          </div>
        )}

        {/* TAB 2: FAVORIT */}
        {activeTab === "favorit" && (
          <div role="tabpanel" aria-labelledby="tab-favorit">
            {!hydrated ? (
              <div className="vc-panel-dense p-6 space-y-4">
                <div className="vc-skeleton h-6 w-48" />
                <div className="vc-skeleton h-20 w-full" />
              </div>
            ) : favoriteItems.length === 0 ? (
              <div className="vc-panel p-6 md:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[15px] font-medium text-vc-ink">
                  Belum ada favorit
                </p>
                <Link href="/cari" className="vc-btn-primary px-5 text-[14px]">
                  Cari produk
                </Link>
              </div>
            ) : (
              <div className="vc-panel-dense overflow-hidden">
                <ul className="divide-y divide-vc-hairline">
                  {favoriteItems.map((item) => (
                    <li
                      key={item.product.slug}
                      className="p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between min-w-0"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <Link
                          href={`/produk/${item.product.slug}`}
                          tabIndex={-1}
                          aria-hidden="true"
                          className="shrink-0"
                        >
                          <ProductImage
                            slug={item.product.slug}
                            alt={item.product.name}
                            category={item.product.category}
                            size="sm"
                          />
                        </Link>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h2 className="min-w-0 text-[16px] font-bold text-vc-ink">
                            <Link
                              href={`/produk/${item.product.slug}`}
                              title={item.product.name}
                              className="block truncate hover:text-vc-blue"
                            >
                              {item.product.name}
                            </Link>
                          </h2>
                          <TrustScoreBadge
                            score={item.bestOffer.store.trustScore}
                            band={item.bestOffer.store.trustBand}
                            bandLabel={item.bestOffer.store.trustBandLabel}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                        <p className="font-num text-[22px] font-bold leading-none text-vc-blue">
                          {formatRupiah(item.bestOffer.cost.totalPrice)}
                        </p>
                        <div className="flex items-center gap-2">
                          <FavoriteButton
                            productSlug={item.product.slug}
                            productName={item.product.name}
                          />
                          <Link
                            href={`/produk/${item.product.slug}`}
                            className="vc-btn-primary px-4 text-[14px]"
                          >
                            Detail
                          </Link>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function PantauanClient(props: PantauanClientProps) {
  return (
    <RequireAuth>
      <PantauanContent {...props} />
    </RequireAuth>
  );
}
