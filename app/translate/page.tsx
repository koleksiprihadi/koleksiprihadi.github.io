"use client";

import { useState } from "react";
import { recognizeJapanese, type OcrResult } from "@/lib/ocr";
import { toRomaji } from "@/lib/romaji";
import { cleanJapaneseSpacing, splitLines } from "@/lib/teks";
import { cariArti } from "@/lib/kamus";
import { pecahKata, perluArti } from "@/lib/analisis";
import { cariBarisUtuh, cariFrasa, type EntriMemori } from "@/lib/memori";
import { translateToIndonesian } from "@/lib/terjemahan";
import KataDialog, { type KataTampil } from "@/components/KataDialog";

type Baris = {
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
  const [baris, setBaris] = useState<Baris[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ judul: string; kata: KataTampil[] } | null>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setOcr(null);
    setBaris([]);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      setStatus("Membaca teks…");
      const hasil = await recognizeJapanese(file, { vertical });
      setOcr(hasil);
      const garis = splitLines(cleanJapaneseSpacing(hasil.text));

      setStatus("Membuat romaji dan arti…");
      const dasar: Baris[] = [];
      for (const g of garis) {
        const kataMentah = await pecahKata(g);
        const kata: KataTampil[] = [];
        for (const k of kataMentah.filter(perluArti)) {
          const arti = await cariArti(k.dasar);
          kata.push({
            permukaan: k.permukaan,
            romaji: await toRomaji(k.permukaan),
            bacaan: arti?.bacaan,
            arti: arti?.arti,
            pos: k.pos,
          });
        }
        dasar.push({
          jepang: g,
          romaji: await toRomaji(g),
          indonesia: null,
          kata,
          frasa: await cariFrasa(g).catch(() => []),
        });
      }
      setBaris([...dasar]);

      setStatus("Menerjemahkan…");
      const hasilTerjemah: Baris[] = [];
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
      setBaris(hasilTerjemah);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Proses gagal. Coba foto lain.");
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  return (
    <main className="wadah" style={{ paddingTop: "2rem", paddingBottom: "3rem" }}>
      <nav className="catatan" style={{ marginBottom: "1.5rem" }}>
        <a href="/">Beranda</a>
      </nav>

      <h1 className="judul" style={{ fontSize: "var(--teks-2xl)" }}>Pindai teks</h1>
      <p className="lembut" style={{ marginTop: "0.5rem" }}>
        Pilih foto yang tulisannya jelas, tegak, dan tidak terpotong.
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center", marginTop: "1.5rem" }}>
        <label className="tombol tombol-utama" style={{ cursor: busy ? "progress" : "pointer" }}>
          Ambil foto atau pilih gambar
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={busy}
            onChange={(e) => onPick(e.target.files?.[0])}
            style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }}
          />
        </label>
        <label style={{ display: "inline-flex", gap: "0.5rem", alignItems: "center", minHeight: 48 }}>
          <input type="checkbox" checked={vertical} onChange={(e) => setVertical(e.target.checked)} />
          Teks vertikal
        </label>
      </div>

      {busy && status && (
        <p role="status" className="lembut" style={{ marginTop: "1rem" }}>
          {status} Pemrosesan pertama bisa lebih lama karena memuat model.
        </p>
      )}
      {error && <p role="alert" style={{ color: "var(--hanko)", marginTop: "1rem" }}>{error}</p>}

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Foto yang dipilih" style={{ width: "100%", maxHeight: 360, objectFit: "contain", marginTop: "1.5rem", background: "#fff", border: "1px solid var(--garis)" }} />
      )}

      {ocr && (
        <p className="catatan" style={{ marginTop: "1rem" }}>
          Keyakinan OCR {ocr.confidence}%
          {ocr.angle !== 0 && <> · diluruskan {ocr.angle}°</>}
          {ocr.confidence < 70 && <> · keyakinan rendah, coba foto yang lebih tegak</>}
        </p>
      )}

      <div style={{ marginTop: "1.5rem" }}>
        {baris.map((b, i) => (
          <section key={i} className="baris">
            <p className="jepang" style={{ fontSize: "var(--teks-xl)", margin: 0 }}>{b.jepang}</p>
            <p className="kata-romaji" style={{ fontSize: "var(--teks-besar)", margin: "0.35rem 0 0" }}>{b.romaji}</p>
            <p style={{ margin: "0.6rem 0 0", fontSize: "var(--teks-besar)" }}>
              {b.indonesia ?? (b.galat ? <span className="lembut">{b.galat}</span> : <span className="lembut">…</span>)}
            </p>
            {b.sumber && (
              <p className="catatan" style={{ margin: "0.25rem 0 0" }}>
                {b.sumber === "memori" ? "Dari memori terkurasi" : "Dari MyMemory"}
              </p>
            )}
            {b.frasa.length > 0 && (
              <p className="catatan" style={{ margin: "0.5rem 0 0" }}>
                Dikenali: {b.frasa.map((f) => `${f.ja} = ${f.id}`).join(" · ")}
              </p>
            )}
            {b.kata.length > 0 && (
              <button
                className="tombol"
                style={{ marginTop: "0.75rem", minHeight: 40, padding: "0.4rem 0.9rem" }}
                onClick={() => setDialog({ judul: b.jepang, kata: b.kata })}
              >
                Per kata
              </button>
            )}
          </section>
        ))}
      </div>

      <KataDialog
        judul={dialog?.judul ?? ""}
        kata={dialog?.kata ?? null}
        onClose={() => setDialog(null)}
      />

      <footer className="catatan" style={{ marginTop: "3rem" }}>
        Arti kata: JMdict (CC BY-SA 4.0). Memori terjemahan: data/terjemahan-ja-id.json. Terjemahan MyMemory butuh internet.
      </footer>
    </main>
  );
}
