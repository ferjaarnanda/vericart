import type { Marketplace, PriceHistoryPoint } from "@/lib/engine";

export type PlanId = "free" | "plus";

export type PlanFeature =
  | "unlimited_checks"
  | "full_trust_audit"
  | "history_30d"
  | "global_marketplace"
  | "extended_watches";

export interface PlanConfig {
  id: PlanId;
  label: string;
  priceMonthly: number;
  priceLabel: string;
  dailyProductCheckLimit: number | null; // null = unlimited
  maxWatches: number;
  historyDays: number;
  allowedMarketplaces: readonly Marketplace[];
  fullTrustAudit: boolean;
  freeFlagsCount: number | null; // null = all flags
}

export const TRIAL_LENGTH_DAYS = 7;

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    label: "Gratis",
    priceMonthly: 0,
    priceLabel: "Rp0",
    dailyProductCheckLimit: 10,
    maxWatches: 2,
    historyDays: 7,
    allowedMarketplaces: ["shopee", "tokopedia"],
    fullTrustAudit: false,
    freeFlagsCount: 1,
  },
  plus: {
    id: "plus",
    label: "Plus",
    priceMonthly: 25000,
    priceLabel: "Rp25.000/bulan",
    dailyProductCheckLimit: null,
    maxWatches: 20,
    historyDays: 30,
    allowedMarketplaces: ["shopee", "tokopedia", "global"],
    fullTrustAudit: true,
    freeFlagsCount: null,
  },
};

export interface DailyCheckLog {
  dateKey: string;
  slugs: string[];
}

export function getLocalDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function computeTrialEndDate(
  now: Date = new Date(),
  days: number = TRIAL_LENGTH_DAYS
): string {
  const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return end.toISOString();
}

export function resolveEffectivePlan(
  plan: PlanId,
  trialEndsAt: string | null,
  now: Date = new Date()
): { plan: PlanId; trialEndsAt: string | null; expired: boolean } {
  if (plan === "plus" && trialEndsAt) {
    const endMs = Date.parse(trialEndsAt);
    if (!Number.isNaN(endMs) && now.getTime() >= endMs) {
      return { plan: "free", trialEndsAt: null, expired: true };
    }
  }
  return { plan, trialEndsAt, expired: false };
}

export function canUseFeature(plan: PlanId, feature: PlanFeature): boolean {
  const cfg = PLANS[plan];
  switch (feature) {
    case "unlimited_checks":
      return cfg.dailyProductCheckLimit === null;
    case "full_trust_audit":
      return cfg.fullTrustAudit;
    case "history_30d":
      return cfg.historyDays >= 30;
    case "global_marketplace":
      return cfg.allowedMarketplaces.includes("global");
    case "extended_watches":
      return cfg.maxWatches > PLANS.free.maxWatches;
  }
}

export function isMarketplaceAllowed(
  plan: PlanId,
  marketplace: Marketplace
): boolean {
  return PLANS[plan].allowedMarketplaces.includes(marketplace);
}

export function normalizeDailyChecks(
  log: DailyCheckLog,
  todayKey: string
): DailyCheckLog {
  if (log.dateKey !== todayKey) {
    return { dateKey: todayKey, slugs: [] };
  }
  return log;
}

export function evaluateProductCheck(
  plan: PlanId,
  log: DailyCheckLog,
  slug: string,
  todayKey: string
): {
  allowed: boolean;
  nextLog: DailyCheckLog;
  usedToday: number;
  remaining: number | null;
  alreadyCounted: boolean;
} {
  const current = normalizeDailyChecks(log, todayKey);
  const limit = PLANS[plan].dailyProductCheckLimit;

  if (limit === null) {
    const alreadyCounted = current.slugs.includes(slug);
    const nextSlugs = alreadyCounted
      ? current.slugs
      : [...current.slugs, slug];
    return {
      allowed: true,
      nextLog: { dateKey: todayKey, slugs: nextSlugs },
      usedToday: nextSlugs.length,
      remaining: null,
      alreadyCounted,
    };
  }

  if (current.slugs.includes(slug)) {
    return {
      allowed: true,
      nextLog: current,
      usedToday: current.slugs.length,
      remaining: Math.max(0, limit - current.slugs.length),
      alreadyCounted: true,
    };
  }

  if (current.slugs.length >= limit) {
    return {
      allowed: false,
      nextLog: current,
      usedToday: current.slugs.length,
      remaining: 0,
      alreadyCounted: false,
    };
  }

  const nextSlugs = [...current.slugs, slug];
  return {
    allowed: true,
    nextLog: { dateKey: todayKey, slugs: nextSlugs },
    usedToday: nextSlugs.length,
    remaining: Math.max(0, limit - nextSlugs.length),
    alreadyCounted: false,
  };
}

export function getRemainingDailyChecks(
  plan: PlanId,
  log: DailyCheckLog,
  todayKey: string
): number | null {
  const limit = PLANS[plan].dailyProductCheckLimit;
  if (limit === null) return null;
  const current = normalizeDailyChecks(log, todayKey);
  return Math.max(0, limit - current.slugs.length);
}

export function canAddPriceWatch(
  plan: PlanId,
  currentWatchCount: number,
  isUpdatingExisting: boolean
): boolean {
  if (isUpdatingExisting) return true;
  return currentWatchCount < PLANS[plan].maxWatches;
}

export function sliceHistoryByPlan(
  points: PriceHistoryPoint[],
  plan: PlanId
): {
  visiblePoints: PriceHistoryPoint[];
  lockedPoints: PriceHistoryPoint[];
  maxDays: number;
} {
  const maxDays = PLANS[plan].historyDays;
  if (points.length <= maxDays) {
    return { visiblePoints: [...points], lockedPoints: [], maxDays };
  }
  const splitIndex = points.length - maxDays;
  return {
    lockedPoints: points.slice(0, splitIndex),
    visiblePoints: points.slice(splitIndex),
    maxDays,
  };
}

export const PLAN_COMPARISON_ROWS: Array<{
  feature: string;
  free: string;
  plus: string;
}> = [
  {
    feature: "Pencarian & hitung total Shopee / Tokopedia",
    free: "✓",
    plus: "✓",
  },
  {
    feature: "Cek harga perbandingan produk",
    free: "10 produk/hari",
    plus: "Tanpa batas",
  },
  {
    feature: "Toko global (Amazon Global + pungutan impor)",
    free: "—",
    plus: "✓",
  },
  {
    feature: "Skor & kategori Trust Score toko",
    free: "✓",
    plus: "✓",
  },
  {
    feature: "Rincian 3 sub-skor, semua temuan, tema keluhan & ulasan",
    free: "Temuan pertama",
    plus: "Lengkap",
  },
  {
    feature: "Riwayat harga produk",
    free: "7 hari",
    plus: "30 hari",
  },
  {
    feature: "Pantauan target harga",
    free: "Maks. 2 produk",
    plus: "Maks. 20 produk",
  },
  {
    feature: "Favorit, Bandingkan Sendiri, & Metodologi",
    free: "✓",
    plus: "✓",
  },
];
