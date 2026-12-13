import type { Metadata } from "next";
import { PaketClient } from "@/components/pages/PaketClient";

export const metadata: Metadata = {
  title: "Paket Gratis & Plus",
  description:
    "Bandingkan fitur paket Gratis (Rp0) dan Plus (Rp25.000/bulan) di VeriCart untuk perbandingan biaya akhir dan audit reputasi toko.",
};

export default function PaketPage() {
  return <PaketClient />;
}
