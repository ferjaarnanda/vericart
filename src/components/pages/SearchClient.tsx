"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CATEGORY_LABELS,
  formatRatingId,
  formatRupiah,
  MARKETPLACE_LABELS,
  type CategoryId,
  type Marketplace,
  type SearchProductResult,
} from "@/lib/engine";
import type { SearchResponse, SortOption } from "@/lib/providers";
import { usePlan } from "@/lib/store/usePlanStore";
import { SearchBoxWithAutocomplete } from "@/components/ui/SearchBoxWithAutocomplete";
import { TrustScoreBadge } from "@/components/ui/TrustScoreBadge";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import { ProductImage } from "@/components/ui/ProductImage";
import { LockedFeature } from "@/components/ui/LockedFeature";

const CATEGORIES: Array<{ id: CategoryId | "all"; label: string }> = [
  { id: "all", label: "Semua Kategori" },
  { id: "bantalan-headphone", label: CATEGORY_LABELS["bantalan-headphone"] },
  { id: "antigores-tablet", label: CATEGORY_LABELS["antigores-tablet"] },
  { id: "silikon-earphone", label: CATEGORY_LABELS["silikon-earphone"] },
];

const SORT_OPTIONS: Array<{ id: SortOption; label: string }> = [
  { id: "total_asc", label: "Total terendah" },
  { id: "trust_desc", label: "Trust tertinggi" },
  { id: "listed_asc", label: "Etalase terendah" },
];

const DOMESTIC_MARKETPLACES: Marketplace[] = ["shopee", "tokopedia"];

interface SearchClientProps {
  initialData: SearchResponse;
}

