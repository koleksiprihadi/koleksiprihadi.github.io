"use client";

import { useEffect, useState } from "react";

// ID build yang dibawa halaman ini (diisi saat build dari commit git)
const BUILD_INI = process.env.NEXT_PUBLIC_BUILD ?? "tidak-diketahui";
// Cache model NLLB sengaja tidak dihapus: unduhannya ratusan MB
const CACHE_DILINDUNGI = "transformers-cache";

async function perbaruiPaksa() {
  try {
    if ("serviceWorker" in navigator) {
      const daftar = await navigator.serviceWorker.getRegistrations();
      await Promise.all(daftar.map((r) => r.unregister()));
    }
    if (typeof caches !== "undefined") {
      const nama = await caches.keys();
      await Promise.all(nama.filter((n) => n !== CACHE_DILINDUNGI).map((n) => caches.delete(n)));
    }
  } finally {
    // Muat dengan penanda acak agar tidak mengambil HTML lama dari cache HTTP
    window.location.href = `${window.location.pathname}?v=${Date.now()}`;
  }
}

export default function VersiAplikasi() {
  const [terbaru, setTerbaru] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    // Ambil penanda versi langsung dari jaringan, melewati cache
    fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { build?: string } | null) => setTerbaru(j?.build ?? null))
      .catch(() => setTerbaru(null)); // offline: tidak bisa dibandingkan
  }, []);

  const adaBaru = terbaru !== null && terbaru !== BUILD_INI;

  return (
    <div role="status" className="kaca" style={{ marginTop: "1rem", padding: "0.9rem 1rem" }}>
      <div className="catatan" style={{ fontSize: "var(--teks-kecil)" }}>
        Versi <strong>{BUILD_INI}</strong>
        {terbaru === null && <> · tidak bisa memeriksa pembaruan (offline)</>}
        {terbaru !== null && !adaBaru && <> · terbaru</>}
        {adaBaru && <> · versi baru <strong>{terbaru}</strong> tersedia</>}
      </div>
      <button
        className="tombol"
        disabled={sibuk}
        style={{ marginTop: "0.6rem", minHeight: 40, padding: "0.4rem 1rem", fontSize: "var(--teks-kecil)" }}
        onClick={() => {
          setSibuk(true);
          perbaruiPaksa();
        }}
      >
        {sibuk ? "Memperbarui…" : "Perbarui paksa"}
      </button>
      <p className="catatan" style={{ margin: "0.4rem 0 0", fontSize: "var(--teks-kecil)" }}>
        Menghapus cache aplikasi dan service worker, lalu memuat ulang. Model NLLB yang sudah terunduh tidak dihapus.
      </p>
    </div>
  );
}
