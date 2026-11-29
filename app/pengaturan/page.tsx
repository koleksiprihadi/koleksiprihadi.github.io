"use client";

import Kepala from "@/components/Kepala";
import PengaturanNllb from "@/components/PengaturanNllb";
import VersiAplikasi from "@/components/VersiAplikasi";

export default function Pengaturan() {
  return (
    <main className="wadah">
      <Kepala aktif="pengaturan" />

      <section className="kaca" style={{ padding: "1.25rem" }}>
        <p className="judul" style={{ fontSize: "var(--teks-xl)" }}>Pengaturan</p>
        <p className="lembut" style={{ margin: "0.4rem 0 0", fontSize: "var(--teks-kecil)" }}>
          Model terjemahan dan pembaruan aplikasi.
        </p>
      </section>

      <PengaturanNllb />
      <VersiAplikasi />

      <footer className="catatan" style={{ marginTop: "2rem" }}>
        Terjemahan mesin: NLLB-200 oleh Meta (CC BY-NC 4.0, nonkomersial). Model diunduh dari Hugging Face sekali.
      </footer>
    </main>
  );
}
