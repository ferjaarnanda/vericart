"use client";

import { useCallback, useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  canUseFeature,
  computeTrialEndDate,
  evaluateProductCheck,
  getLocalDateKey,
  getRemainingDailyChecks,
  normalizeDailyChecks,
  PLANS,
  resolveEffectivePlan,
  type DailyCheckLog,
  type PlanConfig,
  type PlanFeature,
  type PlanId,
} from "@/lib/plans";

interface PlanStoreState {
  plan: PlanId;
  trialEndsAt: string | null;
  dailyChecks: DailyCheckLog;
  hydrated: boolean;
  setHydrated: (hydrated: boolean) => void;
  startPlusTrial: (now?: Date) => void;
  revertToFree: () => void;
  syncTrialExpiry: (now?: Date) => void;
  recordProductCheck: (
    slug: string,
    now?: Date
  ) => { allowed: boolean; remaining: number | null };
}

export const usePlanStore = create<PlanStoreState>()(
  persist(
    (set, get) => ({
      plan: "free",
      trialEndsAt: null,
      dailyChecks: { dateKey: "", slugs: [] },
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      startPlusTrial: (now) => {
        const safeNow = now instanceof Date ? now : new Date();
        set({
          plan: "plus",
          trialEndsAt: computeTrialEndDate(safeNow),
        });
      },
      revertToFree: () =>
        set({
          plan: "free",
          trialEndsAt: null,
        }),
      syncTrialExpiry: (now) => {
        const safeNow = now instanceof Date ? now : new Date();
        const state = get();
        const resolved = resolveEffectivePlan(
          state.plan,
          state.trialEndsAt,
          safeNow
        );
        const todayKey = getLocalDateKey(safeNow);
        const normalizedChecks = normalizeDailyChecks(state.dailyChecks, todayKey);
        if (
          resolved.expired ||
          normalizedChecks.dateKey !== state.dailyChecks.dateKey
        ) {
          set({
            plan: resolved.plan,
            trialEndsAt: resolved.trialEndsAt,
            dailyChecks: normalizedChecks,
          });
        }
      },
      recordProductCheck: (slug, now) => {
        const safeNow = now instanceof Date ? now : new Date();
        const state = get();
        const resolved = resolveEffectivePlan(
          state.plan,
          state.trialEndsAt,
          safeNow
        );
        const todayKey = getLocalDateKey(safeNow);
        const result = evaluateProductCheck(
          resolved.plan,
          state.dailyChecks,
          slug,
          todayKey
        );

        const changed =
          resolved.expired ||
          result.nextLog.dateKey !== state.dailyChecks.dateKey ||
          result.nextLog.slugs.length !== state.dailyChecks.slugs.length;

        if (changed) {
          set({
            plan: resolved.plan,
            trialEndsAt: resolved.trialEndsAt,
            dailyChecks: result.nextLog,
          });
        }

        return { allowed: result.allowed, remaining: result.remaining };
      },
    }),
    {
      name: "vericart-plan-v1",
      partialize: (state) => ({
        plan: state.plan,
        trialEndsAt: state.trialEndsAt,
        dailyChecks: state.dailyChecks,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const resolved = resolveEffectivePlan(state.plan, state.trialEndsAt);
        if (resolved.expired) {
          state.revertToFree();
        }
        state.syncTrialExpiry();
        state.setHydrated(true);
      },
    }
  )
);

export interface UsePlanResult {
  plan: PlanId;
  config: PlanConfig;
  isPlus: boolean;
  trialEndsAt: string | null;
  hydrated: boolean;
  can: (feature: PlanFeature) => boolean;
  limits: {
    dailyProductCheckLimit: number | null;
    maxWatches: number;
    historyDays: number;
    allowedMarketplaces: PlanConfig["allowedMarketplaces"];
    freeFlagsCount: number | null;
  };
  remainingChecksToday: number | null;
  checkedSlugsToday: string[];
  startPlusTrial: () => void;
  revertToFree: () => void;
  recordProductCheck: (slug: string) => { allowed: boolean; remaining: number | null };
}

export function usePlan(): UsePlanResult {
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

  const effective = hydrated
    ? resolveEffectivePlan(rawPlan, rawTrialEndsAt)
    : { plan: "free" as PlanId, trialEndsAt: null, expired: false };

  const plan = effective.plan;
  const config = PLANS[plan];
  const todayKey = getLocalDateKey();
  const normalized = hydrated
    ? normalizeDailyChecks(dailyChecks, todayKey)
    : { dateKey: todayKey, slugs: [] };

  const can = useCallback(
    (feature: PlanFeature) => canUseFeature(plan, feature),
    [plan]
  );

  return {
    plan,
    config,
    isPlus: plan === "plus",
    trialEndsAt: effective.trialEndsAt,
    hydrated,
    can,
    limits: {
      dailyProductCheckLimit: config.dailyProductCheckLimit,
      maxWatches: config.maxWatches,
      historyDays: config.historyDays,
      allowedMarketplaces: config.allowedMarketplaces,
      freeFlagsCount: config.freeFlagsCount,
    },
    remainingChecksToday: getRemainingDailyChecks(plan, normalized, todayKey),
    checkedSlugsToday: normalized.slugs,
    startPlusTrial,
    revertToFree,
    recordProductCheck,
  };
}
