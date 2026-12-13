# VeriCart: Belanja lebih cerdas

**VeriCart** adalah layanan pembanding biaya akhir belanja dan penilai reputasi toko daring yang:
1. Menghitung **total biaya bayar sebenarnya** lintas berbagai toko online dan toko global (`harga etalase + ongkir - subsidi gratis ongkir + biaya layanan + estimasi pungutan impor - voucher aktif`), bukan sekadar harga etalase.
2. Memberikan **Trust Score 0–100** yang transparan dan dapat dijelaskan untuk setiap toko guna mendeteksi pola ulasan tidak wajar (kemiripan teks Jaccard, lonjakan bintang 5 dalam 2 jam, komentar singkat seragam), sentimen media sosial luar marketplace, dan tema keluhan pembeli.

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
npm run dev            # Jalankan server pengembangan Next.js
npm run typecheck      # Pemeriksaan tipe TypeScript strict (tsc --noEmit)
npm run lint           # Pemeriksaan ESLint
npm test               # Jalankan seluruh unit test Vitest (engine, plans, auth, offer source, product images)
npm run images:process # Proses foto mentah di public/produk/raw/ -> 1024x1024 JPG di public/produk/
npm run check:images   # Cek kelengkapan foto produk di public/produk/ dan perbarui IMAGES.md
npm run build          # Build produksi Next.js
npm run start          # Jalankan hasil build produksi
```

---

## Arsitektur Aplikasi

```text
src/
├── app/
│   ├── page.tsx                     # / Beranda tamu (pengenalan, struk kurir interaktif, kasus nyata, FAQ; anggota dialihkan ke /dashboard)
│   ├── masuk/page.tsx               # /masuk Formulir masuk (validasi Zod)
│   ├── daftar/page.tsx              # /daftar Formulir pendaftaran akun lokal (PBKDF2 via Web Crypto)
│   ├── dashboard/page.tsx           # /dashboard Ringkasan pantauan harga, kuota cek harian, dan favorit (RequireAuth)
│   ├── cari/page.tsx                # /cari Pencarian, filter kategori/marketplace/harga/trust, sort, autocomplete
│   ├── bandingkan/page.tsx          # /bandingkan Bandingkan sendiri (RequireAuth, autofill katalog + deteksi tautan produk)
│   ├── produk/[slug]/page.tsx       # /produk/[slug] Rincian biaya dapat diedit, kurir live, grafik riwayat, lapor harga, pantau harga
│   ├── toko/[id]/page.tsx           # /toko/[id] Cincin Trust Score, 3 sub-skor, tema keluhan, temuan detektor, sampel ulasan
│   ├── favorit/page.tsx             # /favorit Daftar produk favorit pengguna (RequireAuth)
│   ├── pantauan/page.tsx            # /pantauan Pantauan harga & favorit per-akun (RequireAuth) dengan combobox tambah cepat
│   ├── akun/page.tsx                # /akun Profil, status paket, keluar, dan hapus data akun dengan konfirmasi <dialog> (RequireAuth)
│   ├── paket/page.tsx               # /paket Tabel perbandingan 3 tingkat akses (Tamu | Gratis | Plus) & masa coba 7 hari
│   ├── metodologi/page.tsx          # /metodologi Rumus terbuka, bobot 40/35/25, rentang skor, batasan
│   └── api/
│       ├── search/route.ts          # GET /api/search (validasi Zod + autocomplete ?suggest=true)
│       ├── products/[slug]/route.ts # GET /api/products/[slug]
│       └── stores/[id]/route.ts     # GET /api/stores/[id]
├── components/
│   ├── auth/                        # AuthBootstrap, RequireAuth, MemberHomeRedirect
│   ├── layout/                      # Navbar (Tamu & Anggota, collapse <900px), MobileBottomNav, Footer, CustomScrollbar, OutlinePresetSync
│   ├── ui/                          # GuestPromptDialog, TrustScoreBadge, TrustScoreRing, ReceiptBreakdown, CatalogCombobox, LockedFeature, PriceHistoryChart
│   └── pages/                       # Komponen interaktif per halaman
└── lib/
    ├── auth/                        # AuthProvider, LocalAuthProvider (PBKDF2 Web Crypto, sesi 7 hari, isolasi data per user id), guards
    ├── plans.ts                     # Konfigurasi 3 tingkat akses (Tamu, Gratis, Plus) & aturan batas (cek harian, pantauan, riwayat, global)
    ├── engine/                      # Pure functions TypeScript + unit test Vitest
    │   ├── cost.ts                  # computeTotalCost (ongkir, gratis ongkir, biaya layanan, pungutan impor, voucher, override)
    │   ├── reviews.ts               # reviewPatternAnalysis (Jaccard, burst 2 jam, 5-bintang singkat, tema keluhan)
    │   ├── sentiment.ts             # sentimentScore (X/TikTok/Instagram + penalti sampel kecil)
    │   ├── history.ts               # historyScore (usia, balas chat, pembatalan, volume)
    │   └── trust.ts                 # computeTrustScore (termasuk mode riwayat belum tersedia)
    ├── providers/
    │   ├── types.ts                 # Antarmuka MarketplaceProvider
    │   ├── offer-source.ts          # Antarmuka OfferSourceProvider (ekstraksi penawaran dari tautan produk)
    │   ├── mock-data.ts             # 18 produk (36 penawaran domestik + penawaran global), 12 toko, kasus Sony WH-1000XM5
    │   ├── mock-provider.ts         # Implementasi MockProvider deterministik
    │   └── index.ts                 # Factory getMarketplaceProvider() & getOfferSourceProvider()
    └── store/
        ├── useAuthStore.ts          # Sesi aktif & sinkronisasi penyimpanan terisolasi per user id
        ├── useGuestPromptStore.ts   # Kontrol modal <dialog> ajakan masuk untuk tamu
        ├── useVeriCartStore.ts      # Favorit, pantauan, dan laporan perbedaan harga per user id
        └── usePlanStore.ts          # Paket Gratis/Plus, masa coba 7 hari, dan kuota cek harian (Tamu 3 / Gratis 10 / Plus tanpa batas)
