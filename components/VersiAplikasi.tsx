"use client";

import { useEffect, useState } from "react";

// ID build yang dibawa halaman ini (diisi saat build dari commit git)
const BUILD_INI = process.env.NEXT_PUBLIC_BUILD ?? "tidak-diketahui";

export default function VersiAplikasi() {
  const [terbaru, setTerbaru] = useState<string | null>(null);

  useEffect(() => {
    // Ambil penanda versi langsung dari jaringan, melewati cache
    fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { build?: string } | null) => setTerbaru(j?.build ?? null))
      .catch(() => setTerbaru(null)); // offline: tidak bisa dibandingkan
  }, []);

  const adaBaru = terbaru !== null && terbaru !== BUILD_INI;

  return (
    <div className="catatan" role="status" style={{ marginTop: "1rem", fontSize: "var(--teks-kecil)" }}>
      Versi {BUILD_INI}
      {terbaru === null && <> · tidak bisa memeriksa pembaruan (offline)</>}
      {terbaru !== null && !adaBaru && <> · terbaru</>}
      {adaBaru && (
        <>
          {" "}· versi baru {terbaru} tersedia.{" "}
          <button
            className="tombol"
            style={{ minHeight: 36, padding: "0.25rem 0.8rem", fontSize: "var(--teks-kecil)" }}
            onClick={() => window.location.reload()}
          >
            Muat ulang
          </button>
        </>
      )}
    </div>
  );
}
