import {
  CATEGORY_LABELS,
  type CategoryId,
  type CourierType,
  type Marketplace,
  type OfferRecord,
  type PriceHistoryPoint,
  type ProductRecord,
  type ReviewRecord,
  type ShippingOption,
  type SocialPlatform,
  type SocialPostRecord,
  type StoreRecord,
} from "@/lib/engine";
import { createPrng, hashString } from "./prng";

// ---------------------------------------------------------------------------
// 1. STORES (12 fictional stores spanning all 4 Trust Score bands + 1 without history)
// ---------------------------------------------------------------------------
export const STORES: StoreRecord[] = [
  {
    id: "toko-suaraprima-official",
    name: "SuaraPrima Official",
    marketplace: "tokopedia",
    city: "Bandung",
    badge: "Official Store",
    joinedMonthsAgo: 42,
    responseRate: 98,
    cancellationRate: 0.4,
    completedOrders: 18400,
    archetype: "reliable",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Tokopedia & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-12",
  },
  {
    id: "toko-elektronik-prima",
    name: "Elektronik Prima ID",
    marketplace: "shopee",
    city: "Yogyakarta",
    badge: "Official Store",
    joinedMonthsAgo: 38,
    responseRate: 96,
    cancellationRate: 0.7,
    completedOrders: 14900,
    archetype: "reliable",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Shopee & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-12",
  },
  {
    id: "toko-layar-prima",
    name: "Layar Prima Store",
    marketplace: "tokopedia",
    city: "Jakarta Selatan",
    badge: "Official Store",
    joinedMonthsAgo: 34,
    responseRate: 95,
    cancellationRate: 0.9,
    completedOrders: 11200,
    archetype: "reliable",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Tokopedia & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-12",
  },
  {
    id: "toko-aksesoris-harian",
    name: "Aksesoris Harian Store",
    marketplace: "shopee",
    city: "Depok",
    badge: "Star+",
    joinedMonthsAgo: 26,
    responseRate: 91,
    cancellationRate: 1.4,
    completedOrders: 6800,
    archetype: "good",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Shopee & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-11",
  },
  {
    id: "toko-periferal-sentral",
    name: "Periferal Sentral",
    marketplace: "tokopedia",
    city: "Surabaya",
    badge: "Power Merchant",
    joinedMonthsAgo: 29,
    responseRate: 89,
    cancellationRate: 1.6,
    completedOrders: 8200,
    archetype: "good",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Tokopedia & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-11",
  },
  {
    id: "toko-gadgethemat-express",
    name: "GadgetHemat Express",
    marketplace: "shopee",
    city: "Jakarta Utara",
    badge: "Star+",
    joinedMonthsAgo: 20,
    responseRate: 86,
    cancellationRate: 2.1,
    completedOrders: 5100,
    archetype: "good",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Shopee & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-12",
  },
  {
    id: "toko-kios-audio-baru",
    name: "Kios Audio Baru",
    marketplace: "tokopedia",
    city: "Malang",
    badge: "Reguler",
    joinedMonthsAgo: 5,
    responseRate: 88,
    cancellationRate: 1.8,
    completedOrders: 340,
    archetype: "new",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Tokopedia & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-10",
  },
  {
    id: "toko-lapis-baru-id",
    name: "Lapis Layar Nusantara",
    marketplace: "shopee",
    city: "Semarang",
    badge: "Reguler",
    joinedMonthsAgo: 0,
    responseRate: 0,
    cancellationRate: 0,
    completedOrders: 0,
    archetype: "new",
    historyAvailable: false,
    sourceLabel: "Ulasan pembeli Shopee (riwayat operasional belum tersedia)",
    updatedAt: "2026-12-10",
  },
  {
    id: "toko-gudang-kabel-jkt",
    name: "Gudang Busa & Tip JKT",
    marketplace: "shopee",
    city: "Jakarta Barat",
    badge: "Star+",
    joinedMonthsAgo: 14,
    responseRate: 76,
    cancellationRate: 4.1,
    completedOrders: 2400,
    archetype: "mixed",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Shopee & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-09",
  },
  {
    id: "toko-sentra-aksesori",
    name: "Sentra Aksesori Tab",
    marketplace: "tokopedia",
    city: "Bekasi",
    badge: "Power Merchant",
    joinedMonthsAgo: 16,
    responseRate: 74,
    cancellationRate: 4.4,
    completedOrders: 1950,
    archetype: "mixed",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Tokopedia & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-09",
  },
  {
    id: "toko-bintangjaya-gadget",
    name: "BintangJaya Gadget",
    marketplace: "shopee",
    city: "Tangerang",
    badge: "Reguler",
    joinedMonthsAgo: 4,
    responseRate: 64,
    cancellationRate: 7.4,
    completedOrders: 390,
    archetype: "suspicious",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Shopee & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-12",
  },
  {
    id: "toko-kilat-promo-99",
    name: "Kilat Promo 99",
    marketplace: "tokopedia",
    city: "Jakarta Barat",
    badge: "Reguler",
    joinedMonthsAgo: 3,
    responseRate: 61,
    cancellationRate: 8.2,
    completedOrders: 260,
    archetype: "suspicious",
    historyAvailable: true,
    sourceLabel: "Ulasan pembeli Tokopedia & pantauan X, TikTok, Instagram",
    updatedAt: "2026-12-11",
  },
];

// ---------------------------------------------------------------------------
// 2. CATALOG: EXACTLY 18 PRODUCTS (6 Bantalan Headphone, 6 Antigores Tablet, 6 Silikon Earphone)
// ---------------------------------------------------------------------------
interface ProductSeed {
  slug: string;
  name: string;
  brand: string;
  category: CategoryId;
  summary: string;
  specs: string[];
  typicalStudentUse: string;
  variant: string;
  compatibility: string;
}

