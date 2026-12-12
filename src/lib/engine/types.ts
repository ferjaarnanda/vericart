export type Marketplace = "shopee" | "tokopedia" | "global";

export type CategoryId =
  | "bantalan-headphone"
  | "antigores-tablet"
  | "silikon-earphone";

export type CourierType = "reguler" | "hemat" | "next_day";

export type TrustBand = "terpercaya" | "cukup_aman" | "waspada" | "berisiko";

export type FlagSeverity = "risk" | "warn" | "info" | "positive";

export type ComplaintThemeId =
  | "garansi"
  | "pengiriman"
  | "keaslian"
  | "kemasan"
  | "layanan";

export interface ComplaintThemeCount {
  id: ComplaintThemeId;
  label: string;
  count: number;
  reviewIds: string[];
}

export interface TrustFlag {
  code: string;
  label: string;
  detail: string;
  severity: FlagSeverity;
  source: "consistency" | "sentiment" | "history";
  metricValue?: number;
}

export interface ShippingOption {
  courier: CourierType;
  label: string;
  baseFee: number;
  estimatedDays: [number, number];
}

export interface FreeShippingRule {
  minSpend: number;
  maxSubsidy: number;
  eligibleCouriers: CourierType[];
}

export interface VoucherRule {
  code: string;
  title: string;
  discountAmount: number;
  minSpend: number;
}

export interface PriceHistoryPoint {
  date: string; // YYYY-MM-DD
  totalPrice: number;
  listedPrice: number;
}

export interface OfferRecord {
  id: string;
  productSlug: string;
  storeId: string;
  marketplace: Marketplace;
  listedPrice: number;
  serviceFee: number;
  importFee?: number;
  shippingOptions: Record<CourierType, ShippingOption>;
  freeShipping: FreeShippingRule | null;
  voucher: VoucherRule | null;
  stockStatus: "tersedia" | "terbatas";
  affiliateUrl: string;
  priceHistory: PriceHistoryPoint[];
  checkedAt?: string; // YYYY-MM-DD
  isStale?: boolean;
  isIncomplete?: boolean;
  storeLabelOverride?: string;
}

export interface CostOverrides {
  shippingFee?: number;
  voucherDiscount?: number;
  serviceFee?: number;
  importFee?: number;
}

export interface CostBreakdown {
  courier: CourierType;
  courierLabel: string;
  estimatedDays: [number, number];
  listedPrice: number;
  baseShipping: number;
  freeShippingSubsidy: number;
  freeShippingApplied: boolean;
  freeShippingNote: string;
  netShipping: number;
  serviceFee: number;
  importFee: number;
  voucherDiscount: number;
  voucherApplied: boolean;
  voucherCode: string | null;
  voucherNote: string;
  totalPrice: number;
  deltaVsListed: number;
  isProvisional: boolean;
}

export interface ProductRecord {
  slug: string;
  name: string;
  brand: string;
  category: CategoryId;
  categoryLabel: string;
  summary: string;
  specs: string[];
  typicalStudentUse: string;
  variant?: string;
  compatibility?: string;
}

export interface StoreRecord {
  id: string;
  name: string;
  marketplace: Marketplace;
  city: string;
  badge: "Official Store" | "Power Merchant" | "Star+" | "Reguler" | "Global Store";
  joinedMonthsAgo: number;
  responseRate: number; // 0-100
  cancellationRate: number; // 0-100
  completedOrders: number;
  archetype: "reliable" | "good" | "new" | "mixed" | "suspicious";
  historyAvailable?: boolean;
  sourceLabel?: string;
  updatedAt?: string; // YYYY-MM-DD
  reputationSummary?: string;
}

export interface ReviewRecord {
  id: string;
  storeId: string;
  authorMask: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  createdAt: string; // ISO string
  verifiedPurchase: boolean;
  productSnippet: string;
}

