import { describe, expect, it } from "vitest";
import {
  AUTH_USERS_KEY,
  evaluateRouteGuard,
  getUserDataKey,
  getUserPlanKey,
  isProtectedRoute,
  LEGACY_DATA_KEY,
  LocalAuthProvider,
  readUserData,
  readUserPlan,
  sanitizeNextPath,
  SESSION_TTL_DAYS,
  writeUserData,
  writeUserPlan,
  type KeyValueStorage,
} from "@/lib/auth";

function createMemoryStorage(): KeyValueStorage & {
  dump(): Record<string, string>;
} {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

describe("LocalAuthProvider & per-user data isolation", () => {
  it("supports sign-up, sign-in, sign-out, and never stores plaintext passwords in storage", async () => {
    const storage = createMemoryStorage();
    const provider = new LocalAuthProvider({
      storage,
      pbkdf2Iterations: 5000,
    });

    const secret = "RahasiaKuat#2026";
    const created = await provider.signUp({
      nama: "Fajar Pratama",
      email: "Fajar@Example.com",
      password: secret,
    });

    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.user.email).toBe("fajar@example.com");
    expect(created.user.nama).toBe("Fajar Pratama");

    // Verify NO plaintext password exists anywhere in localStorage
    const allStoredText = JSON.stringify(storage.dump());
    expect(allStoredText).not.toContain(secret);

    // Verify per-user PBKDF2 salt & hash exist
    const rawUsers = JSON.parse(storage.getItem(AUTH_USERS_KEY) ?? "[]");
    expect(rawUsers).toHaveLength(1);
    expect(rawUsers[0].saltHex).toMatch(/^[0-9a-f]{32}$/);
    expect(rawUsers[0].passwordHash).toMatch(/^[0-9a-f]{64}$/);

    // currentUser works immediately after signUp
    const active = await provider.currentUser();
    expect(active?.id).toBe(created.user.id);

    // Duplicate email rejected
    const dup = await provider.signUp({
      nama: "Lain",
      email: "fajar@example.com",
      password: "PasswordLain123",
    });
    expect(dup.ok).toBe(false);

    // Sign out clears session
    await provider.signOut();
    expect(await provider.currentUser()).toBeNull();

    // Wrong password rejected
    const wrong = await provider.signIn({
      email: "fajar@example.com",
      password: "salahpassword",
    });
    expect(wrong.ok).toBe(false);

    // Correct password signs back in
    const signedIn = await provider.signIn({
      email: "FAJAR@example.com",
      password: secret,
    });
    expect(signedIn.ok).toBe(true);
    expect((await provider.currentUser())?.email).toBe("fajar@example.com");
  });

  it("expires sessions automatically after 7 days", async () => {
    const storage = createMemoryStorage();
    let currentTime = new Date("2026-12-13T10:00:00Z");
    const provider = new LocalAuthProvider({
      storage,
      now: () => currentTime,
      pbkdf2Iterations: 5000,
    });

    const res = await provider.signUp({
      nama: "Nadia",
      email: "nadia@example.com",
      password: "PasswordAman99",
    });
    expect(res.ok).toBe(true);

    // Day 6: still logged in
    currentTime = new Date(
      currentTime.getTime() + (SESSION_TTL_DAYS - 1) * 24 * 60 * 60 * 1000
    );
    expect((await provider.currentUser())?.email).toBe("nadia@example.com");

    // Day 7+: expired and cleared
    currentTime = new Date(currentTime.getTime() + 25 * 60 * 60 * 1000);
    expect(await provider.currentUser()).toBeNull();
  });

  it("isolates favorites, watches, plan, and checks per user and adopts legacy data only for the first sign-up", async () => {
    const storage = createMemoryStorage();

    // Seed pre-account legacy unscoped favorites & alerts
    storage.setItem(
      LEGACY_DATA_KEY,
      JSON.stringify({
        state: {
          favorites: ["bantalan-sony-wh1000xm4"],
          alerts: [
            {
              id: "alert-bantalan-sony-wh1000xm4",
              productSlug: "bantalan-sony-wh1000xm4",
              productName: "Bantalan Ear Pad Sony WH-1000XM4 Cooling Gel",
              categoryLabel: "Bantalan Headphone",
              targetPrice: 130000,
              savedBestTotal: 126000,
              channel: "in_app",
              createdAt: "2026-12-12T00:00:00Z",
            },
          ],
          priceReports: [],
        },
      })
    );

    const provider = new LocalAuthProvider({
      storage,
      pbkdf2Iterations: 5000,
    });

    // First user adopts existing unscoped favorites & watches
    const userA = await provider.signUp({
      nama: "User Satu",
      email: "satu@example.com",
      password: "PasswordSatu1",
    });
    expect(userA.ok).toBe(true);
    if (!userA.ok) return;

    const dataA = readUserData(storage, userA.user.id);
    expect(dataA.favorites).toEqual(["bantalan-sony-wh1000xm4"]);
    expect(dataA.alerts).toHaveLength(1);

    // Save custom plan + daily checks for User A
    writeUserPlan(storage, userA.user.id, {
      plan: "plus",
      trialEndsAt: "2026-12-20T00:00:00Z",
      dailyChecks: { dateKey: "2026-12-13", slugs: ["a", "b"] },
    });

    await provider.signOut();

    // Second user must NOT inherit User A's or legacy data
    const userB = await provider.signUp({
      nama: "User Dua",
      email: "dua@example.com",
      password: "PasswordDua2",
    });
    expect(userB.ok).toBe(true);
    if (!userB.ok) return;

    expect(getUserDataKey(userA.user.id)).not.toBe(
      getUserDataKey(userB.user.id)
    );
    expect(getUserPlanKey(userA.user.id)).not.toBe(
      getUserPlanKey(userB.user.id)
    );

    const dataB = readUserData(storage, userB.user.id);
    expect(dataB.favorites).toEqual([]);
    expect(dataB.alerts).toEqual([]);
    expect(readUserPlan(storage, userB.user.id).plan).toBe("free");

    // Mutate User B without affecting User A
    writeUserData(storage, userB.user.id, {
      favorites: ["antigores-ipad-gen10"],
      alerts: [],
      priceReports: [],
    });
    expect(readUserData(storage, userA.user.id).favorites).toEqual([
      "bantalan-sony-wh1000xm4",
    ]);

    // Delete User A account data -> User A removed, User B untouched
    await provider.deleteAccountData(userA.user.id);
    expect(readUserData(storage, userA.user.id).favorites).toEqual([]);
    expect(readUserData(storage, userB.user.id).favorites).toEqual([
      "antigores-ipad-gen10",
    ]);
  });

  it("enforces route guards for guests vs authenticated members and sanitizes redirect paths", () => {
    const protectedPaths = [
      "/dashboard",
      "/bandingkan",
      "/favorit",
      "/pantauan",
      "/akun",
    ];
    const guestPaths = [
      "/",
      "/cari",
      "/produk/bantalan-sony-wh1000xm4",
      "/toko/toko-bintangjaya-gadget",
      "/metodologi",
      "/paket",
      "/masuk",
      "/daftar",
    ];

    for (const p of protectedPaths) {
      expect(isProtectedRoute(p)).toBe(true);
      const guestCheck = evaluateRouteGuard(p, false);
      expect(guestCheck.allowed).toBe(false);
      if (!guestCheck.allowed) {
        expect(guestCheck.redirectTo).toBe(`/masuk?next=${encodeURIComponent(p)}`);
      }
      expect(evaluateRouteGuard(p, true).allowed).toBe(true);
    }

    for (const p of guestPaths) {
      expect(isProtectedRoute(p)).toBe(false);
      expect(evaluateRouteGuard(p, false).allowed).toBe(true);
      expect(evaluateRouteGuard(p, true).allowed).toBe(true);
    }

    expect(sanitizeNextPath("/pantauan")).toBe("/pantauan");
    expect(sanitizeNextPath("/paket?from=hero")).toBe("/paket?from=hero");
    expect(sanitizeNextPath("https://evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeNextPath("/masuk")).toBe("/dashboard");
  });
});
