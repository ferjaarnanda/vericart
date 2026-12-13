import type {
  CategoryId,
  ComputedOffer,
  CourierType,
  Marketplace,
  OfferRecord,
  ProductRecord,
  SearchProductResult,
  SocialPostRecord,
  StoreRecord,
  StoreSummary,
  TrustReport,
} from "@/lib/engine";

export type SortOption = "total_asc" | "trust_desc" | "listed_asc";

export interface SearchQuery {
  q?: string;
  category?: CategoryId | "all";
  marketplaces?: Marketplace[];
  minPrice?: number;
  maxPrice?: number;
  minTrust?: number;
  freeShippingOnly?: boolean;
  sort?: SortOption;
  courier?: CourierType;
}

export interface SearchResponse {
  query: SearchQuery;
  totalResults: number;
  maxCatalogPrice: number;
  results: SearchProductResult[];
}

export interface SearchSuggestion {
  slug: string;
  name: string;
  categoryLabel: string;
  bestTotal: number;
}

export interface ProductDetailResponse {
  product: ProductRecord;
  courier: CourierType;
  offers: ComputedOffer[];
  globalOffer: ComputedOffer | null;
  cheapestTotalOfferId: string;
  cheapestListedOfferId: string;
  mostTrustedOfferId: string;
  fastestOfferId: string;
  listedTrapExample: {
    cheapestListedStoreName: string;
    cheapestListedPrice: number;
    cheapestListedTotal: number;
    bestTotalStoreName: string;
    bestTotalListedPrice: number;
    bestTotalPrice: number;
    listedDifference: number;
    totalSavings: number;
  } | null;
}

export interface StoreOfferPreview {
  offer: OfferRecord;
  product: ProductRecord;
  totalPriceReguler: number;
  listedPrice: number;
  deltaVsListed: number;
}

export interface StoreDetailResponse {
  store: StoreRecord;
  summary: StoreSummary;
  trust: TrustReport;
  socialPosts: SocialPostRecord[];
  offers: StoreOfferPreview[];
}

export interface FeaturedCaseOffer {
  id: string;
  storeName: string;
  marketplace: Marketplace;
  badge: StoreRecord["badge"];
  city: string;
  offer: OfferRecord;
  cost: ComputedOffer["cost"];
}

export interface FeaturedCaseResponse {
  slug: string;
  name: string;
  subtitle: string;
  offers: FeaturedCaseOffer[];
}

export interface MarketplaceProvider {
  readonly providerName: string;
  readonly isDemoData: boolean;
  searchProducts(query: SearchQuery): Promise<SearchResponse>;
  getSuggestions(prefix: string, limit?: number): Promise<SearchSuggestion[]>;
  getProductBySlug(
    slug: string,
    courier?: CourierType
  ): Promise<ProductDetailResponse | null>;
  getStoreById(id: string): Promise<StoreDetailResponse | null>;
  getAllProducts(): Promise<ProductRecord[]>;
  getAllStores(): Promise<StoreSummary[]>;
  getFeaturedCase(): Promise<FeaturedCaseResponse>;
}
