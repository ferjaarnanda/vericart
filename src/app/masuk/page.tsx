import type { Metadata } from "next";
import { AuthFormClient } from "@/components/pages/AuthFormClient";

export const metadata: Metadata = {
  title: "Masuk",
  description:
    "Masuk ke akun VeriCart kamu untuk mengakses favorit, pantauan harga, dan Bandingkan Sendiri.",
};

export default function MasukPage() {
  return <AuthFormClient mode="signin" />;
}
