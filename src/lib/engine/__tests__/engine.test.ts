import { describe, expect, it } from "vitest";
import {
  computeTotalCost,
  computeTrustScore,
  formatRupiah,
  getTrustBand,
  historyScore,
  reviewPatternAnalysis,
  sentimentScore,
  tokenJaccardSimilarity,
  tokenizeReview,
  type OfferRecord,
  type ReviewRecord,
  type SocialPostRecord,
  type StoreRecord,
} from "../index";
import { MockProvider } from "@/lib/providers";

describe("computeTotalCost", () => {
  const sampleOffer: Pick<
    OfferRecord,
    "listedPrice" | "serviceFee" | "shippingOptions" | "freeShipping" | "voucher"
  > = {
    listedPrice: 319000,
    serviceFee: 2000,
    shippingOptions: {
      reguler: { courier: "reguler", label: "Reguler", baseFee: 18000, estimatedDays: [2, 3] },
      hemat: { courier: "hemat", label: "Hemat", baseFee: 12000, estimatedDays: [4, 5] },
      next_day: { courier: "next_day", label: "Next Day", baseFee: 34000, estimatedDays: [1, 1] },
    },
    freeShipping: {
      minSpend: 300000,
      maxSubsidy: 20000,
      eligibleCouriers: ["reguler", "hemat"],
    },
    voucher: {
      code: "KAMPUS25",
      title: "Voucher Mahasiswa",
      discountAmount: 25000,
      minSpend: 300000,
    },
  };

  it("applies free shipping and voucher when minSpend is satisfied", () => {
    const res = computeTotalCost(sampleOffer, "reguler");
    expect(res.freeShippingApplied).toBe(true);
    expect(res.netShipping).toBe(0);
    expect(res.voucherApplied).toBe(true);
    expect(res.voucherDiscount).toBe(25000);
    expect(res.totalPrice).toBe(296000);
    expect(res.deltaVsListed).toBe(-23000);
  });

  it("disables free shipping on ineligible courier (Next Day) while keeping voucher", () => {
    const res = computeTotalCost(sampleOffer, "next_day");
    expect(res.freeShippingApplied).toBe(false);
    expect(res.netShipping).toBe(34000);
    expect(res.voucherApplied).toBe(true);
    expect(res.totalPrice).toBe(319000 + 34000 + 2000 - 25000);
  });

  it("does not apply voucher or free shipping when listed price is below minSpend", () => {
    const res = computeTotalCost(
      {
        ...sampleOffer,
        listedPrice: 289000,
      },
      "reguler"
    );
    expect(res.freeShippingApplied).toBe(false);
    expect(res.voucherApplied).toBe(false);
    expect(res.totalPrice).toBe(289000 + 18000 + 2000);
    expect(res.voucherNote).toContain("kurang");
  });
});

