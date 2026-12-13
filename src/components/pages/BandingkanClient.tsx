"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Link2, RotateCcw } from "lucide-react";
import {
  formatRupiah,
  formatSignedRupiah,
  type CostBreakdown,
} from "@/lib/engine";
import { getOfferSourceProvider } from "@/lib/providers/offer-source";
import { ReceiptBreakdown } from "@/components/ui/ReceiptBreakdown";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ProductImage } from "@/components/ui/ProductImage";
import {
  CatalogCombobox,
  type CatalogComboboxItem,
} from "@/components/ui/CatalogCombobox";

export interface CatalogCompareOffer {
  storeName: string;
  listedPrice: number;
  shippingFee: number;
  serviceFee: number;
  voucherDiscount: number;
  importFee: number;
  totalPrice: number;
}

export interface CatalogCompareEntry {
  slug: string;
  name: string;
  categoryLabel: string;
  lowestTotal: number;
  offerA: CatalogCompareOffer;
  offerB: CatalogCompareOffer;
  globalCompareOffer?: CatalogCompareOffer;
}

interface CustomOfferInput {
  storeName: string;
  listedPrice: string;
  shippingFee: string;
  serviceFee: string;
  voucherDiscount: string;
  importFee: string;
}

const EMPTY_OFFER_A: CustomOfferInput = {
  storeName: "",
  listedPrice: "",
  shippingFee: "0",
  serviceFee: "0",
  voucherDiscount: "0",
  importFee: "0",
};

const EMPTY_OFFER_B: CustomOfferInput = {
  storeName: "",
  listedPrice: "",
  shippingFee: "0",
  serviceFee: "0",
  voucherDiscount: "0",
  importFee: "0",
};

function offerToInput(o: CatalogCompareOffer): CustomOfferInput {
  return {
    storeName: o.storeName,
    listedPrice: String(o.listedPrice),
    shippingFee: String(o.shippingFee),
    serviceFee: String(o.serviceFee),
    voucherDiscount: String(o.voucherDiscount),
    importFee: String(o.importFee),
  };
}

function toNum(raw: string): number {
  const n = Number(raw.replace(/[^\d]/g, ""));
  return Number.isNaN(n) || n < 0 ? 0 : Math.round(n);
}

function buildManualBreakdown(input: CustomOfferInput): CostBreakdown {
  const listedPrice = toNum(input.listedPrice);
  const netShipping = toNum(input.shippingFee);
  const serviceFee = toNum(input.serviceFee);
  const importFee = toNum(input.importFee);
  const voucherDiscount = toNum(input.voucherDiscount);
  const totalPrice = Math.max(
    0,
    listedPrice + netShipping + serviceFee + importFee - voucherDiscount
  );

  return {
    listedPrice,
    courier: "reguler",
    courierLabel: "Reguler",
    baseShipping: netShipping,
    freeShippingSubsidy: 0,
    freeShippingApplied: netShipping === 0,
    freeShippingNote:
      netShipping === 0 ? "Ongkir Rp0" : `Ongkir ${formatRupiah(netShipping)}`,
    netShipping,
    serviceFee,
    importFee,
    voucherApplied: voucherDiscount > 0,
    voucherCode: null,
    voucherDiscount,
    voucherNote:
      voucherDiscount > 0
        ? `Potongan voucher ${formatRupiah(voucherDiscount)}`
        : "Tanpa voucher",
    totalPrice,
    deltaVsListed: totalPrice - listedPrice,
    estimatedDays: [2, 4],
    isProvisional: false,
  };
}

interface BandingkanClientProps {
  catalogEntries: CatalogCompareEntry[];
}

