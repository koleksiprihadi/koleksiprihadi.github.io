import { execSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import withSerwistInit from "@serwist/next";

// ID build = commit git pendek (fallback: stempel waktu). Dipakai untuk penomoran versi di aplikasi
// dan ditulis ke public/version.json agar aplikasi bisa tahu apakah worker/halaman sudah yang terbaru.
function idBuild() {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return Date.now().toString(36);
  }
}
const BUILD = idBuild();
mkdirSync("public", { recursive: true });
writeFileSync("public/version.json", JSON.stringify({ build: BUILD, dibuat: new Date().toISOString() }) + "\n");

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BUILD: BUILD },
};

export default withSerwist(nextConfig);
