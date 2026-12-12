import type {
  PlatformSentimentSplit,
  SentimentAnalysisResult,
  SocialPlatform,
  SocialPostRecord,
  TrustFlag,
} from "./types";

const FULL_CONFIDENCE_SAMPLE = 18;
const SMALL_SAMPLE_THRESHOLD = 12;
const PLATFORMS: SocialPlatform[] = ["X", "TikTok", "Instagram"];

function clamp(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}

export function sentimentScore(posts: SocialPostRecord[]): SentimentAnalysisResult {
  const sampleSize = posts.length;

  const byPlatform: PlatformSentimentSplit[] = PLATFORMS.map((platform) => {
    const subset = posts.filter((p) => p.platform === platform);
    const positive = subset.filter((p) => p.polarity === "positive").length;
    const neutral = subset.filter((p) => p.polarity === "neutral").length;
    const negative = subset.filter((p) => p.polarity === "negative").length;
    return {
      platform,
      positive,
      neutral,
      negative,
      total: subset.length,
    };
  });

  const positiveCount = posts.filter((p) => p.polarity === "positive").length;
  const neutralCount = posts.filter((p) => p.polarity === "neutral").length;
  const negativeCount = posts.filter((p) => p.polarity === "negative").length;

  if (sampleSize === 0) {
    return {
      score: 42,
      rawScore: 50,
      sampleSize: 0,
      confidenceFactor: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      byPlatform,
      flags: [
        {
          code: "NO_SOCIAL_SAMPLE",
          label: "Belum ada sebutan di media sosial",
          detail:
            "Tidak ditemukan sampel pembahasan toko di X, TikTok, maupun Instagram; skor sentimen mendapat penalti ketidakpastian.",
          severity: "warn",
          source: "sentiment",
          metricValue: 0,
        },
      ],
    };
  }

  // Weighted polarity: positive = 100, neutral = 55, negative = 0
  const rawScore = Math.round(
    ((positiveCount * 100 + neutralCount * 55) / sampleSize)
  );

  // Bayesian shrinkage toward neutral baseline (50) + small-sample uncertainty penalty
  const confidenceFactor = Math.min(1, sampleSize / FULL_CONFIDENCE_SAMPLE);
  const shrunkScore = 50 + (rawScore - 50) * confidenceFactor;
  const uncertaintyPenalty =
    sampleSize < SMALL_SAMPLE_THRESHOLD
      ? Math.round((1 - sampleSize / SMALL_SAMPLE_THRESHOLD) * 8)
      : 0;

  const score = clamp(0, 100, Math.round(shrunkScore - uncertaintyPenalty));

  const flags: TrustFlag[] = [];
  const negativeShare = negativeCount / sampleSize;
  const positiveShare = positiveCount / sampleSize;

  if (sampleSize < SMALL_SAMPLE_THRESHOLD) {
    flags.push({
      code: "SMALL_SOCIAL_SAMPLE",
      label: `Sampel media sosial terbatas (${sampleSize} unggahan)`,
      detail: `Skor sentimen dikalibrasi mendekati netral dengan penalti ketidakpastian karena sampel kurang dari ${SMALL_SAMPLE_THRESHOLD} unggahan.`,
      severity: "warn",
      source: "sentiment",
      metricValue: sampleSize,
    });
  }

  if (negativeShare >= 0.45) {
    const pct = Math.round(negativeShare * 100);
    flags.push({
      code: "HIGH_NEGATIVE_SENTIMENT",
      label: `${pct}% sentimen media sosial negatif`,
      detail: `${negativeCount} dari ${sampleSize} pembahasan di X, TikTok, dan Instagram mengeluhkan produk tidak sesuai, kemasan, atau klaim garansi.`,
      severity: "risk",
      source: "sentiment",
      metricValue: pct,
    });
  } else if (negativeShare >= 0.25) {
    const pct = Math.round(negativeShare * 100);
    flags.push({
      code: "MODERATE_NEGATIVE_SENTIMENT",
      label: `${pct}% pembahasan media sosial bernada keluhan`,
      detail: `${negativeCount} dari ${sampleSize} unggahan menyebut kendala pengiriman atau respons purna jual.`,
      severity: "warn",
      source: "sentiment",
      metricValue: pct,
    });
  } else if (positiveShare >= 0.65 && sampleSize >= SMALL_SAMPLE_THRESHOLD) {
    const pct = Math.round(positiveShare * 100);
    flags.push({
      code: "STRONG_POSITIVE_SENTIMENT",
      label: `${pct}% sentimen media sosial positif (${sampleSize} unggahan)`,
      detail: `Mayoritas ulasan organik di X, TikTok, dan Instagram menilai barang sesuai deskripsi dan pengiriman aman.`,
      severity: "positive",
      source: "sentiment",
      metricValue: pct,
    });
  }

  return {
    score,
    rawScore,
    sampleSize,
    confidenceFactor: Math.round(confidenceFactor * 100) / 100,
    positiveCount,
    neutralCount,
    negativeCount,
    byPlatform,
    flags,
  };
}
