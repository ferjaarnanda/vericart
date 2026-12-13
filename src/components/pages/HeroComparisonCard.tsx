"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Truck } from "lucide-react";
import {
  COURIER_LABELS,
  computeTotalCost,
  formatRatingId,
  formatRupiah,
  MARKETPLACE_LABELS,
  type ComputedOffer,
  type CourierType,
} from "@/lib/engine";
import { ReceiptBreakdown } from "@/components/ui/ReceiptBreakdown";

const COURIERS: CourierType[] = ["hemat", "reguler", "next_day"];

interface HeroComparisonCardProps {
  productName: string;
  productSlug: string;
  offerItem: ComputedOffer;
  competingBestTotal: number;
  competingStoreName: string;
}

export function HeroComparisonCard({
  productName,
  productSlug,
  offerItem,
  competingBestTotal,
  competingStoreName,
}: HeroComparisonCardProps) {
  const [courier, setCourier] = useState<CourierType>("reguler");

  const cost = useMemo(
    () => computeTotalCost(offerItem.offer, courier),
    [offerItem.offer, courier]
  );

  const extraVsCompeting = cost.totalPrice - competingBestTotal;

  return (
    <div className="vc-panel p-6 sm:p-8 space-y-6">
      {/* Header + Courier Toggle */}
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-[13px] font-normal text-vc-gray-dark">
            Contoh perhitungan biaya akhir · {MARKETPLACE_LABELS[offerItem.offer.marketplace]}
          </p>
          <p className="text-[18px] font-bold leading-snug text-vc-ink">
            {productName}
          </p>
          <p className="text-[13px] font-normal text-vc-gray-dark">
            {offerItem.store.name} · Rating{" "}
            <span className="font-num">
              {formatRatingId(offerItem.store.averageRating)}
            </span>{" "}
            · {offerItem.store.city}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-vc-ink">
            <Truck size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Pilih kurir</span>
          </span>
          <div
            role="radiogroup"
            aria-label="Pilih kurir pengiriman pada struk contoh"
            className="vc-control-outline inline-flex items-center gap-0.5 rounded-full bg-vc-white/75 p-1"
          >
            {COURIERS.map((c) => {
              const active = courier === c;
              return (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setCourier(c)}
                  className={`min-h-[34px] whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-vc-blue text-vc-white"
                      : "text-vc-ink hover:bg-vc-white"
                  }`}
                >
                  {COURIER_LABELS[c]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ONE Printed Receipt directly on the panel */}
      <div className="border-y border-vc-hairline py-5">
        <ReceiptBreakdown cost={cost} highlightLowest />
      </div>

      {/* Plain Ink Summary + Link */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] font-normal text-vc-ink">
          {extraVsCompeting > 0 ? (
            <>
              Total dengan {COURIER_LABELS[courier]} lebih mahal{" "}
              <span className="font-num font-medium">
                {formatRupiah(extraVsCompeting)}
              </span>{" "}
              dari {competingStoreName} ({formatRupiah(competingBestTotal)}).
            </>
          ) : (
            <>
              Ganti kurir di atas untuk melihat perubahan ongkir dan total bayar
              secara langsung.
            </>
          )}
        </p>
        <Link
          href={`/produk/${productSlug}`}
          className="text-[14px] font-medium text-vc-blue hover:underline shrink-0"
        >
          Lihat detail produk
        </Link>
      </div>
    </div>
  );
}
