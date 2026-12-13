"use client";

import { create } from "zustand";
import {
  EMPTY_USER_DATA,
  getBrowserStorage,
  readUserData,
  writeUserData,
} from "@/lib/auth/storage";

export type AlertChannel = "in_app" | "telegram" | "whatsapp";

export interface PriceAlert {
  id: string;
  productSlug: string;
  productName: string;
  categoryLabel: string;
  targetPrice: number;
  savedBestTotal: number;
  previousBestTotal?: number;
  lastCheckedAt?: string;
  channel: AlertChannel;
  createdAt: string;
}

export interface PriceDifferenceReport {
  id: string;
  offerId: string;
  productSlug: string;
  storeName: string;
  reportedPrice: number;
  note: string;
  createdAt: string;
}

interface VeriCartState {
  activeUserId: string | null;
  favorites: string[]; // product slugs
  alerts: PriceAlert[];
  priceReports: PriceDifferenceReport[];
  hydrated: boolean;
  loadForUser: (userId: string | null) => void;
  setHydrated: (hydrated: boolean) => void;
  toggleFavorite: (slug: string) => void;
  isFavorite: (slug: string) => boolean;
  addOrUpdateAlert: (alert: Omit<PriceAlert, "id" | "createdAt">) => void;
  removeAlert: (productSlug: string) => void;
  updateTargetPrice: (productSlug: string, targetPrice: number) => void;
  syncAlertTotals: (totalsBySlug: Record<string, number>) => void;
  addPriceReport: (
    report: Omit<PriceDifferenceReport, "id" | "createdAt">
  ) => void;
}

function persistIfMember(
  userId: string | null,
  next: {
    favorites: string[];
    alerts: PriceAlert[];
    priceReports: PriceDifferenceReport[];
  }
) {
  if (!userId) return;
  writeUserData(getBrowserStorage(), userId, next);
}

export const useVeriCartStore = create<VeriCartState>()((set, get) => ({
  activeUserId: null,
  favorites: [],
  alerts: [],
  priceReports: [],
  hydrated: false,
  setHydrated: (hydrated) => set({ hydrated }),
  loadForUser: (userId) => {
    if (!userId) {
      set({
        activeUserId: null,
        ...EMPTY_USER_DATA,
        hydrated: true,
      });
      return;
    }
    const loaded = readUserData(getBrowserStorage(), userId);
    set({
      activeUserId: userId,
      favorites: loaded.favorites,
      alerts: loaded.alerts,
      priceReports: loaded.priceReports,
      hydrated: true,
    });
  },
  toggleFavorite: (slug) =>
    set((state) => {
      if (!state.activeUserId) return state;
      const exists = state.favorites.includes(slug);
      const favorites = exists
        ? state.favorites.filter((item) => item !== slug)
        : [...state.favorites, slug];
      persistIfMember(state.activeUserId, {
        favorites,
        alerts: state.alerts,
        priceReports: state.priceReports,
      });
      return { favorites };
    }),
  isFavorite: (slug) => get().favorites.includes(slug),
  addOrUpdateAlert: (incoming) =>
    set((state) => {
      if (!state.activeUserId) return state;
      const nowIso = new Date().toISOString();
      const existing = state.alerts.find(
        (item) => item.productSlug === incoming.productSlug
      );
      const alerts = existing
        ? state.alerts.map((item) =>
            item.productSlug === incoming.productSlug
              ? {
                  ...item,
                  targetPrice: incoming.targetPrice,
                  previousBestTotal:
                    item.savedBestTotal !== incoming.savedBestTotal
                      ? item.savedBestTotal
                      : item.previousBestTotal,
                  savedBestTotal: incoming.savedBestTotal,
                  lastCheckedAt: nowIso,
                  channel: incoming.channel,
                }
              : item
          )
        : [
            {
              ...incoming,
              id: `alert-${incoming.productSlug}`,
              lastCheckedAt: nowIso,
              createdAt: nowIso,
            },
            ...state.alerts,
          ];
      persistIfMember(state.activeUserId, {
        favorites: state.favorites,
        alerts,
        priceReports: state.priceReports,
      });
      return { alerts };
    }),
  removeAlert: (productSlug) =>
    set((state) => {
      if (!state.activeUserId) return state;
      const alerts = state.alerts.filter(
        (item) => item.productSlug !== productSlug
      );
      persistIfMember(state.activeUserId, {
        favorites: state.favorites,
        alerts,
        priceReports: state.priceReports,
      });
      return { alerts };
    }),
  updateTargetPrice: (productSlug, targetPrice) =>
    set((state) => {
      if (!state.activeUserId) return state;
      const alerts = state.alerts.map((item) =>
        item.productSlug === productSlug ? { ...item, targetPrice } : item
      );
      persistIfMember(state.activeUserId, {
        favorites: state.favorites,
        alerts,
        priceReports: state.priceReports,
      });
      return { alerts };
    }),
  syncAlertTotals: (totalsBySlug) =>
    set((state) => {
      if (!state.activeUserId) return state;
      const nowIso = new Date().toISOString();
      const alerts = state.alerts.map((item) => {
        const nextTotal = totalsBySlug[item.productSlug];
        if (typeof nextTotal !== "number") return item;
        const previousBestTotal =
          nextTotal !== item.savedBestTotal
            ? item.savedBestTotal
            : item.previousBestTotal;
        return {
          ...item,
          previousBestTotal,
          savedBestTotal: nextTotal,
          lastCheckedAt: nowIso,
        };
      });
      persistIfMember(state.activeUserId, {
        favorites: state.favorites,
        alerts,
        priceReports: state.priceReports,
      });
      return { alerts };
    }),
  addPriceReport: (incoming) =>
    set((state) => {
      const priceReports = [
        {
          ...incoming,
          id: `rep-${incoming.offerId}-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...state.priceReports,
      ];
      persistIfMember(state.activeUserId, {
        favorites: state.favorites,
        alerts: state.alerts,
        priceReports,
      });
      return { priceReports };
    }),
}));
