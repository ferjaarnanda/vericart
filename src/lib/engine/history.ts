import type { HistoryAnalysisResult, StoreRecord, TrustFlag } from "./types";

function clamp(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}

export function historyScore(
  store: Pick<
    StoreRecord,
    "joinedMonthsAgo" | "responseRate" | "cancellationRate" | "completedOrders" | "badge"
  >
): HistoryAnalysisResult {
  // 1. Store tenure (0..35)
  const agePoints = Math.min(
    35,
    Math.round((Math.min(Math.max(0, store.joinedMonthsAgo), 36) / 36) * 35)
  );

  // 2. Chat response rate (0..25)
  const responsePoints = Math.round(
    (clamp(0, 100, store.responseRate) / 100) * 25
  );

  // 3. Cancellation discipline (0..25) — 0% = 25 pts, >=10% = 0 pts
  const cancelPoints = Math.max(
    0,
    Math.round(25 - Math.max(0, store.cancellationRate) * 2.5)
  );

  // 4. Marketplace verification + completed volume (0..15)
  const badgePoints =
    store.badge === "Official Store"
      ? 10
      : store.badge === "Power Merchant" || store.badge === "Star+"
        ? 7
        : 2;
  const volumePoints = Math.min(
    5,
    Math.max(0, Math.floor(Math.log10(Math.max(10, store.completedOrders))))
  );

  const score = clamp(
    0,
    100,
    agePoints + responsePoints + cancelPoints + badgePoints + volumePoints
  );

  const flags: TrustFlag[] = [];

  if (store.joinedMonthsAgo < 6) {
    flags.push({
      code: "YOUNG_STORE",
      label: `Usia toko masih baru (${store.joinedMonthsAgo} bulan)`,
      detail:
        "Rekam jejak operasional masih singkat sehingga riwayat klaim garansi dan konsistensi stok belum teruji lama.",
      severity: "warn",
      source: "history",
      metricValue: store.joinedMonthsAgo,
    });
  }

  if (store.cancellationRate >= 6) {
    flags.push({
      code: "HIGH_CANCELLATION",
      label: `Tingkat pembatalan tinggi (${store.cancellationRate}%)`,
      detail:
        "Persentase pesanan dibatalkan jauh di atas rata-rata toko elektronik yang sehat (< 2%).",
      severity: "risk",
      source: "history",
      metricValue: store.cancellationRate,
    });
  } else if (store.cancellationRate >= 3.5) {
    flags.push({
      code: "ELEVATED_CANCELLATION",
      label: `Pembatalan pesanan ${store.cancellationRate}%`,
      detail: "Cukup sering membatalkan pesanan karena stok tidak sinkron.",
      severity: "warn",
      source: "history",
      metricValue: store.cancellationRate,
    });
  }

  if (store.responseRate < 75) {
    flags.push({
      code: "LOW_RESPONSE_RATE",
      label: `Kecepatan balas chat rendah (${store.responseRate}%)`,
      detail:
        "Respons chat di bawah 75% menyulitkan pembeli saat butuh konfirmasi garansi atau retur.",
      severity: "warn",
      source: "history",
      metricValue: store.responseRate,
    });
  }

  if (
    store.joinedMonthsAgo >= 24 &&
    store.cancellationRate <= 1.5 &&
    store.responseRate >= 90
  ) {
    flags.push({
      code: "ESTABLISHED_OPERATIONS",
      label: `Rekam jejak stabil (${Math.floor(store.joinedMonthsAgo / 12)} tahun lebih beroperasi)`,
      detail: `Respons chat ${store.responseRate}% dengan tingkat pembatalan rendah (${store.cancellationRate}%).`,
      severity: "positive",
      source: "history",
    });
  }

  return { score, flags };
}
