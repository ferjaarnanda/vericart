import {
  COMPLAINT_THEME_LABELS,
  type AnnotatedReview,
  type ComplaintThemeCount,
  type ComplaintThemeId,
  type ReviewAnalysisResult,
  type ReviewRecord,
  type TrustFlag,
} from "./types";

const NEAR_DUPLICATE_THRESHOLD = 0.65;
const BURST_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
const SHORT_WORD_LIMIT = 4;

const COMPLAINT_THEME_ORDER: ComplaintThemeId[] = [
  "garansi",
  "pengiriman",
  "keaslian",
  "kemasan",
  "layanan",
];

const COMPLAINT_KEYWORDS: Record<ComplaintThemeId, string[]> = {
  garansi: ["garansi", "klaim", "retur", "tukar", "rusak", "cacat", "copot", "lepas"],
  pengiriman: ["telat", "lambat", "lama kirim", "pengiriman lama", "kurir", "nyasar", "terlambat"],
  keaslian: ["palsu", "kw", "tiruan", "tidak sesuai", "beda", "tipis", "murahan", "abal"],
  kemasan: ["penyok", "sobek", "kemasan rusak", "tanpa bubble", "packing tipis", "dus penyok", "segel rusak"],
  layanan: ["chat lama", "tidak dibalas", "respon lambat", "batal", "admin", "penjual kurang", "slow respon"],
};

const NEGATIVE_CUES = [
  "kurang",
  "tidak",
  "bukan",
  "rusak",
  "penyok",
  "sobek",
  "lama",
  "telat",
  "lambat",
  "palsu",
  "kw",
  "tipis",
  "beda",
  "kecewa",
  "susah",
  "batal",
  "copot",
  "lepas",
  "cacat",
  "slow",
];

export function detectComplaintThemesForReview(
  review: Pick<ReviewRecord, "rating" | "text">
): ComplaintThemeId[] {
  const lower = review.text.toLowerCase();
  const hasNegativeCue =
    review.rating <= 3 || NEGATIVE_CUES.some((cue) => lower.includes(cue));
  if (!hasNegativeCue) return [];

  const matched: ComplaintThemeId[] = [];
  for (const theme of COMPLAINT_THEME_ORDER) {
    if (COMPLAINT_KEYWORDS[theme].some((kw) => lower.includes(kw))) {
      matched.push(theme);
    }
  }
  return matched;
}

export function tokenizeReview(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2);
}

