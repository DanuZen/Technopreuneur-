import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Poppins } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { SplashScreen } from "@/components/ui/splash-screen";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://pasbana.dann.studio"),
  title: "Pasbana AI: Evaluasi CV & Rekomendasi Karir Presisi",
  description: "Pasbana (bahasa Minang: 'sangat pas'): Platform evaluasi kualitas CV dan pencocokan lowongan kerja cerdas untuk fresh graduate dan talenta muda.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "https://pasbana.dann.studio",
    siteName: "Pasbana AI",
    title: "Pasbana AI: Evaluasi CV & Rekomendasi Karir Presisi",
    description: "Evaluasi CV 5 dimensi instan, ekspor Harvard ATS PDF, dan rekomendasi lowongan kerja presisi untuk fresh graduate.",
    images: [
      {
        url: "https://pasbana.dann.studio/og-image.jpg",
        secureUrl: "https://pasbana.dann.studio/og-image.jpg",
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "Pasbana AI — Evaluasi CV Instan & Rekomendasi Karir Presisi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pasbana AI: Evaluasi CV & Rekomendasi Karir Presisi",
    description: "Evaluasi CV 5 dimensi instan, ekspor Harvard ATS PDF, dan rekomendasi lowongan kerja presisi untuk fresh graduate.",
    images: ["https://pasbana.dann.studio/og-image.jpg"],
  },
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    shortcut: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${poppins.variable}`}>
      <body className="font-sans antialiased text-primary bg-[#fefefd] min-h-screen">
        <SplashScreen />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