const PRODUCT_SEEDS: ProductSeed[] = [
  // --- 6 Bantalan Headphone ---
  {
    slug: "bantalan-sony-wh1000xm5",
    name: "Bantalan Ear Pad Sony WH-1000XM5 Memory Foam",
    brand: "SoundFit",
    category: "bantalan-headphone",
    summary:
      "Bantalan pengganti kulit protein lembut dengan ring klip presisi agar isolasi ANC Sony WH-1000XM5 tetap rapat.",
    specs: ["Kulit protein lembut", "Memory foam 22 mm", "Klip snap-on presisi", "Hitam Matte"],
    typicalStudentUse:
      "Mengganti ear pad mengelupas pada headphone kerja harian dan sesi dengar panjang.",
    variant: "Kulit Protein · Hitam · 1 Pasang",
    compatibility: "Khusus Sony WH-1000XM5 (tidak cocok untuk XM4/XM3)",
  },
  {
    slug: "bantalan-sony-wh1000xm4",
    name: "Bantalan Ear Pad Sony WH-1000XM4 Cooling Gel",
    brand: "AudioCare",
    category: "bantalan-headphone",
    summary:
      "Bantalan lapis gel pendingin dengan kain breathable agar telinga tidak mudah gerah saat pemakaian panjang.",
    specs: ["Lapisan cooling gel", "Kain mesh breathable", "Termasuk filter busa dalam", "Hitam"],
    typicalStudentUse:
      "Pemakaian headphone 4–6 jam saat bekerja, mengedit dokumen, atau rapat daring.",
    variant: "Cooling Gel + Mesh · Hitam · 1 Pasang",
    compatibility: "Kompatibel Sony WH-1000XM4 (oval 98×78 mm)",
  },
  {
    slug: "bantalan-bose-qc45",
    name: "Bantalan Ear Pad Bose QuietComfort 45 / QC35 II",
    brand: "SoundFit",
    category: "bantalan-headphone",
    summary:
      "Ear pad kulit sintetis lentur dengan scrim bertanda L/R dan perekat bawaan untuk pemasangan cepat.",
    specs: ["Scrim L/R bawaan", "Memory foam densitas tinggi", "Kulit protein", "Smoke White / Hitam"],
    typicalStudentUse:
      "Mengembalikan kenyamanan pemakaian Bose QC45/QC35 II untuk perjalanan harian.",
    variant: "Kulit Protein · Hitam · 1 Pasang + Scrim",
    compatibility: "Kompatibel Bose QC45, QC35 II, QC35, QC25",
  },
  {
    slug: "bantalan-logitech-g-pro-x",
    name: "Bantalan Ear Pad Logitech G Pro / G Pro X Velour",
    brand: "PadLab",
    category: "bantalan-headphone",
    summary:
      "Bantalan bahan kain velour adem dengan bibir karet elastis untuk headset gaming dan panggilan daring.",
    specs: ["Bahan velour adem", "Busa empuk 25 mm", "Jahitan ganda", "Hitam"],
    typicalStudentUse:
      "Mengurangi panas di telinga saat rapat daring, editing video, atau main gim di rumah.",
    variant: "Velour Breathable · Hitam · 1 Pasang",
    compatibility: "Kompatibel Logitech G Pro, G Pro X, G Pro X Wireless",
  },
  {
    slug: "bantalan-ath-m50x",
    name: "Bantalan Ear Pad Audio-Technica ATH-M50x / M40x",
    brand: "StudioPad",
    category: "bantalan-headphone",
    summary:
      "Bantalan oval tebal dengan karakter suara netral agar respons bass dan vokal headphone monitoring tetap terjaga.",
    specs: ["Ketebalan 26 mm", "Kulit PU tahan keringat", "Profil oval standar", "Hitam"],
    typicalStudentUse:
      "Monitoring audio podcast, produksi konten multimedia, dan rekaman musik.",
    variant: "PU Leather · Hitam · 1 Pasang",
    compatibility: "Kompatibel ATH-M50x, M50xBT2, M40x, M30x, M20x",
  },
  {
    slug: "bantalan-hyperx-cloud-ii",
    name: "Bantalan Ear Pad HyperX Cloud II / Cloud Alpha",
    brand: "PadLab",
    category: "bantalan-headphone",
    summary:
      "Ear pad pengganti berbahan leatherette halus dengan pinggiran lipat lebar agar tidak mudah bergeser.",
    specs: ["Leatherette halus", "Memory foam 24 mm", "Isolasi pasif rapat", "Hitam"],
    typicalStudentUse:
      "Pengganti bantalan bawaan HyperX yang mulai retak setelah 1–2 tahun pemakaian.",
    variant: "Leatherette · Hitam · 1 Pasang",
    compatibility: "Kompatibel HyperX Cloud II, Cloud Alpha, Cloud Core, Cloud Stinger",
  },

  // --- 6 Antigores Tablet ---
  {
    slug: "antigores-ipad-10",
    name: "Antigores Paperfeel iPad 10th Gen 10.9 Inci",
    brand: "ClearMate",
    category: "antigores-tablet",
    summary:
      "Pelindung layar bertekstur kertas halus untuk menulis catatan dengan Apple Pencil tanpa licin.",
    specs: ["Tekstur kertas matte", "Anti-glare lampu ruang", "Tipis 0,15 mm", "Kit pasang lengkap"],
    typicalStudentUse:
      "Mencatat harian dan anotasi PDF dengan stylus di iPad 10th Gen.",
    variant: "Paperfeel Matte · 10.9 Inci · 1 Lembar",
    compatibility: "Khusus iPad 10th Gen 10.9\" (2022, A2696/A2757/A2777)",
  },
  {
    slug: "antigores-galaxy-tab-a9",
    name: "Antigores Tempered Glass Galaxy Tab A9+ 11 Inci",
    brand: "ShieldTab",
    category: "antigores-tablet",
    summary:
      "Kaca tempered 9H bening dengan lapisan oleophobic untuk melindungi layar tablet dari goresan tas ransel.",
    specs: ["Kekerasan 9H", "Lapisan oleophobic", "Tepi melengkung 2.5D", "Bening HD"],
    typicalStudentUse:
      "Perlindungan harian tablet baca e-book dan presentasi yang sering keluar-masuk tas.",
    variant: "Tempered Glass Clear 9H · 11 Inci",
    compatibility: "Khusus Samsung Galaxy Tab A9+ 11\" (SM-X210 / SM-X216)",
  },
  {
    slug: "antigores-xiaomi-pad-6",
    name: "Antigores Matte Anti-Glare Xiaomi Pad 6 11 Inci",
    brand: "ClearMate",
    category: "antigores-tablet",
    summary:
      "Pelindung layar matte anti-sidik jari yang menekan pantulan lampu ruang dan nyaman untuk Xiaomi Smart Pen.",
    specs: ["Permukaan matte halus", "Anti sidik jari", "Respons sentuh 144Hz aman", "Presisi kamera depan"],
    typicalStudentUse:
      "Membaca dokumen PDF di ruangan terang dan mencatat dengan stylus Xiaomi.",
    variant: "Matte Anti-Glare · 11 Inci · 1 Lembar",
    compatibility: "Kompatibel Xiaomi Pad 6 & Xiaomi Pad 6 Pro 11\"",
  },
  {
    slug: "antigores-ipad-air-m2",
    name: "Antigores Tempered Glass iPad Air 11 M2 / Pro 11",
    brand: "ShieldTab",
    category: "antigores-tablet",
    summary:
      "Tempered glass tipis 0,3 mm dengan bingkai bantu pasang agar lurus bebas gelembung di percobaan pertama.",
    specs: ["Bingkai bantu pasang", "Kaca aluminosilikat 9H", "Kompatibel Face ID", "Tebal 0,3 mm"],
    typicalStudentUse:
      "Melindungi layar iPad Air M2/Pro 11 tanpa mengurangi ketajaman warna desain.",
    variant: "Tempered Glass + Frame Pasang · 11 Inci",
    compatibility: "Kompatibel iPad Air 11\" (M2 2024) & iPad Pro 11\" (2018–2022)",
  },
  {
    slug: "antigores-huawei-matepad-115",
    name: "Antigores Paperlike Huawei MatePad 11.5 Inci",
    brand: "NusaScreen",
    category: "antigores-tablet",
    summary:
      "Lapisan matte tipis bertekstur kertas untuk mengurangi selip ujung M-Pencil saat menggambar dan mencatat.",
    specs: ["Tekstur tulis natural", "Anti silau", "Tahan gores ringan", "Potongan kamera presisi"],
    typicalStudentUse:
      "Sketsa mind-map, ilustrasi, dan catatan harian di Huawei MatePad 11.5.",
    variant: "Paperlike Matte · 11.5 Inci",
    compatibility: "Khusus Huawei MatePad 11.5\" (2023/2024, bukan versi 11.5\" S)",
  },
  {
    slug: "antigores-lenovo-tab-m11",
    name: "Antigores Tempered Glass Lenovo Tab M11 11 Inci",
    brand: "NusaScreen",
    category: "antigores-tablet",
    summary:
      "Kaca tempered bening dengan perekat silikon penuh sehingga sensitivitas Lenovo Tab Pen tetap responsif.",
    specs: ["Full glue silikon", "Kekerasan 9H", "Transparansi 99%", "Anti pecah shatterproof"],
    typicalStudentUse:
      "Menjaga layar Lenovo Tab M11 aman dari goresan stylus dan benda di dalam tas.",
    variant: "Tempered Glass Clear · 11 Inci",
    compatibility: "Khusus Lenovo Tab M11 11\" (TB330FU / TB330XU)",
  },

  // --- 6 Silikon Earphone ---
  {
    slug: "silikon-sony-wf1000xm4",
    name: "Silikon Ear Tips Sony WF-1000XM4 / XM5 (S/M/L)",
    brand: "TipFit",
    category: "silikon-earphone",
    summary:
      "Set 3 pasang ear tips silikon medis lembut dengan filter jaring pelindung debu yang pas masuk casing pengisi daya.",
    specs: ["Silikon medis lembut", "Ukuran S, M, L (3 pasang)", "Filter debu bawaan", "Muat di charging case"],
    typicalStudentUse:
      "Pengganti foam bawaan WF-1000XM4/XM5 agar lebih awet dan mudah dicuci.",
    variant: "Silikon Medis · 3 Pasang (S/M/L) · Hitam",
    compatibility: "Kompatibel Sony WF-1000XM4, WF-1000XM5, LinkBuds S (nozzle 4,5 mm)",
  },
  {
    slug: "silikon-airpods-pro-2",
    name: "Silikon Ear Tips AirPods Pro 2nd Gen dengan Mesh",
    brand: "TipFit",
    category: "silikon-earphone",
    summary:
      "Ear tips silikon dengan klip pengunci oval dan jaring debu presisi untuk menjaga kinerja ANC AirPods Pro.",
    specs: ["Klip pengunci oval presisi", "Jaring anti-debu", "Isi 2 pasang (pilih S/M/L)", "Putih"],
    typicalStudentUse:
      "Mengganti ear tips AirPods Pro yang sobek atau longgar tanpa membeli unit baru.",
    variant: "Silikon + Mesh · Ukuran M · 2 Pasang · Putih",
    compatibility: "Kompatibel AirPods Pro 1st Gen & AirPods Pro 2nd Gen (USB-C/Lightning)",
  },
  {
    slug: "silikon-soundcore-r50i",
    name: "Silikon Ear Tips Soundcore R50i / Liberty 4 NC (3 Pasang)",
    brand: "AudioCare",
    category: "silikon-earphone",
    summary:
      "Ear tips silikon elastis profil pendek khusus TWS agar tutup casing menutup rapat tanpa mengganjal.",
    specs: ["Profil pendek khusus TWS", "Silikon anti-slip", "Isi 3 pasang (S/M/L)", "Hitam / Abu"],
    typicalStudentUse:
      "Menambah kestabilan TWS Soundcore saat berjalan kaki atau olahraga ringan.",
    variant: "Short-Stem TWS · 3 Pasang (S/M/L) · Hitam",
    compatibility: "Kompatibel Soundcore R50i, R50i NC, P20i, Liberty 4 NC",
  },
  {
    slug: "silikon-samsung-buds2-pro",
    name: "Silikon Ear Tips Samsung Galaxy Buds2 Pro / Buds FE",
    brand: "TipFit",
    category: "silikon-earphone",
    summary:
      "Ear tips silikon lembut bentuk oval ergonomis dengan dinding tipis yang mengurangi rasa tekan di liang telinga.",
    specs: ["Nozzle oval Samsung", "Silikon hypoallergenic", "3 pasang (S/M/L)", "Graphite"],
    typicalStudentUse:
      "Pemakaian Galaxy Buds2 Pro berjam-jam saat bekerja di kafe atau ruang tenang.",
    variant: "Oval Fit · 3 Pasang (S/M/L) · Graphite",
    compatibility: "Kompatibel Galaxy Buds2 Pro, Buds2, Buds Pro, Buds FE",
  },
  {
    slug: "silikon-moondrop-chu-ii",
    name: "Silikon Ear Tips Spring Tips Moondrop Chu II (Nozzle 4.5mm)",
    brand: "AudioCare",
    category: "silikon-earphone",
    summary:
      "Ear tips silikon lembut bergaris penguat dalam untuk IEM kabel dengan nozzle standar 4–5 mm.",
    specs: ["Diameter nozzle 4–5 mm", "Struktur anti-kolaps", "Isi 3 pasang (S/M/L)", "Transparan"],
    typicalStudentUse:
      "Upgrade kenyamanan dan fitting IEM kabel seperti Moondrop Chu II atau KZ untuk pemakaian harian.",
    variant: "Wide-Bore Soft Silicone · 3 Pasang (S/M/L)",
    compatibility: "Kompatibel Moondrop Chu II, Aria, Tangzu Wan'er, 7Hz Salnotes Zero",
  },
  {
    slug: "silikon-jabra-elite-4",
    name: "Silikon Ear Tips Jabra Elite 4 / Elite 5 Oval Fit",
    brand: "SoundFit",
    category: "silikon-earphone",
    summary:
      "EarGels pengganti berbentuk oval tipis agar segel suara rapat dan nyaman dipakai sambil berkendara umum.",
    specs: ["Desain oval tipis", "Silikon lembut matte", "3 pasang (S/M/L)", "Hitam"],
    typicalStudentUse:
      "Mengganti ear tips Jabra yang hilang agar isolasi suara tetap optimal di transportasi umum.",
    variant: "Oval EarGel · 3 Pasang (S/M/L) · Hitam",
    compatibility: "Kompatibel Jabra Elite 3, Elite 4, Elite 4 Active, Elite 5, Elite 7 Pro",
  },
];

