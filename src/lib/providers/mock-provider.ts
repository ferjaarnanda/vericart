import {
  computeTotalCost,
  computeTrustScore,
  type ComputedOffer,
  type CourierType,
  type ProductRecord,
  type SearchProductResult,
  type StoreSummary,
  type TrustReport,
} from "@/lib/engine";
import {
  FEATURED_SONY_XM5_CASE,
  GLOBAL_OFFERS_BY_SLUG,
  OFFERS,
  PRODUCTS,
  REVIEWS_BY_STORE,
  SOCIAL_POSTS_BY_STORE,
  STORES,
} from "./mock-data";
import type {
  FeaturedCaseResponse,
  MarketplaceProvider,
  ProductDetailResponse,
  SearchQuery,
  SearchResponse,
  SearchSuggestion,
  StoreDetailResponse,
  StoreOfferPreview,
} from "./types";

interface CachedStoreAudit {
  summary: StoreSummary;
  trust: TrustReport;
}

export class MockProvider implements MarketplaceProvider {
  public readonly providerName = "MockProvider";
  public readonly isDemoData = true;

  private readonly storeAuditCache = new Map<string, CachedStoreAudit>();

  private getStoreAudit(storeId: string): CachedStoreAudit {
    const cached = this.storeAuditCache.get(storeId);
    if (cached) return cached;

    const store = STORES.find((s) => s.id === storeId);
    if (!store) {
      throw new Error(`Store not found: ${storeId}`);
    }

    const reviews = REVIEWS_BY_STORE[store.id] ?? [];
    const socialPosts = SOCIAL_POSTS_BY_STORE[store.id] ?? [];
    const trust = computeTrustScore(store, reviews, socialPosts);

    const summary: StoreSummary = {
      id: store.id,
      name: store.name,
      marketplace: store.marketplace,
      city: store.city,
      badge: store.badge,
      averageRating: trust.consistency.averageRating,
      reviewCount: trust.consistency.totalReviews,
      trustScore: trust.score,
      trustBand: trust.band,
      trustBandLabel: trust.bandLabel,
      isTrustIncomplete: trust.isIncomplete,
      topFlags: trust.flags.slice(0, 3),
    };

    const entry = { summary, trust };
    this.storeAuditCache.set(storeId, entry);
    return entry;
  }

  private buildComputedOffersForProduct(
    productSlug: string,
    courier: CourierType = "reguler"
  ): ComputedOffer[] {
    const rawOffers = OFFERS.filter((o) => o.productSlug === productSlug);
    const computed: ComputedOffer[] = rawOffers.map((offer) => {
      const { summary } = this.getStoreAudit(offer.storeId);
      const cost = computeTotalCost(offer, courier);
      return {
        offer,
        store: summary,
        cost,
        chips: [],
      };
    });

    if (computed.length === 0) return [];

    // Identify standout offers for editorial pill chips
    const minTotal = Math.min(...computed.map((c) => c.cost.totalPrice));
    const maxTrust = Math.max(...computed.map((c) => c.store.trustScore));
    const minMaxDays = Math.min(...computed.map((c) => c.cost.estimatedDays[1]));

    for (const item of computed) {
      const chips: string[] = [];
      if (item.cost.totalPrice === minTotal) {
        chips.push("Total Terendah");
      }
      if (item.store.trustScore === maxTrust && item.store.trustScore >= 70) {
        chips.push("Paling Tepercaya");
      }
      if (item.cost.estimatedDays[1] === minMaxDays) {
        chips.push("Pengiriman Tercepat");
      }
      if (item.cost.freeShippingApplied) {
        chips.push("Gratis Ongkir");
      }
      if (item.store.trustBand === "berisiko") {
        chips.push("Waspada Ulasan");
      }
      item.chips = chips.slice(0, 3);
    }

    return computed.sort((a, b) => a.cost.totalPrice - b.cost.totalPrice);
  }

  private buildGlobalComputedOffer(
    productSlug: string,
    courier: CourierType = "reguler"
  ): ComputedOffer | null {
    const rawGlobal = GLOBAL_OFFERS_BY_SLUG[productSlug];
    if (!rawGlobal) return null;
    const cost = computeTotalCost(rawGlobal, courier);
    return {
      offer: rawGlobal,
      store: {
        id: "toko-suaraprima-official",
        name: rawGlobal.storeLabelOverride ?? "Amazon Global",
        marketplace: "global",
        city: "Internasional",
        badge: "Global Store",
        averageRating: 4.8,
        reviewCount: 120,
        trustScore: 84,
        trustBand: "terpercaya",
        trustBandLabel: "Terpercaya",
        isTrustIncomplete: false,
        topFlags: [],
      },
      cost,
      chips: ["Toko Global"],
    };
  }

