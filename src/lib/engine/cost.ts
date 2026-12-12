import { formatRupiah } from "./format";
import type {
  CostBreakdown,
  CostOverrides,
  CourierType,
  OfferRecord,
} from "./types";

export function computeTotalCost(
  offer: Pick<
    OfferRecord,
    | "listedPrice"
    | "serviceFee"
    | "importFee"
    | "shippingOptions"
    | "freeShipping"
    | "voucher"
    | "isIncomplete"
  >,
  courier: CourierType = "reguler",
  overrides?: CostOverrides
): CostBreakdown {
  const shipping = offer.shippingOptions[courier] ?? offer.shippingOptions.reguler;
  const baseShipping = Math.max(0, Math.round(shipping.baseFee));
  const listedPrice = Math.max(0, Math.round(offer.listedPrice));
  const serviceFee = Math.max(
    0,
    Math.round(
      typeof overrides?.serviceFee === "number"
        ? overrides.serviceFee
        : offer.serviceFee
    )
  );
  const importFee = Math.max(
    0,
    Math.round(
      typeof overrides?.importFee === "number"
        ? overrides.importFee
        : offer.importFee ?? 0
    )
  );

  // Free shipping evaluation
  let freeShippingSubsidy = 0;
  let freeShippingApplied = false;
  let freeShippingNote = "Tidak ada subsidi gratis ongkir";

  if (typeof overrides?.shippingFee === "number") {
    const manualShipping = Math.max(0, Math.round(overrides.shippingFee));
    freeShippingNote = "Ongkir disesuaikan manual oleh kamu";
    freeShippingApplied = manualShipping === 0 && baseShipping > 0;
    freeShippingSubsidy = Math.max(0, baseShipping - manualShipping);
  } else if (offer.freeShipping) {
    const rule = offer.freeShipping;
    if (!rule.eligibleCouriers.includes(shipping.courier)) {
      freeShippingNote = `Gratis ongkir tidak berlaku untuk kurir ${shipping.label}`;
    } else if (listedPrice < rule.minSpend) {
      const shortage = rule.minSpend - listedPrice;
      freeShippingNote = `Min. belanja ${formatRupiah(rule.minSpend)} untuk gratis ongkir (kurang ${formatRupiah(shortage)})`;
    } else {
      freeShippingSubsidy = Math.min(
        baseShipping,
        Math.max(0, Math.round(rule.maxSubsidy))
      );
      freeShippingApplied = freeShippingSubsidy > 0;
      freeShippingNote =
        freeShippingSubsidy >= baseShipping
          ? `Gratis ongkir penuh (min. belanja ${formatRupiah(rule.minSpend)} terpenuhi)`
          : `Subsidi ongkir ${formatRupiah(freeShippingSubsidy)} (maks. ${formatRupiah(rule.maxSubsidy)})`;
    }
  }

  const netShipping =
    typeof overrides?.shippingFee === "number"
      ? Math.max(0, Math.round(overrides.shippingFee))
      : Math.max(0, baseShipping - freeShippingSubsidy);

  // Voucher evaluation (checks listed item subtotal against minSpend unless overridden)
  let voucherDiscount = 0;
  let voucherApplied = false;
  let voucherCode: string | null = null;
  let voucherNote = "Tidak ada voucher toko";

  if (typeof overrides?.voucherDiscount === "number") {
    voucherDiscount = Math.min(
      listedPrice,
      Math.max(0, Math.round(overrides.voucherDiscount))
    );
    voucherApplied = voucherDiscount > 0;
    voucherCode = offer.voucher?.code ?? null;
    voucherNote = voucherApplied
      ? "Nominal voucher disesuaikan manual oleh kamu"
      : "Voucher diatur Rp0";
  } else if (offer.voucher) {
    const v = offer.voucher;
    voucherCode = v.code;
    if (listedPrice >= v.minSpend) {
      voucherDiscount = Math.min(
        listedPrice,
        Math.max(0, Math.round(v.discountAmount))
      );
      voucherApplied = voucherDiscount > 0;
      voucherNote = `Voucher ${v.code} aktif (min. belanja ${formatRupiah(v.minSpend)} terpenuhi)`;
    } else {
      const shortage = v.minSpend - listedPrice;
      voucherNote = `Voucher ${v.code} butuh min. belanja ${formatRupiah(v.minSpend)} (kurang ${formatRupiah(shortage)})`;
    }
  }

  const totalPrice = Math.max(
    0,
    listedPrice + netShipping + serviceFee + importFee - voucherDiscount
  );
  const deltaVsListed = totalPrice - listedPrice;

  return {
    courier: shipping.courier,
    courierLabel: shipping.label,
    estimatedDays: shipping.estimatedDays,
    listedPrice,
    baseShipping,
    freeShippingSubsidy,
    freeShippingApplied,
    freeShippingNote,
    netShipping,
    serviceFee,
    importFee,
    voucherDiscount,
    voucherApplied,
    voucherCode,
    voucherNote,
    totalPrice,
    deltaVsListed,
    isProvisional: Boolean(offer.isIncomplete),
  };
}