export const PRODUCTS: ProductRecord[] = PRODUCT_SEEDS.map((p) => ({
  slug: p.slug,
  name: p.name,
  brand: p.brand,
  category: p.category,
  categoryLabel: CATEGORY_LABELS[p.category],
  summary: p.summary,
  specs: p.specs,
  typicalStudentUse: p.typicalStudentUse,
  variant: p.variant,
  compatibility: p.compatibility,
}));

// ---------------------------------------------------------------------------
// 3. OFFERS: EXACTLY 36 OFFERS (1 Shopee + 1 Tokopedia per product)
// ---------------------------------------------------------------------------
function makeShipping(
  reg: number,
  hemat: number,
  nextDay: number,
  daysReg: [number, number] = [2, 3]
): Record<CourierType, ShippingOption> {
  return {
    reguler: { courier: "reguler", label: "Reguler", baseFee: reg, estimatedDays: daysReg },
    hemat: { courier: "hemat", label: "Hemat", baseFee: hemat, estimatedDays: [4, 6] },
    next_day: { courier: "next_day", label: "Next Day", baseFee: nextDay, estimatedDays: [1, 1] },
  };
}

function buildPriceHistory(
  seedKey: string,
  currentListed: number,
  currentTotal: number
): PriceHistoryPoint[] {
  const rng = createPrng(hashString(`hist-${seedKey}`));
  const points: PriceHistoryPoint[] = [];
  const anchor = new Date("2026-12-12T00:00:00Z");
  const deltaBase = currentTotal - currentListed;

  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(anchor.getTime() - i * 24 * 60 * 60 * 1000);
    const ymd = d.toISOString().slice(0, 10);

    if (i === 0) {
      points.push({ date: ymd, listedPrice: currentListed, totalPrice: currentTotal });
      continue;
    }

    const wave = Math.sin(i * 0.42) * 0.03 + (rng() - 0.45) * 0.04;
    const step = 1000;
    const listed = Math.max(
      15000,
      Math.round((currentListed * (1 + wave)) / step) * step
    );
    const total = Math.max(15000, listed + deltaBase);
    points.push({ date: ymd, listedPrice: listed, totalPrice: total });
  }
  return points;
}

