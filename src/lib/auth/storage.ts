import type { DailyCheckLog, PlanId } from "@/lib/plans";
import type {
  PriceAlert,
  PriceDifferenceReport,
} from "@/lib/store/useVeriCartStore";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const AUTH_USERS_KEY = "vericart-auth-users-v1";
export const AUTH_SESSION_KEY = "vericart-auth-session-v1";
export const LEGACY_ADOPTED_KEY = "vericart-legacy-adopted-v1";
export const LEGACY_DATA_KEY = "vericart-storage-v2";
export const LEGACY_PLAN_KEY = "vericart-plan-v1";
export const GUEST_CHECKS_KEY = "vericart-guest:checks";

export function getUserDataKey(userId: string): string {
  return `vericart-user:${userId}:data`;
}

export function getUserPlanKey(userId: string): string {
  return `vericart-user:${userId}:plan`;
}

export interface PersistedUserData {
  favorites: string[];
  alerts: PriceAlert[];
  priceReports: PriceDifferenceReport[];
}

export interface PersistedUserPlan {
  plan: PlanId;
  trialEndsAt: string | null;
  dailyChecks: DailyCheckLog;
}

export const EMPTY_USER_DATA: PersistedUserData = {
  favorites: [],
  alerts: [],
  priceReports: [],
};

export const EMPTY_USER_PLAN: PersistedUserPlan = {
  plan: "free",
  trialEndsAt: null,
  dailyChecks: { dateKey: "", slugs: [] },
};

export function getBrowserStorage(): KeyValueStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readJson<T>(
  storage: KeyValueStorage | null,
  key: string,
  fallback: T
): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(
  storage: KeyValueStorage | null,
  key: string,
  value: unknown
): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function readUserData(
  storage: KeyValueStorage | null,
  userId: string
): PersistedUserData {
  const parsed = readJson<Partial<PersistedUserData>>(
    storage,
    getUserDataKey(userId),
    {}
  );
  return {
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
    alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
    priceReports: Array.isArray(parsed.priceReports) ? parsed.priceReports : [],
  };
}

export function writeUserData(
  storage: KeyValueStorage | null,
  userId: string,
  data: PersistedUserData
): void {
  writeJson(storage, getUserDataKey(userId), data);
}

export function readUserPlan(
  storage: KeyValueStorage | null,
  userId: string
): PersistedUserPlan {
  const parsed = readJson<Partial<PersistedUserPlan>>(
    storage,
    getUserPlanKey(userId),
    {}
  );
  return {
    plan: parsed.plan === "plus" ? "plus" : "free",
    trialEndsAt: typeof parsed.trialEndsAt === "string" ? parsed.trialEndsAt : null,
    dailyChecks:
      parsed.dailyChecks &&
      typeof parsed.dailyChecks.dateKey === "string" &&
      Array.isArray(parsed.dailyChecks.slugs)
        ? parsed.dailyChecks
        : { dateKey: "", slugs: [] },
  };
}

export function writeUserPlan(
  storage: KeyValueStorage | null,
  userId: string,
  planState: PersistedUserPlan
): void {
  writeJson(storage, getUserPlanKey(userId), planState);
}

export function readGuestChecks(storage: KeyValueStorage | null): DailyCheckLog {
  const parsed = readJson<Partial<DailyCheckLog>>(
    storage,
    GUEST_CHECKS_KEY,
    {}
  );
  return {
    dateKey: typeof parsed.dateKey === "string" ? parsed.dateKey : "",
    slugs: Array.isArray(parsed.slugs) ? parsed.slugs : [],
  };
}

export function writeGuestChecks(
  storage: KeyValueStorage | null,
  log: DailyCheckLog
): void {
  writeJson(storage, GUEST_CHECKS_KEY, log);
}

/**
 * On the very first sign-up, adopts any existing unscoped favorites and watches
 * from legacy keys (`vericart-storage-v2` / `vericart-plan-v1`) so existing
 * test data is preserved for the first account, then clears legacy keys so
 * subsequent accounts stay cleanly isolated.
 */
export function adoptLegacyUnscopedDataIfNeeded(
  storage: KeyValueStorage | null,
  userId: string
): boolean {
  if (!storage) return false;
  if (storage.getItem(LEGACY_ADOPTED_KEY) === "1") return false;

  let adopted = false;

  const rawLegacyData = storage.getItem(LEGACY_DATA_KEY);
  if (rawLegacyData) {
    try {
      const parsed = JSON.parse(rawLegacyData) as {
        state?: Partial<PersistedUserData>;
      } & Partial<PersistedUserData>;
      const src = parsed.state ?? parsed;
      const favorites = Array.isArray(src.favorites) ? src.favorites : [];
      const alerts = Array.isArray(src.alerts) ? src.alerts : [];
      const priceReports = Array.isArray(src.priceReports)
        ? src.priceReports
        : [];
      if (
        favorites.length > 0 ||
        alerts.length > 0 ||
        priceReports.length > 0
      ) {
        const existing = readUserData(storage, userId);
        writeUserData(storage, userId, {
          favorites: Array.from(new Set([...existing.favorites, ...favorites])),
          alerts: existing.alerts.length > 0 ? existing.alerts : alerts,
          priceReports:
            existing.priceReports.length > 0
              ? existing.priceReports
              : priceReports,
        });
        adopted = true;
      }
    } catch {
      // Ignore malformed legacy storage
    }
    storage.removeItem(LEGACY_DATA_KEY);
  }

  const rawLegacyPlan = storage.getItem(LEGACY_PLAN_KEY);
  if (rawLegacyPlan) {
    try {
      const parsed = JSON.parse(rawLegacyPlan) as {
        state?: Partial<PersistedUserPlan>;
      } & Partial<PersistedUserPlan>;
      const src = parsed.state ?? parsed;
      if (src.plan === "plus" || src.dailyChecks) {
        writeUserPlan(storage, userId, {
          plan: src.plan === "plus" ? "plus" : "free",
          trialEndsAt:
            typeof src.trialEndsAt === "string" ? src.trialEndsAt : null,
          dailyChecks:
            src.dailyChecks &&
            typeof src.dailyChecks.dateKey === "string" &&
            Array.isArray(src.dailyChecks.slugs)
              ? src.dailyChecks
              : { dateKey: "", slugs: [] },
        });
        adopted = true;
      }
    } catch {
      // Ignore malformed legacy plan storage
    }
    storage.removeItem(LEGACY_PLAN_KEY);
  }

  storage.setItem(LEGACY_ADOPTED_KEY, "1");
  return adopted;
}

export function clearUserScopedData(
  storage: KeyValueStorage | null,
  userId: string
): void {
  if (!storage) return;
  storage.removeItem(getUserDataKey(userId));
  storage.removeItem(getUserPlanKey(userId));
}
