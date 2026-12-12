# VeriCart

**VeriCart** adalah aplikasi web gratis untuk mahasiswa Indonesia yang:
1. Membandingkan **total harga bayar** produk elektronik di **Shopee** dan **Tokopedia** (`harga etalase + ongkir kurir - subsidi gratis ongkir + biaya layanan - voucher aktif`), bukan sekadar harga etalase.
2. Memberikan **Trust Score 0–100** yang transparan dan dapat dijelaskan untuk setiap toko guna mendeteksi pola ulasan mencurigakan dan membandingkannya dengan sentimen media sosial luar marketplace.

> **Pesan utama:** Harga etalase termurah sering bukan total bayar termurah, dan toko bintang 4,9 tetap bisa tidak tepercaya.

---

## Cara Menjalankan Secara Lokal

Prasyarat: **Node.js 20+** dan **npm**. Tidak memerlukan API key atau variabel lingkungan tambahan.

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### Perintah Pengembangan & Verifikasi

```bash
npm run dev        # Jalankan server pengembangan Next.js
npm run typecheck  # Pemeriksaan tipe TypeScript strict (tsc --noEmit)
npm run lint       # Pemeriksaan ESLint
npm test           # Jalankan seluruh unit test Vitest pada domain engine
npm run build      # Build produksi Next.js
npm run start      # Jalankan hasil build produksi
```

---

## Arsitektur Aplikasi

```text
src/
├── app/
│   ├── page.tsx                     # / Landing: hero perbandingan langsung, 3 langkah, kasus nyata, FAQ
│   ├── cari/page.tsx                # /cari Pencarian, filter kategori/marketplace/harga/trust, sort, autocomplete
│   ├── produk/[slug]/page.tsx       # /produk/[slug] Rincian biaya semua toko, pemilih kurir live, grafik 30 hari, pantau harga
│   ├── toko/[id]/page.tsx           # /toko/[id] Cincin Trust Score, 3 sub-skor, bendera detektor, histogram, ulasan, sentimen sosial
│   ├── pantauan/page.tsx            # /pantauan Pantauan harga & favorit (localStorage) + cek target otomatis
│   ├── metodologi/page.tsx          # /metodologi Rumus terbuka, bobot, rentang kategori, batasan, kebijakan afiliasi
│   └── api/
│       ├── search/route.ts          # GET /api/search (validasi Zod + mode autocomplete ?suggest=true)
│       ├── products/[slug]/route.ts # GET /api/products/[slug] (validasi Zod + ?courier=)
│       └── stores/[id]/route.ts     # GET /api/stores/[id] (validasi Zod + laporan Trust Score penuh)
├── components/
│   ├── layout/                      # VeriCartLogo (inline SVG), Navbar, MobileBottomNav, Footer, DemoBadge
│   ├── ui/                          # TrustScoreBadge, TrustScoreRing, MarketplaceChip, FavoriteButton, SearchBoxWithAutocomplete, PriceHistoryChart
│   └── pages/                       # Komponen interaktif per halaman
└── lib/
    ├── engine/                      # Pure functions TypeScript + Vitest unit tests
    │   ├── cost.ts                  # computeTotalCost (ongkir kurir, syarat gratis ongkir, biaya layanan, min-spend voucher)
    │   ├── reviews.ts               # reviewPatternAnalysis (Jaccard near-duplicate, lonjakan 2 jam, 5-bintang singkat, rating skew)
    │   ├── sentiment.ts             # sentimentScore (X/TikTok/Instagram + penalti keyakinan sampel kecil)
    │   ├── history.ts               # historyScore (usia toko, balas chat, pembatalan, verifikasi & volume)
    │   ├── trust.ts                 # computeTrustScore = 0,40*konsistensi + 0,35*sentimen + 0,25*riwayat
    │   └── __tests__/engine.test.ts # Unit test seluruh mesin & verifikasi Kasus (a) dan Kasus (b)
    ├── providers/
    │   ├── types.ts                 # Antarmuka MarketplaceProvider
    │   ├── prng.ts                  # PRNG deterministik Mulberry32
    │   ├── mock-data.ts             # 16 produk, 12 toko, ~48 penawaran, 40-80 ulasan/toko, sampel sosial, riwayat 30 hari
    │   ├── mock-provider.ts         # Implementasi MockProvider
    │   └── index.ts                 # Factory tunggal getMarketplaceProvider()
    └── store/
        └── useVeriCartStore.ts      # Zustand + persist (localStorage) untuk favorit & pantauan harga
```

### Dua Kasus Seeded yang Dihitung Nyata
1. **Kasus (a) — Harga etalase lebih murah Rp30.000, tetapi total bayar lebih mahal:**
   - Produk: **Anker Soundcore R50i NC TWS** (`/produk/anker-soundcore-r50i-nc`).
   - **GadgetHemat Express** (Shopee): etalase `Rp289.000` + ongkir Reguler `Rp24.000` + biaya layanan `Rp4.500` − voucher `Rp0` (min. belanja `Rp350.000` belum terpenuhi) = **Total `Rp317.500`**.
   - **SuaraKampus Official** (Tokopedia): etalase `Rp319.000` (+Rp30.000 lebih tinggi) + ongkir `Rp0` (gratis ongkir terpenuhi) + biaya layanan `Rp2.000` − voucher `Rp25.000` (`KAMPUS25`) = **Total `Rp296.000`** (**lebih hemat `Rp21.500`**).
