import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CustomScrollbar } from "@/components/layout/CustomScrollbar";
import { OutlinePresetSync } from "@/components/layout/OutlinePresetSync";
import { AuthBootstrap } from "@/components/auth/AuthBootstrap";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "VeriCart: Belanja lebih cerdas",
    template: "%s | VeriCart",
  },
  description:
    "Layanan pembanding biaya akhir belanja dan penilai reputasi toko daring.",
  applicationName: "VeriCart",
  keywords: [
    "VeriCart",
    "perbandingan harga marketplace",
    "biaya akhir belanja",
    "penilai reputasi toko daring",
    "belanja daring",
  ],
  icons: {
    icon: [
      { url: "/icon/favicon.ico", sizes: "any" },
      { url: "/icon/icon.svg", type: "image/svg+xml" },
      { url: "/icon/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icon/favicon.ico",
    apple: [
      {
        url: "/icon/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  openGraph: {
    title: "VeriCart: Belanja lebih cerdas",
    description:
      "Layanan pembanding biaya akhir belanja dan penilai reputasi toko daring.",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "/icon/og-image.png",
        alt: "VeriCart: Belanja lebih cerdas",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VeriCart: Belanja lebih cerdas",
    description:
      "Layanan pembanding biaya akhir belanja dan penilai reputasi toko daring.",
    images: ["/icon/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#031E5A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-outline="float" className={plusJakartaSans.variable}>
      <body className="relative isolate min-h-dvh flex flex-col text-vc-ink antialiased">
        <Suspense fallback={null}>
          <OutlinePresetSync />
        </Suspense>
        <AuthBootstrap />
        {/* Single fixed wallpaper layer behind every page & footer */}
        <div
          aria-hidden="true"
          data-vc-wallpaper="true"
          className="fixed inset-0 -z-10 overflow-hidden bg-[#031E5A] transform-gpu"
        >
          <Image
            src="/walpaper/walpaper.jpg"
            alt=""
            fill
            priority
            decoding="sync"
            quality={70}
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(3, 30, 90, 0.55) 0%, rgba(3, 30, 90, 0.30) 100%)",
            }}
          />
        </div>

        <a href="#main-content" className="skip-link visually-hidden">
          Lewati ke konten utama
        </a>
        <Navbar />
        <main id="main-content" className="flex-1 overflow-x-clip">
          {children}
        </main>
        <Footer />
        <MobileBottomNav />
        <CustomScrollbar />
      </body>
    </html>
  );
}
