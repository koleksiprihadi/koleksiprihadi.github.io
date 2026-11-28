"use client";

import { useState } from "react";
import { recognizeJapanese, type OcrResult } from "@/lib/ocr";
import { toRomaji } from "@/lib/romaji";
import { cleanJapaneseSpacing, gabungKalimat, splitLines } from "@/lib/teks";
import { cariArti } from "@/lib/kamus";
import { pecahKata, perluArti } from "@/lib/analisis";
import { cariBarisUtuh, cariFrasa, type EntriMemori } from "@/lib/memori";
import { translateToIndonesian } from "@/lib/terjemahan";
import KataDialog, { type KataTampil } from "@/components/KataDialog";

type Kalimat = {
  jepang: string;
  romaji: string;
  indonesia: string | null;
  sumber?: "memori" | "api";
  galat?: string;
  kata: KataTampil[];
  frasa: EntriMemori[];
};

export default function Pemindai() {
  const [vertical, setVertical] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [ocr, setOcr] = useState<OcrResult | null>(null);
  const [kalimat, setKalimat] = useState<Kalimat[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ judul: string; kata: KataTampil[] } | null>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setOcr(null);
    setKalimat([]);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      setStatus("Membaca teks");
      const hasil = await recognizeJapanese(file, { vertical });
      setOcr(hasil);
      const baris = splitLines(cleanJapaneseSpacing(hasil.text));
      const daftar = gabungKalimat(baris);

      setStatus("Membuat romaji dan arti");
      const dasar: Kalimat[] = [];
      for (const k of daftar) {
        const kataMentah = await pecahKata(k);
        const kata: KataTampil[] = [];
        for (const t of kataMentah.filter(perluArti)) {
          const arti = await cariArti(t.dasar);
          kata.push({
            permukaan: t.permukaan,
            romaji: await toRomaji(t.permukaan),
            bacaan: arti?.bacaan,
            arti: arti?.arti,
            pos: t.pos,
          });
        }
        dasar.push({
          jepang: k,
          romaji: await toRomaji(k),
          indonesia: null,
          kata,
          frasa: await cariFrasa(k).catch(() => []),
        });
      }
      setKalimat([...dasar]);

      setStatus("Menerjemahkan");
      const hasilTerjemah: Kalimat[] = [];
      for (const b of dasar) {
        const utuh = await cariBarisUtuh(b.jepang).catch(() => null);
        if (utuh) {
          hasilTerjemah.push({ ...b, indonesia: utuh.terjemahan, sumber: "memori" });
          continue;
        }
        try {
          hasilTerjemah.push({ ...b, indonesia: await translateToIndonesian(b.jepang), sumber: "api" });
        } catch (e) {
          hasilTerjemah.push({ ...b, galat: e instanceof Error ? e.message : "Terjemahan gagal" });
        }
      }
      setKalimat(hasilTerjemah);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Proses gagal. Coba foto lain.");
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  return (
    <main className="wadah">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.5rem 0 1rem" }}>
        <a href="/" className="catatan" style={{ textDecoration: "none" }}>← Beranda</a>
        <span className="judul" style={{ fontSize: "var(--teks-large, 1.2rem)" }}>Pindai</span>
      </header>

      <section className="kaca" style={{ padding: "1.25rem" }}>
        <p className="judul" style={{ fontSize: "var(--teks-xl)" }}>Foto teks Jepang</p>
        <p className="lembut" style={{ margin: "0.4rem 0 0", fontSize: "var(--teks-kecil)" }}>
          Pilih foto yang tegak dan tajam. Tulisan dibaca di perangkat.
        </p>
        <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginTop: "1rem", minHeight: 44 }}>
          <input type="checkbox" checked={vertical} onChange={(e) => setVertical(e.target.checked)} />
          Teks vertikal
        </label>
      </section>

      {busy && status && (
        <p role="status" className="kaca catatan" style={{ marginTop: "1rem", padding: "0.9rem 1rem" }}>
          {status}… Pemrosesan pertama bisa lebih lama karena memuat model.
        </p>
      )}
      {error && (
        <p role="alert" className="kaca" style={{ marginTop: "1rem", padding: "0.9rem 1rem", color: "var(--hanko)" }}>
          {error}
        </p>
      )}

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Foto yang dipilih" style={{ width: "100%", maxHeight: 300, objectFit: "contain", marginTop: "1rem", borderRadius: 20, background: "rgba(255,255,255,0.5)" }} />
      )}

      {ocr && (
        <p className="catatan" style={{ marginTop: "0.75rem" }}>
          Keyakinan OCR {ocr.confidence}%
          {ocr.angle !== 0 && <> · diluruskan {ocr.angle}°</>}
          {ocr.confidence < 70 && <> · keyakinan rendah</>}
        </p>
      )}

      <div style={{ display: "grid", gap: "0.9rem", marginTop: "1rem" }}>
        {kalimat.map((b, i) => (
          <article key={i} className="kaca" style={{ padding: "1.1rem 1.1rem 1rem" }}>
            <p className="jepang" style={{ fontSize: "var(--teks-xl)", margin: 0 }}>{b.jepang}</p>
            <p className="kata-romaji" style={{ fontSize: "var(--teks-besar)", margin: "0.4rem 0 0" }}>{b.romaji}</p>
            <p style={{ margin: "0.7rem 0 0", fontSize: "var(--teks-besar)" }}>
              {b.indonesia ?? (b.galat ? <span className="lembut">{b.galat}</span> : <span className="lembut">…</span>)}
            </p>
            {(b.sumber || b.frasa.length > 0) && (
              <p className="catatan" style={{ margin: "0.5rem 0 0" }}>
                {b.sumber === "memori" ? "Dari memori terkurasi" : b.sumber === "api" ? "Dari MyMemory" : null}
                {b.sumber && b.frasa.length > 0 ? " · " : null}
                {b.frasa.length > 0 ? `Dikenali: ${b.frasa.map((f) => f.ja).join(", ")}` : null}
              </p>
            )}
            {b.kata.length > 0 && (
              <button
                className="tombol"
                style={{ marginTop: "0.8rem", minHeight: 42, padding: "0.45rem 1rem", fontSize: "var(--teks-kecil)" }}
                onClick={() => setDialog({ judul: b.jepang, kata: b.kata })}
              >
                Per kata
              </button>
            )}
          </article>
        ))}
      </div>

      <KataDialog judul={dialog?.judul ?? ""} kata={dialog?.kata ?? null} onClose={() => setDialog(null)} />

      <footer className="catatan" style={{ marginTop: "2rem" }}>
        Arti kata: JMdict (CC BY-SA 4.0). Memori terjemahan: data/terjemahan-ja-id.json.
      </footer>

      <div className="bilah-bawah">
        <div className="bilah-isi">
          <span className="catatan">{kalimat.length > 0 ? `${kalimat.length} kalimat` : "Belum ada foto"}</span>
          <label className="tombol tombol-utama" style={{ cursor: busy ? "progress" : "pointer" }}>
            {busy ? "Memproses…" : "Ambil foto"}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              disabled={busy}
              onChange={(e) => onPick(e.target.files?.[0])}
              style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
            />
          </label>
        </div>
      </div>
    </main>
  );
}
