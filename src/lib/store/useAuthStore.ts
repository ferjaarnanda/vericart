"use client";

import { create } from "zustand";
import {
  getAuthProvider,
  type AuthResult,
  type AuthUser,
  type SignInInput,
  type SignUpInput,
} from "@/lib/auth";
import { useVeriCartStore } from "./useVeriCartStore";
import { usePlanStore } from "./usePlanStore";

interface AuthStoreState {
  user: AuthUser | null;
  loading: boolean;
  initialized: boolean;
  init: () => Promise<void>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signIn: (input: SignInInput) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

function syncUserScopedStores(user: AuthUser | null) {
  const userId = user?.id ?? null;
  useVeriCartStore.getState().loadForUser(userId);
  usePlanStore.getState().loadForUser(userId);
}

let initPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthStoreState>()((set, get) => ({
  user: null,
  loading: true,
  initialized: false,
  init: async () => {
    if (get().initialized) return;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      set({ loading: true });
      try {
        const provider = getAuthProvider();
        const current = await provider.currentUser();
        syncUserScopedStores(current);
        set({ user: current, loading: false, initialized: true });
      } catch {
        syncUserScopedStores(null);
        set({ user: null, loading: false, initialized: true });
      } finally {
        initPromise = null;
      }
    })();

    return initPromise;
  },
  signUp: async (input) => {
    const provider = getAuthProvider();
    const res = await provider.signUp(input);
    if (res.ok) {
      syncUserScopedStores(res.user);
      set({ user: res.user, loading: false, initialized: true });
    }
    return res;
  },
  signIn: async (input) => {
    const provider = getAuthProvider();
    const res = await provider.signIn(input);
    if (res.ok) {
      syncUserScopedStores(res.user);
      set({ user: res.user, loading: false, initialized: true });
    }
    return res;
  },
  signOut: async () => {
    const provider = getAuthProvider();
    await provider.signOut();
    syncUserScopedStores(null);
    set({ user: null, loading: false, initialized: true });
  },
  deleteAccount: async () => {
    const current = get().user;
    if (!current) return;
    const provider = getAuthProvider();
    if (provider.deleteAccountData) {
      await provider.deleteAccountData(current.id);
    } else {
      await provider.signOut();
    }
    syncUserScopedStores(null);
    set({ user: null, loading: false, initialized: true });
  },
}));
