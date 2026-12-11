import { createSerwistRoute } from "@serwist/turbopack";

// new revision per deployment so the offline shell refreshes after every deploy
const revision = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "dev-1";

const PAGES = [
  "/", "/welcome", "/doctor", "/mandi", "/ask", "/more", "/crops", "/weather", "/recommend", "/schemes",
  "/help", "/settings", "/tools", "/tools/fertilizer", "/tools/profit", "/~offline",
];

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
  additionalPrecacheEntries: PAGES.map((url) => ({ url, revision })),
});
