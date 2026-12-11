import type { Metadata, Viewport } from "next";
import {
  Baloo_2, Hind, Noto_Sans_Bengali, Noto_Sans_Gujarati, Noto_Sans_Gurmukhi, Noto_Sans_Kannada,
  Noto_Sans_Tamil, Noto_Sans_Telugu,
} from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/Providers";
import "./globals.css";

const hind = Hind({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-hind", display: "swap" });
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], weight: ["600", "700", "800"], variable: "--font-baloo", display: "swap" });
// other Indic scripts load only when their glyphs are on screen
const bn = Noto_Sans_Bengali({ subsets: ["bengali"], weight: ["400", "600"], variable: "--font-bn", preload: false, display: "swap" });
const ta = Noto_Sans_Tamil({ subsets: ["tamil"], weight: ["400", "600"], variable: "--font-ta", preload: false, display: "swap" });
const te = Noto_Sans_Telugu({ subsets: ["telugu"], weight: ["400", "600"], variable: "--font-te", preload: false, display: "swap" });
const kn = Noto_Sans_Kannada({ subsets: ["kannada"], weight: ["400", "600"], variable: "--font-kn", preload: false, display: "swap" });
const gu = Noto_Sans_Gujarati({ subsets: ["gujarati"], weight: ["400", "600"], variable: "--font-gu", preload: false, display: "swap" });
const pa = Noto_Sans_Gurmukhi({ subsets: ["gurmukhi"], weight: ["400", "600"], variable: "--font-pa", preload: false, display: "swap" });

export const metadata: Metadata = {
  title: "CropWise — farm advice for today",
  description:
    "Free farm advisor for Indian farmers: what to do today from weather, crop doctor, mandi prices after transport, fertilizer and profit calculators, schemes — in 9 languages, works offline.",
  applicationName: "CropWise",
  appleWebApp: { capable: true, title: "CropWise", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1c5a39",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const fonts = [hind, baloo, bn, ta, te, kn, gu, pa].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={fonts}>
      <body className="min-h-dvh antialiased">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
