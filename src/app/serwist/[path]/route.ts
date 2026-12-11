import fs from "node:fs";
import path from "node:path";
import { createSerwistRoute } from "@serwist/turbopack";

// new revision per deployment so the offline shell refreshes after every deploy
const revision = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "dev-1";

const PAGES = [
  "/", "/welcome", "/doctor", "/mandi", "/ask", "/more", "/crops", "/weather", "/recommend", "/schemes",
  "/help", "/settings", "/tools", "/tools/fertilizer", "/tools/profit", "/~offline", "/claim", "/diary", "/animals",
];

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
  additionalPrecacheEntries: PAGES.map((url) => ({ url, revision })),
  // Weak networks: do not pre-download every language pack or the browser AI client.
  // Each phone fetches only its own language (then it is cached for offline use).
  manifestTransforms: [
    (entries) => {
      const skip = (url: string) => {
        if (!url.endsWith(".js") || !url.includes("static/chunks/")) return false;
        try {
          const rel = url.split("?")[0].replace(/^\/?_next\//, ".next/");
          const file = path.join(process.cwd(), rel);
          const src = fs.readFileSync(file, "utf8");
          return /Yes\\?":\\?"/.test(src) || src.includes("text.pollinations.ai");
        } catch {
          return false;
        }
      };
      const manifest = entries.filter((e) => !skip(e.url));
      return { manifest, warnings: [] };
    },
  ],
});
