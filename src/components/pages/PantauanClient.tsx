"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Bell, BellRing, Heart, Plus, RefreshCw } from "lucide-react";
import {
  formatFullDateId,
  formatRupiah,
  formatSignedRupiah,
  MARKETPLACE_LABELS,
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

  const { plan, config, isPlus, trialEndsAt, limits } = usePlan();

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
  const [lastCheckedLabel, setLastCheckedLabel] = useState<string>("Baru saja");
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
  const toggleFavorite = useVeriCartStore((s) => s.toggleFavorite);

  const checkLivePrices = useCallback(async () => {
    if (alerts.length === 0) return;
    setChecking(true);
    setStatusMessage(null);
    const minDelay = new Promise((resolve) => setTimeout(resolve, 600));
    try {
      const [res] = await Promise.all([
        fetch("/api/search?sort=total_asc"),
        minDelay,
      ]);
      if (!res.ok) {
        setStatusMessage(
          "Gagal memeriksa harga saat ini. Coba beberapa saat lagi."
        );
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
      setLastCheckedLabel(formatNowTime());

      const reachedCount = alerts.filter((a) => {
        const liveTotal = totalsBySlug[a.productSlug] ?? a.savedBestTotal;
        return liveTotal <= a.targetPrice;
      }).length;
      setStatusMessage(
        `${alerts.length} pantauan dicek, ${reachedCount} mencapai target.`
      );
    } catch {
      setStatusMessage(
        "Gagal memeriksa harga saat ini. Coba beberapa saat lagi."
      );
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
    setStatusMessage(
      `Pantauan ${item.product.name} ≤ ${formatRupiah(target)} ditambahkan.`
    );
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
  const formattedEndDate = trialEndsAt
    ? formatFullDateId(trialEndsAt.slice(0, 10))
    : null;

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-10">
      {/* Page Title directly over fixed wallpaper */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
            Pantauan harga & favorit
          </h1>
          <p className="max-w-[54ch] text-[15px] font-normal leading-[1.6] text-white/80">
            Daftar ini tersimpan di browser kamu dan otomatis dibandingkan
            dengan total termurah setiap kali halaman dibuka.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={checkLivePrices}
            disabled={checking || !hasWatches}
            className="vc-btn-secondary px-5 text-[14px]"
          >
            <RefreshCw
              size={15}
              strokeWidth={1.75}
              aria-hidden="true"
              className={checking ? "animate-spin" : ""}
            />
            <span>
              {checking ? "Memeriksa harga..." : "Periksa harga sekarang"}
            </span>
          </button>
          <span className="font-num text-[13px] font-normal text-white/80">
            {hasWatches
              ? `Terakhir dicek ${lastCheckedLabel}`
              : "Belum ada pantauan untuk dicek"}
          </span>
        </div>
      </header>

      <div className="space-y-6">
        {/* Inline check/confirmation status line */}
        <div aria-live="polite" aria-atomic="true" className="space-y-4">
          {statusMessage && (
            <div
              role="status"
              className="vc-panel-dense px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-[14px] text-vc-ink"
            >
              <span className="font-medium">{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-[13px] font-medium text-vc-blue hover:underline cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {triggeredAlerts.length > 0 && (
            <div
              role="status"
              className="vc-panel-dense p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <BellRing
                  size={20}
                  strokeWidth={1.75}
                  className="text-vc-ink shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="text-[16px] font-bold text-vc-ink">
                    {triggeredAlerts.length} produk mencapai target harga
                  </p>
                  <p className="text-[14px] font-normal text-vc-gray-dark">
                    {triggeredAlerts.map((a) => a.productName).join(", ")} sudah
                    berada di bawah atau sama dengan target total bayar kamu.
                  </p>
                </div>
              </div>
              <Link
                href={`/produk/${triggeredAlerts[0].productSlug}`}
                className="vc-btn-primary px-5 text-[14px] shrink-0"
              >
                Cek penawaran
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
            <span>Pantauan Harga</span>
            <span
              className={`font-num rounded-full px-2 py-0.5 text-[12px] font-bold ${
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
              className={`font-num rounded-full px-2 py-0.5 text-[12px] font-bold ${
                activeTab === "favorit"
                  ? "bg-vc-white text-vc-ink"
                  : "bg-vc-ink/10 text-vc-ink"
              }`}
            >
              {hydrated ? favorites.length : 0}
            </span>
          </button>
        </div>

        {/* TAB 1: PANTAUAN HARGA */}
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
                  <div className="vc-skeleton h-16 w-full" />
                </div>
              ) : sortedAlerts.length === 0 ? (
                <div className="vc-panel p-6 md:p-8 space-y-5">
                  <div className="space-y-1.5">
                    <h2 className="text-[18px] font-bold text-vc-ink">
                      Belum ada produk yang kamu pantau.
                    </h2>
                    <p className="text-[14px] font-normal text-vc-gray-dark">
                      Tetapkan target total bayar dari halaman produk atau
                      tambahkan contoh pantauan di bawah.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/cari"
                      className="vc-btn-primary px-5 text-[14px]"
                    >
                      Cari produk dulu
                    </Link>
                    <button
                      type="button"
                      onClick={handleAddSampleAlert}
                      className="vc-btn-secondary px-5 text-[14px]"
                    >
                      <Bell size={15} strokeWidth={1.75} aria-hidden="true" />
                      <span>Pantau Bantalan Sony XM4 ≤ Rp130.000</span>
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
                        const gap = currentTotal - alert.targetPrice;
                        const isEditing = editingSlug === alert.productSlug;
                        const progressPct = targetMet
                          ? 100
                          : Math.max(
                              8,
                              Math.min(
                                98,
                                Math.round(
                                  (alert.targetPrice /
                                    Math.max(1, currentTotal)) *
                                    100
                                )
                              )
                            );

                        return (
                          <li key={alert.id} className="p-6 space-y-5">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                                  <span className="font-normal text-vc-gray-dark">
                                    {alert.categoryLabel}
                                  </span>
                                  <span
                                    aria-hidden="true"
                                    className="text-vc-gray"
                                  >
                                    ·
                                  </span>
                                  <span className="font-medium text-vc-ink">
                                    {targetMet ? "Tercapai" : "Belum tercapai"}
                                  </span>
                                </div>

                                <h2 className="text-[18px] font-bold text-vc-ink">
                                  <Link
                                    href={`/produk/${alert.productSlug}`}
                                    className="hover:text-vc-blue"
                                  >
                                    {alert.productName}
                                  </Link>
                                </h2>

                                {live && (
                                  <div className="flex flex-wrap items-center gap-2 text-[13px] font-normal text-vc-gray-dark">
                                    <span>
                                      {live.bestOffer.store.name} ·{" "}
                                      {
                                        MARKETPLACE_LABELS[
                                          live.bestOffer.offer.marketplace
                                        ]
                                      }
                                    </span>
                                    <TrustScoreBadge
                                      score={live.bestOffer.store.trustScore}
                                      band={live.bestOffer.store.trustBand}
                                      bandLabel={
                                        live.bestOffer.store.trustBandLabel
                                      }
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSlug(alert.productSlug);
                                    setEditValue(String(alert.targetPrice));
                                  }}
                                  className="vc-btn-secondary min-h-[40px] px-4 text-[13px]"
                                >
                                  Ubah target
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    removeAlert(alert.productSlug);
                                    setCapLockVisible(false);
                                    setStatusMessage(
                                      `Pantauan ${alert.productName} dihapus.`
                                    );
                                  }}
                                  className="vc-btn-secondary min-h-[40px] px-4 text-[13px]"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>

                            <div className="space-y-3 border-t border-vc-hairline pt-4">
                              <div className="grid gap-4 sm:grid-cols-3">
                                <div>
                                  <span className="block text-[12px] font-normal text-vc-gray-dark">
                                    Total termurah sekarang
                                  </span>
                                  <span className="font-num text-[24px] font-bold text-vc-blue">
                                    {formatRupiah(currentTotal)}
                                  </span>
                                </div>
                                <div>
                                  <span className="block text-[12px] font-normal text-vc-gray-dark">
                                    Target kamu
                                  </span>
                                  <span className="font-num text-[20px] font-bold text-vc-ink">
                                    {formatRupiah(alert.targetPrice)}
                                  </span>
                                </div>
                                <div>
                                  <span className="block text-[12px] font-normal text-vc-gray-dark">
                                    Selisih vs target
                                  </span>
                                  <span className="font-num text-[15px] font-medium text-vc-gray-dark">
                                    {targetMet
                                      ? `-${formatRupiah(Math.abs(gap))}`
                                      : `+${formatRupiah(gap)}`}
                                  </span>
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div
                                  role="progressbar"
                                  aria-label={`Progres menuju target harga ${alert.productName}: ${progressPct}%`}
                                  aria-valuenow={progressPct}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  className="h-2.5 w-full overflow-hidden rounded-full border border-vc-control-border bg-vc-white/75"
                                >
                                  <div
                                    className="h-full rounded-full bg-vc-blue"
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                                <div className="flex items-center justify-between text-[12px] text-vc-gray-dark">
                                  <span>
                                    Status:{" "}
                                    <span className="font-medium text-vc-ink">
                                      {targetMet
                                        ? "Tercapai"
                                        : "Belum tercapai"}
                                    </span>
                                  </span>
                                  <Link
                                    href={`/produk/${alert.productSlug}`}
                                    className="font-medium text-vc-blue hover:underline"
                                  >
                                    Buka perbandingan toko
                                  </Link>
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
                                      `Target ${
                                        alert.productName
                                      } diperbarui menjadi ${formatRupiah(
                                        Math.round(num)
                                      )}.`
                                    );
                                  }
                                }}
                                className="flex flex-wrap items-center gap-2.5 border-t border-vc-hairline pt-4"
                              >
                                <label
                                  htmlFor={`edit-${alert.productSlug}`}
                                  className="visually-hidden"
                                >
                                  Target harga baru untuk {alert.productName}
                                </label>
                                <input
                                  id={`edit-${alert.productSlug}`}
                                  type="number"
                                  min={10000}
                                  step={5000}
                                  required
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="vc-input font-num min-h-[44px] w-48 px-4 text-[15px] font-medium"
                                />
                                <button
                                  type="submit"
                                  className="vc-btn-primary px-5 text-[14px]"
                                >
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingSlug(null)}
                                  className="vc-btn-secondary px-5 text-[14px]"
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

                  {/* Quick-Add Watch Bar — shows Lock Pattern when at watch cap */}
                  {unwatchedCatalog.length > 0 && (
                    <div className="vc-panel p-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[16px] font-bold text-vc-ink">
                          Tambah pantauan lain
                        </h3>
                        <span className="font-num text-[13px] font-normal text-vc-gray-dark">
                          {alerts.length} dari {limits.maxWatches} slot terpakai
                        </span>
                      </div>

                      <LockedFeature
                        locked={atWatchCap || capLockVisible}
                        title={`Batas ${limits.maxWatches} pantauan ${config.label} sudah tercapai`}
                        description={
                          isPlus
                            ? "Hapus salah satu pantauan untuk menambah produk baru."
                            : "Buka hingga 20 pantauan sekaligus dengan paket Plus."
                        }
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
                              placeholder="Cari produk di katalog..."
                              grouped
                              hideLabel
                            />
                          </div>
                          <button
                            type="submit"
                            className="vc-btn-primary px-5 text-[14px] shrink-0 w-full sm:w-auto"
                          >
                            <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                            <span>Tambah pantauan</span>
                          </button>
                        </form>
                      </LockedFeature>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Sidebar: Kanal Notifikasi + Compact Plan Row linking to /paket */}
            <aside className="lg:col-span-4 min-w-0 vc-panel p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-[18px] font-bold text-vc-ink">
                  Kanal notifikasi
                </h2>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  Kabar saat total bayar menyentuh target.
                </p>
              </div>

              <ul className="divide-y divide-vc-hairline border-t border-vc-hairline text-[14px]">
                <li className="flex items-center justify-between gap-3 py-3.5">
                  <span className="inline-flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-grid h-4 w-4 place-content-center rounded-full border-[1.5px] border-vc-control-border bg-vc-white"
                    >
                      <span className="h-2 w-2 rounded-full bg-vc-blue" />
                    </span>
                    <span className="font-medium text-vc-ink">
                      Notifikasi di aplikasi
                    </span>
                  </span>
                  <span className="text-[12px] font-medium text-vc-blue">
                    Aktif
                  </span>
                </li>

                <li className="flex items-center justify-between gap-3 py-3.5 opacity-65">
                  <span className="inline-flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-4 rounded-full border-[1.5px] border-vc-control-border bg-vc-white/60"
                    />
                    <span className="font-normal text-vc-ink">Telegram</span>
                  </span>
                  <span className="text-[12px] font-normal text-vc-gray-dark">
                    Segera tersedia
                  </span>
                </li>

                <li className="flex items-center justify-between gap-3 py-3.5 opacity-65">
                  <span className="inline-flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-4 rounded-full border-[1.5px] border-vc-control-border bg-vc-white/60"
                    />
                    <span className="font-normal text-vc-ink">WhatsApp</span>
                  </span>
                  <span className="text-[12px] font-normal text-vc-gray-dark">
                    Segera tersedia
                  </span>
                </li>
              </ul>

              {/* Compact plan row linking to /paket */}
              <div className="border-t border-vc-hairline pt-4 flex items-center justify-between gap-3 text-[13px]">
                <div className="min-w-0">
                  <p className="font-medium text-vc-ink">
                    Paket {config.label} ·{" "}
                    <span className="font-num">
                      {hydrated ? alerts.length : 0}/{limits.maxWatches} pantauan
                    </span>
                  </p>
                  {isPlus && formattedEndDate && (
                    <p className="text-[12px] font-normal text-vc-gray-dark">
                      Aktif sampai {formattedEndDate}
                    </p>
                  )}
                </div>
                <Link
                  href="/paket"
                  className="inline-flex items-center gap-1 font-medium text-vc-blue hover:underline shrink-0"
                >
                  <span>Paket</span>
                  <ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: FAVORIT */}
        {activeTab === "favorit" && (
          <div role="tabpanel" aria-labelledby="tab-favorit">
            {!hydrated ? (
              <div className="vc-panel-dense p-6">
                <div className="vc-skeleton h-20 w-full" />
              </div>
            ) : favoriteItems.length === 0 ? (
              <div className="vc-panel p-6 md:p-8 space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-[18px] font-bold text-vc-ink">
                    Belum ada produk favorit.
                  </h2>
                  <p className="text-[14px] font-normal text-vc-gray-dark">
                    Klik ikon hati di halaman Cari atau Detail Produk untuk
                    menyimpannya di sini.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/cari"
                    className="vc-btn-primary px-5 text-[14px]"
                  >
                    Jelajahi katalog
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavorite("bantalan-sony-wh1000xm4")}
                    className="vc-btn-secondary px-5 text-[14px]"
                  >
                    <Heart size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Simpan Bantalan Sony XM4</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="vc-panel-dense overflow-hidden">
                <ul className="divide-y divide-vc-hairline">
                  {favoriteItems.map((item) => (
                    <li
                      key={item.product.slug}
                      className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <Link
                          href={`/produk/${item.product.slug}`}
                          className="text-[17px] font-bold text-vc-ink hover:text-vc-blue"
                        >
                          {item.product.name}
                        </Link>
                        <p className="text-[13px] font-normal text-vc-gray-dark">
                          {item.product.categoryLabel} ·{" "}
                          {item.bestOffer.store.name} ·{" "}
                          {MARKETPLACE_LABELS[item.bestOffer.offer.marketplace]}
                        </p>
                        <div className="pt-0.5">
                          <TrustScoreBadge
                            score={item.bestOffer.store.trustScore}
                            band={item.bestOffer.store.trustBand}
                            bandLabel={item.bestOffer.store.trustBandLabel}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                        <div className="sm:text-right">
                          <p className="font-num text-[24px] font-bold leading-none text-vc-ink">
                            {formatRupiah(item.bestOffer.cost.totalPrice)}
                          </p>
                          <p className="font-num mt-1 text-[13px] font-normal text-vc-gray-dark">
                            {formatSignedRupiah(
                              item.bestOffer.cost.deltaVsListed
                            )}{" "}
                            dari etalase
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <FavoriteButton
                            productSlug={item.product.slug}
                            productName={item.product.name}
                          />
                          <Link
                            href={`/produk/${item.product.slug}`}
                            className="vc-btn-primary px-5 text-[14px]"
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
