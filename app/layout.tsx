import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Terjema by TeknoMaven",
  description: "Foto tulisan Jepang dan baca romaji, arti per kata, dan terjemahan Indonesia. Berjalan offline di HP.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#eceff0",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
