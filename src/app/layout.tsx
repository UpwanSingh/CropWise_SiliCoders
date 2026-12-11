import type { Metadata, Viewport } from "next";
import { Baloo_2 } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/Providers";
import "./globals.css";

// Cheap phones on weak networks: body text uses the phone's built-in fonts (Android ships Noto for every
// Indian script), so only one small heading font is downloaded.
const baloo = Baloo_2({ subsets: ["latin", "devanagari"], weight: ["700"], variable: "--font-baloo", display: "swap" });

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
  return (
    <html lang="en" className={baloo.variable}>
      <body className="min-h-dvh antialiased">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