```

---

## Cara Mengganti `LocalAuthProvider` dengan Backend Auth Nyata

Lapisan autentikasi berada di balik antarmuka `AuthProvider` pada `src/lib/auth/types.ts`:

```ts
export interface AuthProvider {
  signUp(input: { nama: string; email: string; password: string }): Promise<AuthResult>;
  signIn(input: { email: string; password: string }): Promise<AuthResult>;
  signOut(): Promise<void>;
  currentUser(): Promise<AuthUser | null>;
  deleteAccountData?(userId: string): Promise<void>;
}
```

Implementasi default (`LocalAuthProvider` di `src/lib/auth/local-provider.ts`) menyimpan akun di `localStorage` dengan hashing kata sandi **PBKDF2 (SHA-256, salt unik per pengguna)** melalui Web Crypto API serta sesi berlaku 7 hari, dan mengisolasi seluruh data pengguna pada kunci `vericart-user:<userId>:data` dan `vericart-user:<userId>:plan`. Untuk menggantinya dengan backend sungguhan, buat kelas yang mengimplementasikan `AuthProvider` dan daftarkan lewat `setAuthProvider(new ApiAuthProvider())` di `src/lib/auth/index.ts`.

---

## Cara Menyambungkan Backend ke `OfferSourceProvider` (Tautan Produk)

Halaman `/bandingkan` memiliki bidang **"Tempel link produk"** yang memanggil antarmuka `OfferSourceProvider` di `src/lib/providers/offer-source.ts`:

```ts
export interface OfferResolveResult {
  status: "ok" | "unsupported";
  marketplace?: string;
  offer?: {
    storeName?: string;
    listedPrice?: number;
    shippingFee?: number;
    serviceFee?: number;
    voucherDiscount?: number;
    importFee?: number;
  };
}

