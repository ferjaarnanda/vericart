import type { Metadata } from "next";
import { AuthFormClient } from "@/components/pages/AuthFormClient";

export const metadata: Metadata = {
  title: "Daftar Gratis",
  description:
    "Buat akun gratis VeriCart untuk menyimpan favorit, memantau penurunan total bayar, dan membandingkan penawaran sendiri.",
};

export default function DaftarPage() {
  return <AuthFormClient mode="signup" />;
}
