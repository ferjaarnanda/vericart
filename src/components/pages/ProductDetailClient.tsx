"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, ExternalLink, Flag, RotateCcw, Truck } from "lucide-react";
import {
  COURIER_LABELS,
  computeTotalCost,
  formatFullDateId,
  formatRatingId,
  formatRupiah,
  MARKETPLACE_LABELS,
  type ComputedOffer,
  type CostOverrides,
  type CourierType,
} from "@/lib/engine";
import type { ProductDetailResponse } from "@/lib/providers";
import {
  useVeriCartStore,
  type AlertChannel,
} from "@/lib/store/useVeriCartStore";
import { TrustScoreBadge } from "@/components/ui/TrustScoreBadge";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import { ReceiptBreakdown } from "@/components/ui/ReceiptBreakdown";
import { PriceHistoryChart } from "@/components/ui/PriceHistoryChart";

const COURIERS: CourierType[] = ["reguler", "hemat", "next_day"];

interface ProductDetailClientProps {
  initialDetail: ProductDetailResponse;
}

interface OfferEditState {
  shippingText?: string;
  voucherText?: string;
}

function parseNonNegativeInt(raw: string | undefined): number | undefined {
  if (raw === undefined || raw.trim() === "") return undefined;
  const cleaned = Number(raw.replace(/[^\d]/g, ""));
  if (Number.isNaN(cleaned) || cleaned < 0) return undefined;
  return Math.round(cleaned);
}

