"use client";

import { useCallback, useEffect } from "react";
import { create } from "zustand";
import {
  ACCESS_LEVELS,
  canUseFeature,
  computeTrialEndDate,
  evaluateProductCheck,
  getLocalDateKey,
  getRemainingDailyChecks,
  normalizeDailyChecks,
  resolveAccessLevel,
  resolveEffectivePlan,
  type AccessLevel,
  type AccessLevelConfig,
  type DailyCheckLog,
  type PlanFeature,
  type PlanId,
} from "@/lib/plans";
import {
  getBrowserStorage,
  readGuestChecks,
  readUserPlan,
  writeGuestChecks,
  writeUserPlan,
} from "@/lib/auth/storage";

interface PlanStoreState {
  activeUserId: string | null;
  plan: PlanId;
  trialEndsAt: string | null;
  dailyChecks: DailyCheckLog;
  hydrated: boolean;
  loadForUser: (userId: string | null, now?: Date) => void;
  setHydrated: (hydrated: boolean) => void;
  startPlusTrial: (now?: Date) => void;
  revertToFree: () => void;
  syncTrialExpiry: (now?: Date) => void;
  recordProductCheck: (
    slug: string,
    now?: Date
  ) => { allowed: boolean; remaining: number | null };
}

function persistPlanState(
  userId: string | null,
  state: { plan: PlanId; trialEndsAt: string | null; dailyChecks: DailyCheckLog }
) {
  const storage = getBrowserStorage();
  if (!userId) {
    writeGuestChecks(storage, state.dailyChecks);
    return;
  }
  writeUserPlan(storage, userId, state);
}

export const usePlanStore = create<PlanStoreState>()((set, get) => ({
  activeUserId: null,
  plan: "free",
  trialEndsAt: null,
  dailyChecks: { dateKey: "", slugs: [] },
  hydrated: false,
  setHydrated: (hydrated) => set({ hydrated }),
  loadForUser: (userId, now) => {
    const safeNow = now instanceof Date ? now : new Date();
    const todayKey = getLocalDateKey(safeNow);
    const storage = getBrowserStorage();

    if (!userId) {
      const guestChecks = normalizeDailyChecks(
        readGuestChecks(storage),
        todayKey
      );
      set({
        activeUserId: null,
        plan: "free",
        trialEndsAt: null,
        dailyChecks: guestChecks,
        hydrated: true,
      });
      return;
    }

    const stored = readUserPlan(storage, userId);
    const resolved = resolveEffectivePlan(
      stored.plan,
      stored.trialEndsAt,
      safeNow
    );
    const normalizedChecks = normalizeDailyChecks(stored.dailyChecks, todayKey);
    const nextState = {
      plan: resolved.plan,
      trialEndsAt: resolved.trialEndsAt,
      dailyChecks: normalizedChecks,
    };

    if (
      resolved.expired ||
      normalizedChecks.dateKey !== stored.dailyChecks.dateKey
    ) {
      writeUserPlan(storage, userId, nextState);
    }

    set({
      activeUserId: userId,
      ...nextState,
      hydrated: true,
    });
  },
  startPlusTrial: (now) => {
    const state = get();
    if (!state.activeUserId) return; // Guests must sign up before activating Plus trial
    const safeNow = now instanceof Date ? now : new Date();
    const next = {
      plan: "plus" as PlanId,
      trialEndsAt: computeTrialEndDate(safeNow),
      dailyChecks: state.dailyChecks,
    };
    persistPlanState(state.activeUserId, next);
    set({ plan: next.plan, trialEndsAt: next.trialEndsAt });
  },
  revertToFree: () => {
    const state = get();
    if (!state.activeUserId) return;
    const next = {
      plan: "free" as PlanId,
      trialEndsAt: null,
      dailyChecks: state.dailyChecks,
    };
    persistPlanState(state.activeUserId, next);
    set({ plan: "free", trialEndsAt: null });
  },
  syncTrialExpiry: (now) => {
    const safeNow = now instanceof Date ? now : new Date();
    const state = get();
    const todayKey = getLocalDateKey(safeNow);
    const normalizedChecks = normalizeDailyChecks(state.dailyChecks, todayKey);

    if (!state.activeUserId) {
      if (normalizedChecks.dateKey !== state.dailyChecks.dateKey) {
        persistPlanState(null, {
          plan: "free",
          trialEndsAt: null,
          dailyChecks: normalizedChecks,
        });
        set({ dailyChecks: normalizedChecks });
      }
      return;
    }

    const resolved = resolveEffectivePlan(
      state.plan,
      state.trialEndsAt,
      safeNow
    );
    if (
      resolved.expired ||
      normalizedChecks.dateKey !== state.dailyChecks.dateKey
    ) {
      const next = {
        plan: resolved.plan,
        trialEndsAt: resolved.trialEndsAt,
        dailyChecks: normalizedChecks,
      };
      persistPlanState(state.activeUserId, next);
      set(next);
    }
  },
  recordProductCheck: (slug, now) => {
    const safeNow = now instanceof Date ? now : new Date();
    const state = get();
    const isAuthenticated = state.activeUserId !== null;
    const resolved = resolveAccessLevel(
      isAuthenticated,
      state.plan,
      state.trialEndsAt,
      safeNow
    );
    const todayKey = getLocalDateKey(safeNow);
    const result = evaluateProductCheck(
      resolved.level,
      state.dailyChecks,
      slug,
      todayKey
    );

    const changed =
      resolved.expired ||
      result.nextLog.dateKey !== state.dailyChecks.dateKey ||
      result.nextLog.slugs.length !== state.dailyChecks.slugs.length;

    if (changed) {
      const next = {
        plan: resolved.plan,
        trialEndsAt: resolved.trialEndsAt,
        dailyChecks: result.nextLog,
      };
      persistPlanState(state.activeUserId, next);
      set(next);
    }

    return { allowed: result.allowed, remaining: result.remaining };
  },
}));

