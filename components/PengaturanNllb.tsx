"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getStatusNllb,
  hapusModelDanStatus,
  langgananNllb,
  lanjutkanBila,
  muatNllb,
  segarkanStatus,
  simpanAktif,
  sudahDiaktifkan,
  type TahapNllb,
} from "@/lib/nllb";
import { ambilDaftarBerkas } from "@/lib/unduhNllb";

const TEKS_TAHAP: Record<TahapNllb, string> = {
  belum: "Belum diunduh",
  tersimpan: "Tersimpan di perangkat, siap dimuat saat dipakai",
  mengunduh: "Mengunduh model",
  memuat: "Memuat model ke memori",
  siap: "Siap dipakai, bisa offline",
  gagal: "Terhenti",
};

// Warna titik: abu (belum), biru (proses), hijau (siap), merah (terhenti)
const WARNA_TAHAP: Record<TahapNllb, string> = {
  belum: "var(--biru-abu)",
  tersimpan: "var(--cyan)",
  mengunduh: "var(--electric)",
  memuat: "var(--electric)",
  siap: "#16a34a",
  gagal: "var(--peringatan)",
};

function mb(byte: number) {
  return `${(byte / 1024 / 1024).toFixed(0)} MB`;
}

export default function PengaturanNllb() {
  const status = useSyncExternalStore(langgananNllb, getStatusNllb, getStatusNllb);
  const [aktif, setAktif] = useState(false);
  const [ukuran, setUkuran] = useState<number | null>(null);
  const [menghapus, setMenghapus] = useState(false);

  useEffect(() => {
    setAktif(sudahDiaktifkan());
    segarkanStatus();
    lanjutkanBila();
    ambilDaftarBerkas()
      .then((b) => setUkuran(b.reduce((a, x) => a + x.size, 0)))
      .catch(() => setUkuran(null));

    // Saat layar dinyalakan atau tab kembali terlihat, lanjutkan unduhan yang terputus
    const saatTerlihat = () => {
      if (document.visibilityState === "visible") lanjutkanBila();
    };
    document.addEventListener("visibilitychange", saatTerlihat);
    return () => document.removeEventListener("visibilitychange", saatTerlihat);
  }, []);

  const sibuk = status.tahap === "mengunduh" || status.tahap === "memuat";

  // Layar tetap menyala selama unduhan agar HP tidak mematikan proses
  useEffect(() => {
    if (!sibuk) return;
    let kunci: WakeLockSentinel | null = null;
    let batal = false;
    const minta = async () => {
      try {
        kunci = (await navigator.wakeLock?.request("screen")) ?? null;
        if (batal && kunci) kunci.release();
      } catch {
        // tidak didukung atau ditolak: unduhan tetap jalan, hanya layar bisa mati
      }
    };
    minta();
    const ulang = () => {
      if (document.visibilityState === "visible" && !kunci) minta();
    };
    document.addEventListener("visibilitychange", ulang);
    return () => {
      batal = true;
      document.removeEventListener("visibilitychange", ulang);
      kunci?.release().catch(() => {});
    };
  }, [sibuk]);

  // Centang = setuju unduh. Tidak centang = NLLB dimatikan, berkas yang sudah ada tetap disimpan.
  function onCentang(nilai: boolean) {
    setAktif(nilai);
    simpanAktif(nilai);
    if (nilai) muatNllb().catch(() => {});
  }

  async function onHapus() {
    if (!window.confirm("Hapus model NLLB dari perangkat? Unduhan ulang diperlukan untuk memakainya lagi.")) return;
    setMenghapus(true);
    await hapusModelDanStatus();
    setAktif(false);
    simpanAktif(false);
    setMenghapus(false);
  }

  const persenTampil = status.tahap === "mengunduh" ? status.persen : status.tahap === "siap" ? 100 : 0;

  return (
    <section className="kaca" style={{ padding: "1.1rem 1.1rem 1rem", marginTop: "1rem" }}>
      <label style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", minHeight: 44, cursor: sibuk ? "progress" : "pointer" }}>
        <input
          type="checkbox"
          checked={aktif}
          disabled={sibuk || menghapus}
          onChange={(e) => onCentang(e.target.checked)}
          style={{ marginTop: "0.2rem" }}
        />
        <span>
          <strong>Terjemahan mesin NLLB-200</strong>
          <span className="catatan" style={{ display: "block", marginTop: "0.2rem" }}>
            Centang untuk mengunduh model sekali.
            {ukuran !== null ? ` Ukuran unduhan ${mb(ukuran)}.` : " Ukuran akan muncul setelah daftar berkas dibaca."}
          </span>
        </span>
      </label>

      <div role="status" aria-live="polite" style={{ marginTop: "0.7rem", display: "flex", gap: "0.5rem", alignItems: "center" }}>
        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 999, background: WARNA_TAHAP[status.tahap], flex: "0 0 auto" }} />
        <span style={{ fontSize: "var(--teks-kecil)" }}>
          {TEKS_TAHAP[status.tahap]}
          {status.tahap === "mengunduh" && (
            <>
              {" "}· {status.persen}%
              {status.berkas && <> · {status.berkas}</>}
              {ukuran !== null && <> · dari {mb(ukuran)}</>}
            </>
          )}
          {status.tahap === "gagal" && <> · {status.galat}. Centang lagi, unduhan lanjut dari titik terakhir.</>}
        </span>
      </div>

      {(status.tahap === "mengunduh" || status.tahap === "siap") && (
        <div aria-hidden="true" style={{ height: 6, borderRadius: 999, background: "rgba(11,31,68,0.12)", marginTop: "0.5rem", overflow: "hidden" }}>
          <div style={{ width: `${persenTampil}%`, height: "100%", background: "var(--gradien-utama)", transition: "width 200ms ease" }} />
        </div>
      )}

      {status.tahap === "mengunduh" && (
        <p className="catatan" style={{ margin: "0.6rem 0 0" }}>
          Biarkan layar menyala dan HP tersambung charger. Bila layar mati, unduhan berhenti dan lanjut otomatis saat aplikasi dibuka lagi.
        </p>
      )}

      {(status.tahap === "tersimpan" || status.tahap === "siap") && (
        <button
          className="tombol"
          disabled={menghapus || sibuk}
          onClick={onHapus}
          style={{ marginTop: "0.8rem", minHeight: 40, padding: "0.4rem 1rem", fontSize: "var(--teks-kecil)" }}
        >
          {menghapus ? "Menghapus…" : "Hapus model dari perangkat"}
        </button>
      )}
    </section>
  );
}