interface OfferSeedInput {
  id: string;
  productSlug: string;
  storeId: string;
  marketplace: Marketplace;
  listedPrice: number;
  serviceFee: number;
  importFee?: number;
  shipping: [number, number, number];
  daysReg?: [number, number];
  freeShipping: OfferRecord["freeShipping"];
  voucher: OfferRecord["voucher"];
  stockStatus?: "tersedia" | "terbatas";
  checkedAt?: string;
  isStale?: boolean;
  isIncomplete?: boolean;
  storeLabelOverride?: string;
}

function createOffer(input: OfferSeedInput): OfferRecord {
  const shippingOptions = makeShipping(
    input.shipping[0],
    input.shipping[1],
    input.shipping[2],
    input.daysReg ?? [2, 3]
  );

  const regBase = shippingOptions.reguler.baseFee;
  const sub =
    input.freeShipping &&
    input.freeShipping.eligibleCouriers.includes("reguler") &&
    input.listedPrice >= input.freeShipping.minSpend
      ? Math.min(regBase, input.freeShipping.maxSubsidy)
      : 0;
  const vDisc =
    input.voucher && input.listedPrice >= input.voucher.minSpend
      ? input.voucher.discountAmount
      : 0;
  const currentTotal = Math.max(
    0,
    input.listedPrice +
      (regBase - sub) +
      input.serviceFee +
      (input.importFee ?? 0) -
      vDisc
  );

  const affiliateUrl =
    input.marketplace === "shopee"
      ? `https://shopee.co.id/?utm_source=vericart&ref=${encodeURIComponent(input.id)}`
      : input.marketplace === "tokopedia"
        ? `https://www.tokopedia.com/?utm_source=vericart&ref=${encodeURIComponent(input.id)}`
        : `https://www.amazon.com/?tag=vericart-id&ref=${encodeURIComponent(input.id)}`;

  return {
    id: input.id,
    productSlug: input.productSlug,
    storeId: input.storeId,
    marketplace: input.marketplace,
    listedPrice: input.listedPrice,
    serviceFee: input.serviceFee,
    importFee: input.importFee ?? 0,
    shippingOptions,
    freeShipping: input.freeShipping,
    voucher: input.voucher,
    stockStatus: input.stockStatus ?? "tersedia",
    affiliateUrl,
    priceHistory: buildPriceHistory(input.id, input.listedPrice, currentTotal),
    checkedAt: input.checkedAt ?? "2026-12-12",
    isStale: input.isStale ?? false,
    isIncomplete: input.isIncomplete ?? false,
    storeLabelOverride: input.storeLabelOverride,
  };
}

