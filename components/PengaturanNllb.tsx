"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getStatusNllb,
  langgananNllb,
  muatNllb,
  segarkanStatus,
  simpanAktif,
  sudahDiaktifkan,
  type TahapNllb,
} from "@/lib/nllb";

const TEKS_TAHAP: Record<TahapNllb, string> = {
  belum: "Belum diunduh",
  tersimpan: "Tersimpan di perangkat, siap dimuat saat dipakai",
  mengunduh: "Mengunduh model",
  memuat: "Memuat model ke memori",
  siap: "Siap dipakai, bisa offline",
  gagal: "Gagal",
};

// Warna titik indikator: abu (belum), biru (proses), hijau (siap), merah (gagal)
const WARNA_TAHAP: Record<TahapNllb, string> = {
  belum: "var(--biru-abu)",
  tersimpan: "var(--cyan)",
  mengunduh: "var(--electric)",
  memuat: "var(--electric)",
  siap: "#16a34a",
  gagal: "var(--peringatan)",
};

export default function PengaturanNllb() {
  const status = useSyncExternalStore(langgananNllb, getStatusNllb, getStatusNllb);
  const [aktif, setAktif] = useState(false);

  useEffect(() => {
    setAktif(sudahDiaktifkan());
    segarkanStatus();
  }, []);

  const sibuk = status.tahap === "mengunduh" || status.tahap === "memuat";

  // Centang = setuju unduh. Tidak centang = NLLB dimatikan, berkas yang sudah terunduh tetap disimpan.
  function onCentang(nilai: boolean) {
    setAktif(nilai);
    simpanAktif(nilai);
    if (nilai) muatNllb().catch(() => {});
  }

  return (
    <section className="kaca" style={{ padding: "1.1rem 1.1rem 1rem", marginTop: "1rem" }}>
      <label style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", minHeight: 44, cursor: sibuk ? "progress" : "pointer" }}>
        <input
          type="checkbox"
          checked={aktif}
          disabled={sibuk}
          onChange={(e) => onCentang(e.target.checked)}
          style={{ marginTop: "0.2rem" }}
        />
        <span>
          <strong>Terjemahan mesin NLLB-200</strong>
          <span className="catatan" style={{ display: "block", marginTop: "0.2rem" }}>
            Centang untuk mengunduh model sekali. Ukuran pasti muncul saat unduhan dimulai.
          </span>
        </span>
      </label>

      <div role="status" aria-live="polite" style={{ marginTop: "0.7rem", display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 999, background: WARNA_TAHAP[status.tahap], flex: "0 0 auto" }} />
        <span style={{ fontSize: "var(--teks-kecil)" }}>
          {TEKS_TAHAP[status.tahap]}
          {status.tahap === "mengunduh" && <> · {status.persen}%{status.berkas && <> · {status.berkas}</>}</>}
          {status.tahap === "gagal" && <> · {status.galat}</>}
        </span>
      </div>

      {status.tahap === "mengunduh" && (
        <div aria-hidden="true" style={{ height: 6, borderRadius: 999, background: "rgba(11,31,68,0.12)", marginTop: "0.5rem", overflow: "hidden" }}>
          <div style={{ width: `${status.persen}%`, height: "100%", background: "var(--gradien-utama)", transition: "width 200ms ease" }} />
        </div>
      )}

      {status.tahap === "gagal" && (
        <p className="catatan" style={{ margin: "0.5rem 0 0" }}>Centang lagi untuk mencoba mengunduh ulang.</p>
      )}
    </section>
  );
}
