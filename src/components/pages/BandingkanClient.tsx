"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RotateCcw } from "lucide-react";
import {
  formatRupiah,
  formatSignedRupiah,
  type CostBreakdown,
} from "@/lib/engine";
import { ReceiptBreakdown } from "@/components/ui/ReceiptBreakdown";

interface CustomOfferInput {
  storeName: string;
  listedPrice: string;
  shippingFee: string;
  serviceFee: string;
  voucherDiscount: string;
  importFee: string;
}

const DEFAULT_OFFER_A: CustomOfferInput = {
  storeName: "Shopee Mall",
  listedPrice: "4199000",
  shippingFee: "0",
  serviceFee: "0",
  voucherDiscount: "0",
  importFee: "0",
};

const DEFAULT_OFFER_B: CustomOfferInput = {
  storeName: "Amazon Global",
  listedPrice: "3699000",
  shippingFee: "242000",
  serviceFee: "0",
  voucherDiscount: "0",
  importFee: "541000",
};

const EMPTY_OFFER_A: CustomOfferInput = {
  storeName: "Toko A",
  listedPrice: "0",
  shippingFee: "0",
  serviceFee: "0",
  voucherDiscount: "0",
  importFee: "0",
};

const EMPTY_OFFER_B: CustomOfferInput = {
  storeName: "Toko B",
  listedPrice: "0",
  shippingFee: "0",
  serviceFee: "0",
  voucherDiscount: "0",
  importFee: "0",
};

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

export function BandingkanClient() {
  const searchParams = useSearchParams();
  const preset = searchParams.get("preset");

  const [offerA, setOfferA] = useState<CustomOfferInput>(
    preset === "kosong" ? EMPTY_OFFER_A : DEFAULT_OFFER_A
  );
  const [offerB, setOfferB] = useState<CustomOfferInput>(
    preset === "kosong" ? EMPTY_OFFER_B : DEFAULT_OFFER_B
  );

  const costA = useMemo(() => buildManualBreakdown(offerA), [offerA]);
  const costB = useMemo(() => buildManualBreakdown(offerB), [offerB]);

  const diff = Math.abs(costA.totalPrice - costB.totalPrice);
  const aWins = costA.totalPrice < costB.totalPrice;
  const bWins = costB.totalPrice < costA.totalPrice;
  const isTie = costA.totalPrice === costB.totalPrice;

  const nameA = offerA.storeName.trim() || "Penawaran 1";
  const nameB = offerB.storeName.trim() || "Penawaran 2";

  const renderFormColumn = (
    idPrefix: string,
    title: string,
    value: CustomOfferInput,
    onChange: (next: CustomOfferInput) => void,
    cost: CostBreakdown,
    isWinner: boolean
  ) => (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-bold text-vc-ink">{title}</h2>
        {isWinner && !isTie && (
          <span className="rounded-full border-[1.5px] border-vc-ink bg-vc-blue px-3 py-0.5 text-[12px] font-medium text-vc-white">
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
            placeholder="Misal: Shopee Mall"
            className="vc-input min-h-[44px] w-full px-4 text-[14px] font-normal"
          />
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="space-y-1">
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
              value={value.listedPrice}
              onChange={(e) =>
                onChange({ ...value, listedPrice: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full px-4 text-[14px] font-medium"
            />
          </div>

          <div className="space-y-1">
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
              value={value.shippingFee}
              onChange={(e) =>
                onChange({ ...value, shippingFee: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full px-4 text-[14px] font-medium"
            />
          </div>

          <div className="space-y-1">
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
              value={value.serviceFee}
              onChange={(e) =>
                onChange({ ...value, serviceFee: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full px-4 text-[14px] font-medium"
            />
          </div>

          <div className="space-y-1">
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
              value={value.voucherDiscount}
              onChange={(e) =>
                onChange({ ...value, voucherDiscount: e.target.value })
              }
              className="vc-input font-num min-h-[44px] w-full px-4 text-[14px] font-medium"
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
            value={value.importFee}
            onChange={(e) => onChange({ ...value, importFee: e.target.value })}
            className="vc-input font-num min-h-[44px] w-full px-4 text-[14px] font-medium"
          />
        </div>
      </div>

      <div className="border-t border-vc-hairline pt-5">
        <ReceiptBreakdown cost={cost} highlightLowest={isWinner} compact />
      </div>
    </div>
  );

  return (
    <div className="vc-container pt-[112px] pb-16 md:pt-[124px] md:pb-24 space-y-10">
      {/* Page Title directly over fixed wallpaper */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-[32px] sm:text-[40px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
            Bandingkan sendiri
          </h1>
          <p className="text-[15px] font-normal leading-[1.6] text-white/85">
            Masukkan dua penawaran dari Shopee, Tokopedia, atau toko global.
            Semua dihitung langsung di browser tanpa perlu akun atau alamat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setOfferA(DEFAULT_OFFER_A);
              setOfferB(DEFAULT_OFFER_B);
            }}
            className="vc-btn-secondary px-4 text-[13px]"
          >
            Contoh Sony WH-1000XM5
          </button>
          <button
            type="button"
            onClick={() => {
              setOfferA(EMPTY_OFFER_A);
              setOfferB(EMPTY_OFFER_B);
            }}
            className="vc-btn-secondary px-4 text-[13px]"
          >
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Kosongkan</span>
          </button>
        </div>
      </header>

      {/* Live Verdict Strip */}
      <section
        aria-live="polite"
        className="vc-panel-dense p-6 md:p-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
      >
        <div className="space-y-1">
          <p className="text-[13px] font-normal text-vc-gray-dark">
            Hasil perbandingan biaya akhir
          </p>
          {isTie ? (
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
          <p className="font-num text-[14px] font-normal text-vc-gray-dark">
            {nameA}: {formatRupiah(costA.totalPrice)} (
            {formatSignedRupiah(costA.deltaVsListed)} dari etalase) · {nameB}:{" "}
            {formatRupiah(costB.totalPrice)} (
            {formatSignedRupiah(costB.deltaVsListed)} dari etalase)
          </p>
        </div>

        <Link href="/cari" className="vc-btn-secondary px-5 text-[14px] shrink-0">
          Lihat katalog 18 produk
        </Link>
      </section>

      {/* Two Side-by-Side Forms + Live Receipts inside ONE Frosted Panel */}
      <section className="vc-panel-dense p-6 md:p-8">
        <div className="grid divide-y divide-vc-hairline lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="pb-8 lg:pb-0 lg:pr-8">
            {renderFormColumn(
              "offer-a",
              "Penawaran 1",
              offerA,
              setOfferA,
              costA,
              aWins
            )}
          </div>
          <div className="pt-8 lg:pt-0 lg:pl-8">
            {renderFormColumn(
              "offer-b",
              "Penawaran 2",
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
