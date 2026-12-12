import {
  formatRupiah,
  formatSignedRupiah,
  type CostBreakdown,
} from "@/lib/engine";

interface ReceiptBreakdownProps {
  cost: CostBreakdown;
  highlightLowest?: boolean;
  showNotes?: boolean;
  compact?: boolean;
}

export function ReceiptBreakdown({
  cost,
  highlightLowest = false,
  showNotes = false,
  compact = false,
}: ReceiptBreakdownProps) {
  const shippingLabel = compact ? "Ongkir" : `Ongkir (${cost.courierLabel})`;
  const voucherLabel =
    !compact && !showNotes && cost.voucherCode
      ? `Voucher (${cost.voucherCode})`
      : "Voucher";

  return (
    <div className="min-w-0 space-y-4">
      <dl className={`space-y-1 ${compact ? "text-[13px]" : "text-[14px]"}`}>
        {/* Harga etalase */}
        <div className="py-1.5 min-w-0">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <dt className="shrink-0 font-normal text-vc-gray-dark">
              Harga etalase
            </dt>
            <span aria-hidden="true" className="vc-receipt-leader" />
            <dd className="font-num shrink-0 whitespace-nowrap font-normal text-vc-ink">
              {formatRupiah(cost.listedPrice)}
            </dd>
          </div>
        </div>

        {/* Ongkir */}
        <div className="py-1.5 min-w-0">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <dt className="shrink-0 font-normal text-vc-gray-dark">
              {shippingLabel}
            </dt>
            <span aria-hidden="true" className="vc-receipt-leader" />
            <dd className="font-num shrink-0 whitespace-nowrap font-normal text-vc-ink">
              {cost.netShipping === 0
                ? "Rp0"
                : `+${formatRupiah(cost.netShipping)}`}
            </dd>
          </div>
          {showNotes && (
            <p className="mt-0.5 text-[12px] font-normal text-vc-gray">
              {cost.freeShippingNote}
            </p>
          )}
        </div>

        {/* Biaya layanan */}
        <div className="py-1.5 min-w-0">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <dt className="shrink-0 font-normal text-vc-gray-dark">
              Biaya layanan
            </dt>
            <span aria-hidden="true" className="vc-receipt-leader" />
            <dd className="font-num shrink-0 whitespace-nowrap font-normal text-vc-ink">
              {cost.serviceFee === 0 ? "Rp0" : `+${formatRupiah(cost.serviceFee)}`}
            </dd>
          </div>
        </div>

        {/* Estimasi pungutan impor (global offers) */}
        {cost.importFee > 0 && (
          <div className="py-1.5 min-w-0">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <dt className="min-w-0 leading-snug font-normal text-vc-gray-dark">
                Estimasi pungutan impor
              </dt>
              <span aria-hidden="true" className="vc-receipt-leader" />
              <dd className="font-num shrink-0 whitespace-nowrap font-normal text-vc-ink">
                +{formatRupiah(cost.importFee)}
              </dd>
            </div>
          </div>
        )}

        {/* Voucher */}
        <div className="py-1.5 min-w-0">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <dt className="shrink-0 font-normal text-vc-gray-dark">
              {voucherLabel}
            </dt>
            <span aria-hidden="true" className="vc-receipt-leader" />
            <dd className="font-num shrink-0 whitespace-nowrap font-normal text-vc-gray-dark">
              {cost.voucherApplied
                ? `-${formatRupiah(cost.voucherDiscount)}`
                : "Rp0"}
            </dd>
          </div>
          {showNotes && (
            <p className="mt-0.5 text-[12px] font-normal text-vc-gray">
              {cost.voucherNote}
            </p>
          )}
        </div>
      </dl>

      {/* 2px solid receipt rule above total */}
      <div className="border-t-2 border-vc-ink pt-4">
        {compact ? (
          <div className="space-y-1.5">
            <span className="block text-[13px] font-normal text-vc-gray-dark">
              {cost.isProvisional ? "Total sementara" : "Total bayar"}
            </span>
            <p
              className={`font-num text-[28px] font-bold leading-none ${
                highlightLowest ? "text-vc-blue" : "text-vc-ink"
              }`}
            >
              {formatRupiah(cost.totalPrice)}
            </p>
            <p className="font-num text-[13px] font-normal text-vc-gray-dark">
              {formatSignedRupiah(cost.deltaVsListed)} dari etalase
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-3">
              <span className="whitespace-nowrap text-[14px] font-normal text-vc-gray-dark">
                {cost.isProvisional ? "Total sementara" : "Total bayar"}
              </span>
              <p
                className={`font-num text-[28px] lg:text-[30px] font-bold leading-none ${
                  highlightLowest ? "text-vc-blue" : "text-vc-ink"
                }`}
              >
                {formatRupiah(cost.totalPrice)}
              </p>
            </div>
            <p className="font-num mt-1.5 text-[14px] font-normal text-vc-gray-dark lg:text-right">
              {formatSignedRupiah(cost.deltaVsListed)} dari etalase
            </p>
          </>
        )}
      </div>
    </div>
  );
}