export interface OfferSourceProvider {
  resolveFromUrl(url: string): Promise<OfferResolveResult>;
}
```

Implementasi bawaan (`DefaultOfferSourceProvider`) mendeteksi nama marketplace dari hostname (`shopee.co.id`, `tokopedia.com`, `lazada.co.id`, `blibli.com`, `bukalapak.com`, `tiktok.com`, atau `"Marketplace lain"`) dan mengembalikan `status: "unsupported"` sehingga pengguna mengisi angka secara manual.

Untuk menyambungkan layanan ekstraksi harga backend (misalnya Route Handler `/api/resolve-url` atau service FastAPI):

1. Buat kelas yang mengimplementasikan `OfferSourceProvider`:
   ```ts
   import {
     detectMarketplaceFromUrl,
     type OfferResolveResult,
     type OfferSourceProvider,
   } from "@/lib/providers/offer-source";

   export class ApiOfferSourceProvider implements OfferSourceProvider {
     async resolveFromUrl(url: string): Promise<OfferResolveResult> {
       const res = await fetch(`/api/resolve-url?url=${encodeURIComponent(url)}`);
       if (!res.ok) {
         return {
           status: "unsupported",
           marketplace: detectMarketplaceFromUrl(url) ?? undefined,
         };
       }
       return (await res.json()) as OfferResolveResult;
     }
   }
   ```
2. Daftarkan provider tersebut pada inisialisasi aplikasi (atau ubah `getOfferSourceProvider()` di `src/lib/providers/offer-source.ts`):
   ```ts
   import { setOfferSourceProvider } from "@/lib/providers/offer-source";
   setOfferSourceProvider(new ApiOfferSourceProvider());
   ```
3. Ketika `resolveFromUrl(url)` mengembalikan `{ status: "ok", marketplace, offer }`, formulir `/bandingkan` akan otomatis mengisi nama toko, harga etalase, ongkir, biaya layanan, voucher, dan estimasi pungutan impor pada kolom penawaran yang dipilih serta langsung menghitung ulang total akhirnya.

---

## Cara Mengganti `MockProvider` ke API Nyata / FastAPI

Seluruh akses katalog, detail produk, dan audit toko melewati antarmuka `MarketplaceProvider` (`src/lib/providers/types.ts`) melalui `getMarketplaceProvider()` di `src/lib/providers/index.ts`:

1. Buat adapter baru (mis. `src/lib/providers/fastapi-provider.ts`) yang mengimplementasikan `MarketplaceProvider` (`searchProducts`, `getSuggestions`, `getProductBySlug`, `getStoreById`, `getAllProducts`, `getAllStores`, `getFeaturedCase`).
2. Gunakan fungsi murni di `src/lib/engine/` (`computeTotalCost`, `computeTrustScore`) di dalam adapter bila backend mengembalikan data mentah agar rumus dan unit test tetap konsisten.
3. Ganti inisialisasi di `src/lib/providers/index.ts` berdasarkan variabel lingkungan seperti `process.env.VERICART_API_URL`.

---

## Preset Outline & Mode Paket

- **Preset Outline (`?outline=ink|fade|float`)**: Default `float` (border pudar + bayangan lembut + efek angkat hover). Preset disimpan di `sessionStorage` agar perbandingan visual lintas halaman tetap konsisten.
- **Tiga Tingkat Akses (`/paket`)**: Konfigurasi tunggal berada di `src/lib/plans.ts` (`Tamu`, `Gratis`, `Plus`). Masa coba Plus 7 hari berjalan langsung di browser tanpa alur pembayaran dan otomatis kembali ke Gratis setelah melewati `trialEndsAt`.

---

## Sumber gambar

Foto produk disimpan lokal di `/public/produk/<slug>.jpg` (persegi 1:1, 1024×1024 px, latar `#FFFFFF`, ~10% margin). Foto mentah ditaruh di `/public/produk/raw/<slug>.<ext>` (diabaikan oleh Git) lalu diproses lewat `npm run images:process`. Lihat checklist di [`public/produk/IMAGES.md`](public/produk/IMAGES.md) dan jalankan `npm run check:images` untuk memverifikasi kelengkapan berkas.

