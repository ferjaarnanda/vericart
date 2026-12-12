"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AlertChannel = "in_app" | "telegram" | "whatsapp";

export interface PriceAlert {
  id: string;
  productSlug: string;
  productName: string;
  categoryLabel: string;
  targetPrice: number;
  savedBestTotal: number;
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
  favorites: string[]; // product slugs
  alerts: PriceAlert[];
  priceReports: PriceDifferenceReport[];
  hydrated: boolean;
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

export const useVeriCartStore = create<VeriCartState>()(
  persist(
    (set, get) => ({
      favorites: [],
      alerts: [],
      priceReports: [],
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      toggleFavorite: (slug) =>
        set((state) => {
          const exists = state.favorites.includes(slug);
          return {
            favorites: exists
              ? state.favorites.filter((item) => item !== slug)
              : [...state.favorites, slug],
          };
        }),
      isFavorite: (slug) => get().favorites.includes(slug),
      addOrUpdateAlert: (incoming) =>
        set((state) => {
          const existing = state.alerts.find(
            (item) => item.productSlug === incoming.productSlug
          );
          if (existing) {
            return {
              alerts: state.alerts.map((item) =>
                item.productSlug === incoming.productSlug
                  ? {
                      ...item,
                      targetPrice: incoming.targetPrice,
                      savedBestTotal: incoming.savedBestTotal,
                      channel: incoming.channel,
                    }
                  : item
              ),
            };
          }
          const created: PriceAlert = {
            ...incoming,
            id: `alert-${incoming.productSlug}`,
            createdAt: new Date().toISOString(),
          };
          return { alerts: [created, ...state.alerts] };
        }),
      removeAlert: (productSlug) =>
        set((state) => ({
          alerts: state.alerts.filter((item) => item.productSlug !== productSlug),
        })),
      updateTargetPrice: (productSlug, targetPrice) =>
        set((state) => ({
          alerts: state.alerts.map((item) =>
            item.productSlug === productSlug ? { ...item, targetPrice } : item
          ),
        })),
      syncAlertTotals: (totalsBySlug) =>
        set((state) => ({
          alerts: state.alerts.map((item) => {
            const nextTotal = totalsBySlug[item.productSlug];
            return typeof nextTotal === "number"
              ? { ...item, savedBestTotal: nextTotal }
              : item;
          }),
        })),
      addPriceReport: (incoming) =>
        set((state) => ({
          priceReports: [
            {
              ...incoming,
              id: `rep-${incoming.offerId}-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
            ...state.priceReports,
          ],
        })),
    }),
    {
      name: "vericart-storage-v2",
      partialize: (state) => ({
        favorites: state.favorites,
        alerts: state.alerts,
        priceReports: state.priceReports,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