export interface UsePlanResult {
  accessLevel: AccessLevel;
  plan: PlanId;
  config: AccessLevelConfig;
  isGuest: boolean;
  isPlus: boolean;
  trialEndsAt: string | null;
  hydrated: boolean;
  can: (feature: PlanFeature) => boolean;
  limits: {
    dailyProductCheckLimit: number | null;
    maxWatches: number;
    historyDays: number;
    allowedMarketplaces: AccessLevelConfig["allowedMarketplaces"];
    freeFlagsCount: number | null;
    canFavorite: boolean;
    canSelfCompare: boolean;
  };
  usedChecksToday: number;
  remainingChecksToday: number | null;
  checkedSlugsToday: string[];
  startPlusTrial: () => void;
  revertToFree: () => void;
  recordProductCheck: (
    slug: string
  ) => { allowed: boolean; remaining: number | null };
}

export function usePlan(): UsePlanResult {
  const activeUserId = usePlanStore((s) => s.activeUserId);
  const rawPlan = usePlanStore((s) => s.plan);
  const rawTrialEndsAt = usePlanStore((s) => s.trialEndsAt);
  const dailyChecks = usePlanStore((s) => s.dailyChecks);
  const hydrated = usePlanStore((s) => s.hydrated);
  const startPlusTrial = usePlanStore((s) => s.startPlusTrial);
  const revertToFree = usePlanStore((s) => s.revertToFree);
  const syncTrialExpiry = usePlanStore((s) => s.syncTrialExpiry);
  const recordProductCheck = usePlanStore((s) => s.recordProductCheck);

  useEffect(() => {
    if (hydrated) {
      syncTrialExpiry();
    }
  }, [hydrated, syncTrialExpiry]);

  const isAuthenticated = activeUserId !== null;
  const effective = hydrated
    ? resolveAccessLevel(isAuthenticated, rawPlan, rawTrialEndsAt)
    : {
        level: "guest" as AccessLevel,
        plan: "free" as PlanId,
        trialEndsAt: null,
        expired: false,
      };

  const accessLevel = effective.level;
  const config = ACCESS_LEVELS[accessLevel];
  const todayKey = getLocalDateKey();
  const normalized = hydrated
    ? normalizeDailyChecks(dailyChecks, todayKey)
    : { dateKey: todayKey, slugs: [] };

  const can = useCallback(
    (feature: PlanFeature) => canUseFeature(accessLevel, feature),
    [accessLevel]
  );

  return {
    accessLevel,
    plan: effective.plan,
    config,
    isGuest: accessLevel === "guest",
    isPlus: accessLevel === "plus",
    trialEndsAt: effective.trialEndsAt,
    hydrated,
    can,
    limits: {
      dailyProductCheckLimit: config.dailyProductCheckLimit,
      maxWatches: config.maxWatches,
      historyDays: config.historyDays,
      allowedMarketplaces: config.allowedMarketplaces,
      freeFlagsCount: config.freeFlagsCount,
      canFavorite: config.canFavorite,
      canSelfCompare: config.canSelfCompare,
    },
    usedChecksToday: normalized.slugs.length,
    remainingChecksToday: getRemainingDailyChecks(
      accessLevel,
      normalized,
      todayKey
    ),
    checkedSlugsToday: normalized.slugs,
    startPlusTrial,
    revertToFree,
    recordProductCheck,
  };
}
