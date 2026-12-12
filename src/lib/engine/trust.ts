import { historyScore } from "./history";
import { reviewPatternAnalysis } from "./reviews";
import { sentimentScore } from "./sentiment";
import type {
  FlagSeverity,
  ReviewRecord,
  SocialPostRecord,
  StoreRecord,
  TrustBand,
  TrustReport,
} from "./types";

const SEVERITY_RANK: Record<FlagSeverity, number> = {
  risk: 0,
  warn: 1,
  info: 2,
  positive: 3,
};

export function getTrustBand(score: number): {
  band: TrustBand;
  bandLabel: string;
} {
  if (score >= 80) return { band: "terpercaya", bandLabel: "Terpercaya" };
  if (score >= 60) return { band: "cukup_aman", bandLabel: "Cukup Aman" };
  if (score >= 40) return { band: "waspada", bandLabel: "Waspada" };
  return { band: "berisiko", bandLabel: "Berisiko" };
}

export function computeTrustScore(
  store: StoreRecord,
  reviews: ReviewRecord[],
  socialPosts: SocialPostRecord[]
): TrustReport {
  const consistency = reviewPatternAnalysis(reviews);
  const sentiment = sentimentScore(socialPosts);
  const historyAvailable = store.historyAvailable !== false;

  const history = historyAvailable
    ? historyScore(store)
    : {
        score: 0,
        flags: [
          {
            code: "HISTORY_UNAVAILABLE",
            label: "Riwayat toko belum tersedia",
            detail:
              "Data usia toko, kecepatan balas chat, dan pembatalan belum tersedia sehingga Trust Score masih belum lengkap.",
            severity: "warn" as const,
            source: "history" as const,
          },
        ],
      };

  const weighted = historyAvailable
    ? 0.4 * consistency.score + 0.35 * sentiment.score + 0.25 * history.score
    : (0.4 * consistency.score + 0.35 * sentiment.score) / 0.75;

  const score = Math.min(100, Math.max(0, Math.round(weighted)));
  const { band, bandLabel } = getTrustBand(score);
  const isIncomplete = !historyAvailable;

  const flags = [
    ...consistency.flags,
    ...sentiment.flags,
    ...history.flags,
  ].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  const topTheme = [...consistency.complaintThemes].sort(
    (a, b) => b.count - a.count
  )[0];

  const summaryText =
    store.reputationSummary ??
    (isIncomplete
      ? `Riwayat toko belum tersedia sehingga Trust Score belum lengkap. Penilaian sementara didasarkan pada ${consistency.totalReviews} ulasan pembeli dan pola keluhan yang terdeteksi.`
      : band === "berisiko"
        ? `Rating etalase ${consistency.averageRating.toFixed(1).replace(".", ",")} kontras dengan pola ulasan tidak wajar (${Math.round(consistency.nearDuplicateShare * 100)}% hampir identik) dan sentimen negatif di luar marketplace.`
        : band === "terpercaya"
          ? `Pola ulasan alami dari ${consistency.totalReviews} pembeli, dukungan sentimen positif, dan riwayat operasional stabil.${topTheme && topTheme.count > 0 ? ` Keluhan minor terbanyak terkait ${topTheme.label.toLowerCase()}.` : ""}`
          : `Dinilai dari ${consistency.totalReviews} ulasan pembeli dan ${sentiment.sampleSize} sampel media sosial.${topTheme && topTheme.count > 0 ? ` Tema keluhan terbanyak terkait ${topTheme.label.toLowerCase()} (${topTheme.count} ulasan).` : ""}`);

  return {
    score,
    band,
    bandLabel,
    isIncomplete,
    historyAvailable,
    summaryText,
    complaintThemes: consistency.complaintThemes,
    weights: {
      consistency: 0.4,
      sentiment: 0.35,
      history: 0.25,
    },
    consistency,
    sentiment,
    history,
    flags,
  };
}
