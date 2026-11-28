"use client";

import { useState } from "react";
import { recognizeJapanese, type OcrResult } from "@/lib/ocr";
import { toRomaji } from "@/lib/romaji";
import { translateToIndonesian } from "@/lib/terjemahan";
import { cleanJapaneseSpacing, splitLines } from "@/lib/teks";

type Baris = {
  jepang: string;
  romaji: string;
  indonesia: string | null;
  galatTerjemahan?: string;
};

export default function Home() {
  const [vertical, setVertical] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [ocr, setOcr] = useState<OcrResult | null>(null);
  const [baris, setBaris] = useState<Baris[]>([]);
  const [error, setError] = useState<string | null>(null);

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

      setStatus("Membuat romaji…");
      const dasar: Baris[] = [];
      for (const g of garis) {
        dasar.push({ jepang: g, romaji: await toRomaji(g), indonesia: null });
      }
      setBaris(dasar);

      setStatus("Menerjemahkan ke Indonesia…");
      const hasilTerjemah = await Promise.all(
        dasar.map(async (b): Promise<Baris> => {
          try {
            return { ...b, indonesia: await translateToIndonesian(b.jepang) };
          } catch (e) {
            return {
              ...b,
              galatTerjemahan: e instanceof Error ? e.message : "Terjemahan gagal",
            };
          }
        }),
      );
      setBaris(hasilTerjemah);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Proses gagal. Coba foto lain.");
    } finally {
      setBusy(false);
      setStatus(null);
    }
  }

  return (
    <main style={{ padding: 24, fontFamily: "system-ui, sans-serif", maxWidth: 640 }}>
      <h1>Teks JP → ID</h1>
      <p>Foto teks Jepang. OCR dan romaji berjalan di perangkatmu. Terjemahan butuh internet.</p>

      <label style={{ display: "block", marginBottom: 12 }}>
        <input type="checkbox" checked={vertical} onChange={(e) => setVertical(e.target.checked)} />{" "}
        Teks vertikal (tategaki)
      </label>

      <input
        type="file"
        accept="image/*"
        capture="environment"
        disabled={busy}
        onChange={(e) => onPick(e.target.files?.[0])}
      />

      {busy && status && <p>{status} (pertama kali bisa lebih lama karena memuat model)</p>}
      {error && <p role="alert">{error}</p>}

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Foto yang dipilih" style={{ maxWidth: "100%", marginTop: 16 }} />
      )}

      {ocr && (
        <p style={{ marginTop: 16 }}>
          Keyakinan OCR: <strong>{ocr.confidence}%</strong>
          {ocr.angle !== 0 && <> · diluruskan {ocr.angle}°</>}
          {ocr.confidence < 70 && <> · keyakinan rendah, coba foto yang lebih tegak</>}
        </p>
      )}

      {baris.map((b, i) => (
        <section
          key={i}
          style={{ borderTop: "1px solid #e5e7eb", padding: "12px 0" }}
        >
          <div style={{ fontSize: 20 }}>{b.jepang}</div>
          <div style={{ color: "#4b5563", fontStyle: "italic" }}>{b.romaji}</div>
          <div>
            {b.indonesia ?? (b.galatTerjemahan ? `(${b.galatTerjemahan})` : "…")}
          </div>
        </section>
      ))}
    </main>
  );
}
