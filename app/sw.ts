import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, NetworkOnly, Serwist } from "serwist";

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
    {
      // Permintaan lintas-domain (misalnya API terjemahan) langsung ke jaringan
      matcher: ({ url }) => url.origin !== self.location.origin,
      handler: new NetworkOnly(),
    },
    {
      // Penanda versi: selalu dari jaringan agar tahu build terbaru
      matcher: ({ url }) => url.pathname === "/version.json",
      handler: new NetworkOnly(),
    },
    {
      // Model OCR, runtime WebAssembly, dan data: simpan permanen agar offline
      matcher: /\/(tessdata|ocr-core|dict|kamus|memori|ort)\//,
      handler: new CacheFirst({
        cacheName: "ocr-assets",
        plugins: [new ExpirationPlugin({ maxEntries: 40 })],
      }),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();