| File | Tautan sumber | Situs sumber |
|---|---|---|
| `public/produk/sony-wh-1000xm5-featured.jpg` | https://electronics.sony.com/audio/headphones/headband/p/wh1000xm5-b | Sony Electronics |
| `public/produk/bantalan-sony-wh1000xm5.jpg` | https://www.brainwavzaudio.com/products/earpads-for-sony-wh-1000xm5 | Brainwavz Audio |
| `public/produk/bantalan-sony-wh1000xm4.jpg` | https://shop.geekria.com/products/geekria-sport-cooling-gel-replacement-ear-pads-for-sony-wh-1000xm4-headphones-ear-cushions-headset-earpads-ear-cups-cover-repair-parts-black | Geekria |
| `public/produk/bantalan-bose-qc45.jpg` | https://www.bose.com/p/accessories/quietcomfort-45-headphones-ear-cushion-kit/CMWB-QC45-SCRIM-CUSHIONKIT.html | Bose |
| `public/produk/bantalan-logitech-g-pro-x.jpg` | https://wickedcushions.com/products/upgraded-gaming-earpads-hybrid-velour?variant=39300662952015 | Wicked Cushions |
| `public/produk/bantalan-ath-m50x.jpg` | https://wickedcushions.com/products/audio-technica-ath-m50x-ear-pads-by-wicked-cushions?variant=39299443359823 | Wicked Cushions |
| `public/produk/bantalan-hyperx-cloud-ii.jpg` | https://shop.geekria.com/products/geekria-earpad-replacement-for-kingston-hyperx-cloud-ii-gaming-headset-ear-pad-ear-cushion-ear-cups-ear-cover-earpads-repair-parts-black-pu | Geekria |
| `public/produk/antigores-ipad-10.jpg` | https://www.esrtech.com/products/ipad-10th-generation-paper-feel-screen-protector | ESR |
| `public/produk/antigores-galaxy-tab-a9.jpg` | https://www.spigen.com/products/galaxy-tab-a-series-screen-protector-glas-tr-slim?variant=45061812486191 | Spigen |
| `public/produk/antigores-xiaomi-pad-6.jpg` | https://viascreens.com/screen-protector/xiaomi/pad-6/matte | ViaScreens |
| `public/produk/antigores-ipad-air-m2.jpg` | https://www.spigen.com/products/ipad-air-series-glas-tr-ez-fit?variant=42633377677359 | Spigen |
| `public/produk/antigores-huawei-matepad-115.jpg` | https://viascreens.com/screen-protector/huawei/matepad-11-5-2023/paper | ViaScreens |
| `public/produk/antigores-lenovo-tab-m11.jpg` | https://viascreens.com/screen-protector/lenovo/tab-m11/impact | ViaScreens |
| `public/produk/silikon-sony-wf1000xm4.jpg` | https://www.amazon.com/dp/B0D93NXMT6?th=1 | Amazon (AZLA Official Store) |
| `public/produk/silikon-airpods-pro-2.jpg` | https://www.apple.com/shop/product/mwu33zm/a/airpods-pro-2-ear-tips-2-sets-medium | Apple |
| `public/produk/silikon-soundcore-r50i.jpg` | https://www.soundcore.com/products/a3947z11-94 | Soundcore (Anker) |
| `public/produk/silikon-samsung-buds2-pro.jpg` | https://www.amazon.com/dp/B0C4Y339D8?th=1 | Amazon (AZLA Official Store) |
| `public/produk/silikon-moondrop-chu-ii.jpg` | https://hifigo.com/blogs/news/moondrop-spring-tips-high-quality-medical-grade-silicone-ear-tips | HiFiGo |
| `public/produk/silikon-jabra-elite-4.jpg` | https://www.amazon.com/dp/B09PYJ9VCY | Amazon |