describe("reviewPatternAnalysis", () => {
  it("computes token Jaccard similarity accurately", () => {
    const a = tokenizeReview("Barang original pengiriman cepat seller ramah!");
    const b = tokenizeReview("Barang original pengiriman sangat cepat seller ramah");
    const sim = tokenJaccardSimilarity(a, b);
    expect(sim).toBeGreaterThanOrEqual(0.8);
  });

  it("detects near-duplicates, 2-hour bursts, short 5-star share, and extreme rating skew", () => {
    const anchor = Date.parse("2026-12-01T10:00:00Z");
    const suspiciousReviews: ReviewRecord[] = [];
    for (let i = 0; i < 30; i += 1) {
      suspiciousReviews.push({
        id: `r-${i}`,
        storeId: "s-bad",
        authorMask: `u***${i}`,
        rating: 5,
        text:
          i < 15
            ? "barang original pengiriman cepat seller ramah recommended"
            : "mantap bagus sekali",
        createdAt: new Date(anchor + i * 3 * 60 * 1000).toISOString(),
        verifiedPurchase: true,
        productSnippet: "TWS",
      });
    }

    const result = reviewPatternAnalysis(suspiciousReviews);
    expect(result.score).toBeLessThan(30);
    expect(result.nearDuplicateShare).toBeGreaterThanOrEqual(0.5);
    expect(result.maxBurstCount).toBe(30);
    expect(result.shortFiveStarShare).toBeGreaterThanOrEqual(0.5);
    expect(result.flags.some((f) => f.code === "NEAR_DUPLICATE_REVIEWS")).toBe(true);
    expect(result.flags.some((f) => f.code === "FIVE_STAR_BURST")).toBe(true);
    expect(result.flags.some((f) => f.code === "SHORT_FIVE_STAR_SHARE")).toBe(true);
    expect(result.flags.some((f) => f.code === "EXTREME_RATING_SKEW")).toBe(true);
  });

  it("rewards organic diverse reviews spread over time", () => {
    const base = Date.parse("2026-12-01T08:00:00Z");
    const texts = [
      "Kabel USB-C lentur dan daya 65W terbaca normal di ThinkPad saya.",
      "Pengiriman ke Surabaya dua hari kerja, dus luar dilapisi kardus tebal.",
      "Tombol keyboard empuk dan tidak berisik dipakai malam hari di kamar kost.",
      "Layar IPS warna merata tanpa dead pixel, kabel HDMI sudah termasuk paket.",
      "Suara mikrofon jelas saat presentasi Zoom kelompok kuliah.",
      "Baterai tahan tiga hari pemakaian kampus, hanya agak lama respon chat sore.",
      "Segel distributor resmi utuh dan nomor seri bisa dicek di situs pabrikan.",
      "Ukuran pas masuk pouch laptop, suhu charger tetap hangat wajar.",
      "Mouse senyap benar-benar mengurangi suara klik di perpustakaan.",
      "Transfer file video skripsi 12GB selesai kurang dari setengah menit.",
    ];
    const organic: ReviewRecord[] = texts.map((text, idx) => ({
      id: `ok-${idx}`,
      storeId: "s-good",
      authorMask: `m***${idx}`,
      rating: idx === 5 ? 4 : idx === 8 ? 3 : 5,
      text,
      createdAt: new Date(base - idx * 36 * 60 * 60 * 1000).toISOString(),
      verifiedPurchase: true,
      productSnippet: "Produk",
    }));

    const result = reviewPatternAnalysis(organic);
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.flags.some((f) => f.severity === "positive")).toBe(true);
  });
});

describe("sentimentScore", () => {
  const makePost = (
    idx: number,
    polarity: SocialPostRecord["polarity"]
  ): SocialPostRecord => ({
    id: `p-${idx}`,
    storeId: "s1",
    platform: idx % 3 === 0 ? "X" : idx % 3 === 1 ? "TikTok" : "Instagram",
    handle: `@user${idx}`,
    excerpt: "contoh unggahan",
    polarity,
    postedAt: "2026-12-05T10:00:00Z",
    engagement: 25,
  });

  it("applies confidence penalty when sample size is small even if 100% positive", () => {
    const smallPositive = [makePost(1, "positive"), makePost(2, "positive"), makePost(3, "positive")];
    const largePositive = Array.from({ length: 20 }, (_, i) => makePost(i, "positive"));

    const smallRes = sentimentScore(smallPositive);
    const largeRes = sentimentScore(largePositive);

    expect(smallRes.rawScore).toBe(100);
    expect(smallRes.score).toBeLessThan(65);
    expect(smallRes.flags.some((f) => f.code === "SMALL_SOCIAL_SAMPLE")).toBe(true);
    expect(largeRes.score).toBe(100);
  });

  it("flags predominantly negative social sentiment as risk", () => {
    const posts = Array.from({ length: 16 }, (_, i) =>
      makePost(i, i < 12 ? "negative" : "neutral")
    );
    const res = sentimentScore(posts);
    expect(res.score).toBeLessThan(25);
    expect(res.flags.some((f) => f.code === "HIGH_NEGATIVE_SENTIMENT")).toBe(true);
  });
});

