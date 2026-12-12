"use client";

import { useState } from "react";
import { formatRupiah, MARKETPLACE_LABELS } from "@/lib/engine";
import type { FeaturedCaseResponse } from "@/lib/providers";
import { ReceiptBreakdown } from "@/components/ui/ReceiptBreakdown";

interface HeroComparisonCardProps {
  featuredCase: FeaturedCaseResponse;
}

export function HeroComparisonCard({ featuredCase }: HeroComparisonCardProps) {
  const [compareTarget, setCompareTarget] = useState<"global" | "tokopedia">(
    "global"
  );

  const shopeeOffer =
    featuredCase.offers.find((o) => o.offer.marketplace === "shopee") ??
    featuredCase.offers[0];
  const tokopediaOffer =
    featuredCase.offers.find((o) => o.offer.marketplace === "tokopedia") ??
    featuredCase.offers[1];
  const globalOffer =
    featuredCase.offers.find((o) => o.offer.marketplace === "global") ??
    featuredCase.offers[2];

  const rightOffer =
    compareTarget === "global" ? globalOffer : tokopediaOffer;
  const listedDiff =
    shopeeOffer.cost.listedPrice - rightOffer.cost.listedPrice;
  const totalDiff =
    rightOffer.cost.totalPrice - shopeeOffer.cost.totalPrice;

  return (
    <div className="vc-panel p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1 min-w-0">
          <p className="text-[13px] font-normal text-vc-gray-dark">
            Contoh perbandingan · Kasus utama
          </p>
          <p className="text-[18px] font-bold leading-snug text-vc-ink">
            {featuredCase.name}
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Bandingkan Shopee Mall dengan"
          className="inline-flex shrink-0 self-start items-center gap-0.5 rounded-full border-[1.5px] border-vc-ink bg-vc-white/75 p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={compareTarget === "global"}
            onClick={() => setCompareTarget("global")}
            className={`min-h-[34px] whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors cursor-pointer ${
              compareTarget === "global"
                ? "bg-vc-blue text-vc-white"
                : "text-vc-ink hover:bg-vc-white"
            }`}
          >
            Amazon Global
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={compareTarget === "tokopedia"}
            onClick={() => setCompareTarget("tokopedia")}
            className={`min-h-[34px] whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors cursor-pointer ${
              compareTarget === "tokopedia"
                ? "bg-vc-blue text-vc-white"
                : "text-vc-ink hover:bg-vc-white"
            }`}
          >
            Tokopedia
          </button>
        </div>
      </div>

      {/* Two Printed Receipts directly on the panel, separated by ink hairline */}
      <div className="grid divide-y divide-vc-hairline border-y border-vc-hairline sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="min-w-0 py-5 sm:py-6 sm:pr-5 flex flex-col justify-between space-y-5">
          <div className="space-y-1.5">
            <p className="text-[12px] font-normal text-vc-gray-dark">
              Total terendah · {MARKETPLACE_LABELS[shopeeOffer.marketplace]}
            </p>
            <p className="text-[15px] font-bold text-vc-ink">
              {shopeeOffer.storeName}
            </p>
            <p className="text-[12px] font-normal text-vc-gray-dark">
              {shopeeOffer.badge} · {shopeeOffer.city}
            </p>
          </div>

          <ReceiptBreakdown cost={shopeeOffer.cost} highlightLowest compact />
        </div>

        <div className="min-w-0 py-5 sm:py-6 sm:pl-5 flex flex-col justify-between space-y-5">
          <div className="space-y-1.5">
            <p className="text-[12px] font-normal text-vc-gray-dark">
              {compareTarget === "global"
                ? "Etalase termurah"
                : "Alternatif resmi"}{" "}
              · {MARKETPLACE_LABELS[rightOffer.marketplace]}
            </p>
            <p className="text-[15px] font-bold text-vc-ink">
              {rightOffer.storeName}
            </p>
            <p className="text-[12px] font-normal text-vc-gray-dark">
              {rightOffer.badge} · {rightOffer.city}
            </p>
          </div>

          <ReceiptBreakdown cost={rightOffer.cost} compact />
        </div>
      </div>

      {/* Plain Ink Summary + Links */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] font-normal text-vc-ink">
          {listedDiff > 0 ? (
            <>
              Etalase{" "}
              <span className="font-num font-medium">
                {formatRupiah(listedDiff)}
              </span>{" "}
              lebih rendah, tetapi total bayar{" "}
              <span className="font-num font-medium">
                lebih mahal {formatRupiah(totalDiff)}
              </span>
              .
            </>
          ) : (
            <>
              Shopee Mall lebih hemat{" "}
              <span className="font-num font-medium">
                {formatRupiah(totalDiff)}
              </span>{" "}
              termasuk ongkir.
            </>
          )}
        </p>
        <a
          href="#kasus-nyata"
          className="text-[14px] font-medium text-vc-blue hover:underline shrink-0"
        >
          Lihat 3 toko
        </a>
      </div>
    </div>
  );
}
