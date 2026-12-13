export const PROTECTED_ROUTE_PREFIXES = [
  "/dashboard",
  "/bandingkan",
  "/favorit",
  "/pantauan",
  "/akun",
] as const;

export const GUEST_ALLOWED_ROUTE_PREFIXES = [
  "/",
  "/cari",
  "/produk",
  "/toko",
  "/metodologi",
  "/paket",
  "/masuk",
  "/daftar",
] as const;

export function isProtectedRoute(pathname: string): boolean {
  const normalized = pathname.split("?")[0] || "/";
  return PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export function buildSignInRedirect(pathWithQuery: string): string {
  const safePath =
    pathWithQuery.startsWith("/") && !pathWithQuery.startsWith("//")
      ? pathWithQuery
      : "/dashboard";
  return `/masuk?next=${encodeURIComponent(safePath)}`;
}

export function evaluateRouteGuard(
  pathname: string,
  isAuthenticated: boolean
): { allowed: true } | { allowed: false; redirectTo: string } {
  if (!isProtectedRoute(pathname)) {
    return { allowed: true };
  }
  if (isAuthenticated) {
    return { allowed: true };
  }
  return {
    allowed: false,
    redirectTo: buildSignInRedirect(pathname),
  };
}
