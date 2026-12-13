import type { Metadata } from "next";
import { AkunClient } from "@/components/pages/AkunClient";

export const metadata: Metadata = {
  title: "Akun",
  description:
    "Kelola profil akun, status paket Gratis atau Plus, dan data lokal VeriCart di browser kamu.",
};

export default function AkunPage() {
  return <AkunClient />;
}