function PresetQuerySync({
  onPreset,
}: {
  onPreset: (preset: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const preset = searchParams.get("preset");
  const appliedRef = useRef<string | null>(null);

  useEffect(() => {
    if (preset && appliedRef.current !== preset) {
      appliedRef.current = preset;
      onPreset(preset);
    }
  }, [preset, onPreset]);

  return null;
}

function BandingkanContent({ catalogEntries }: BandingkanClientProps) {
  const featuredEntry = useMemo(
    () =>
      catalogEntries.find((c) => c.slug === "sony-wh-1000xm5-featured") ?? null,
    [catalogEntries]
  );

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [offerA, setOfferA] = useState<CustomOfferInput>(EMPTY_OFFER_A);
  const [offerB, setOfferB] = useState<CustomOfferInput>(EMPTY_OFFER_B);

  const applyPreset = useCallback(
    (preset: string | null) => {
      if (preset === "sony-xm5" && featuredEntry) {
        setSelectedSlug(featuredEntry.slug);
        setOfferA(offerToInput(featuredEntry.offerA));
        setOfferB(
          offerToInput(featuredEntry.globalCompareOffer ?? featuredEntry.offerB)
        );
      }
    },
    [featuredEntry]
  );

  // "Tempel link produk" state
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTarget, setLinkTarget] = useState<"A" | "B">("A");
  const [linkChecking, setLinkChecking] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState<{
    status: "ok" | "unsupported" | "invalid";
    marketplace?: string;
    message: string;
  } | null>(null);

  const selectedEntry = useMemo(
    () => catalogEntries.find((c) => c.slug === selectedSlug) ?? null,
    [catalogEntries, selectedSlug]
  );

  const comboboxItems = useMemo<CatalogComboboxItem[]>(
    () =>
      catalogEntries.map((entry) => ({
        id: entry.slug,
        label: entry.name,
        group: entry.categoryLabel,
        priceLabel: formatRupiah(entry.lowestTotal),
        imageSlug: entry.slug,
      })),
    [catalogEntries]
  );

  const fillFromEntry = (entry: CatalogCompareEntry) => {
    setSelectedSlug(entry.slug);
    setOfferA(offerToInput(entry.offerA));
    setOfferB(offerToInput(entry.offerB));
  };

  const clearAll = () => {
    setSelectedSlug(null);
    setOfferA(EMPTY_OFFER_A);
    setOfferB(EMPTY_OFFER_B);
    setLinkUrl("");
    setLinkFeedback(null);
  };

  const handleResolveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = linkUrl.trim();
    if (!cleaned) {
      setLinkFeedback({
        status: "invalid",
        message: "Tempel alamat URL produk terlebih dahulu.",
      });
      return;
    }

    setLinkChecking(true);
    try {
      const provider = getOfferSourceProvider();
      const res = await provider.resolveFromUrl(cleaned);

      if (!res.marketplace && res.status === "unsupported") {
        setLinkFeedback({
          status: "invalid",
          message:
            "Format tautan tidak dikenali. Pastikan menyertakan domain marketplace (mis. https://...).",
        });
        return;
      }

      const applyOffer = (prev: CustomOfferInput): CustomOfferInput => {
        if (res.status === "ok" && res.offer) {
          return {
            storeName:
              res.offer.storeName ?? res.marketplace ?? prev.storeName,
            listedPrice:
              typeof res.offer.listedPrice === "number"
                ? String(res.offer.listedPrice)
                : prev.listedPrice,
            shippingFee:
              typeof res.offer.shippingFee === "number"
                ? String(res.offer.shippingFee)
                : prev.shippingFee,
            serviceFee:
              typeof res.offer.serviceFee === "number"
                ? String(res.offer.serviceFee)
                : prev.serviceFee,
            voucherDiscount:
              typeof res.offer.voucherDiscount === "number"
                ? String(res.offer.voucherDiscount)
                : prev.voucherDiscount,
            importFee:
              typeof res.offer.importFee === "number"
                ? String(res.offer.importFee)
                : prev.importFee,
          };
        }
        return {
          ...prev,
          storeName: prev.storeName.trim()
            ? prev.storeName
            : (res.marketplace ?? prev.storeName),
        };
      };

      if (linkTarget === "A") {
        setOfferA(applyOffer);
      } else {
        setOfferB(applyOffer);
      }

      if (res.status === "ok" && res.offer) {
        setLinkFeedback({
          status: "ok",
          marketplace: res.marketplace,
          message: `Harga dan ongkir dari ${
            res.marketplace ?? "tautan"
          } otomatis diisikan ke Penawaran ${linkTarget}.`,
        });
      } else {
        setLinkFeedback({
          status: "unsupported",
          marketplace: res.marketplace,
          message:
            "Harga dari tautan belum diambil otomatis. Isi harga secara manual.",
        });
      }
    } finally {
      setLinkChecking(false);
    }
  };

  const costA = useMemo(() => buildManualBreakdown(offerA), [offerA]);
  const costB = useMemo(() => buildManualBreakdown(offerB), [offerB]);

  const hasAnyValue = costA.listedPrice > 0 || costB.listedPrice > 0;
  const diff = Math.abs(costA.totalPrice - costB.totalPrice);
  const aWins = hasAnyValue && costA.totalPrice < costB.totalPrice;
  const bWins = hasAnyValue && costB.totalPrice < costA.totalPrice;
  const isTie = hasAnyValue && costA.totalPrice === costB.totalPrice;

  const nameA = offerA.storeName.trim() || "Penawaran A";
  const nameB = offerB.storeName.trim() || "Penawaran B";

  const renderFormColumn = (
    idPrefix: string,
    title: string,
    value: CustomOfferInput,
    onChange: (next: CustomOfferInput) => void,
    cost: CostBreakdown,
    isWinner: boolean
  ) => (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-bold text-vc-ink">{title}</h2>
        {isWinner && !isTie && (
          <span className="rounded-full border border-vc-blue-dark bg-vc-blue px-3 py-0.5 text-[12px] font-medium text-vc-white">
            Total Terendah
          </span>
        )}
      </div>

      <div className="space-y-3.5">
        <div className="space-y-1">
          <label
            htmlFor={`${idPrefix}-store`}
            className="block text-[13px] font-medium text-vc-ink"
          >
            Nama toko / marketplace
          </label>
          <input
            id={`${idPrefix}-store`}
            type="text"
            value={value.storeName}
            onChange={(e) => onChange({ ...value, storeName: e.target.value })}
            placeholder="Misal: Toko Resmi A"
            className="vc-input min-h-[44px] w-full min-w-0 px-4 text-[14px] font-normal"
          />
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1 min-w-0">
            <label
              htmlFor={`${idPrefix}-price`}
              className="block text-[13px] font-medium text-vc-ink"
            >
              Harga etalase (Rp)
            </label>
            <input
              id={`${idPrefix}-price`}
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              placeholder="0"
              value={value.listedPrice}
              onChange={(e) =>
                onChange({ ...value, listedPrice: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full min-w-0 px-4 text-[14px] font-medium"
            />
          </div>

          <div className="space-y-1 min-w-0">
            <label
              htmlFor={`${idPrefix}-ship`}
              className="block text-[13px] font-medium text-vc-ink"
            >
              Ongkir (Rp)
            </label>
            <input
              id={`${idPrefix}-ship`}
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              placeholder="0"
              value={value.shippingFee}
              onChange={(e) =>
                onChange({ ...value, shippingFee: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full min-w-0 px-4 text-[14px] font-medium"
            />
          </div>

          <div className="space-y-1 min-w-0">
            <label
              htmlFor={`${idPrefix}-service`}
              className="block text-[13px] font-medium text-vc-ink"
            >
              Biaya layanan (Rp)
            </label>
            <input
              id={`${idPrefix}-service`}
              type="number"
              min={0}
              step={500}
              inputMode="numeric"
              placeholder="0"
              value={value.serviceFee}
              onChange={(e) =>
                onChange({ ...value, serviceFee: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full min-w-0 px-4 text-[14px] font-medium"
            />
          </div>

          <div className="space-y-1 min-w-0">
            <label
              htmlFor={`${idPrefix}-voucher`}
              className="block text-[13px] font-medium text-vc-ink"
            >
              Voucher (Rp)
            </label>
            <input
              id={`${idPrefix}-voucher`}
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              placeholder="0"
              value={value.voucherDiscount}
              onChange={(e) =>
                onChange({ ...value, voucherDiscount: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full min-w-0 px-4 text-[14px] font-medium"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor={`${idPrefix}-import`}
            className="block text-[13px] font-medium text-vc-ink"
          >
            Estimasi pungutan impor — opsional (Rp)
          </label>
          <input
            id={`${idPrefix}-import`}
            type="number"
            min={0}
            step={1000}
            inputMode="numeric"
            placeholder="0"
            value={value.importFee}
            onChange={(e) => onChange({ ...value, importFee: e.target.value })}
            className="vc-input font-num min-h-[44px] w-full min-w-0 px-4 text-[14px] font-medium"
          />
        </div>
      </div>

      <div className="border-t border-vc-hairline pt-5">
        <ReceiptBreakdown cost={cost} highlightLowest={isWinner} compact />
      </div>
    </div>
  );

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-8">
      <Suspense fallback={null}>
        <PresetQuerySync onPreset={applyPreset} />
      </Suspense>
      {/* Page Title directly over fixed wallpaper */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
            Bandingkan sendiri
          </h1>
          <p className="text-[15px] font-normal leading-[1.6] text-white/85">
            Masukkan dua penawaran dari berbagai toko online atau toko global,
            isi cepat dari katalog, atau tempel tautan produk. Semua dihitung
            langsung di browser tanpa akun atau alamat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={clearAll}
            className="vc-btn-secondary px-4 text-[13px]"
          >
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Kosongkan</span>
          </button>
        </div>
      </header>

      {/* Catalog Autofill + Link Paste Helper Panel */}
      <section
        aria-label="Isi cepat dari katalog atau tautan produk"
        className="vc-panel-dense p-6 md:p-8 space-y-6"
      >
        {/* 1. Searchable Catalog Combobox */}
        <div className="space-y-3">
          <CatalogCombobox
            items={comboboxItems}
            selectedId={selectedSlug}
            onSelect={(item) => {
              const found = catalogEntries.find((c) => c.slug === item.id);
              if (found) fillFromEntry(found);
            }}
            label="Pilih dari katalog VeriCart"
            placeholder="Ketik nama produk untuk isi otomatis dua penawaran termurah..."
            grouped
          />

          {selectedEntry && (
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between text-[13px]">
              <div className="flex items-center gap-3 min-w-0">
                <ProductImage
                  slug={selectedEntry.slug}
                  alt={selectedEntry.name}
                  size="sm"
                />
                <p className="font-normal text-vc-gray-dark min-w-0">
                  Diisi dari katalog:{" "}
                  <span className="font-medium text-vc-ink">
                    {selectedEntry.name}
                  </span>
                  . Ubah angka sesukamu.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fillFromEntry(selectedEntry)}
                  className="vc-btn-secondary min-h-[36px] px-3.5 text-[12px]"
                >
                  Isi ulang dari katalog
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="vc-btn-secondary min-h-[36px] px-3.5 text-[12px]"
                >
                  Kosongkan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 2. Tempel link produk (OfferSourceProvider) */}
        <form
          onSubmit={handleResolveUrl}
          className="border-t border-vc-hairline pt-5 space-y-3"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label
              htmlFor="paste-product-url"
              className="text-[13px] font-medium text-vc-ink"
            >
              Tempel link produk
            </label>
            <div
              role="radiogroup"
              aria-label="Target kolom untuk tautan produk"
              className="vc-control-outline inline-flex self-start rounded-full bg-vc-white/80 p-0.5"
            >
              {(["A", "B"] as const).map((slot) => {
                const active = linkTarget === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setLinkTarget(slot)}
                    className={`min-h-[30px] rounded-full px-3 text-[12px] font-medium cursor-pointer transition-colors ${
                      active
                        ? "bg-vc-blue text-vc-white border border-vc-blue-dark"
                        : "border border-transparent text-vc-ink hover:bg-vc-white"
                    }`}
                  >
                    Penawaran {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center min-w-0">
            <div className="relative w-full min-w-0 sm:w-auto sm:flex-1 sm:basis-[240px]">
              <Link2
                size={16}
                strokeWidth={1.75}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-vc-gray-dark"
              />
              <input
                id="paste-product-url"
                type="text"
                inputMode="url"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  if (linkFeedback) setLinkFeedback(null);
                }}
                placeholder="Tempel tautan produk dari berbagai toko online (mis. https://...)"
                className="vc-input min-h-[44px] w-full min-w-0 pl-10 pr-4 text-[14px] font-normal"
              />
            </div>
            <button
              type="submit"
              disabled={linkChecking}
              className="vc-btn-secondary px-5 text-[14px] shrink-0 w-full sm:w-auto"
            >
              {linkChecking ? "Memeriksa..." : "Deteksi tautan"}
            </button>
          </div>

          {linkFeedback && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center gap-2.5 text-[13px]"
            >
              {linkFeedback.marketplace && (
                <span className="vc-control-outline inline-flex items-center rounded-full bg-vc-blue-soft/45 px-3 py-0.5 text-[12px] font-medium text-vc-ink">
                  {linkFeedback.marketplace}
                </span>
              )}
              <p className="font-normal text-vc-gray-dark">
                {linkFeedback.message}
              </p>
            </div>
          )}
        </form>
      </section>

      {/* Live Verdict Strip */}
      <section
        aria-live="polite"
        className="vc-panel-dense p-6 md:p-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
      >
        <div className="space-y-1 min-w-0">
          <p className="text-[13px] font-normal text-vc-gray-dark">
            Hasil perbandingan biaya akhir
          </p>
          {!hasAnyValue ? (
            <p className="text-[20px] sm:text-[24px] font-bold leading-snug text-vc-ink">
              Pilih produk dari katalog di atas atau ketik angka dua penawaran
              untuk melihat selisih totalnya.
            </p>
          ) : isTie ? (
            <p className="text-[22px] sm:text-[26px] font-bold text-vc-ink">
              Kedua penawaran memiliki total bayar sama (
              <span className="font-num">{formatRupiah(costA.totalPrice)}</span>
              ).
            </p>
          ) : (
            <p className="text-[22px] sm:text-[26px] font-bold leading-snug text-vc-ink">
              <span className="text-vc-blue">{aWins ? nameA : nameB}</span>{" "}
              lebih murah{" "}
              <span className="font-num">{formatRupiah(diff)}</span> dibanding{" "}
              {aWins ? nameB : nameA}.
            </p>
          )}
          {hasAnyValue && (
            <p className="font-num text-[14px] font-normal text-vc-gray-dark">
              {nameA}: {formatRupiah(costA.totalPrice)} (
              {formatSignedRupiah(costA.deltaVsListed)} dari etalase) · {nameB}:{" "}
              {formatRupiah(costB.totalPrice)} (
              {formatSignedRupiah(costB.deltaVsListed)} dari etalase)
            </p>
          )}
        </div>

        <Link
          href="/cari"
          className="vc-btn-secondary px-5 text-[14px] shrink-0 self-start md:self-auto"
        >
          Lihat katalog produk
        </Link>
      </section>

      {/* Two Side-by-Side Forms + Live Receipts inside ONE Frosted Panel */}
      <section className="vc-panel-dense p-6 md:p-8">
        <div className="grid divide-y divide-vc-hairline lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="pb-8 lg:pb-0 lg:pr-8 min-w-0">
            {renderFormColumn(
              "offer-a",
              "Penawaran A",
              offerA,
              setOfferA,
              costA,
              aWins
            )}
          </div>
          <div className="pt-8 lg:pt-0 lg:pl-8 min-w-0">
            {renderFormColumn(
              "offer-b",
              "Penawaran B",
              offerB,
              setOfferB,
              costB,
              bWins
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export function BandingkanClient(props: BandingkanClientProps) {
  return (
    <RequireAuth>
      <BandingkanContent {...props} />
    </RequireAuth>
  );
}
