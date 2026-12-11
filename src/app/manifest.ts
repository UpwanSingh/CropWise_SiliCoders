import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CropWise — farm advice for today",
    short_name: "CropWise",
    description: "Free farm advisor: today's farm actions from weather, crop doctor, mandi prices, calculators and schemes in 9 Indian languages.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f7f1",
    theme_color: "#1c5a39",
    lang: "en-IN",
    categories: ["productivity", "utilities", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Crop doctor", url: "/doctor", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mandi prices", url: "/mandi", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Ask", url: "/ask", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