export function tokenJaccardSimilarity(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function clamp(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}

export function reviewPatternAnalysis(reviews: ReviewRecord[]): ReviewAnalysisResult {
  const totalReviews = reviews.length;

  const ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  if (totalReviews === 0) {
    return {
      score: 50,
      totalReviews: 0,
      averageRating: 0,
      nearDuplicateCount: 0,
      nearDuplicateShare: 0,
      maxBurstCount: 0,
      burstWindowStart: null,
      burstWindowEnd: null,
      shortFiveStarCount: 0,
      shortFiveStarShare: 0,
      ratingDistribution,
      fiveStarShare: 0,
      lowMidShare: 0,
      flaggedReviewIds: [],
      annotatedReviews: [],
      complaintThemes: COMPLAINT_THEME_ORDER.map((id) => ({
        id,
        label: COMPLAINT_THEME_LABELS[id],
        count: 0,
        reviewIds: [],
      })),
      flags: [
        {
          code: "NO_REVIEWS",
          label: "Belum ada ulasan pembeli",
          detail: "Skor konsistensi ditahan pada nilai netral karena belum ada ulasan.",
          severity: "warn",
          source: "consistency",
        },
      ],
    };
  }

  let ratingSum = 0;
  for (const r of reviews) {
    ratingDistribution[r.rating] += 1;
    ratingSum += r.rating;
  }
  const averageRating = Math.round((ratingSum / totalReviews) * 10) / 10;

  // 1. Near-duplicate detection via token Jaccard similarity
  const tokenized = reviews.map((r) => tokenizeReview(r.text));
  const maxSimByIndex = new Array<number>(totalReviews).fill(0);
  const nearDuplicateIndices = new Set<number>();

  for (let i = 0; i < totalReviews; i += 1) {
    for (let j = i + 1; j < totalReviews; j += 1) {
      const a = tokenized[i];
      const b = tokenized[j];
      // Avoid flagging tiny 1-token overlap as near-duplicate unless exact >= 2 tokens
      if (Math.min(a.length, b.length) < 2) continue;
      const sim = tokenJaccardSimilarity(a, b);
      if (sim > maxSimByIndex[i]) maxSimByIndex[i] = sim;
      if (sim > maxSimByIndex[j]) maxSimByIndex[j] = sim;
      if (sim >= NEAR_DUPLICATE_THRESHOLD) {
        nearDuplicateIndices.add(i);
        nearDuplicateIndices.add(j);
      }
    }
  }

  const nearDuplicateCount = nearDuplicateIndices.size;
  const nearDuplicateShare = nearDuplicateCount / totalReviews;

  // 2. Burst detection: sliding 2-hour window over 5-star reviews
  const fiveStarIndexed = reviews
    .map((r, index) => ({
      index,
      id: r.id,
      rating: r.rating,
      ts: Date.parse(r.createdAt),
      createdAt: r.createdAt,
    }))
    .filter((item) => item.rating === 5 && !Number.isNaN(item.ts))
    .sort((a, b) => a.ts - b.ts);

  let maxBurstCount = 0;
  let bestStartIdx = 0;
  let bestEndIdx = -1;
  let left = 0;

  for (let right = 0; right < fiveStarIndexed.length; right += 1) {
    while (fiveStarIndexed[right].ts - fiveStarIndexed[left].ts > BURST_WINDOW_MS) {
      left += 1;
    }
    const windowSize = right - left + 1;
    if (windowSize > maxBurstCount) {
      maxBurstCount = windowSize;
      bestStartIdx = left;
      bestEndIdx = right;
    }
  }

  const burstReviewIds = new Set<string>();
  let burstWindowStart: string | null = null;
  let burstWindowEnd: string | null = null;

  if (maxBurstCount >= 8 && bestEndIdx >= bestStartIdx) {
    burstWindowStart = fiveStarIndexed[bestStartIdx].createdAt;
    burstWindowEnd = fiveStarIndexed[bestEndIdx].createdAt;
    for (let k = bestStartIdx; k <= bestEndIdx; k += 1) {
      burstReviewIds.add(fiveStarIndexed[k].id);
    }
  }

  // 3. Share of very short 5-star reviews (<= 4 words)
  const fiveStarCount = ratingDistribution[5];
  let shortFiveStarCount = 0;
  const shortReviewIds = new Set<string>();

  for (let i = 0; i < totalReviews; i += 1) {
    const r = reviews[i];
    const wordCount = r.text.trim().split(/\s+/).filter(Boolean).length;
    if (r.rating === 5 && wordCount <= SHORT_WORD_LIMIT) {
      shortFiveStarCount += 1;
      shortReviewIds.add(r.id);
    }
  }
  const shortFiveStarShare =
    fiveStarCount > 0 ? shortFiveStarCount / fiveStarCount : 0;

  // 4. Rating distribution skew
  const fiveStarShare = fiveStarCount / totalReviews;
  const lowMidShare = (ratingDistribution[2] + ratingDistribution[3]) / totalReviews;
  const oneStarShare = ratingDistribution[1] / totalReviews;

  const isExtremeUniformSkew =
    totalReviews >= 25 && fiveStarShare >= 0.9 && lowMidShare <= 0.03;
  const isPolarizedSkew =
    totalReviews >= 25 &&
    fiveStarShare >= 0.82 &&
    oneStarShare >= 0.08 &&
    lowMidShare <= 0.04;

  // Compute transparent sub-penalties
  const dupPenalty =
    nearDuplicateShare <= 0.08
      ? 0
      : Math.min(42, Math.round((nearDuplicateShare - 0.08) * 145));

  const burstPenalty =
    maxBurstCount < 8
      ? 0
      : Math.min(36, Math.round((maxBurstCount - 5) * 1.45));

  const shortPenalty =
    shortFiveStarShare <= 0.3
      ? 0
      : Math.min(16, Math.round((shortFiveStarShare - 0.3) * 55));

  const skewPenalty = isExtremeUniformSkew ? 12 : isPolarizedSkew ? 8 : 0;

  const score = clamp(
    0,
    100,
    100 - dupPenalty - burstPenalty - shortPenalty - skewPenalty
  );

  // Build explainable flags
  const flags: TrustFlag[] = [];

  if (nearDuplicateShare >= 0.15) {
    const pct = Math.round(nearDuplicateShare * 100);
    flags.push({
      code: "NEAR_DUPLICATE_REVIEWS",
      label: `${pct}% ulasan hampir identik`,
      detail: `${nearDuplicateCount} dari ${totalReviews} ulasan memiliki kemiripan kata (Jaccard) ≥ 65%, mengindikasikan pola template berulang.`,
      severity: nearDuplicateShare >= 0.25 ? "risk" : "warn",
      source: "consistency",
      metricValue: pct,
    });
  }

  if (maxBurstCount >= 8) {
    flags.push({
      code: "FIVE_STAR_BURST",
      label: `${maxBurstCount} ulasan bintang 5 dalam 2 jam`,
      detail: `Terdeteksi lonjakan ${maxBurstCount} ulasan bintang 5 secara berdekatan dalam satu rentang 2 jam.`,
      severity: maxBurstCount >= 14 ? "risk" : "warn",
      source: "consistency",
      metricValue: maxBurstCount,
    });
  }

  if (shortFiveStarShare >= 0.4) {
    const pct = Math.round(shortFiveStarShare * 100);
    flags.push({
      code: "SHORT_FIVE_STAR_SHARE",
      label: `${pct}% ulasan bintang 5 sangat singkat (≤4 kata)`,
      detail: `${shortFiveStarCount} dari ${fiveStarCount} ulasan bintang 5 hanya berisi komentar generik singkat tanpa detail produk.`,
      severity: shortFiveStarShare >= 0.55 ? "risk" : "warn",
      source: "consistency",
      metricValue: pct,
    });
  }

  if (isExtremeUniformSkew) {
    const pct = Math.round(fiveStarShare * 100);
    flags.push({
      code: "EXTREME_RATING_SKEW",
      label: `Distribusi rating terlalu seragam (${pct}% bintang 5)`,
      detail: `Hampir seluruh ulasan bernilai bintang 5 dengan porsi bintang 2–3 hanya ${Math.round(lowMidShare * 100)}%, tidak lazim untuk toko elektronik organik.`,
      severity: "warn",
      source: "consistency",
      metricValue: pct,
    });
  } else if (isPolarizedSkew) {
    flags.push({
      code: "POLARIZED_RATING_SKEW",
      label: "Distribusi rating terpolarisasi ekstrem",
      detail: `Rating didominasi bintang 5 (${Math.round(fiveStarShare * 100)}%) dan bintang 1 (${Math.round(oneStarShare * 100)}%) dengan sangat sedikit ulasan menengah.`,
      severity: "warn",
      source: "consistency",
    });
  }

  if (flags.length === 0 && score >= 82) {
    flags.push({
      code: "NATURAL_REVIEW_PATTERN",
      label: "Pola ulasan alami dan beragam",
      detail: `Kemiripan teks rendah (${Math.round(nearDuplicateShare * 100)}%) dan sebaran waktu ulasan wajar tanpa lonjakan mencurigakan.`,
      severity: "positive",
      source: "consistency",
    });
  }

  // Annotate individual reviews for transparent display on /toko/[id]
  const annotatedReviews: AnnotatedReview[] = reviews.map((r, index) => {
    const itemFlags: string[] = [];
    const maxSim = maxSimByIndex[index];
    if (nearDuplicateIndices.has(index)) {
      itemFlags.push(`Hampir identik (${Math.round(maxSim * 100)}% kemiripan)`);
    }
    if (burstReviewIds.has(r.id)) {
      itemFlags.push("Masuk lonjakan 2 jam");
    }
    if (shortReviewIds.has(r.id) && shortFiveStarShare >= 0.4) {
      itemFlags.push("Bintang 5 sangat singkat (≤4 kata)");
    }
    return {
      ...r,
      flags: itemFlags,
      isSuspicious: itemFlags.length > 0,
      maxSimilarity: Math.round(maxSim * 100) / 100,
      complaintThemes: detectComplaintThemesForReview(r),
    };
  });

  const themeBuckets = new Map<ComplaintThemeId, string[]>(
    COMPLAINT_THEME_ORDER.map((id) => [id, []])
  );
  for (const rev of annotatedReviews) {
    for (const theme of rev.complaintThemes) {
      themeBuckets.get(theme)?.push(rev.id);
    }
  }
  const complaintThemes: ComplaintThemeCount[] = COMPLAINT_THEME_ORDER.map(
    (id) => {
      const reviewIds = themeBuckets.get(id) ?? [];
      return {
        id,
        label: COMPLAINT_THEME_LABELS[id],
        count: reviewIds.length,
        reviewIds,
      };
    }
  );

  const flaggedReviewIds = annotatedReviews
    .filter((r) => r.isSuspicious)
    .map((r) => r.id);

  return {
    score,
    totalReviews,
    averageRating,
    nearDuplicateCount,
    nearDuplicateShare: Math.round(nearDuplicateShare * 1000) / 1000,
    maxBurstCount,
    burstWindowStart,
    burstWindowEnd,
    shortFiveStarCount,
    shortFiveStarShare: Math.round(shortFiveStarShare * 1000) / 1000,
    ratingDistribution,
    fiveStarShare: Math.round(fiveStarShare * 1000) / 1000,
    lowMidShare: Math.round(lowMidShare * 1000) / 1000,
    flaggedReviewIds,
    annotatedReviews,
    complaintThemes,
    flags,
  };
}
