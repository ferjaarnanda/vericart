const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID");

const shortDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
});

const fullDateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = idrFormatter.format(Math.abs(rounded)).replace(/\u00a0/g, "");
  return rounded < 0 ? `-${formatted}` : formatted;
}

export function formatSignedRupiah(delta: number): string {
  const rounded = Math.round(delta);
  if (rounded === 0) return "Rp0";
  const formatted = idrFormatter.format(Math.abs(rounded)).replace(/\u00a0/g, "");
  return rounded > 0 ? `+${formatted}` : `-${formatted}`;
}

export function formatNumberId(value: number): string {
  return numberFormatter.format(value);
}

export function formatRatingId(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

export function formatShortDateId(isoOrYmd: string): string {
  const d = new Date(isoOrYmd);
  if (Number.isNaN(d.getTime())) return isoOrYmd;
  return shortDateFormatter.format(d);
}

export function formatFullDateId(isoOrYmd: string): string {
  const d = new Date(isoOrYmd);
  if (Number.isNaN(d.getTime())) return isoOrYmd;
  return fullDateFormatter.format(d);
}

export function formatDateTimeId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return dateTimeFormatter.format(d);
}