export function SearchClient({ initialData }: SearchClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const priceSliderId = useId();
  const statusRegionId = useId();
  const { can } = usePlan();
  const canGlobal = can("global_marketplace");

  const initialQ = searchParams.get("q") ?? "";
  const initialCatParam = searchParams.get("category") ?? "all";
  const initialCategory: CategoryId | "all" =
    initialCatParam === "bantalan-headphone" ||
    initialCatParam === "antigores-tablet" ||
    initialCatParam === "silikon-earphone"
      ? initialCatParam
      : "all";
  const initialSortParam = searchParams.get("sort");
  const initialSort: SortOption =
    initialSortParam === "trust_desc" || initialSortParam === "listed_asc"
      ? initialSortParam
      : "total_asc";
  const initialSimulateError = searchParams.get("simulateError") === "1";

  const [query, setQuery] = useState(initialQ);
  const [category, setCategory] = useState<CategoryId | "all">(initialCategory);
  const [marketplaces, setMarketplaces] = useState<Marketplace[]>([
    "shopee",
    "tokopedia",
  ]);
  const [maxPrice, setMaxPrice] = useState<number>(initialData.maxCatalogPrice);
  const [minTrustOnly, setMinTrustOnly] = useState(false);
  const [freeShippingOnly, setFreeShippingOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>(initialSort);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [minMarketplaceNote, setMinMarketplaceNote] = useState(false);

  const [results, setResults] = useState<SearchProductResult[]>(
    initialData.results
  );
  const [maxCatalogPrice, setMaxCatalogPrice] = useState<number>(
    initialData.maxCatalogPrice
  );
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [resetCount, setResetCount] = useState(0);
  const [simulateErrorFlag, setSimulateErrorFlag] =
    useState(initialSimulateError);

  // Strip "global" automatically if user reverts to Gratis
  const effectiveMarketplaces = useMemo<Marketplace[]>(() => {
    const filtered = canGlobal
      ? marketplaces
      : marketplaces.filter((m) => m !== "global");
    return filtered.length > 0 ? filtered : ["shopee", "tokopedia"];
  }, [canGlobal, marketplaces]);

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        q: query.trim(),
        category,
        marketplaces: effectiveMarketplaces,
        maxPrice,
        minTrustOnly,
        freeShippingOnly,
        sort,
        simulateErrorFlag,
        retryToken,
      }),
    [
      query,
      category,
      effectiveMarketplaces,
      maxPrice,
      minTrustOnly,
      freeShippingOnly,
      sort,
      simulateErrorFlag,
      retryToken,
    ]
  );

  const isDefaultSsrQuery =
    !initialQ.trim() &&
    initialCategory === "all" &&
    initialSort === "total_asc" &&
    !initialSimulateError;

  const [settledKey, setSettledKey] = useState<string>(
    isDefaultSsrQuery ? requestKey : ""
  );

  const loading = settledKey !== requestKey;

  useEffect(() => {
    if (settledKey === requestKey) return;
    const controller = new AbortController();

    (async () => {
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (category !== "all") params.set("category", category);
        const isDefaultDomestic =
          effectiveMarketplaces.length === 2 &&
          effectiveMarketplaces.includes("shopee") &&
          effectiveMarketplaces.includes("tokopedia");
        if (!isDefaultDomestic) {
          params.set("marketplace", effectiveMarketplaces.join(","));
        }
        if (maxPrice < maxCatalogPrice) {
          params.set("maxPrice", String(maxPrice));
        }
        if (minTrustOnly) params.set("minTrust", "70");
        if (freeShippingOnly) params.set("freeShippingOnly", "true");
        params.set("sort", sort);
        if (simulateErrorFlag) params.set("simulateError", "1");

        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as SearchResponse & { error?: string };
        if (controller.signal.aborted) return;

        if (!res.ok) {
          throw new Error(json.error ?? "Gagal memuat hasil pencarian.");
        }

        setResults(json.results);
        if (json.maxCatalogPrice) {
          setMaxCatalogPrice(json.maxCatalogPrice);
        }
        setError(null);
        setSettledKey(requestKey);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi gangguan saat memuat data pencarian."
        );
        setSettledKey(requestKey);
      }
    })();

    return () => controller.abort();
  }, [
    requestKey,
    settledKey,
    query,
    category,
    effectiveMarketplaces,
    maxPrice,
    maxCatalogPrice,
    minTrustOnly,
    freeShippingOnly,
    sort,
    simulateErrorFlag,
  ]);

  const syncUrl = (
    nextQ: string,
    nextCat: CategoryId | "all",
    nextSort: SortOption
  ) => {
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCat !== "all") params.set("category", nextCat);
    if (nextSort !== "total_asc") params.set("sort", nextSort);
    const qs = params.toString();
    router.replace(qs ? `/cari?${qs}` : "/cari", { scroll: false });
  };

  const toggleMarketplace = (mp: Marketplace) => {
    if (mp === "global" && !canGlobal) return;
    setMarketplaces((prev) => {
      const current = canGlobal ? prev : prev.filter((m) => m !== "global");
      if (current.includes(mp)) {
        if (current.length <= 1) {
          setMinMarketplaceNote(true);
          return current;
        }
        setMinMarketplaceNote(false);
        return current.filter((item) => item !== mp);
      }
      setMinMarketplaceNote(false);
      return [...current, mp];
    });
  };

  const resetAllFilters = () => {
    setQuery("");
    setCategory("all");
    setMarketplaces(["shopee", "tokopedia"]);
    setMinMarketplaceNote(false);
    setMaxPrice(maxCatalogPrice);
    setMinTrustOnly(false);
    setFreeShippingOnly(false);
    setSort("total_asc");
    setSimulateErrorFlag(false);
    setResetCount((n) => n + 1);
    syncUrl("", "all", "total_asc");
  };

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (effectiveMarketplaces.length !== 2 ||
    effectiveMarketplaces.includes("global")
      ? 1
      : 0) +
    (maxPrice < maxCatalogPrice ? 1 : 0) +
    (minTrustOnly ? 1 : 0) +
    (freeShippingOnly ? 1 : 0);

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-12">
      {/* Page Title directly on fixed wallpaper (white / white 80%) */}
      <header className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
              Cari & bandingkan harga total
            </h1>
            <p className="max-w-[54ch] text-[15px] font-normal leading-[1.6] text-white/80">
              Total mencakup harga etalase, ongkir Reguler, biaya layanan, dan
              syarat voucher di berbagai toko online.
            </p>
          </div>
          <p
            id={statusRegionId}
            aria-live="polite"
            className="font-num text-[14px] font-medium text-white/85 shrink-0"
          >
            {loading
              ? "Menghitung penawaran..."
              : `${results.length} produk ditemukan`}
          </p>
        </div>

        <SearchBoxWithAutocomplete
          key={resetCount}
          variant="glass"
          initialQuery={query}
          onSubmitQuery={(q) => {
            setQuery(q);
            setSimulateErrorFlag(false);
            syncUrl(q, category, sort);
          }}
          buttonLabel="Cari"
        />

        {/* Category Pills */}
        <div
          className="flex flex-wrap items-center gap-2 py-1"
          role="group"
          aria-label="Filter kategori produk"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCategory(cat.id);
                  syncUrl(query, cat.id, sort);
                }}
                className={`vc-control-lift min-h-[40px] rounded-full px-4 text-[13px] font-medium cursor-pointer ${
                  active
                    ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                    : "vc-control-outline bg-vc-white/80 text-vc-ink hover:bg-vc-white"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Grid: Filter Sidebar Panel + Compact List Panel */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Mobile Filter Toggle */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFilterOpen((o) => !o)}
            aria-expanded={mobileFilterOpen}
            className="vc-btn-secondary px-5 text-[14px]"
          >
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="font-num rounded-full bg-vc-blue px-2 py-0.5 text-[11px] font-bold text-vc-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="min-h-[44px] px-3 text-[14px] font-medium text-white underline underline-offset-4 cursor-pointer"
            >
              Reset filter
            </button>
          )}
        </div>

        {/* Filter Sidebar Panel */}
        <aside
          aria-label="Filter pencarian"
          className={`lg:col-span-3 min-w-0 ${
            mobileFilterOpen ? "block" : "hidden lg:block"
          }`}
        >
          <div className="vc-panel p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-vc-ink">Filter</h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-[13px] font-medium text-vc-blue hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Marketplace Capsule Checkbox Toggles (at least 1 selected) */}
            <fieldset className="space-y-2.5">
              <legend className="text-[13px] font-medium text-vc-gray-dark pb-1">
                Marketplace
              </legend>
              <div className="space-y-2">
                {DOMESTIC_MARKETPLACES.map((mp) => {
                  const checked = effectiveMarketplaces.includes(mp);
                  const isLastSelected =
                    checked && effectiveMarketplaces.length === 1;
                  return (
                    <label
                      key={mp}
                      className={`vc-control-lift flex min-h-[44px] items-center justify-between gap-3 rounded-full px-3.5 py-2 text-[14px] font-medium cursor-pointer ${
                        checked
                          ? "vc-control-outline bg-vc-blue-soft/45 text-vc-ink"
                          : "vc-control-outline bg-vc-white/75 text-vc-gray-dark hover:bg-vc-white"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMarketplace(mp)}
                          aria-describedby={
                            isLastSelected ? "min-mp-hint" : undefined
                          }
                          className="vc-check"
                        />
                        <span>{MARKETPLACE_LABELS[mp]}</span>
                      </span>
                      {checked && (
                        <span className="text-[11px] font-medium text-vc-blue">
                          Aktif
                        </span>
                      )}
                    </label>
                  );
                })}

                {/* Third marketplace option: Global (unlocked on Plus, locked pattern on Gratis) */}
                {canGlobal ? (
                  <label
                    className={`vc-control-lift flex min-h-[44px] items-center justify-between gap-3 rounded-full px-3.5 py-2 text-[14px] font-medium cursor-pointer ${
                      effectiveMarketplaces.includes("global")
                        ? "vc-control-outline bg-vc-blue-soft/45 text-vc-ink"
                        : "vc-control-outline bg-vc-white/75 text-vc-gray-dark hover:bg-vc-white"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={effectiveMarketplaces.includes("global")}
                        onChange={() => toggleMarketplace("global")}
                        className="vc-check"
                      />
                      <span>Global</span>
                    </span>
                    {effectiveMarketplaces.includes("global") && (
                      <span className="text-[11px] font-medium text-vc-blue">
                        Aktif
                      </span>
                    )}
                  </label>
                ) : (
                  <LockedFeature
                    locked
                    compact
                    className="rounded-[18px] py-1"
                  >
                    <div className="vc-control-outline flex min-h-[54px] items-center justify-between gap-3 rounded-full bg-vc-white/75 px-3.5 py-2 text-[14px] font-medium text-vc-ink">
                      <span className="inline-flex items-center gap-2.5">
                        <span className="inline-block h-4 w-4 rounded-[5px] border border-vc-control-border bg-vc-white" />
                        <span>Global (Amazon)</span>
                      </span>
                      <span className="text-[11px] text-vc-gray-dark">
                        Plus
                      </span>
                    </div>
                  </LockedFeature>
                )}
              </div>

              {minMarketplaceNote && (
                <p
                  id="min-mp-hint"
                  role="status"
                  className="text-[12px] font-normal text-vc-gray-dark"
                >
                  Minimal 1 marketplace harus tetap dipilih.
                </p>
              )}
            </fieldset>

            <div className="space-y-3 border-t border-vc-hairline pt-6">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={priceSliderId}
                  className="text-[13px] font-medium text-vc-gray-dark"
                >
                  Maks. total bayar
                </label>
                <span className="font-num text-[14px] font-medium text-vc-ink">
                  {formatRupiah(maxPrice)}
                </span>
              </div>
              <input
                id={priceSliderId}
                type="range"
                min={30000}
                max={maxCatalogPrice}
                step={10000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="vc-range"
              />
              <div className="font-num flex justify-between text-[12px] font-normal text-vc-gray-dark">
                <span>Rp30.000</span>
                <span>{formatRupiah(maxCatalogPrice)}</span>
              </div>
            </div>

            <fieldset className="space-y-4 border-t border-vc-hairline pt-6">
              <legend className="text-[13px] font-medium text-vc-gray-dark">
                Preferensi
              </legend>
              <label className="flex min-h-[44px] items-start gap-3 text-[14px] text-vc-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={minTrustOnly}
                  onChange={(e) => setMinTrustOnly(e.target.checked)}
                  className="vc-check mt-0.5 shrink-0"
                />
                <span>
                  <span className="font-medium block">
                    Hanya Trust Score ≥ 70
                  </span>
                  <span className="text-[13px] font-normal text-vc-gray-dark">
                    Saring toko berisiko dan pola ulasan mencurigakan.
                  </span>
                </span>
              </label>

              <label className="flex min-h-[44px] items-start gap-3 text-[14px] text-vc-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={freeShippingOnly}
                  onChange={(e) => setFreeShippingOnly(e.target.checked)}
                  className="vc-check mt-0.5 shrink-0"
                />
                <span>
                  <span className="font-medium block">
                    Subsidi gratis ongkir
                  </span>
                  <span className="text-[13px] font-normal text-vc-gray-dark">
                    Hanya penawaran yang memenuhi syarat gratis ongkir.
                  </span>
                </span>
              </label>
            </fieldset>
          </div>
        </aside>

        {/* Results Column */}
        <section
          aria-label="Daftar hasil produk"
          className="lg:col-span-9 min-w-0 space-y-4"
        >
          {/* Sort Bar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[14px] font-normal text-white/85">
              Urutkan berdasarkan
            </span>
            <div
              role="group"
              aria-label="Urutan hasil"
              className="vc-control-outline grid w-full grid-cols-3 rounded-full bg-vc-white/80 p-1 backdrop-blur-md sm:inline-flex sm:w-auto"
            >
              {SORT_OPTIONS.map((option) => {
                const active = sort === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSort(option.id);
                      syncUrl(query, category, option.id);
                    }}
                    className={`flex min-h-[38px] items-center justify-center rounded-full px-3 py-1.5 text-center text-[12px] leading-tight font-medium transition-colors cursor-pointer sm:px-4 sm:text-[13px] sm:whitespace-nowrap ${
                      active
                        ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                        : "border border-transparent text-vc-ink hover:bg-vc-white/70"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error State */}
          {error && (
            <div
              role="alert"
              className="vc-panel-dense p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <h2 className="text-[16px] font-bold text-vc-ink">
                  Gagal memuat penawaran
                </h2>
                <p className="text-[14px] font-normal text-vc-gray-dark">
                  {error}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSimulateErrorFlag(false);
                  setRetryToken((n) => n + 1);
                }}
                className="vc-btn-primary px-5 text-[14px] shrink-0"
              >
                Coba lagi
              </button>
            </div>
          )}

          {/* Skeleton Loading State */}
          {loading && !error && (
            <div
              role="progressbar"
              aria-label="Memuat daftar produk"
              className="vc-panel-dense divide-y divide-vc-hairline"
            >
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-2.5 flex-1">
                    <div className="vc-skeleton h-5 w-3/5" />
                    <div className="vc-skeleton h-4 w-2/5" />
                    <div className="vc-skeleton h-6 w-28" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="vc-skeleton h-8 w-28" />
                    <div className="vc-skeleton h-11 w-24" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && results.length === 0 && (
            <div className="vc-panel-dense p-8 text-center space-y-4">
              <h2 className="text-[20px] font-bold text-vc-ink">
                Tidak ada produk yang cocok dengan filter kamu
              </h2>
              <p className="text-[15px] font-normal text-vc-gray-dark max-w-md mx-auto">
                Longgarkan batas total harga, ubah kata kunci, atau hitung
                langsung dua penawaran pilihanmu lewat Bandingkan Sendiri.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="vc-btn-primary px-6 text-[14px]"
                >
                  Reset semua filter
                </button>
                <Link
                  href="/bandingkan"
                  className="vc-btn-secondary px-6 text-[14px]"
                >
                  Bandingkan sendiri
                </Link>
              </div>
            </div>
          )}

          {/* Compact Result List inside ONE Frosted Panel */}
          {!loading && !error && results.length > 0 && (
            <div className="vc-panel-dense overflow-hidden">
              <ul className="divide-y divide-vc-hairline">
                {results.map((item, idx) => {
                  const displayOffer =
                    sort === "trust_desc"
                      ? item.mostTrustedOffer
                      : sort === "listed_asc"
                        ? item.cheapestListedOffer
                        : item.bestOffer;

                  const isLowestHighlighted = idx === 0 && sort === "total_asc";

                  const secondChip =
                    displayOffer.store.trustBand === "berisiko"
                      ? "Waspada ulasan"
                      : displayOffer.offer.id === item.bestOffer.offer.id &&
                          item.offerCount > 1
                        ? "Total Terendah"
                        : null;

                  const displayOfferHasHigherTotal =
                    displayOffer.cost.listedPrice <
                    displayOffer.cost.totalPrice;
                  const competingTrapOffer =
                    !displayOfferHasHigherTotal &&
                    item.cheapestListedOffer.cost.listedPrice <
                      item.cheapestListedOffer.cost.totalPrice
                      ? item.cheapestListedOffer
                      : null;

                  return (
                    <li
                      key={item.product.slug}
                      className="vc-row-interactive p-5 sm:p-6 hover:bg-vc-white/60"
                    >
                      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        {/* Left Thumbnail (72px) + Info Block */}
                        <div className="flex items-start gap-4 min-w-0 flex-1">
                          <Link
                            href={`/produk/${item.product.slug}`}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="shrink-0 mt-0.5"
                          >
                            <ProductImage
                              slug={item.product.slug}
                              alt={item.product.name}
                              category={item.product.category}
                              size="md"
                            />
                          </Link>

                          <div className="min-w-0 flex-1 space-y-2">
                          <div>
                            <h2 className="text-[17px] font-bold leading-snug text-vc-ink">
                              <Link
                                href={`/produk/${item.product.slug}`}
                                className="hover:text-vc-blue"
                              >
                                {item.product.name}
                              </Link>
                            </h2>
                            <p className="text-[13px] font-normal text-vc-gray-dark">
                              {item.product.categoryLabel} ·{" "}
                              {item.product.variant} · {item.offerCount} toko
                            </p>
                          </div>

                          <p className="text-[14px] font-normal text-vc-gray-dark">
                            {displayOffer.offer.marketplace === "global" ? (
                              <span className="font-medium text-vc-ink">
                                {displayOffer.store.name}
                              </span>
                            ) : (
                              <Link
                                href={`/toko/${displayOffer.store.id}`}
                                className="font-medium text-vc-ink hover:text-vc-blue"
                              >
                                {displayOffer.store.name}
                              </Link>
                            )}{" "}
                            · {MARKETPLACE_LABELS[displayOffer.offer.marketplace]}{" "}
                            · Rating{" "}
                            <span className="font-num">
                              {formatRatingId(displayOffer.store.averageRating)}
                            </span>{" "}
                            ({displayOffer.store.reviewCount})
                          </p>

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <TrustScoreBadge
                              score={displayOffer.store.trustScore}
                              band={displayOffer.store.trustBand}
                              bandLabel={displayOffer.store.trustBandLabel}
                            />
                            {secondChip && (
                              <span className="vc-control-outline rounded-full bg-vc-white/75 px-2.5 py-0.5 text-[12px] font-medium text-vc-ink">
                                {secondChip}
                              </span>
                            )}
                          </div>

                          {displayOfferHasHigherTotal && (
                            <p className="font-num text-[13px] font-normal text-vc-gray-dark">
                              Etalase{" "}
                              {formatRupiah(displayOffer.cost.listedPrice)},
                              bayar {formatRupiah(displayOffer.cost.totalPrice)}
                            </p>
                          )}
                          {competingTrapOffer && (
                            <p className="font-num text-[13px] font-normal text-vc-gray-dark">
                              Etalase termurah{" "}
                              {formatRupiah(
                                competingTrapOffer.cost.listedPrice
                              )}
                              , bayar{" "}
                              {formatRupiah(competingTrapOffer.cost.totalPrice)}
                            </p>
                          )}
                          </div>
                        </div>

                        {/* Right Price + Actions */}
                        <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-4 shrink-0">
                          <div className="min-w-0 sm:text-right">
                            <p
                              className={`font-num text-[24px] sm:text-[28px] font-bold leading-none ${
                                isLowestHighlighted
                                  ? "text-vc-blue"
                                  : "text-vc-ink"
                              }`}
                            >
                              {formatRupiah(displayOffer.cost.totalPrice)}
                            </p>
                            <p className="font-num mt-1 text-[13px] sm:text-[14px] font-normal text-vc-gray-dark">
                              {displayOffer.cost.isProvisional
                                ? `Total sementara · etalase ${formatRupiah(
                                    displayOffer.cost.listedPrice
                                  )}`
                                : `etalase ${formatRupiah(
                                    displayOffer.cost.listedPrice
                                  )}`}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <FavoriteButton
                              productSlug={item.product.slug}
                              productName={item.product.name}
                            />
                            <Link
                              href={`/produk/${item.product.slug}`}
                              aria-label={`Detail penawaran ${item.product.name}`}
                              className="vc-btn-primary px-5 text-[14px]"
                            >
                              Detail
                            </Link>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