describe("historyScore & computeTrustScore", () => {
  it("combines weighted sub-scores 0.40/0.35/0.25 and maps bands accurately", () => {
    expect(getTrustBand(85).bandLabel).toBe("Terpercaya");
    expect(getTrustBand(70).bandLabel).toBe("Cukup Aman");
    expect(getTrustBand(48).bandLabel).toBe("Waspada");
    expect(getTrustBand(25).bandLabel).toBe("Berisiko");

    const store: StoreRecord = {
      id: "s-test",
      name: "Toko Uji",
      marketplace: "tokopedia",
      city: "Bandung",
      badge: "Official Store",
      joinedMonthsAgo: 36,
      responseRate: 96,
      cancellationRate: 0.5,
      completedOrders: 15000,
      archetype: "reliable",
    };

    const hist = historyScore(store);
    expect(hist.score).toBeGreaterThanOrEqual(90);

    const report = computeTrustScore(store, [], []);
    const expected = Math.round(
      0.4 * report.consistency.score +
        0.35 * report.sentiment.score +
        0.25 * report.history.score
    );
    expect(report.score).toBe(expected);
  });
});

describe("Featured Sony WH-1000XM5 global comparison totals", () => {
  const provider = new MockProvider();

  it("reproduces exact Shopee Mall, Tokopedia Official, and Amazon Global totals including importFee", async () => {
    const featured = await provider.getFeaturedCase();
    expect(featured.offers.length).toBe(3);

    const shopee = featured.offers.find((o) => o.storeName === "Shopee Mall")!;
    const tokped = featured.offers.find((o) => o.storeName === "Tokopedia Official")!;
    const amazon = featured.offers.find((o) => o.storeName === "Amazon Global")!;

    expect(shopee.cost.listedPrice).toBe(4199000);
    expect(shopee.cost.netShipping).toBe(0);
    expect(shopee.cost.importFee).toBe(0);
    expect(shopee.cost.totalPrice).toBe(4199000);

    expect(tokped.cost.listedPrice).toBe(4375000);
    expect(tokped.cost.netShipping).toBe(12000);
    expect(tokped.cost.totalPrice).toBe(4387000);

    expect(amazon.offer.marketplace).toBe("global");
    expect(amazon.cost.listedPrice).toBe(3699000);
    expect(amazon.cost.netShipping).toBe(242000);
    expect(amazon.cost.importFee).toBe(541000);
    expect(amazon.cost.totalPrice).toBe(4482000);

    // Listed Rp500.000 cheaper than Shopee Mall, Rp283.000 more expensive in total
    expect(shopee.cost.listedPrice - amazon.cost.listedPrice).toBe(500000);
    expect(amazon.cost.totalPrice - shopee.cost.totalPrice).toBe(283000);
  });

  it("supports live editable shipping & voucher overrides in computeTotalCost", () => {
    const offer: Pick<
      OfferRecord,
      "listedPrice" | "serviceFee" | "importFee" | "shippingOptions" | "freeShipping" | "voucher"
    > = {
      listedPrice: 139000,
      serviceFee: 3500,
      importFee: 0,
      shippingOptions: {
        reguler: { courier: "reguler", label: "Reguler", baseFee: 18000, estimatedDays: [2, 4] },
        hemat: { courier: "hemat", label: "Hemat", baseFee: 12000, estimatedDays: [4, 6] },
        next_day: { courier: "next_day", label: "Next Day", baseFee: 32000, estimatedDays: [1, 1] },
      },
      freeShipping: null,
      voucher: null,
    };

    const edited = computeTotalCost(offer, "reguler", {
      shippingFee: 0,
      voucherDiscount: 20000,
    });
    expect(edited.netShipping).toBe(0);
    expect(edited.voucherDiscount).toBe(20000);
    expect(edited.totalPrice).toBe(139000 + 3500 - 20000);
  });
});