  private getCatalogMaxTotal(courier: CourierType): number {
    let maxVal = 0;
    for (const product of PRODUCTS) {
      const offers = this.buildComputedOffersForProduct(product.slug, courier);
      if (offers.length > 0) {
        const bestTotal = offers[0].cost.totalPrice;
        if (bestTotal > maxVal) maxVal = bestTotal;
      }
    }
    return Math.ceil(maxVal / 100000) * 100000;
  }

  async searchProducts(query: SearchQuery): Promise<SearchResponse> {
    const courier: CourierType = query.courier ?? "reguler";
    const normalizedQ = (query.q ?? "").trim().toLowerCase();
    const maxCatalogPrice = this.getCatalogMaxTotal(courier);

    const results: SearchProductResult[] = [];

    for (const product of PRODUCTS) {
      if (query.category && query.category !== "all" && product.category !== query.category) {
        continue;
      }

      if (normalizedQ) {
        const haystack = [
          product.name,
          product.brand,
          product.categoryLabel,
          product.summary,
          ...product.specs,
        ]
          .join(" ")
          .toLowerCase();
        const terms = normalizedQ.split(/\s+/).filter(Boolean);
        const matchesAll = terms.every((term) => haystack.includes(term));
        if (!matchesAll) continue;
      }

      let offers = this.buildComputedOffersForProduct(product.slug, courier);

      if (query.marketplaces && query.marketplaces.includes("global")) {
        const globalOffer = this.buildGlobalComputedOffer(product.slug, courier);
        if (globalOffer) {
          offers = [...offers, globalOffer];
        }
      }

      if (query.marketplaces && query.marketplaces.length > 0) {
        offers = offers.filter((o) =>
          query.marketplaces!.includes(o.offer.marketplace)
        );
      }

      if (typeof query.minTrust === "number" && query.minTrust > 0) {
        offers = offers.filter((o) => o.store.trustScore >= query.minTrust!);
      }

      if (query.freeShippingOnly) {
        offers = offers.filter((o) => o.cost.freeShippingApplied);
      }

      if (offers.length === 0) continue;

      const sortedByTotal = [...offers].sort(
        (a, b) => a.cost.totalPrice - b.cost.totalPrice
      );
      const sortedByListed = [...offers].sort(
        (a, b) => a.cost.listedPrice - b.cost.listedPrice
      );
      const sortedByTrust = [...offers].sort(
        (a, b) =>
          b.store.trustScore - a.store.trustScore ||
          a.cost.totalPrice - b.cost.totalPrice
      );
      const sortedBySpeed = [...offers].sort(
        (a, b) =>
          a.cost.estimatedDays[1] - b.cost.estimatedDays[1] ||
          a.cost.totalPrice - b.cost.totalPrice
      );

      const bestOffer = sortedByTotal[0];
      const cheapestListedOffer = sortedByListed[0];
      const mostTrustedOffer = sortedByTrust[0];
      const fastestOffer = sortedBySpeed[0];

      if (
        typeof query.minPrice === "number" &&
        bestOffer.cost.totalPrice < query.minPrice
      ) {
        continue;
      }
      if (
        typeof query.maxPrice === "number" &&
        bestOffer.cost.totalPrice > query.maxPrice
      ) {
        continue;
      }

      const marketplaces = Array.from(
        new Set(offers.map((o) => o.offer.marketplace))
      );

      const listedTrapDelta =
        cheapestListedOffer.offer.id !== bestOffer.offer.id
          ? Math.max(0, cheapestListedOffer.cost.totalPrice - bestOffer.cost.totalPrice)
          : 0;

      results.push({
        product,
        bestOffer,
        cheapestListedOffer,
        mostTrustedOffer,
        fastestOffer,
        offerCount: offers.length,
        marketplaces,
        priceRange: {
          minTotal: sortedByTotal[0].cost.totalPrice,
          maxTotal: sortedByTotal[sortedByTotal.length - 1].cost.totalPrice,
          minListed: sortedByListed[0].cost.listedPrice,
        },
        listedTrapDelta,
      });
    }

    const sort = query.sort ?? "total_asc";
    results.sort((a, b) => {
      if (sort === "trust_desc") {
        return (
          b.mostTrustedOffer.store.trustScore -
            a.mostTrustedOffer.store.trustScore ||
          a.bestOffer.cost.totalPrice - b.bestOffer.cost.totalPrice
        );
      }
      if (sort === "listed_asc") {
        return (
          a.cheapestListedOffer.cost.listedPrice -
            b.cheapestListedOffer.cost.listedPrice ||
          a.bestOffer.cost.totalPrice - b.bestOffer.cost.totalPrice
        );
      }
      return a.bestOffer.cost.totalPrice - b.bestOffer.cost.totalPrice;
    });

    return {
      query: { ...query, sort, courier },
      totalResults: results.length,
      maxCatalogPrice,
      results,
    };
  }

