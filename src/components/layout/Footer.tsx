"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/store/useAuthStore";

export function Footer() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const isLoggedIn = Boolean(initialized && user);

  return (
    <footer className="pb-28 pt-12 min-[900px]:pb-12">
      <div className="vc-container">
        <div className="vc-panel-dense p-8 md:p-10">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-6 space-y-4">
              <Link
                href={isLoggedIn ? "/dashboard" : "/"}
                aria-label={isLoggedIn ? "Dashboard VeriCart" : "Beranda VeriCart"}
                className="inline-block"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icon/logo.svg"
                  alt="VeriCart"
                  width={137}
                  height={32}
                  className="h-8 w-auto"
                />
              </Link>
              <p className="max-w-[46ch] text-[15px] font-normal text-vc-gray-dark">
                Layanan pembanding biaya akhir belanja di berbagai toko online dan toko global
                sekaligus penilai reputasi toko daring.
              </p>
              <p className="max-w-[54ch] text-[13px] font-normal text-vc-gray-dark">
                Tersedia mulai dari akses Tamu &amp; Gratis (Rp0) dan didukung komisi afiliasi dari
                tautan pembelian tanpa biaya tambahan untuk kamu; komisi maupun iklan tidak pernah
                mengubah urutan harga maupun Trust Score.
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="text-[14px] font-medium text-vc-ink">Halaman</h2>
              <ul className="space-y-2.5 text-[14px] font-normal">
                {isLoggedIn ? (
                  <>
                    <li>
                      <Link href="/dashboard" className="text-vc-gray-dark hover:text-vc-blue">
                        Dashboard
                      </Link>
                    </li>
                    <li>
                      <Link href="/cari" className="text-vc-gray-dark hover:text-vc-blue">
                        Cari Produk
                      </Link>
                    </li>
                    <li>
                      <Link href="/bandingkan" className="text-vc-gray-dark hover:text-vc-blue">
                        Bandingkan Sendiri
                      </Link>
                    </li>
                    <li>
                      <Link href="/pantauan" className="text-vc-gray-dark hover:text-vc-blue">
                        Pantauan &amp; Favorit
                      </Link>
                    </li>
                    <li>
                      <Link href="/akun" className="text-vc-gray-dark hover:text-vc-blue">
                        Akun
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link href="/cari" className="text-vc-gray-dark hover:text-vc-blue">
                        Cari Produk
                      </Link>
                    </li>
                    <li>
                      <Link href="/paket" className="text-vc-gray-dark hover:text-vc-blue">
                        Paket
                      </Link>
                    </li>
                    <li>
                      <Link href="/metodologi" className="text-vc-gray-dark hover:text-vc-blue">
                        Metodologi Trust Score
                      </Link>
                    </li>
                    <li>
                      <Link href="/masuk" className="text-vc-gray-dark hover:text-vc-blue">
                        Masuk
                      </Link>
                    </li>
                    <li>
                      <Link href="/daftar" className="text-vc-gray-dark hover:text-vc-blue">
                        Daftar gratis
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="text-[14px] font-medium text-vc-ink">Contoh Kasus</h2>
              <ul className="space-y-2.5 text-[14px] font-normal">
                <li>
                  <Link
                    href="/produk/bantalan-sony-wh1000xm4"
                    className="text-vc-gray-dark hover:text-vc-blue"
                  >
                    Etalase murah vs total bayar
                  </Link>
                </li>
                <li>
                  <Link
                    href="/toko/toko-bintangjaya-gadget"
                    className="text-vc-gray-dark hover:text-vc-blue"
                  >
                    Toko rating 4,9 berisiko
                  </Link>
                </li>
                <li>
                  <Link
                    href="/toko/toko-lapis-baru-id"
                    className="text-vc-gray-dark hover:text-vc-blue"
                  >
                    Toko tanpa riwayat
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-vc-hairline pt-6 text-[13px] font-normal text-vc-gray-dark">
            <p>VeriCart: Belanja lebih cerdas — Transparansi biaya akhir dan reputasi toko daring.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