describe("Seeded MockProvider Revision 4 catalog & archetypes", () => {
  const provider = new MockProvider();

  it("has exactly 18 products = 36 offers (6 per category, 1 Shopee + 1 Tokopedia each)", async () => {
    const products = await provider.getAllProducts();
    expect(products.length).toBe(18);

    const byCategory = new Map<string, number>();
    let totalOffers = 0;
    for (const p of products) {
      byCategory.set(p.category, (byCategory.get(p.category) ?? 0) + 1);
      const detail = await provider.getProductBySlug(p.slug, "reguler");
      expect(detail).not.toBeNull();
      expect(detail!.offers.length).toBe(2);
      const mps = new Set(detail!.offers.map((o) => o.offer.marketplace));
      expect(mps.has("shopee")).toBe(true);
      expect(mps.has("tokopedia")).toBe(true);
      totalOffers += detail!.offers.length;
    }

    expect(totalOffers).toBe(36);
    expect(byCategory.get("bantalan-headphone")).toBe(6);
    expect(byCategory.get("antigores-tablet")).toBe(6);
    expect(byCategory.get("silikon-earphone")).toBe(6);
  });

  it("Case (a): Bantalan Sony WH-1000XM4 has listed price Rp30.000 cheaper yet total cost higher", async () => {
    const detail = await provider.getProductBySlug("bantalan-sony-wh1000xm4", "reguler");
    expect(detail).not.toBeNull();
    expect(detail!.listedTrapExample).not.toBeNull();

    const trap = detail!.listedTrapExample!;
    expect(trap.listedDifference).toBe(30000);
    expect(trap.cheapestListedPrice).toBe(119000);
    expect(trap.bestTotalListedPrice).toBe(149000);
    expect(trap.cheapestListedTotal).toBe(147500);
    expect(trap.bestTotalPrice).toBe(126000);
    expect(trap.totalSavings).toBe(21500);
  });

  it("Case (b): BintangJaya Gadget sells Sony WH-1000XM5 ear pads with 4.9 rating yet Trust Score ~15 (Berisiko)", async () => {
    const storeDetail = await provider.getStoreById("toko-bintangjaya-gadget");
    expect(storeDetail).not.toBeNull();
    expect(storeDetail!.trust.consistency.averageRating).toBe(4.9);
    expect(storeDetail!.trust.score).toBeLessThan(35);
    expect(storeDetail!.trust.band).toBe("berisiko");
    expect(
      storeDetail!.offers.some((o) => o.product.slug === "bantalan-sony-wh1000xm5")
    ).toBe(true);
    expect(
      storeDetail!.trust.flags.some((f) => f.code === "NEAR_DUPLICATE_REVIEWS")
    ).toBe(true);
    expect(
      storeDetail!.trust.flags.some((f) => f.code === "FIVE_STAR_BURST")
    ).toBe(true);
    expect(
      storeDetail!.trust.complaintThemes.some((t) => t.count > 0)
    ).toBe(true);
  });

  it("marks store without history (toko-lapis-baru-id) as incomplete with Riwayat toko belum tersedia", async () => {
    const storeDetail = await provider.getStoreById("toko-lapis-baru-id");
    expect(storeDetail).not.toBeNull();
    expect(storeDetail!.trust.historyAvailable).toBe(false);
    expect(storeDetail!.trust.isIncomplete).toBe(true);
    expect(
      storeDetail!.trust.flags.some((f) => f.code === "HISTORY_UNAVAILABLE")
    ).toBe(true);
  });

  it("seeds 12 stores across all 4 Trust Score bands with 40-80 reviews/store and 30 days history", async () => {
    const products = await provider.getAllProducts();
    const stores = await provider.getAllStores();
    expect(stores.length).toBe(12);

    for (const s of stores) {
      expect(s.reviewCount).toBeGreaterThanOrEqual(40);
      expect(s.reviewCount).toBeLessThanOrEqual(80);
    }

    const sampleProduct = await provider.getProductBySlug(products[0].slug);
    expect(sampleProduct!.offers[0].offer.priceHistory.length).toBe(30);
    expect(formatRupiah(4199000)).toBe("Rp4.199.000");

    const bands = new Set(stores.map((s) => s.trustBand));
    expect(bands.has("terpercaya")).toBe(true);
    expect(bands.has("cukup_aman")).toBe(true);
    expect(bands.has("waspada")).toBe(true);
    expect(bands.has("berisiko")).toBe(true);
  });
});
