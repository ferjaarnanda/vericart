import { describe, expect, it } from "vitest";
import {
  ACCESS_LEVELS,
  canAddPriceWatch,
  canUseFeature,
  computeTrialEndDate,
  evaluateProductCheck,
  getLocalDateKey,
  getRemainingDailyChecks,
  isMarketplaceAllowed,
  PLAN_COMPARISON_ROWS,
  PLANS,
  resolveAccessLevel,
  resolveEffectivePlan,
  sliceHistoryByPlan,
  TRIAL_LENGTH_DAYS,
  type DailyCheckLog,
} from "@/lib/plans";
import type { PriceHistoryPoint } from "@/lib/engine";

describe("Plans config & freemium gating (lib/plans.ts)", () => {
  it("counts unique products per day, does not double-count re-opens, blocks the 11th on Gratis, and resets on a new day", () => {
    let log: DailyCheckLog = { dateKey: "2026-12-12", slugs: [] };

    // Open 10 distinct products
    for (let i = 1; i <= 10; i += 1) {
      const res = evaluateProductCheck("free", log, `prod-${i}`, "2026-12-12");
      expect(res.allowed).toBe(true);
      expect(res.alreadyCounted).toBe(false);
      expect(res.usedToday).toBe(i);
      expect(res.remaining).toBe(10 - i);
      log = res.nextLog;
    }

    // Re-opening an already-checked product does NOT count again and stays allowed
    const reopen = evaluateProductCheck("free", log, "prod-3", "2026-12-12");
    expect(reopen.allowed).toBe(true);
    expect(reopen.alreadyCounted).toBe(true);
    expect(reopen.usedToday).toBe(10);
    expect(reopen.remaining).toBe(0);

    // Opening an 11th unique product is blocked on Gratis
    const eleventh = evaluateProductCheck("free", log, "prod-11", "2026-12-12");
    expect(eleventh.allowed).toBe(false);
    expect(eleventh.usedToday).toBe(10);
    expect(eleventh.remaining).toBe(0);

    // Plus is unlimited even past 10 products
    const plusCheck = evaluateProductCheck("plus", log, "prod-11", "2026-12-12");
    expect(plusCheck.allowed).toBe(true);
    expect(plusCheck.remaining).toBeNull();

    // New day resets counter to fresh 10
    expect(getRemainingDailyChecks("free", log, "2026-12-13")).toBe(10);
    const nextDay = evaluateProductCheck("free", log, "prod-11", "2026-12-13");
    expect(nextDay.allowed).toBe(true);
    expect(nextDay.usedToday).toBe(1);
    expect(nextDay.remaining).toBe(9);
  });

  it("enforces price watch caps (Gratis max 2, Plus max 20) while allowing updates to existing watches", () => {
    expect(PLANS.free.maxWatches).toBe(2);
    expect(PLANS.plus.maxWatches).toBe(20);

    expect(canAddPriceWatch("free", 0, false)).toBe(true);
    expect(canAddPriceWatch("free", 1, false)).toBe(true);
    expect(canAddPriceWatch("free", 2, false)).toBe(false);
    // Updating an existing watch stays allowed at cap
    expect(canAddPriceWatch("free", 2, true)).toBe(true);

    expect(canAddPriceWatch("plus", 19, false)).toBe(true);
    expect(canAddPriceWatch("plus", 20, false)).toBe(false);
    expect(canAddPriceWatch("plus", 20, true)).toBe(true);
  });

  it("slices price history to 7 days for Gratis (older 23 locked) and full 30 days for Plus", () => {
    const points: PriceHistoryPoint[] = Array.from({ length: 30 }, (_, i) => ({
      date: `2026-11-${String(i + 1).padStart(2, "0")}`,
      listedPrice: 150000,
      totalPrice: 140000 + i * 500,
    }));

    const freeSlice = sliceHistoryByPlan(points, "free");
    expect(freeSlice.maxDays).toBe(7);
    expect(freeSlice.visiblePoints.length).toBe(7);
    expect(freeSlice.lockedPoints.length).toBe(23);
    expect(freeSlice.visiblePoints[0].date).toBe(points[23].date);

    const plusSlice = sliceHistoryByPlan(points, "plus");
    expect(plusSlice.maxDays).toBe(30);
    expect(plusSlice.visiblePoints.length).toBe(30);
    expect(plusSlice.lockedPoints.length).toBe(0);
  });

  it("gates global marketplace to Plus only while keeping Shopee and Tokopedia open on Gratis", () => {
    expect(isMarketplaceAllowed("free", "shopee")).toBe(true);
    expect(isMarketplaceAllowed("free", "tokopedia")).toBe(true);
    expect(isMarketplaceAllowed("free", "global")).toBe(false);

    expect(isMarketplaceAllowed("plus", "shopee")).toBe(true);
    expect(isMarketplaceAllowed("plus", "tokopedia")).toBe(true);
    expect(isMarketplaceAllowed("plus", "global")).toBe(true);

    expect(canUseFeature("free", "global_marketplace")).toBe(false);
    expect(canUseFeature("plus", "global_marketplace")).toBe(true);
    expect(canUseFeature("free", "full_trust_audit")).toBe(false);
    expect(canUseFeature("plus", "full_trust_audit")).toBe(true);
  });

  it("activates a 7-day trial and reverts expired trials back to free", () => {
    const start = new Date("2026-12-12T10:00:00Z");
    const trialEnd = computeTrialEndDate(start, TRIAL_LENGTH_DAYS);
    expect(getLocalDateKey(new Date(trialEnd))).toContain("2026-12-19");

    // Day 6: still active Plus
    const day6 = new Date("2026-12-18T10:00:00Z");
    const active = resolveEffectivePlan("plus", trialEnd, day6);
    expect(active.plan).toBe("plus");
    expect(active.expired).toBe(false);
    expect(active.trialEndsAt).toBe(trialEnd);

    // Day 7 exact expiry: reverts to free
    const day7 = new Date("2026-12-19T10:00:00Z");
    const expired = resolveEffectivePlan("plus", trialEnd, day7);
    expect(expired.plan).toBe("free");
    expect(expired.expired).toBe(true);
    expect(expired.trialEndsAt).toBeNull();
  });

  it("enforces distinct limits across all three access levels (Tamu, Gratis, Plus)", () => {
    expect(ACCESS_LEVELS.guest.dailyProductCheckLimit).toBe(3);
    expect(ACCESS_LEVELS.free.dailyProductCheckLimit).toBe(10);
    expect(ACCESS_LEVELS.plus.dailyProductCheckLimit).toBeNull();

    // Guest check quota stops at 3 unique products/day
    let guestLog: DailyCheckLog = { dateKey: "2026-12-13", slugs: [] };
    for (let i = 1; i <= 3; i += 1) {
      const res = evaluateProductCheck("guest", guestLog, `g-${i}`, "2026-12-13");
      expect(res.allowed).toBe(true);
      guestLog = res.nextLog;
    }
    expect(evaluateProductCheck("guest", guestLog, "g-2", "2026-12-13").allowed).toBe(
      true
    );
    expect(evaluateProductCheck("guest", guestLog, "g-4", "2026-12-13").allowed).toBe(
      false
    );

    // Guest cannot favorite, watch, self-compare, or view global marketplace
    expect(canUseFeature("guest", "favorites")).toBe(false);
    expect(canUseFeature("guest", "price_watches")).toBe(false);
    expect(canUseFeature("guest", "self_compare")).toBe(false);
    expect(canUseFeature("guest", "global_marketplace")).toBe(false);
    expect(canAddPriceWatch("guest", 0, false)).toBe(false);
    expect(ACCESS_LEVELS.guest.historyDays).toBe(7);

    // Gratis can favorite, self-compare, and watch up to 2, no global
    expect(canUseFeature("free", "favorites")).toBe(true);
    expect(canUseFeature("free", "price_watches")).toBe(true);
    expect(canUseFeature("free", "self_compare")).toBe(true);
    expect(canUseFeature("free", "global_marketplace")).toBe(false);

    // Unauthenticated users always resolve to guest level
    expect(resolveAccessLevel(false, "plus", null).level).toBe("guest");
    expect(resolveAccessLevel(true, "free", null).level).toBe("free");
    expect(resolveAccessLevel(true, "plus", null).level).toBe("plus");

    // Comparison table defines all three columns
    expect(PLAN_COMPARISON_ROWS.length).toBeGreaterThanOrEqual(7);
    for (const row of PLAN_COMPARISON_ROWS) {
      expect(row.guest.length).toBeGreaterThan(0);
      expect(row.free.length).toBeGreaterThan(0);
      expect(row.plus.length).toBeGreaterThan(0);
    }
  });
});
