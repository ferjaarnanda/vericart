import { Suspense } from "react";
import type { Metadata } from "next";
import { BandingkanClient } from "@/components/pages/BandingkanClient";

export const metadata: Metadata = {
  title: "Bandingkan Sendiri",
  description:
    "Hitung dan bandingkan dua penawaran belanja daring secara langsung termasuk ongkir, biaya layanan, voucher, dan estimasi pungutan impor.",
};

export default function BandingkanPage() {
  return (
    <Suspense
      fallback={
        <div className="vc-container pt-[112px] pb-16">
          <div className="vc-panel-dense p-8">
            <div className="vc-skeleton h-8 w-64" />
          </div>
        </div>
      }
    >
      <BandingkanClient />
    </Suspense>
  );
}