export interface AnnotatedReview extends ReviewRecord {
  flags: string[];
  isSuspicious: boolean;
  maxSimilarity: number;
  complaintThemes: ComplaintThemeId[];
}

export interface ReviewAnalysisResult {
  score: number;
  totalReviews: number;
  averageRating: number;
  nearDuplicateCount: number;
  nearDuplicateShare: number;
  maxBurstCount: number;
  burstWindowStart: string | null;
  burstWindowEnd: string | null;
  shortFiveStarCount: number;
  shortFiveStarShare: number;
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
  fiveStarShare: number;
  lowMidShare: number;
  flaggedReviewIds: string[];
  annotatedReviews: AnnotatedReview[];
  complaintThemes: ComplaintThemeCount[];
  flags: TrustFlag[];
}

export type SocialPlatform = "X" | "TikTok" | "Instagram";
export type SentimentPolarity = "positive" | "neutral" | "negative";

export interface SocialPostRecord {
  id: string;
  storeId: string;
  platform: SocialPlatform;
  handle: string;
  excerpt: string;
  polarity: SentimentPolarity;
  postedAt: string;
  engagement: number;
}

export interface PlatformSentimentSplit {
  platform: SocialPlatform;
  positive: number;
  neutral: number;
  negative: number;
  total: number;
}

export interface SentimentAnalysisResult {
  score: number;
  rawScore: number;
  sampleSize: number;
  confidenceFactor: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  byPlatform: PlatformSentimentSplit[];
  flags: TrustFlag[];
}

export interface HistoryAnalysisResult {
  score: number;
  flags: TrustFlag[];
}

export interface TrustReport {
  score: number;
  band: TrustBand;
  bandLabel: string;
  isIncomplete: boolean;
  historyAvailable: boolean;
  summaryText: string;
  complaintThemes: ComplaintThemeCount[];
  weights: {
    consistency: 0.4;
    sentiment: 0.35;
    history: 0.25;
  };
  consistency: ReviewAnalysisResult;
  sentiment: SentimentAnalysisResult;
  history: HistoryAnalysisResult;
  flags: TrustFlag[];
}

export interface StoreSummary {
  id: string;
  name: string;
  marketplace: Marketplace;
  city: string;
  badge: StoreRecord["badge"];
  averageRating: number;
  reviewCount: number;
  trustScore: number;
  trustBand: TrustBand;
  trustBandLabel: string;
  isTrustIncomplete?: boolean;
  topFlags: TrustFlag[];
}

export interface ComputedOffer {
  offer: OfferRecord;
  store: StoreSummary;
  cost: CostBreakdown;
  chips: string[];
}

export interface SearchProductResult {
  product: ProductRecord;
  bestOffer: ComputedOffer;
  cheapestListedOffer: ComputedOffer;
  mostTrustedOffer: ComputedOffer;
  fastestOffer: ComputedOffer;
  offerCount: number;
  marketplaces: Marketplace[];
  priceRange: {
    minTotal: number;
    maxTotal: number;
    minListed: number;
  };
  listedTrapDelta: number; // > 0 if cheapest listed is NOT cheapest total
}

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  "bantalan-headphone": "Bantalan Headphone",
  "antigores-tablet": "Antigores Tablet",
  "silikon-earphone": "Silikon Earphone",
};

export const COURIER_LABELS: Record<CourierType, string> = {
  reguler: "Reguler",
  hemat: "Hemat",
  next_day: "Next Day",
};

export const MARKETPLACE_LABELS: Record<Marketplace, string> = {
  shopee: "Shopee",
  tokopedia: "Tokopedia",
  global: "Toko Global",
};

export const COMPLAINT_THEME_LABELS: Record<ComplaintThemeId, string> = {
  garansi: "Garansi",
  pengiriman: "Pengiriman",
  keaslian: "Keaslian produk",
  kemasan: "Kemasan",
  layanan: "Layanan penjual",
};
