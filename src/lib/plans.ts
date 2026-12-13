import type { Marketplace, PriceHistoryPoint } from "@/lib/engine";

export type PlanId = "free" | "plus";
export type AccessLevel = "guest" | PlanId;

export type PlanFeature =
  | "unlimited_checks"
  | "full_trust_audit"
  | "history_30d"
  | "global_marketplace"
  | "extended_watches"
  | "favorites"
  | "price_watches"
  | "self_compare";

export interface AccessLevelConfig {
  id: AccessLevel;
  label: string;
  priceMonthly: number;
  priceLabel: string;
  dailyProductCheckLimit: number | null; // null = unlimited
  maxWatches: number;
  historyDays: number;
  allowedMarketplaces: readonly Marketplace[];
  fullTrustAudit: boolean;
  freeFlagsCount: number | null; // null = all flags
  canFavorite: boolean;
  canSelfCompare: boolean;
}

export type PlanConfig = AccessLevelConfig;

export const TRIAL_LENGTH_DAYS = 7;

export const ACCESS_LEVELS: Record<AccessLevel, AccessLevelConfig> = {
  guest: {
    id: "guest",
    label: "Tamu",
    priceMonthly: 0,
    priceLabel: "Tanpa akun",
    dailyProductCheckLimit: 3,
    maxWatches: 0,
    historyDays: 7,
    allowedMarketplaces: ["shopee", "tokopedia"],
    fullTrustAudit: false,
    freeFlagsCount: 1,
    canFavorite: false,
    canSelfCompare: false,
  },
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
    canFavorite: true,
    canSelfCompare: true,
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
    canFavorite: true,
    canSelfCompare: true,
  },
};

export const PLANS: Record<PlanId, AccessLevelConfig> = {
  free: ACCESS_LEVELS.free,
  plus: ACCESS_LEVELS.plus,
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

export function resolveAccessLevel(
  isAuthenticated: boolean,
  plan: PlanId,
  trialEndsAt: string | null,
  now: Date = new Date()
): {
  level: AccessLevel;
  plan: PlanId;
  trialEndsAt: string | null;
  expired: boolean;
} {
  if (!isAuthenticated) {
    return { level: "guest", plan: "free", trialEndsAt: null, expired: false };
  }
  const resolved = resolveEffectivePlan(plan, trialEndsAt, now);
  return {
    level: resolved.plan,
    plan: resolved.plan,
    trialEndsAt: resolved.trialEndsAt,
    expired: resolved.expired,
  };
}

export function canUseFeature(
  level: AccessLevel,
  feature: PlanFeature
): boolean {
  const cfg = ACCESS_LEVELS[level];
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
      return cfg.maxWatches > ACCESS_LEVELS.free.maxWatches;
    case "favorites":
      return cfg.canFavorite;
    case "price_watches":
      return cfg.maxWatches > 0;
    case "self_compare":
      return cfg.canSelfCompare;
  }
}

export function isMarketplaceAllowed(
  level: AccessLevel,
  marketplace: Marketplace
): boolean {
  return ACCESS_LEVELS[level].allowedMarketplaces.includes(marketplace);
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
  level: AccessLevel,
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
  const limit = ACCESS_LEVELS[level].dailyProductCheckLimit;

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
  level: AccessLevel,
  log: DailyCheckLog,
  todayKey: string
): number | null {
  const limit = ACCESS_LEVELS[level].dailyProductCheckLimit;
  if (limit === null) return null;
  const current = normalizeDailyChecks(log, todayKey);
  return Math.max(0, limit - current.slugs.length);
}

export function canAddPriceWatch(
  level: AccessLevel,
  currentWatchCount: number,
  isUpdatingExisting: boolean
): boolean {
  const maxWatches = ACCESS_LEVELS[level].maxWatches;
  if (maxWatches <= 0) return false;
  if (isUpdatingExisting) return true;
  return currentWatchCount < maxWatches;
}

export function sliceHistoryByPlan(
  points: PriceHistoryPoint[],
  level: AccessLevel
): {
  visiblePoints: PriceHistoryPoint[];
  lockedPoints: PriceHistoryPoint[];
  maxDays: number;
} {
  const maxDays = ACCESS_LEVELS[level].historyDays;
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
  guest: string;
  free: string;
  plus: string;
}> = [
  {
    feature: "Cek produk per hari",
    guest: "3 produk",
    free: "10 produk",
    plus: "Tanpa batas",
  },
  {
    feature: "Detail Trust Score",
    guest: "Temuan pertama",
    free: "Temuan pertama",
    plus: "Lengkap",
  },
  {
    feature: "Riwayat harga",
    guest: "7 hari",
    free: "7 hari",
    plus: "30 hari",
  },
  {
    feature: "Favorit",
    guest: "Tidak tersedia",
    free: "Tanpa batas",
    plus: "Tanpa batas",
  },
  {
    feature: "Pantauan harga",
    guest: "Tidak tersedia",
    free: "2 produk",
    plus: "20 produk",
  },
  {
    feature: "Bandingkan sendiri",
    guest: "Perlu akun",
    free: "✓",
    plus: "✓",
  },
  {
    feature: "Marketplace global",
    guest: "—",
    free: "—",
    plus: "✓",
  },
];