export function ProductDetailClient({
  initialDetail,
}: ProductDetailClientProps) {
  const { product } = initialDetail;
  const [courier, setCourier] = useState<CourierType>(initialDetail.courier);
  const [selectedHistoryOfferId, setSelectedHistoryOfferId] = useState<string>(
    initialDetail.cheapestTotalOfferId
  );
  const [editsByOfferId, setEditsByOfferId] = useState<
    Record<string, OfferEditState>
  >({});

  // Price difference report inline form state
  const [openReportOfferId, setOpenReportOfferId] = useState<string | null>(
    null
  );
  const [reportPriceText, setReportPriceText] = useState<string>("");
  const [reportNote, setReportNote] = useState<string>("");
  const [reportedConfirmByOffer, setReportedConfirmByOffer] = useState<
    Record<string, string>
  >({});

  const addPriceReport = useVeriCartStore((s) => s.addPriceReport);

  // Baseline order without manual overrides (for "Urutan berubah" detection)
  const baselineOrderIds = useMemo(() => {
    return [...initialDetail.offers]
      .map((item) => ({
        id: item.offer.id,
        total: computeTotalCost(item.offer, courier).totalPrice,
      }))
      .sort((a, b) => a.total - b.total)
      .map((x) => x.id);
  }, [initialDetail.offers, courier]);

  const hasManualEdits = useMemo(
    () =>
      Object.values(editsByOfferId).some(
        (e) => e.shippingText !== undefined || e.voucherText !== undefined
      ),
    [editsByOfferId]
  );

  const computedOffers = useMemo<ComputedOffer[]>(() => {
    const recalculated = initialDetail.offers.map((item) => {
      const edit = editsByOfferId[item.offer.id];
      const overrides: CostOverrides | undefined =
        edit &&
        (edit.shippingText !== undefined || edit.voucherText !== undefined)
          ? {
              shippingFee: parseNonNegativeInt(edit.shippingText),
              voucherDiscount: parseNonNegativeInt(edit.voucherText),
            }
          : undefined;
      return {
        ...item,
        cost: computeTotalCost(item.offer, courier, overrides),
        chips: [] as string[],
      };
    });

    const minTotal = Math.min(...recalculated.map((c) => c.cost.totalPrice));
    for (const item of recalculated) {
      item.chips = item.cost.totalPrice === minTotal ? ["Total Terendah"] : [];
    }

    return recalculated.sort((a, b) => a.cost.totalPrice - b.cost.totalPrice);
  }, [initialDetail.offers, courier, editsByOfferId]);

  const rankingChanged = useMemo(() => {
    if (!hasManualEdits) return false;
    const currentOrderIds = computedOffers.map((c) => c.offer.id);
    return currentOrderIds.some((id, idx) => id !== baselineOrderIds[idx]);
  }, [hasManualEdits, computedOffers, baselineOrderIds]);

  const bestOffer = computedOffers[0];
  const cheapestListedOffer = useMemo(
    () =>
      [...computedOffers].sort(
        (a, b) => a.cost.listedPrice - b.cost.listedPrice
      )[0],
    [computedOffers]
  );

  const trapInfo = useMemo(() => {
    if (
      !bestOffer ||
      !cheapestListedOffer ||
      bestOffer.offer.id === cheapestListedOffer.offer.id ||
      cheapestListedOffer.cost.totalPrice <= bestOffer.cost.totalPrice
    ) {
      return null;
    }
    return {
      cheapestListedStore: cheapestListedOffer.store.name,
      cheapestListedPrice: cheapestListedOffer.cost.listedPrice,
      cheapestListedTotal: cheapestListedOffer.cost.totalPrice,
      bestStore: bestOffer.store.name,
      bestListedPrice: bestOffer.cost.listedPrice,
      bestTotal: bestOffer.cost.totalPrice,
      listedDiff:
        bestOffer.cost.listedPrice - cheapestListedOffer.cost.listedPrice,
      totalSavings:
        cheapestListedOffer.cost.totalPrice - bestOffer.cost.totalPrice,
    };
  }, [bestOffer, cheapestListedOffer]);

  const historyOffer =
    computedOffers.find((o) => o.offer.id === selectedHistoryOfferId) ??
    bestOffer;

  const targetInputId = useId();
  const targetHintId = useId();
  const targetErrorId = useId();
  const tableCaptionId = useId();

  const existingAlert = useVeriCartStore((state) =>
    state.hydrated
      ? state.alerts.find((a) => a.productSlug === product.slug)
      : undefined
  );
  const addOrUpdateAlert = useVeriCartStore((s) => s.addOrUpdateAlert);

  const suggestedTarget = Math.max(
    10000,
    Math.round((bestOffer.cost.totalPrice * 0.95) / 5000) * 5000
  );
  const [targetValue, setTargetValue] = useState<string>(
    String(existingAlert?.targetPrice ?? suggestedTarget)
  );
  const [touched, setTouched] = useState(false);
  const [channel, setChannel] = useState<AlertChannel>("in_app");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const parsedTarget = Number(targetValue);
  const isTargetInvalid =
    !targetValue.trim() ||
    Number.isNaN(parsedTarget) ||
    parsedTarget < 10000 ||
    parsedTarget > 50000000;
  const showTargetError = touched && isTargetInvalid;

  const handleSaveAlert = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (isTargetInvalid) return;

    addOrUpdateAlert({
      productSlug: product.slug,
      productName: product.name,
      categoryLabel: product.categoryLabel,
      targetPrice: Math.round(parsedTarget),
      savedBestTotal: bestOffer.cost.totalPrice,
      channel: "in_app",
    });

    setSavedNotice(
      `Pantauan tersimpan pada target ${formatRupiah(
        parsedTarget
      )}. Cek statusnya kapan saja di halaman Pantauan.`
    );
  };

  const handleOfferEdit = (
    offerId: string,
    field: "shippingText" | "voucherText",
    value: string
  ) => {
    setEditsByOfferId((prev) => ({
      ...prev,
      [offerId]: {
        ...prev[offerId],
        [field]: value,
      },
    }));
  };

  const handleSubmitPriceReport = (
    e: React.FormEvent,
    item: ComputedOffer
  ) => {
    e.preventDefault();
    const numericSeen = parseNonNegativeInt(reportPriceText);
    if (numericSeen === undefined || numericSeen < 1000) return;

    addPriceReport({
      productSlug: product.slug,
      offerId: item.offer.id,
      storeName: item.store.name,
      reportedPrice: numericSeen,
      note: reportNote.trim(),
    });

    setReportedConfirmByOffer((prev) => ({
      ...prev,
      [item.offer.id]: `Laporan tersimpan: ${formatRupiah(numericSeen)} di ${
        item.store.name
      }. Terima kasih sudah membantu menjaga data tetap akurat.`,
    }));
    setOpenReportOfferId(null);
    setReportPriceText("");
    setReportNote("");
  };

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-12">
      {/* Page Title directly on fixed wallpaper */}
      <header className="space-y-4">
        <nav
          aria-label="Breadcrumb"
          className="text-[13px] font-normal text-white/80"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/cari" className="hover:text-white hover:underline">
                Cari
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/cari?category=${product.category}`}
                className="hover:text-white hover:underline"
              >
                {product.categoryLabel}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-white">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2 max-w-3xl">
            <h1 className="text-[30px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
              {product.name}
            </h1>
            <p className="max-w-[56ch] text-[15px] font-normal leading-[1.6] text-white/85">
              {product.summary}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <FavoriteButton
              productSlug={product.slug}
              productName={product.name}
              showLabel
            />
            <a
              href="#pantau-harga"
              className="vc-btn-secondary px-5 text-[14px]"
            >
              <Bell size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Pantau harga</span>
            </a>
          </div>
        </div>
      </header>

      {/* Product Summary Frosted Panel */}
      <section className="vc-panel p-6 md:p-8 space-y-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 min-w-0">
            <p className="text-[13px] font-normal text-vc-gray-dark">
              {product.categoryLabel} · {product.brand} · Varian:{" "}
              {product.variant} · {computedOffers.length} penawaran
            </p>
            <ul className="flex flex-wrap gap-2">
              {product.specs.map((spec) => (
                <li
                  key={spec}
                  className="rounded-full border-[1.5px] border-vc-ink bg-vc-white/70 px-3.5 py-1 text-[13px] font-normal text-vc-ink"
                >
                  {spec}
                </li>
              ))}
            </ul>
            <p className="text-[14px] font-normal text-vc-gray-dark">
              <span className="font-medium text-vc-ink">Kompatibilitas:</span>{" "}
              {product.compatibility}
            </p>
            <p className="text-[14px] font-normal text-vc-gray-dark">
              <span className="font-medium text-vc-ink">Cocok untuk:</span>{" "}
              {product.typicalStudentUse}
            </p>
          </div>

          <div className="border-t border-vc-hairline pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 lg:min-w-[290px] space-y-2 shrink-0">
            <p className="text-[13px] font-normal text-vc-gray-dark">
              {bestOffer.cost.isProvisional
                ? "Total sementara terendah"
                : "Total bayar terendah"}{" "}
              ({COURIER_LABELS[courier]})
            </p>
            <p className="font-num text-[32px] font-bold leading-none text-vc-blue">
              {formatRupiah(bestOffer.cost.totalPrice)}
            </p>
            <p className="text-[14px] font-normal text-vc-gray-dark">
              di{" "}
              <Link
                href={`/toko/${bestOffer.store.id}`}
                className="font-medium text-vc-ink hover:text-vc-blue hover:underline"
              >
                {bestOffer.store.name}
              </Link>{" "}
              ({MARKETPLACE_LABELS[bestOffer.offer.marketplace]})
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <TrustScoreBadge
                score={bestOffer.store.trustScore}
                band={bestOffer.store.trustBand}
                bandLabel={bestOffer.store.trustBandLabel}
              />
              {bestOffer.store.isTrustIncomplete && (
                <span className="text-[12px] font-normal text-vc-gray-dark">
                  (belum lengkap)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Plain Ink Trap Summary */}
        {trapInfo && (
          <div className="border-t border-vc-hairline pt-5 text-[14px] font-normal leading-[1.6] text-vc-ink">
            Harga etalase di{" "}
            <span className="font-medium">{trapInfo.cheapestListedStore}</span>{" "}
            lebih murah{" "}
            <span className="font-num font-medium">
              {formatRupiah(trapInfo.listedDiff)}
            </span>{" "}
            ({formatRupiah(trapInfo.cheapestListedPrice)} vs{" "}
            {formatRupiah(trapInfo.bestListedPrice)}), tetapi total checkout di{" "}
            <span className="font-medium">{trapInfo.bestStore}</span> lebih
            hemat{" "}
            <span className="font-num font-medium">
              {formatRupiah(trapInfo.totalSavings)}
            </span>{" "}
            ({formatRupiah(trapInfo.bestTotal)} vs{" "}
            {formatRupiah(trapInfo.cheapestListedTotal)}) setelah ongkir, biaya
            layanan, dan syarat voucher dihitung.
          </div>
        )}
      </section>

      {/* Courier Selector + Editable Costs + Printed Receipt Offer Cards */}
      <section aria-labelledby="offers-heading" className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2
              id="offers-heading"
              className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-white"
            >
              Bandingkan semua toko
            </h2>
            <p className="text-[14px] font-normal text-white/80">
              Ubah angka ongkir atau voucher sesuai aplikasimu — dihitung langsung di browser tanpa
              meminta alamat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasManualEdits && (
              <button
                type="button"
                onClick={() => setEditsByOfferId({})}
                className="vc-btn-secondary min-h-[42px] px-4 text-[13px]"
              >
                <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Reset angka</span>
              </button>
            )}

            <div
              role="radiogroup"
              aria-label="Pilih kurir pengiriman"
              className="grid w-full grid-cols-3 rounded-full border-[1.5px] border-vc-ink bg-vc-white/80 p-1 backdrop-blur-md sm:inline-flex sm:w-auto"
            >
              {COURIERS.map((c) => {
                const selected = courier === c;
                return (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setCourier(c);
                      setEditsByOfferId({});
                    }}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-colors cursor-pointer sm:px-4 ${
                      selected
                        ? "bg-vc-blue text-vc-white"
                        : "text-vc-ink hover:bg-vc-white"
                    }`}
                  >
                    <Truck size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{COURIER_LABELS[c]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ranking Changed Live Notice */}
        <div aria-live="polite" aria-atomic="true">
          {rankingChanged && (
            <div
              role="status"
              className="vc-panel-dense px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-[14px] text-vc-ink"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full border-[1.5px] border-vc-ink bg-vc-blue px-3 py-0.5 text-[12px] font-medium text-vc-white">
                  Urutan berubah
                </span>
                <span>
                  Dengan angka ongkir/voucher yang kamu masukkan,{" "}
                  <span className="font-bold">{bestOffer.store.name}</span> kini
                  menjadi total terendah ({formatRupiah(bestOffer.cost.totalPrice)}).
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditsByOfferId({})}
                className="text-[13px] font-medium text-vc-blue hover:underline cursor-pointer"
              >
                Kembalikan bawaan
              </button>
            </div>
          )}
        </div>

        {/* Offer Receipt Panels (NO nested bordered boxes; hairline-divided) */}
        <div className="grid gap-6 md:grid-cols-2">
          {computedOffers.map((item) => {
            const isBestTotal = item.offer.id === bestOffer.offer.id;
            const isRiskyStore = item.store.trustBand === "berisiko";
            const defaultCost = computeTotalCost(item.offer, courier);
            const edit = editsByOfferId[item.offer.id] ?? {};
            const shippingInputVal =
              edit.shippingText ?? String(defaultCost.netShipping);
            const voucherInputVal =
              edit.voucherText ?? String(defaultCost.voucherDiscount);
            const isReportOpen = openReportOfferId === item.offer.id;
            const reportConfirm = reportedConfirmByOffer[item.offer.id];

            return (
              <article
                key={item.offer.id}
                className="vc-panel-dense min-w-0 p-6 md:p-7 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-5">
                  {/* Store Header */}
                  <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 space-y-1">
                      <p className="text-[13px] font-normal text-vc-gray-dark">
                        {MARKETPLACE_LABELS[item.offer.marketplace]} ·{" "}
                        {item.store.badge} · {item.store.city}
                      </p>
                      <h3 className="text-[18px] font-bold text-vc-ink">
                        <Link
                          href={`/toko/${item.store.id}`}
                          className="hover:text-vc-blue"
                        >
                          {item.store.name}
                        </Link>
                      </h3>
                      <p className="font-num text-[13px] font-normal text-vc-gray-dark">
                        Rating {formatRatingId(item.store.averageRating)} (
                        {item.store.reviewCount} ulasan) ·{" "}
                        {item.cost.estimatedDays[0]}–{item.cost.estimatedDays[1]}{" "}
                        hari
                      </p>
                      {/* Freshness & Stale / Incomplete indicators */}
                      <p className="text-[12px] font-normal text-vc-gray-dark">
                        Dicek {formatFullDateId(item.offer.checkedAt ?? "2026-12-12")}
                        {item.offer.isStale && (
                          <span className="font-medium text-vc-ink">
                            {" "}
                            · Harga lama, belum diperiksa ulang
                          </span>
                        )}
                        {item.cost.isProvisional && (
                          <span className="font-medium text-vc-ink">
                            {" "}
                            · Total sementara
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 xl:flex-col xl:items-end xl:gap-1.5 shrink-0">
                      <TrustScoreBadge
                        score={item.store.trustScore}
                        band={item.store.trustBand}
                        bandLabel={
                          item.store.isTrustIncomplete
                            ? `${item.store.trustBandLabel} · belum lengkap`
                            : item.store.trustBandLabel
                        }
                        size="md"
                      />
                      <Link
                        href={`/toko/${item.store.id}`}
                        className="text-[13px] font-medium text-vc-blue hover:underline"
                      >
                        Cek audit toko
                      </Link>
                    </div>
                  </div>

                  {/* Risk Note separated by hairline */}
                  {isRiskyStore && item.store.topFlags[0] && (
                    <p className="border-t border-vc-hairline pt-4 text-[13px] font-normal text-vc-ink">
                      Catatan detektor: Rating{" "}
                      <span className="font-num font-medium">
                        {formatRatingId(item.store.averageRating)}
                      </span>
                      , tetapi ditemukan{" "}
                      <span className="font-medium">
                        {item.store.topFlags[0].label.toLowerCase()}
                      </span>
                      .{" "}
                      <Link
                        href={`/toko/${item.store.id}`}
                        className="font-medium text-vc-blue hover:underline"
                      >
                        Lihat detail
                      </Link>
                    </p>
                  )}

                  {/* Printed Receipt Breakdown */}
                  <div className="border-t border-vc-hairline pt-5">
                    <ReceiptBreakdown
                      cost={item.cost}
                      highlightLowest={isBestTotal}
                      showNotes
                    />
                  </div>

                  {/* Editable Ongkir & Voucher Inputs (client-side only, never asks address) */}
                  <div className="border-t border-vc-hairline pt-4 space-y-3">
                    <p className="text-[12px] font-medium text-vc-gray-dark">
                      Sesuaikan ongkir & voucher kamu (hitung langsung di browser)
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor={`ship-${item.offer.id}`}
                          className="block text-[12px] font-normal text-vc-gray-dark"
                        >
                          Ongkir (Rp)
                        </label>
                        <input
                          id={`ship-${item.offer.id}`}
                          type="number"
                          min={0}
                          step={1000}
                          inputMode="numeric"
                          value={shippingInputVal}
                          onChange={(e) =>
                            handleOfferEdit(
                              item.offer.id,
                              "shippingText",
                              e.target.value
                            )
                          }
                          className="vc-input font-num min-h-[40px] w-full px-3.5 text-[14px] font-medium"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`voucher-${item.offer.id}`}
                          className="block text-[12px] font-normal text-vc-gray-dark"
                        >
                          Voucher (Rp)
                        </label>
                        <input
                          id={`voucher-${item.offer.id}`}
                          type="number"
                          min={0}
                          step={1000}
                          inputMode="numeric"
                          value={voucherInputVal}
                          onChange={(e) =>
                            handleOfferEdit(
                              item.offer.id,
                              "voucherText",
                              e.target.value
                            )
                          }
                          className="vc-input font-num min-h-[40px] w-full px-3.5 text-[14px] font-medium"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Affiliate CTA + Report Price Difference */}
                <div className="space-y-3 border-t border-vc-hairline pt-5">
                  <a
                    href={item.offer.affiliateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full px-5 text-[14px] ${
                      isBestTotal ? "vc-btn-primary" : "vc-btn-secondary"
                    }`}
                  >
                    <span>
                      Beli di {MARKETPLACE_LABELS[item.offer.marketplace]}
                    </span>
                    <ExternalLink
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </a>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-normal text-vc-gray-dark">
                      Tautan afiliasi: komisi tidak menambah harga yang kamu bayar.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (isReportOpen) {
                          setOpenReportOfferId(null);
                        } else {
                          setOpenReportOfferId(item.offer.id);
                          setReportPriceText(String(item.cost.listedPrice));
                          setReportNote("");
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-vc-blue hover:underline cursor-pointer shrink-0"
                    >
                      <Flag size={13} strokeWidth={1.75} aria-hidden="true" />
                      <span>Laporkan perbedaan harga</span>
                    </button>
                  </div>

                  {/* Inline Report Price Difference Form */}
                  {isReportOpen && (
                    <form
                      onSubmit={(e) => handleSubmitPriceReport(e, item)}
                      className="border-t border-vc-hairline pt-4 space-y-3"
                    >
                      <p className="text-[13px] font-medium text-vc-ink">
                        Laporkan perbedaan harga · {item.store.name} (
                        {MARKETPLACE_LABELS[item.offer.marketplace]})
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <label
                            htmlFor={`report-price-${item.offer.id}`}
                            className="block text-[12px] font-normal text-vc-gray-dark"
                          >
                            Harga yang kamu lihat (Rp)
                          </label>
                          <input
                            id={`report-price-${item.offer.id}`}
                            type="number"
                            required
                            min={1000}
                            step={500}
                            value={reportPriceText}
                            onChange={(e) => setReportPriceText(e.target.value)}
                            className="vc-input font-num min-h-[40px] w-full px-3.5 text-[14px] font-medium"
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor={`report-note-${item.offer.id}`}
                            className="block text-[12px] font-normal text-vc-gray-dark"
                          >
                            Catatan singkat (opsional)
                          </label>
                          <input
                            id={`report-note-${item.offer.id}`}
                            type="text"
                            maxLength={120}
                            placeholder="Misal: promo sudah berakhir"
                            value={reportNote}
                            onChange={(e) => setReportNote(e.target.value)}
                            className="vc-input min-h-[40px] w-full px-3.5 text-[13px] font-normal"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          className="vc-btn-primary min-h-[38px] px-4 text-[13px]"
                        >
                          Kirim laporan
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenReportOfferId(null)}
                          className="vc-btn-secondary min-h-[38px] px-4 text-[13px]"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  )}

                  {reportConfirm && (
                    <p
                      role="status"
                      className="border-t border-vc-hairline pt-3 text-[13px] font-medium text-vc-ink"
                    >
                      {reportConfirm}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Summary Table inside Dense Frosted Panel */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="vc-table-wrapper vc-panel-dense"
        >
          <table className="w-full min-w-[580px] border-collapse text-left text-[13px] lg:text-[14px]">
            <caption
              id={tableCaptionId}
              className="border-b border-vc-hairline px-5 py-4 text-left text-[15px] font-bold text-vc-ink lg:px-6"
            >
              Ringkasan perbandingan komponen biaya ({COURIER_LABELS[courier]})
            </caption>
            <thead className="border-b border-vc-hairline text-[12px] lg:text-[13px] text-vc-gray-dark">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium lg:px-6 lg:py-3.5">
                  Toko
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium lg:px-5 lg:py-3.5">
                  Etalase
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium lg:px-5 lg:py-3.5">
                  Ongkir
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium lg:px-5 lg:py-3.5">
                  Layanan
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium lg:px-5 lg:py-3.5">
                  Voucher
                </th>
                <th scope="col" className="px-3 py-3 text-right font-medium lg:px-5 lg:py-3.5">
                  Total Bayar
                </th>
                <th scope="col" className="px-4 py-3 font-medium lg:px-6 lg:py-3.5">
                  Trust Score
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-vc-hairline">
              {computedOffers.map((item) => (
                <tr key={item.offer.id}>
                  <th
                    scope="row"
                    className="px-4 py-3 font-medium text-vc-ink lg:px-6 lg:py-3.5"
                  >
                    <Link
                      href={`/toko/${item.store.id}`}
                      className="hover:text-vc-blue"
                    >
                      {item.store.name}
                    </Link>
                    <span className="block text-[12px] font-normal text-vc-gray-dark">
                      {MARKETPLACE_LABELS[item.offer.marketplace]} · Dicek{" "}
                      {formatFullDateId(item.offer.checkedAt ?? "2026-12-12")}
                    </span>
                  </th>
                  <td className="font-num px-3 py-3 text-right font-normal text-vc-gray-dark whitespace-nowrap lg:px-5 lg:py-3.5">
                    {formatRupiah(item.cost.listedPrice)}
                  </td>
                  <td className="font-num px-3 py-3 text-right font-normal text-vc-gray-dark whitespace-nowrap lg:px-5 lg:py-3.5">
                    {item.cost.netShipping === 0
                      ? "Rp0"
                      : formatRupiah(item.cost.netShipping)}
                  </td>
                  <td className="font-num px-3 py-3 text-right font-normal text-vc-gray-dark whitespace-nowrap lg:px-5 lg:py-3.5">
                    {formatRupiah(item.cost.serviceFee)}
                  </td>
                  <td className="font-num px-3 py-3 text-right font-normal text-vc-gray-dark whitespace-nowrap lg:px-5 lg:py-3.5">
                    {item.cost.voucherDiscount > 0
                      ? `-${formatRupiah(item.cost.voucherDiscount)}`
                      : "Rp0"}
                  </td>
                  <td className="font-num px-3 py-3 text-right font-bold text-vc-ink whitespace-nowrap lg:px-5 lg:py-3.5">
                    {formatRupiah(item.cost.totalPrice)}
                    {item.cost.isProvisional && (
                      <span className="block text-[11px] font-normal text-vc-gray-dark">
                        Total sementara
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap lg:px-6 lg:py-3.5">
                    <TrustScoreBadge
                      score={item.store.trustScore}
                      band={item.store.trustBand}
                      bandLabel={item.store.trustBandLabel}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2-Column Section: 30-Day Price History + Price Watch Form */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-labelledby="history-heading"
          className="vc-panel-dense min-w-0 p-6 md:p-8 lg:col-span-7 space-y-5"
        >
          <div className="space-y-1">
            <h2
              id="history-heading"
              className="text-[22px] font-bold text-vc-ink"
            >
              Riwayat harga 30 hari
            </h2>
            <p className="text-[14px] font-normal text-vc-gray-dark">
              Pantau pola naik-turun total bayar agar tahu apakah promo saat ini benar-benar turun.
            </p>
          </div>

          <div
            role="group"
            aria-label="Pilih toko untuk grafik riwayat harga"
            className="flex flex-wrap gap-2 py-1"
          >
            {computedOffers.map((item) => {
              const active = item.offer.id === historyOffer.offer.id;
              return (
                <button
                  key={item.offer.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedHistoryOfferId(item.offer.id)}
                  className={`vc-control-lift min-h-[38px] rounded-full border-[1.5px] border-vc-ink px-4 text-[13px] font-medium cursor-pointer ${
                    active
                      ? "bg-vc-blue text-vc-white"
                      : "bg-vc-white/70 text-vc-ink hover:bg-vc-white"
                  }`}
                >
                  {item.store.name}
                </button>
              );
            })}
          </div>

          <PriceHistoryChart
            points={historyOffer.offer.priceHistory}
            storeName={historyOffer.store.name}
          />
        </section>

        <section
          id="pantau-harga"
          aria-labelledby="watch-heading"
          className="vc-panel-dense min-w-0 p-6 md:p-8 lg:col-span-5 space-y-5"
        >
          <div className="space-y-1">
            <h2 id="watch-heading" className="text-[22px] font-bold text-vc-ink">
              Pantau harga
            </h2>
            <p className="text-[14px] font-normal leading-[1.6] text-vc-gray-dark">
              Tetapkan target total bayar kamu. Setiap kali membuka halaman Pantauan, VeriCart
              otomatis membandingkan total termurah saat ini dengan target kamu.
            </p>
          </div>

          <form onSubmit={handleSaveAlert} noValidate className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor={targetInputId}
                className="block text-[14px] font-medium text-vc-ink"
              >
                Target total bayar (Rupiah)
              </label>
              <p
                id={targetHintId}
                className="text-[13px] font-normal text-vc-gray-dark"
              >
                Total terbaik saat ini:{" "}
                <span className="font-num font-medium text-vc-ink">
                  {formatRupiah(bestOffer.cost.totalPrice)}
                </span>
                . Masukkan angka antara Rp10.000 sampai Rp50.000.000.
              </p>
              <input
                id={targetInputId}
                type="number"
                required
                min={10000}
                max={50000000}
                step={5000}
                value={targetValue}
                onChange={(e) => {
                  setTargetValue(e.target.value);
                  setSavedNotice(null);
                }}
                onBlur={() => setTouched(true)}
                aria-invalid={showTargetError ? "true" : "false"}
                aria-describedby={
                  showTargetError
                    ? `${targetHintId} ${targetErrorId}`
                    : targetHintId
                }
                className={`vc-input font-num min-h-[46px] w-full px-5 text-[15px] font-medium ${
                  showTargetError ? "user-invalid-fallback" : ""
                }`}
              />
              {showTargetError && (
                <p
                  id={targetErrorId}
                  className="text-[13px] font-medium text-vc-ink"
                >
                  Masukkan nominal target yang valid minimal Rp10.000.
                </p>
              )}
            </div>

            <fieldset className="space-y-1">
              <legend className="text-[14px] font-medium text-vc-ink pb-2">
                Kanal notifikasi
              </legend>

              <div className="divide-y divide-vc-hairline border-y border-vc-hairline text-[14px]">
                <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                  <span className="inline-flex items-center gap-3">
                    <input
                      type="radio"
                      name="alert-channel"
                      value="in_app"
                      checked={channel === "in_app"}
                      onChange={() => setChannel("in_app")}
                      className="vc-radio shrink-0"
                    />
                    <span className="font-medium text-vc-ink">
                      Notifikasi di aplikasi
                    </span>
                  </span>
                  <span className="text-[12px] font-medium text-vc-blue">
                    Aktif
                  </span>
                </label>

                <label className="flex items-center justify-between gap-3 py-3 opacity-65">
                  <span className="inline-flex items-center gap-3">
                    <input
                      type="radio"
                      name="alert-channel"
                      value="telegram"
                      disabled
                      className="vc-radio shrink-0"
                    />
                    <span className="font-normal text-vc-ink">Telegram</span>
                  </span>
                  <span className="text-[12px] font-normal text-vc-gray-dark">
                    Segera tersedia
                  </span>
                </label>

                <label className="flex items-center justify-between gap-3 py-3 opacity-65">
                  <span className="inline-flex items-center gap-3">
                    <input
                      type="radio"
                      name="alert-channel"
                      value="whatsapp"
                      disabled
                      className="vc-radio shrink-0"
                    />
                    <span className="font-normal text-vc-ink">WhatsApp</span>
                  </span>
                  <span className="text-[12px] font-normal text-vc-gray-dark">
                    Segera tersedia
                  </span>
                </label>
              </div>
            </fieldset>

            <button
              type="submit"
              className="vc-btn-primary w-full px-5 text-[14px]"
            >
              <Bell size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>
                {existingAlert
                  ? "Perbarui target pantauan"
                  : "Simpan pantauan harga"}
              </span>
            </button>
          </form>

          {savedNotice && (
            <div
              role="status"
              aria-live="polite"
              className="border-t border-vc-hairline pt-4 text-[13px] text-vc-ink space-y-2"
            >
              <p className="font-normal">{savedNotice}</p>
              <Link
                href="/pantauan"
                className="inline-block font-medium text-vc-blue hover:underline"
              >
                Buka halaman Pantauan
              </Link>
            </div>
          )}

          <p className="border-t border-vc-hairline pt-4 text-[12px] font-normal leading-relaxed text-vc-gray-dark">
            Semua penawaran diurutkan berdasarkan total biaya bayar. Komisi afiliasi tidak pernah
            mengubah posisi toko.
          </p>
        </section>
      </div>
    </div>
  );
}
