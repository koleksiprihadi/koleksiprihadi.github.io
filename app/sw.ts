import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, Serwist } from "serwist";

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
      // Model OCR dan worker/core WebAssembly: simpan permanen agar offline
      matcher: /\/(tessdata|ocr-core|dict|kamus)\//,
      handler: new CacheFirst({
        cacheName: "ocr-assets",
        plugins: [new ExpirationPlugin({ maxEntries: 40 })],
      }),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();