const RAW_OFFERS: OfferSeedInput[] = [
  // =========================================================================
  // BANTALAN HEADPHONE (6 products × 2 offers = 12 offers)
  // =========================================================================

  // 1. Bantalan Sony WH-1000XM5 — sold by BintangJaya Gadget (4.9 rating, Trust ~15) + SuaraPrima Official
  {
    id: "off-xm5-bintang",
    productSlug: "bantalan-sony-wh1000xm5",
    storeId: "toko-bintangjaya-gadget",
    marketplace: "shopee",
    listedPrice: 139000,
    serviceFee: 3500,
    shipping: [18000, 12000, 32000],
    daysReg: [2, 4],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-12-12",
  },
  {
    id: "off-xm5-suaraprima",
    productSlug: "bantalan-sony-wh1000xm5",
    storeId: "toko-suaraprima-official",
    marketplace: "tokopedia",
    listedPrice: 155000,
    serviceFee: 2000,
    shipping: [15000, 10000, 28000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 150000, maxSubsidy: 15000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "AUDIO15", title: "Voucher Audio", discountAmount: 15000, minSpend: 150000 },
    checkedAt: "2026-12-12",
  },

  // 2. Bantalan Sony WH-1000XM4 — MANDATORY Rp30.000 LISTED-PRICE TRAP CASE
  // Shopee listed Rp119.000 (Rp30.000 cheaper) -> total Rp147.500
  // Tokopedia listed Rp149.000 -> total Rp126.000 (Rp21.500 cheaper!)
  {
    id: "off-xm4-gadgethemat",
    productSlug: "bantalan-sony-wh1000xm4",
    storeId: "toko-gadgethemat-express",
    marketplace: "shopee",
    listedPrice: 119000,
    serviceFee: 4500,
    shipping: [24000, 18000, 38000],
    daysReg: [2, 4],
    freeShipping: { minSpend: 150000, maxSubsidy: 20000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "HEMAT150", title: "Voucher Hemat", discountAmount: 15000, minSpend: 150000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-xm4-suaraprima",
    productSlug: "bantalan-sony-wh1000xm4",
    storeId: "toko-suaraprima-official",
    marketplace: "tokopedia",
    listedPrice: 149000,
    serviceFee: 2000,
    shipping: [16000, 11000, 30000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 140000, maxSubsidy: 20000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "HEMAT25", title: "Voucher Hemat", discountAmount: 25000, minSpend: 140000 },
    checkedAt: "2026-12-12",
  },

  // 3. Bantalan Bose QC45
  {
    id: "off-qc45-prima",
    productSlug: "bantalan-bose-qc45",
    storeId: "toko-elektronik-prima",
    marketplace: "shopee",
    listedPrice: 129000,
    serviceFee: 2500,
    shipping: [16000, 10000, 30000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 120000, maxSubsidy: 16000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "BOSE10", title: "Voucher Bose", discountAmount: 10000, minSpend: 120000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-qc45-periferal",
    productSlug: "bantalan-bose-qc45",
    storeId: "toko-periferal-sentral",
    marketplace: "tokopedia",
    listedPrice: 125000,
    serviceFee: 2500,
    shipping: [18000, 12000, 32000],
    daysReg: [2, 4],
    freeShipping: { minSpend: 150000, maxSubsidy: 15000, eligibleCouriers: ["reguler"] },
    voucher: null,
    checkedAt: "2026-12-11",
  },

  // 4. Bantalan Logitech G Pro X
  {
    id: "off-gprox-aksesoris",
    productSlug: "bantalan-logitech-g-pro-x",
    storeId: "toko-aksesoris-harian",
    marketplace: "shopee",
    listedPrice: 98000,
    serviceFee: 2500,
    shipping: [14000, 9000, 26000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 95000, maxSubsidy: 14000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "HARIAN8", title: "Voucher Harian", discountAmount: 8000, minSpend: 95000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-gprox-kiosbaru",
    productSlug: "bantalan-logitech-g-pro-x",
    storeId: "toko-kios-audio-baru",
    marketplace: "tokopedia",
    listedPrice: 94000,
    serviceFee: 2000,
    shipping: [17000, 12000, 30000],
    daysReg: [3, 5],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-11-18",
    isStale: true,
  },

  // 5. Bantalan ATH-M50x
  {
    id: "off-m50x-gudang",
    productSlug: "bantalan-ath-m50x",
    storeId: "toko-gudang-kabel-jkt",
    marketplace: "shopee",
    listedPrice: 109000,
    serviceFee: 3000,
    shipping: [18000, 12000, 32000],
    daysReg: [2, 4],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-12-11",
  },
  {
    id: "off-m50x-suaraprima",
    productSlug: "bantalan-ath-m50x",
    storeId: "toko-suaraprima-official",
    marketplace: "tokopedia",
    listedPrice: 118000,
    serviceFee: 2000,
    shipping: [15000, 10000, 28000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 100000, maxSubsidy: 15000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "STUDIO10", title: "Voucher Studio", discountAmount: 10000, minSpend: 100000 },
    checkedAt: "2026-12-12",
  },

  // 6. Bantalan HyperX Cloud II
  {
    id: "off-hyperx-prima",
    productSlug: "bantalan-hyperx-cloud-ii",
    storeId: "toko-elektronik-prima",
    marketplace: "shopee",
    listedPrice: 89000,
    serviceFee: 2000,
    shipping: [15000, 10000, 28000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 80000, maxSubsidy: 15000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "PAD5", title: "Voucher Pad", discountAmount: 5000, minSpend: 80000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-hyperx-kilat",
    productSlug: "bantalan-hyperx-cloud-ii",
    storeId: "toko-kilat-promo-99",
    marketplace: "tokopedia",
    listedPrice: 82000,
    serviceFee: 3500,
    shipping: [20000, 14000, 34000],
    daysReg: [3, 5],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-12-11",
  },

  // =========================================================================
  // ANTIGORES TABLET (6 products × 2 offers = 12 offers)
  // =========================================================================

  // 7. Antigores Paperfeel iPad 10th Gen
  {
    id: "off-ipad10-lapisbaru",
    productSlug: "antigores-ipad-10",
    storeId: "toko-lapis-baru-id", // Store WITHOUT history -> Trust Score belum lengkap
    marketplace: "shopee",
    listedPrice: 92000,
    serviceFee: 2000,
    shipping: [14000, 9000, 26000],
    daysReg: [2, 4],
    freeShipping: { minSpend: 90000, maxSubsidy: 14000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: null,
    checkedAt: "2026-12-10",
  },
  {
    id: "off-ipad10-layarmhs",
    productSlug: "antigores-ipad-10",
    storeId: "toko-layar-prima",
    marketplace: "tokopedia",
    listedPrice: 105000,
    serviceFee: 2000,
    shipping: [14000, 9000, 26000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 100000, maxSubsidy: 14000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "CATAT12", title: "Voucher Catat", discountAmount: 12000, minSpend: 100000 },
    checkedAt: "2026-12-12",
  },

  // 8. Antigores Galaxy Tab A9+
  {
    id: "off-taba9-aksesoris",
    productSlug: "antigores-galaxy-tab-a9",
    storeId: "toko-aksesoris-harian",
    marketplace: "shopee",
    listedPrice: 68000,
    serviceFee: 2000,
    shipping: [12000, 8000, 24000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 60000, maxSubsidy: 12000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "GLASS5", title: "Voucher Glass", discountAmount: 5000, minSpend: 60000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-taba9-sentra",
    productSlug: "antigores-galaxy-tab-a9",
    storeId: "toko-sentra-aksesori",
    marketplace: "tokopedia",
    listedPrice: 64000,
    serviceFee: 2500,
    shipping: [16000, 11000, 28000],
    daysReg: [2, 4],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-12-09",
    isIncomplete: true, // Demonstrates "Total sementara"
  },

  // 9. Antigores Xiaomi Pad 6
  {
    id: "off-mipad6-prima",
    productSlug: "antigores-xiaomi-pad-6",
    storeId: "toko-elektronik-prima",
    marketplace: "shopee",
    listedPrice: 79000,
    serviceFee: 2000,
    shipping: [14000, 9000, 26000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 75000, maxSubsidy: 14000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "MATTE6", title: "Voucher Matte", discountAmount: 6000, minSpend: 75000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-mipad6-layarmhs",
    productSlug: "antigores-xiaomi-pad-6",
    storeId: "toko-layar-prima",
    marketplace: "tokopedia",
    listedPrice: 84000,
    serviceFee: 2000,
    shipping: [14000, 9000, 26000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 80000, maxSubsidy: 14000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "PAD8", title: "Voucher Pad", discountAmount: 8000, minSpend: 80000 },
    checkedAt: "2026-12-12",
  },

  // 10. Antigores iPad Air 11 M2 / Pro 11
  {
    id: "off-ipadair-gadgethemat",
    productSlug: "antigores-ipad-air-m2",
    storeId: "toko-gadgethemat-express",
    marketplace: "shopee",
    listedPrice: 124000,
    serviceFee: 3000,
    shipping: [16000, 11000, 30000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 120000, maxSubsidy: 12000, eligibleCouriers: ["reguler"] },
    voucher: null,
    checkedAt: "2026-12-12",
  },
  {
    id: "off-ipadair-layarmhs",
    productSlug: "antigores-ipad-air-m2",
    storeId: "toko-layar-prima",
    marketplace: "tokopedia",
    listedPrice: 135000,
    serviceFee: 2000,
    shipping: [14000, 9000, 26000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 120000, maxSubsidy: 14000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "AIR15", title: "Voucher Air", discountAmount: 15000, minSpend: 120000 },
    checkedAt: "2026-12-12",
  },

  // 11. Antigores Huawei MatePad 11.5
  {
    id: "off-matepad-lapisbaru",
    productSlug: "antigores-huawei-matepad-115",
    storeId: "toko-lapis-baru-id",
    marketplace: "shopee",
    listedPrice: 88000,
    serviceFee: 2000,
    shipping: [14000, 9000, 26000],
    daysReg: [2, 4],
    freeShipping: { minSpend: 85000, maxSubsidy: 14000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: null,
    checkedAt: "2026-12-10",
  },
  {
    id: "off-matepad-periferal",
    productSlug: "antigores-huawei-matepad-115",
    storeId: "toko-periferal-sentral",
    marketplace: "tokopedia",
    listedPrice: 95000,
    serviceFee: 2000,
    shipping: [16000, 11000, 28000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 90000, maxSubsidy: 16000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "MATE8", title: "Voucher Mate", discountAmount: 8000, minSpend: 90000 },
    checkedAt: "2026-12-11",
  },

  // 12. Antigores Lenovo Tab M11
  {
    id: "off-lenovom11-gudang",
    productSlug: "antigores-lenovo-tab-m11",
    storeId: "toko-gudang-kabel-jkt",
    marketplace: "shopee",
    listedPrice: 59000,
    serviceFee: 2500,
    shipping: [15000, 10000, 26000],
    daysReg: [2, 4],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-11-20",
    isStale: true,
  },
  {
    id: "off-lenovom11-sentra",
    productSlug: "antigores-lenovo-tab-m11",
    storeId: "toko-sentra-aksesori",
    marketplace: "tokopedia",
    listedPrice: 66000,
    serviceFee: 2000,
    shipping: [13000, 9000, 25000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 60000, maxSubsidy: 13000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "TAB5", title: "Voucher Tab", discountAmount: 5000, minSpend: 60000 },
    checkedAt: "2026-12-12",
  },

  // =========================================================================
  // SILIKON EARPHONE (6 products × 2 offers = 12 offers)
  // =========================================================================

  // 13. Silikon Sony WF-1000XM4 / XM5
  {
    id: "off-wfxm4-prima",
    productSlug: "silikon-sony-wf1000xm4",
    storeId: "toko-elektronik-prima",
    marketplace: "shopee",
    listedPrice: 55000,
    serviceFee: 2000,
    shipping: [12000, 8000, 24000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 50000, maxSubsidy: 12000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "TIP5", title: "Voucher Tip", discountAmount: 5000, minSpend: 50000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-wfxm4-suaraprima",
    productSlug: "silikon-sony-wf1000xm4",
    storeId: "toko-suaraprima-official",
    marketplace: "tokopedia",
    listedPrice: 58000,
    serviceFee: 1500,
    shipping: [12000, 8000, 24000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 50000, maxSubsidy: 12000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "SUARA5", title: "Voucher Suara", discountAmount: 5000, minSpend: 50000 },
    checkedAt: "2026-12-12",
  },

  // 14. Silikon AirPods Pro 2
  {
    id: "off-airpods2-bintang",
    productSlug: "silikon-airpods-pro-2",
    storeId: "toko-bintangjaya-gadget",
    marketplace: "shopee",
    listedPrice: 49000,
    serviceFee: 3000,
    shipping: [16000, 11000, 28000],
    daysReg: [2, 4],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-12-12",
  },
  {
    id: "off-airpods2-suaraprima",
    productSlug: "silikon-airpods-pro-2",
    storeId: "toko-suaraprima-official",
    marketplace: "tokopedia",
    listedPrice: 65000,
    serviceFee: 1500,
    shipping: [12000, 8000, 24000],
    daysReg: [1, 2],
    freeShipping: { minSpend: 60000, maxSubsidy: 12000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "PODS8", title: "Voucher Pods", discountAmount: 8000, minSpend: 60000 },
    checkedAt: "2026-12-12",
  },

  // 15. Silikon Soundcore R50i
  {
    id: "off-r50itip-aksesoris",
    productSlug: "silikon-soundcore-r50i",
    storeId: "toko-aksesoris-harian",
    marketplace: "shopee",
    listedPrice: 39000,
    serviceFee: 1500,
    shipping: [12000, 8000, 22000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 35000, maxSubsidy: 12000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: null,
    checkedAt: "2026-12-12",
  },
  {
    id: "off-r50itip-kiosbaru",
    productSlug: "silikon-soundcore-r50i",
    storeId: "toko-kios-audio-baru",
    marketplace: "tokopedia",
    listedPrice: 36000,
    serviceFee: 1500,
    shipping: [15000, 10000, 26000],
    daysReg: [2, 4],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-12-10",
  },

  // 16. Silikon Samsung Buds2 Pro
  {
    id: "off-buds2-gadgethemat",
    productSlug: "silikon-samsung-buds2-pro",
    storeId: "toko-gadgethemat-express",
    marketplace: "shopee",
    listedPrice: 46000,
    serviceFee: 2000,
    shipping: [14000, 9000, 24000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 50000, maxSubsidy: 14000, eligibleCouriers: ["reguler"] },
    voucher: null,
    checkedAt: "2026-12-12",
  },
  {
    id: "off-buds2-periferal",
    productSlug: "silikon-samsung-buds2-pro",
    storeId: "toko-periferal-sentral",
    marketplace: "tokopedia",
    listedPrice: 52000,
    serviceFee: 1500,
    shipping: [12000, 8000, 24000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 50000, maxSubsidy: 12000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "BUDS5", title: "Voucher Buds", discountAmount: 5000, minSpend: 50000 },
    checkedAt: "2026-12-11",
  },

  // 17. Silikon Moondrop Chu II
  {
    id: "off-chuii-prima",
    productSlug: "silikon-moondrop-chu-ii",
    storeId: "toko-elektronik-prima",
    marketplace: "shopee",
    listedPrice: 74000,
    serviceFee: 2000,
    shipping: [12000, 8000, 24000],
    daysReg: [2, 3],
    freeShipping: { minSpend: 70000, maxSubsidy: 12000, eligibleCouriers: ["reguler", "hemat"] },
    voucher: { code: "SPRING6", title: "Voucher Spring", discountAmount: 6000, minSpend: 70000 },
    checkedAt: "2026-12-12",
  },
  {
    id: "off-chuii-kiosbaru",
    productSlug: "silikon-moondrop-chu-ii",
    storeId: "toko-kios-audio-baru",
    marketplace: "tokopedia",
    listedPrice: 72000,
    serviceFee: 1500,
    shipping: [14000, 9000, 26000],
    daysReg: [2, 4],
    freeShipping: { minSpend: 70000, maxSubsidy: 10000, eligibleCouriers: ["reguler"] },
    voucher: null,
    checkedAt: "2026-12-10",
    isIncomplete: true, // Demonstrates "Total sementara"
  },

  // 18. Silikon Jabra Elite 4 / 5
  {
    id: "off-jabra-gudang",
    productSlug: "silikon-jabra-elite-4",
    storeId: "toko-gudang-kabel-jkt",
    marketplace: "shopee",
    listedPrice: 44000,
    serviceFee: 2000,
    shipping: [15000, 10000, 26000],
    daysReg: [2, 4],
    freeShipping: null,
    voucher: null,
    checkedAt: "2026-12-09",
  },
  {
    id: "off-jabra-kilat",
    productSlug: "silikon-jabra-elite-4",
    storeId: "toko-kilat-promo-99",
    marketplace: "tokopedia",
    listedPrice: 48000,
    serviceFee: 2500,
    shipping: [14000, 9000, 26000],
    daysReg: [3, 5],
    freeShipping: { minSpend: 45000, maxSubsidy: 14000, eligibleCouriers: ["reguler"] },
    voucher: null,
    checkedAt: "2026-12-11",
  },
];

export const OFFERS: OfferRecord[] = RAW_OFFERS.map(createOffer);

// ---------------------------------------------------------------------------
// 4. FEATURED CASE (OUTSIDE THE 18-PAIR CATALOG): SONY WH-1000XM5
//    - Shopee Mall: 4.199.000 + 0 = 4.199.000
//    - Tokopedia Official: 4.375.000 + 12.000 = 4.387.000
//    - Amazon Global: 3.699.000 + 242.000 + 541.000 (import levy) = 4.482.000
// ---------------------------------------------------------------------------
export interface FeaturedCaseOfferSeed {
  id: string;
  storeName: string;
  marketplace: Marketplace;
  badge: StoreRecord["badge"];
  city: string;
  offer: OfferRecord;
}

export const FEATURED_SONY_XM5_CASE: {
  slug: string;
  name: string;
  subtitle: string;
  offers: FeaturedCaseOfferSeed[];
} = {
  slug: "sony-wh-1000xm5-featured",
  name: "Sony WH-1000XM5 Wireless Noise Cancelling",
  subtitle:
    "Perbandingan total bayar Shopee Mall, Tokopedia Official, dan Amazon Global termasuk ongkir internasional serta estimasi pungutan impor.",
  offers: [
    {
      id: "feat-xm5-shopee-mall",
      storeName: "Shopee Mall",
      marketplace: "shopee",
      badge: "Official Store",
      city: "Jakarta",
      offer: createOffer({
        id: "feat-xm5-shopee-mall",
        productSlug: "sony-wh-1000xm5-featured",
        storeId: "toko-elektronik-prima",
        marketplace: "shopee",
        listedPrice: 4199000,
        serviceFee: 0,
        importFee: 0,
        shipping: [0, 0, 25000],
        daysReg: [1, 2],
        freeShipping: null,
        voucher: null,
        checkedAt: "2026-12-12",
        storeLabelOverride: "Shopee Mall",
      }),
    },
    {
      id: "feat-xm5-tokopedia-official",
      storeName: "Tokopedia Official",
      marketplace: "tokopedia",
      badge: "Official Store",
      city: "Jakarta",
      offer: createOffer({
        id: "feat-xm5-tokopedia-official",
        productSlug: "sony-wh-1000xm5-featured",
        storeId: "toko-suaraprima-official",
        marketplace: "tokopedia",
        listedPrice: 4375000,
        serviceFee: 0,
        importFee: 0,
        shipping: [12000, 12000, 35000],
        daysReg: [1, 2],
        freeShipping: null,
        voucher: null,
        checkedAt: "2026-12-12",
        storeLabelOverride: "Tokopedia Official",
      }),
    },
    {
      id: "feat-xm5-amazon-global",
      storeName: "Amazon Global",
      marketplace: "global",
      badge: "Global Store",
      city: "Internasional",
      offer: createOffer({
        id: "feat-xm5-amazon-global",
        productSlug: "sony-wh-1000xm5-featured",
        storeId: "toko-suaraprima-official",
        marketplace: "global",
        listedPrice: 3699000,
        serviceFee: 0,
        importFee: 541000,
        shipping: [242000, 242000, 390000],
        daysReg: [7, 14],
        freeShipping: null,
        voucher: null,
        checkedAt: "2026-12-12",
        storeLabelOverride: "Amazon Global",
      }),
    },
  ],
};

// ---------------------------------------------------------------------------
// 5. REVIEWS (40–72 deterministic reviews/store with realistic complaint themes)
// ---------------------------------------------------------------------------
const ORGANIC_REVIEWS_POOL: Array<{ rating: 5 | 4 | 3 | 2 | 1; text: string }> = [
  { rating: 5, text: "Bantalan ear pad pas diklip di WH-1000XM5, busanya empuk dan isolasi suara tetap rapat saat bekerja di ruangan ramai." },
  { rating: 5, text: "Antigores paperfeel iPad 10 mudah dipasang, tekstur nulis pakai stylus terasa pas tidak terlalu kasar." },
  { rating: 5, text: "Silikon ear tips muat rapi di charging case WF-1000XM4, ukuran M paling nyaman dipakai seharian." },
  { rating: 5, text: "Pengiriman ke Bandung dua hari kerja, kemasan dilapisi dus tambahan dan bubble wrap tebal." },
  { rating: 5, text: "Kulit protein lembut dan jahitan rapi, nyaman dipakai 4 jam bekerja di depan layar." },
  { rating: 5, text: "Tempered glass Tab A9+ bening dan pas presisi kamera depan, sidik jari mudah dilap." },
  { rating: 5, text: "Seller membantu memastikan ukuran nozzle 4.5 mm sebelum checkout, barang sampai sesuai pesanan." },
  { rating: 4, text: "Kualitas bantalan sangat baik, hanya pengiriman sedikit lama satu hari karena kurir padat." },
  { rating: 4, text: "Antigores matte mengurangi silau lampu ruang, kemasan dus luar sedikit penyok tapi isi aman." },
  { rating: 4, text: "Silikon lembut di telinga, admin agak slow respon saat tanya stok ukuran S sore hari." },
  { rating: 3, text: "Kualitas barang oke tapi pengiriman lambat dan dus penyok di sudut karena bubble wrap tipis." },
  { rating: 3, text: "Ukuran pas namun klaim retur tukar ukuran butuh chat lama ke admin penjual." },
  { rating: 5, text: "Cooling gel terasa adem di XM4, tidak bikin telinga panas saat rapat online sore." },
  { rating: 5, text: "Ear tips AirPods Pro 2 klip penguncinya pas bunyi klik dan jaring debu rapi." },
  { rating: 5, text: "Lapisan anti-glare Xiaomi Pad 6 tidak mengurangi respons 144Hz dan nyaman untuk baca PDF." },
  { rating: 5, text: "Velour Logitech G Pro X sangat adem dibandingkan bantalan bawaan kulit sintetis." },
  { rating: 5, text: "Bantalan ATH-M50x profilnya tebal dan tidak mengubah karakter suara monitoring." },
  { rating: 4, text: "Barang bagus dan sesuai deskripsi, hanya saja pengiriman terlambat dari estimasi kurir." },
  { rating: 5, text: "Bingkai bantu pasang iPad Air M2 sangat membantu, hasil pasang lurus tanpa gelembung." },
  { rating: 5, text: "Spring tips Moondrop Chu II tidak mudah lepas dan fitting di telinga jauh lebih stabil." },
];

const MIXED_COMPLAINTS: Array<{ rating: 3 | 2 | 1; text: string }> = [
  { rating: 2, text: "Kemasan dus penyok dan tanpa bubble wrap, untung antigores tidak pecah." },
  { rating: 2, text: "Pengiriman lama lewat estimasi dan chat lama tidak dibalas oleh admin penjual." },
  { rating: 1, text: "Barang tidak sesuai varian yang dipilih, proses klaim retur dan garansi sangat susah." },
  { rating: 3, text: "Busa agak tipis beda dengan foto, tapi masih bisa dipakai untuk sementara." },
  { rating: 2, text: "Respon lambat saat konfirmasi stok, pesanan sempat batal otomatis satu kali." },
  { rating: 1, text: "Kualitas seperti barang kw murahan, jahitan bantalan cepat lepas baru seminggu." },
];

const SUSPICIOUS_TEMPLATES = [
  "barang original pengiriman cepat seller ramah recommended banget",
  "barang original pengiriman sangat cepat seller ramah recommended",
  "produk original pengiriman cepat seller ramah sekali recommended",
  "barang ori pengiriman super cepat seller ramah recommended banget",
];

const SHORT_FIVE_STAR_TEXTS = [
  "mantap bagus",
  "oke sesuai",
  "bagus banget",
  "puas sekali",
  "top markotop",
  "mantap jiwa",
  "recommended seller",
  "cepat sampai",
];

const AUTHOR_PREFIXES = [
  "a***n", "b***i", "c***a", "d***o", "e***k", "f***r", "g***s", "h***y",
  "i***a", "j***n", "k***i", "l***a", "m***d", "n***l", "p***i", "r***a",
  "s***i", "t***o", "u***r", "v***a", "w***n", "y***i", "z***a",
];

function generateReviewsForStore(store: StoreRecord): ReviewRecord[] {
  const rng = createPrng(hashString(`reviews-r4-${store.id}`));
  const anchorMs = Date.parse("2026-12-12T10:00:00Z");
  const storeOffers = OFFERS.filter((o) => o.storeId === store.id);
  const snippets = storeOffers.map((o) => {
    const prod = PRODUCTS.find((p) => p.slug === o.productSlug);
    return prod ? prod.name : "Aksesori Elektronik";
  });
  const pickSnippet = () =>
    snippets.length > 0
      ? snippets[Math.floor(rng() * snippets.length)]
      : "Aksesori Elektronik";
  const pickAuthor = (idx: number) =>
    `${AUTHOR_PREFIXES[idx % AUTHOR_PREFIXES.length]}${idx}`;

  const reviews: ReviewRecord[] = [];

  if (store.archetype === "suspicious") {
    const total = store.id === "toko-bintangjaya-gadget" ? 70 : 58;
    const burstAnchor = Date.parse("2026-12-08T13:05:00Z");
    const dupCount = Math.round(total * 0.34);
    const shortBurstCount = Math.round(total * 0.25);

    for (let i = 0; i < total; i += 1) {
      let rating: 1 | 2 | 3 | 4 | 5 = 5;
      let text: string;
      let createdAt: string;

      if (i < dupCount) {
        text = SUSPICIOUS_TEMPLATES[i % SUSPICIOUS_TEMPLATES.length];
        createdAt = new Date(burstAnchor + i * 3 * 60 * 1000).toISOString();
      } else if (i < dupCount + shortBurstCount) {
        text = SHORT_FIVE_STAR_TEXTS[i % SHORT_FIVE_STAR_TEXTS.length];
        const inBurst = i < dupCount + 6;
        createdAt = inBurst
          ? new Date(burstAnchor + (dupCount + (i - dupCount)) * 3 * 60 * 1000).toISOString()
          : new Date(anchorMs - (i * 11 + 24) * 3600 * 1000).toISOString();
      } else if (i === total - 1) {
        rating = 1;
        text =
          "Bantalan XM5 beda dengan foto, busa tipis seperti barang kw, dus penyok tanpa bubble dan klaim garansi retur ditolak admin chat lama tidak dibalas.";
        createdAt = new Date(anchorMs - 72 * 3600 * 1000).toISOString();
      } else if (i >= total - 4) {
        rating = 4;
        text = "Barang sampai, kemasan agak tipis dan pengiriman agak lambat dari estimasi.";
        createdAt = new Date(anchorMs - (i * 15) * 3600 * 1000).toISOString();
      } else {
        text = SHORT_FIVE_STAR_TEXTS[(i + 3) % SHORT_FIVE_STAR_TEXTS.length];
        createdAt = new Date(anchorMs - (i * 14 + 48) * 3600 * 1000).toISOString();
      }

      reviews.push({
        id: `${store.id}-rev-${i}`,
        storeId: store.id,
        authorMask: pickAuthor(i),
        rating,
        text,
        createdAt,
        verifiedPurchase: true,
        productSnippet:
          store.id === "toko-bintangjaya-gadget" && i % 2 === 0
            ? "Bantalan Ear Pad Sony WH-1000XM5 Memory Foam"
            : pickSnippet(),
      });
    }
    return reviews;
  }

  const total =
    store.archetype === "reliable"
      ? 68 + Math.floor(rng() * 8)
      : store.archetype === "good"
        ? 52 + Math.floor(rng() * 10)
        : store.archetype === "mixed"
          ? 48 + Math.floor(rng() * 8)
          : 42 + Math.floor(rng() * 6);

  for (let i = 0; i < total; i += 1) {
    const baseItem = ORGANIC_REVIEWS_POOL[i % ORGANIC_REVIEWS_POOL.length];
    let rating: 1 | 2 | 3 | 4 | 5 = baseItem.rating;
    let text = baseItem.text;

    if (store.archetype === "mixed" && i % 5 === 0) {
      const comp = MIXED_COMPLAINTS[i % MIXED_COMPLAINTS.length];
      rating = comp.rating;
      text = comp.text;
    } else if (store.archetype === "new" && i % 7 === 0) {
      const comp = MIXED_COMPLAINTS[(i + 1) % MIXED_COMPLAINTS.length];
      rating = comp.rating;
      text = comp.text;
    } else {
      // Slightly vary wording so organic reviews stay naturally distinct
      const suffixes = [
        " Dipakai harian aman.",
        " Sesuai untuk kebutuhan harian.",
        " Pemasangan mudah dan rapi.",
        " Cukup puas dengan kualitas bahannya.",
        " Worth it untuk harga segini.",
        " Packing aman sampai tujuan.",
      ];
      text = `${baseItem.text}${suffixes[i % suffixes.length]}`;
    }

    const hoursAgo = 8 + i * 26 + Math.floor(rng() * 12);
    reviews.push({
      id: `${store.id}-rev-${i}`,
      storeId: store.id,
      authorMask: pickAuthor(i),
      rating,
      text,
      createdAt: new Date(anchorMs - hoursAgo * 3600 * 1000).toISOString(),
      verifiedPurchase: true,
      productSnippet: pickSnippet(),
    });
  }

  return reviews;
}

export const REVIEWS_BY_STORE: Record<string, ReviewRecord[]> = Object.fromEntries(
  STORES.map((store) => [store.id, generateReviewsForStore(store)])
);

// ---------------------------------------------------------------------------
// 6. SOCIAL POSTS BY STORE (X, TikTok, Instagram)
// ---------------------------------------------------------------------------
const PLATFORMS: SocialPlatform[] = ["X", "TikTok", "Instagram"];

function generateSocialPostsForStore(store: StoreRecord): SocialPostRecord[] {
  const rng = createPrng(hashString(`social-r4-${store.id}`));
  const anchorMs = Date.parse("2026-12-12T08:00:00Z");

  const count =
    store.archetype === "new"
      ? 6
      : store.archetype === "reliable"
        ? 22
        : 20;

  const positiveExcerpts = [
    `Baru ganti bantalan headphone dari ${store.name}, klipnya presisi dan pengirimannya rapi.`,
    `Antigores tablet dari ${store.name} gampang dipasang sendiri di rumah, nggak ada gelembung.`,
    `Rekomendasi buat beli ear tips cadangan, di ${store.name} stoknya lengkap.`,
    `Pelayanan chat ${store.name} cepat bantu cek kecocokan model headphone sebelum beli.`,
  ];
  const neutralExcerpts = [
    `Ada yang pernah beli bantalan XM4 di ${store.name}? Lagi bandingin total ongkirnya.`,
    `Harga etalase di ${store.name} standar, lumayan kalau pas dapat subsidi ongkir.`,
    `Barusan checkout antigores tablet dari ${store.name}, semoga sampai sebelum akhir pekan.`,
  ];
  const negativeExcerpts = [
    `Hati-hati beli di ${store.name}, rating 4,9 tapi bantalan yang datang tipis dan beda dari foto.`,
    `Klaim retur di ${store.name} susah banget, chat tidak dibalas berhari-hari.`,
    `Kemasan dari ${store.name} penyok tanpa bubble wrap, barang lecet waktu sampai.`,
    `Banyak ulasan bintang 5 di ${store.name} bahasanya kembar semua, mending cek toko lain.`,
  ];

  const posts: SocialPostRecord[] = [];
  for (let i = 0; i < count; i += 1) {
    let polarity: SocialPostRecord["polarity"];
    if (store.archetype === "suspicious") {
      polarity = i < Math.round(count * 0.75) ? "negative" : "neutral";
    } else if (store.archetype === "mixed") {
      polarity = i % 3 === 0 ? "negative" : i % 3 === 1 ? "neutral" : "positive";
    } else if (store.archetype === "reliable") {
      polarity = i % 7 === 0 ? "neutral" : "positive";
    } else if (store.archetype === "good") {
      polarity = i % 5 === 0 ? "neutral" : i % 9 === 0 ? "negative" : "positive";
    } else {
      polarity = i % 2 === 0 ? "positive" : "neutral";
    }

    const excerpt =
      polarity === "positive"
        ? positiveExcerpts[i % positiveExcerpts.length]
        : polarity === "negative"
          ? negativeExcerpts[i % negativeExcerpts.length]
          : neutralExcerpts[i % neutralExcerpts.length];

    posts.push({
      id: `${store.id}-soc-${i}`,
      storeId: store.id,
      platform: PLATFORMS[i % PLATFORMS.length],
      handle: `@beli_${store.id.slice(5, 11)}${i + 1}`,
      excerpt,
      polarity,
      postedAt: new Date(anchorMs - (i * 38 + 6) * 3600 * 1000).toISOString(),
      engagement: 12 + Math.floor(rng() * 140),
    });
  }

  return posts;
}

export const SOCIAL_POSTS_BY_STORE: Record<string, SocialPostRecord[]> =
  Object.fromEntries(
    STORES.map((store) => [store.id, generateSocialPostsForStore(store)])
  );

// ---------------------------------------------------------------------------
// 7. GLOBAL OFFERS (Amazon Global with import levy — Plus marketplace tier)
// ---------------------------------------------------------------------------
export const GLOBAL_OFFERS_BY_SLUG: Record<string, OfferRecord> =
  Object.fromEntries(
    PRODUCTS.map((product) => {
      const domestic = OFFERS.filter((o) => o.productSlug === product.slug);
      const minDomesticListed = Math.min(...domestic.map((o) => o.listedPrice));
      // Global listed price looks ~12-18% cheaper on shelf, but international shipping + import levy push total higher
      const listedPrice =
        Math.max(25000, Math.round((minDomesticListed * 0.84) / 1000) * 1000);
      const importFee = Math.max(
        18000,
        Math.round((listedPrice * 0.18) / 1000) * 1000
      );
      const shipReg = 148000;
      const offer = createOffer({
        id: `off-${product.slug}-amazon-global`,
        productSlug: product.slug,
        storeId: "toko-suaraprima-official",
        marketplace: "global",
        listedPrice,
        serviceFee: 0,
        importFee,
        shipping: [shipReg, 128000, 245000],
        daysReg: [7, 14],
        freeShipping: null,
        voucher: null,
        checkedAt: "2026-12-12",
        storeLabelOverride: "Amazon Global",
      });
      return [product.slug, offer];
    })
  );