  async getSuggestions(prefix: string, limit = 6): Promise<SearchSuggestion[]> {
    const clean = prefix.trim().toLowerCase();
    const filtered = PRODUCTS.filter((p) => {
      if (!clean) return true;
      return (
        p.name.toLowerCase().includes(clean) ||
        p.brand.toLowerCase().includes(clean) ||
        p.categoryLabel.toLowerCase().includes(clean)
      );
    }).slice(0, limit);

    return filtered.map((p) => {
      const offers = this.buildComputedOffersForProduct(p.slug, "reguler");
      return {
        slug: p.slug,
        name: p.name,
        categoryLabel: p.categoryLabel,
        bestTotal: offers[0]?.cost.totalPrice ?? 0,
      };
    });
  }

  async getProductBySlug(
    slug: string,
    courier: CourierType = "reguler"
  ): Promise<ProductDetailResponse | null> {
    const product = PRODUCTS.find((p) => p.slug === slug);
    if (!product) return null;

    const offers = this.buildComputedOffersForProduct(product.slug, courier);
    if (offers.length === 0) return null;

    const cheapestTotal = offers[0];
    const cheapestListed = [...offers].sort(
      (a, b) => a.cost.listedPrice - b.cost.listedPrice
    )[0];
    const mostTrusted = [...offers].sort(
      (a, b) =>
        b.store.trustScore - a.store.trustScore ||
        a.cost.totalPrice - b.cost.totalPrice
    )[0];
    const fastest = [...offers].sort(
      (a, b) =>
        a.cost.estimatedDays[1] - b.cost.estimatedDays[1] ||
        a.cost.totalPrice - b.cost.totalPrice
    )[0];

    const listedTrapExample =
      cheapestListed.offer.id !== cheapestTotal.offer.id &&
      cheapestListed.cost.totalPrice > cheapestTotal.cost.totalPrice
        ? {
            cheapestListedStoreName: cheapestListed.store.name,
            cheapestListedPrice: cheapestListed.cost.listedPrice,
            cheapestListedTotal: cheapestListed.cost.totalPrice,
            bestTotalStoreName: cheapestTotal.store.name,
            bestTotalListedPrice: cheapestTotal.cost.listedPrice,
            bestTotalPrice: cheapestTotal.cost.totalPrice,
            listedDifference:
              cheapestTotal.cost.listedPrice - cheapestListed.cost.listedPrice,
            totalSavings:
              cheapestListed.cost.totalPrice - cheapestTotal.cost.totalPrice,
          }
        : null;

    const globalOffer = this.buildGlobalComputedOffer(product.slug, courier);

    return {
      product,
      courier,
      offers,
      globalOffer,
      cheapestTotalOfferId: cheapestTotal.offer.id,
      cheapestListedOfferId: cheapestListed.offer.id,
      mostTrustedOfferId: mostTrusted.offer.id,
      fastestOfferId: fastest.offer.id,
      listedTrapExample,
    };
  }

  async getStoreById(id: string): Promise<StoreDetailResponse | null> {
    const store = STORES.find((s) => s.id === id);
    if (!store) return null;

    const { summary, trust } = this.getStoreAudit(store.id);
    const socialPosts = SOCIAL_POSTS_BY_STORE[store.id] ?? [];

    const storeOffers: StoreOfferPreview[] = OFFERS.filter(
      (o) => o.storeId === store.id
    )
      .map((offer) => {
        const product = PRODUCTS.find((p) => p.slug === offer.productSlug);
        if (!product) return null;
        const cost = computeTotalCost(offer, "reguler");
        return {
          offer,
          product,
          totalPriceReguler: cost.totalPrice,
          listedPrice: cost.listedPrice,
          deltaVsListed: cost.deltaVsListed,
        };
      })
      .filter((item): item is StoreOfferPreview => item !== null);

    return {
      store,
      summary,
      trust,
      socialPosts,
      offers: storeOffers,
    };
  }

  async getAllProducts(): Promise<ProductRecord[]> {
    return [...PRODUCTS];
  }

  async getAllStores(): Promise<StoreSummary[]> {
    return STORES.map((s) => this.getStoreAudit(s.id).summary);
  }

  async getFeaturedCase(): Promise<FeaturedCaseResponse> {
    return {
      slug: FEATURED_SONY_XM5_CASE.slug,
      name: FEATURED_SONY_XM5_CASE.name,
      subtitle: FEATURED_SONY_XM5_CASE.subtitle,
      offers: FEATURED_SONY_XM5_CASE.offers.map((item) => ({
        ...item,
        cost: computeTotalCost(item.offer, "reguler"),
      })),
    };
  }
}