2. **Kasus (b) — Rating 4,9 bintang, tetapi Trust Score rendah ("Berisiko"):**
   - Toko: **BintangJaya Gadget** (`/toko/toko-bintangjaya-gadget`, Shopee).
   - Rating etalase tepat **4,9** dari 70 ulasan, tetapi mesin deteksi pola menemukan proporsi tinggi ulasan hampir identik (Jaccard ≥ 65%), lonjakan >25 ulasan bintang 5 dalam jendela 2 jam, dominasi komentar sangat singkat ≤4 kata, serta sentimen negatif di media sosial sehingga menghasilkan **Trust Score < 40 (Berisiko)**.

---

## Cara Mengganti `MockProvider` ke API Nyata / FastAPI

Seluruh akses data pada halaman Server Component dan Route Handler `/api/*` melewati antarmuka `MarketplaceProvider` di `src/lib/providers/types.ts` melalui satu factory di `src/lib/providers/index.ts`.

Untuk beralih ke layanan backend nyata (misalnya API afiliasi Shopee/Tokopedia atau service FastAPI):

1. Buat kelas baru, misalnya `src/lib/providers/fastapi-provider.ts`, yang mengimplementasikan `MarketplaceProvider`:
   ```ts
   import type { MarketplaceProvider } from "./types";

   export class FastApiProvider implements MarketplaceProvider {
     public readonly providerName = "FastApiProvider";
     public readonly isDemoData = false;

     constructor(private readonly baseUrl: string) {}

     async searchProducts(query) { /* fetch(`${this.baseUrl}/search?...`) */ }
     async getSuggestions(prefix, limit) { /* ... */ }
     async getProductBySlug(slug, courier) { /* ... */ }
     async getStoreById(id) { /* ... */ }
     async getAllProducts() { /* ... */ }
     async getAllStores() { /* ... */ }
   }
   ```
2. Jika backend hanya mengembalikan data mentah (penawaran, ulasan, unggahan sosial), kamu tetap dapat memanggil fungsi murni di `src/lib/engine/` (`computeTotalCost`, `computeTrustScore`) langsung di dalam adapter agar aturan perhitungan tetap konsisten dan teruji.
3. Ganti inisialisasi di `src/lib/providers/index.ts`:
   ```ts
   export function getMarketplaceProvider(): MarketplaceProvider {
     if (!providerInstance) {
       providerInstance = process.env.VERICART_API_URL
         ? new FastApiProvider(process.env.VERICART_API_URL)
         : new MockProvider();
     }
     return providerInstance;
   }
   ```
4. Ketika `provider.isDemoData` bernilai `false`, lencana `Data demo` dapat disembunyikan secara kondisional.

---

## Asumsi Desain & Teknis

1. **Data simulasi deterministik:** Karena versi ini berjalan tanpa API key eksternal, seluruh katalog (16 produk, 12 toko fiktif, ~48 penawaran, 40–80 ulasan/toko, sampel X/TikTok/Instagram, dan riwayat 30 hari) dibangkitkan secara deterministik menggunakan PRNG Mulberry32 dengan tanggal referensi tetap (`2026-12-12`) agar konsisten di SSR, API, dan unit test. Setiap layar menampilkan lencana `Data demo`.
2. **Kategori awal mahasiswa:** Fokus pada empat kategori elektronik paling umum bagi mahasiswa Indonesia: Aksesori Gadget, Audio, Monitor, dan Laptop & Periferal.
3. **Aturan perhitungan total biaya:** Evaluasi minimal belanja untuk subsidi gratis ongkir dan voucher toko dihitung terhadap harga etalase barang (`listedPrice`), mengikuti perilaku umum checkout satu barang di Shopee dan Tokopedia. Kurir default adalah `Reguler` dengan opsi ganti langsung ke `Hemat` atau `Next Day`.
4. **Tautan afiliasi:** Tombol "Beli di Shopee / Tokopedia" mengarah ke beranda masing-masing marketplace dengan parameter placeholder (`utm_source=vericart_demo&utm_medium=affiliate&product=...&offer=...`) disertai keterbukaan afiliasi tepat di bawah tombol serta di footer.
5. **Penyimpanan pantauan & favorit:** Disimpan lokal di browser menggunakan Zustand `persist` (`localStorage` key `vericart-storage-v1`) tanpa memerlukan registrasi akun. Pemeriksaan target harga berjalan otomatis setiap kali pengguna membuka `/pantauan` terhadap harga total terbaru dari `/api/search`.
6. **Kanal notifikasi Telegram & WhatsApp:** Ditampilkan secara transparan sebagai opsi berlabel *"Tersedia di rilis berikutnya"* dalam keadaan nonaktif—tidak ada simulasi pengiriman pesan palsu.
7. **Aksesibilitas warna & kontras:** Token warna mengikuti palet desain persis (`#1153ED`, `#03369D`, `#DFE9FF`, `#F2F4F7`, `#FFFFFF`, `#DBE1E8`, `#767A8C`, `#4B5666`, `#131415` serta warna semantik trust `#12805C`, `#3B7BD9`/`#2E68C2`, `#B7791F`, `#C73A32`). Untuk teks kecil di atas latar terang atau tinted badge kategori Waspada, digunakan turunan lebih gelap (`#4B5666` dan `#85550F`) agar memenuhi rasio kontras minimum WCAG AA 4,5:1.
