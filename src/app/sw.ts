/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, NetworkFirst, Serwist, StaleWhileRevalidate } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}
declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // weather: fresh when online, last copy when offline
    {
      matcher: ({ url }) => url.hostname.endsWith("open-meteo.com"),
      handler: new NetworkFirst({
        cacheName: "weather",
        networkTimeoutSeconds: 8,
        plugins: [new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 3 * 24 * 3600 })],
      }),
    },
    {
      matcher: ({ url, sameOrigin }) =>
        url.hostname === "api.data.gov.in" || (sameOrigin && url.pathname.startsWith("/api/mandi")),
      handler: new NetworkFirst({
        cacheName: "mandi",
        networkTimeoutSeconds: 10,
        plugins: [new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: 7 * 24 * 3600 })],
      }),
    },
    {
      matcher: ({ url }) => url.hostname === "fonts.gstatic.com",
      handler: new CacheFirst({ cacheName: "fonts", plugins: [new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: 365 * 24 * 3600 })] }),
    },
    {
      matcher: ({ url }) => url.hostname === "openweathermap.org",
      handler: new StaleWhileRevalidate({ cacheName: "icons" }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [{ url: "/~offline", matcher: ({ request }) => request.destination === "document" }],
  },
});

serwist.addEventListeners();
