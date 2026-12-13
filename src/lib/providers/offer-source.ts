export interface ResolvedOfferPayload {
  storeName?: string;
  listedPrice?: number;
  shippingFee?: number;
  serviceFee?: number;
  voucherDiscount?: number;
  importFee?: number;
}

export interface OfferResolveResult {
  status: "ok" | "unsupported";
  marketplace?: string;
  offer?: ResolvedOfferPayload;
}

export interface OfferSourceProvider {
  resolveFromUrl(url: string): Promise<OfferResolveResult>;
}

const HOSTNAME_RULES: Array<{ test: (host: string) => boolean; label: string }> = [
  {
    test: (h) => h === "shopee.co.id" || h.endsWith(".shopee.co.id"),
    label: "Shopee",
  },
  {
    test: (h) =>
      h === "tiktok.com" ||
      h.endsWith(".tiktok.com") ||
      h === "shop-id.tokopedia.com",
    label: "TikTok Shop",
  },
  {
    test: (h) => h === "tokopedia.com" || h.endsWith(".tokopedia.com"),
    label: "Tokopedia",
  },
  {
    test: (h) => h === "lazada.co.id" || h.endsWith(".lazada.co.id"),
    label: "Lazada",
  },
  {
    test: (h) => h === "blibli.com" || h.endsWith(".blibli.com"),
    label: "Blibli",
  },
  {
    test: (h) => h === "bukalapak.com" || h.endsWith(".bukalapak.com"),
    label: "Bukalapak",
  },
];

export function detectMarketplaceFromUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const normalized = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.includes(".")
      ? `https://${trimmed}`
      : "";

  if (!normalized) return null;

  try {
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!hostname || !hostname.includes(".")) return null;

    for (const rule of HOSTNAME_RULES) {
      if (rule.test(hostname)) {
        return rule.label;
      }
    }
    return "Marketplace lain";
  } catch {
    return null;
  }
}

export class DefaultOfferSourceProvider implements OfferSourceProvider {
  async resolveFromUrl(url: string): Promise<OfferResolveResult> {
    const marketplace = detectMarketplaceFromUrl(url);
    if (!marketplace) {
      return { status: "unsupported" };
    }
    return {
      status: "unsupported",
      marketplace,
    };
  }
}

let activeOfferSourceProvider: OfferSourceProvider | null = null;

export function getOfferSourceProvider(): OfferSourceProvider {
  if (!activeOfferSourceProvider) {
    activeOfferSourceProvider = new DefaultOfferSourceProvider();
  }
  return activeOfferSourceProvider;
}

export function setOfferSourceProvider(provider: OfferSourceProvider): void {
  activeOfferSourceProvider = provider;
}
