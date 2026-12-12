import Link from "next/link";

export default function NotFound() {
  return (
    <div className="vc-container pt-[132px] pb-24">
      <div className="vc-panel-dense mx-auto max-w-xl p-8 md:p-10 text-center space-y-5">
        <p className="font-num text-[15px] font-bold text-vc-gray-dark">404</p>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] text-vc-ink">
          Halaman yang kamu cari tidak ditemukan
        </h1>
        <p className="mx-auto max-w-[44ch] text-[15px] font-normal leading-[1.6] text-vc-gray-dark">
          Produk atau toko mungkin sudah berganti alamat. Kamu bisa kembali ke beranda atau mencari
          produk dari halaman katalog.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/" className="vc-btn-secondary px-6 text-[14px]">
            Ke Beranda
          </Link>
          <Link href="/cari" className="vc-btn-primary px-6 text-[14px]">
            Cari Produk
          </Link>
        </div>
      </div>
    </div>
  );
}
