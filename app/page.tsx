"use client";

import { useState } from "react";
import { recognizeJapanese, type OcrResult } from "@/lib/ocr";
import { toRomaji } from "@/lib/romaji";
import { translateToIndonesian } from "@/lib/terjemahan";
import { cleanJapaneseSpacing, splitLines } from "@/lib/teks";
import { cariArti, type Entri } from "@/lib/kamus";
import { pecahKata, perluArti } from "@/lib/analisis";
import { cariBarisUtuh, cariFrasa, type EntriMemori } from "@/lib/memori";

type KataArti = {
  permukaan: string;
  romaji: string;
  arti: Entri | null;
};

type Baris = {
  jepang: string;
  romaji: string;
  indonesia: string | null;
  sumber?: "memori" | "api";
  galatTerjemahan?: string;
  kata?: KataArti[];
  frasa?: EntriMemori[];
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

      setStatus("Mencari arti per kata…");
      for (const b of dasar) {
        const kata = await pecahKata(b.jepang);
        const hasilKata: KataArti[] = [];
        for (const k of kata.filter(perluArti)) {
          hasilKata.push({
            permukaan: k.permukaan,
            romaji: await toRomaji(k.permukaan),
            arti: await cariArti(k.dasar),
          });
        }
        b.kata = hasilKata;
      }
      setBaris([...dasar]);

      setStatus("Menerjemahkan ke Indonesia…");
      const hasilTerjemah: Baris[] = [];
      for (const b of dasar) {
        const frasa = await cariFrasa(b.jepang).catch(() => []);
        const utuh = await cariBarisUtuh(b.jepang).catch(() => null);
        if (utuh) {
          hasilTerjemah.push({ ...b, indonesia: utuh.terjemahan, sumber: "memori", frasa });
          continue;
        }
        try {
          const id = await translateToIndonesian(b.jepang);
          hasilTerjemah.push({ ...b, indonesia: id, sumber: "api", frasa });
        } catch (e) {
          hasilTerjemah.push({
            ...b,
            indonesia: null,
            frasa,
            galatTerjemahan: e instanceof Error ? e.message : "Terjemahan gagal",
          });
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
            {b.sumber && (
              <span style={{ fontSize: 12, color: "#9ca3af" }}>
                {" "}· {b.sumber === "memori" ? "dari memori terkurasi" : "dari MyMemory"}
              </span>
            )}
          </div>
          {b.frasa && b.frasa.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: "6px 0 0", fontSize: 14, color: "#374151" }}>
              {b.frasa.map((f, j) => (
                <li key={j}>
                  <strong>{f.ja}</strong> = {f.id}
                </li>
              ))}
            </ul>
          )}
          {b.kata && b.kata.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", fontSize: 14 }}>
              {b.kata.map((k, j) => (
                <li key={j} style={{ padding: "2px 0" }}>
                  <strong>{k.permukaan}</strong>{" "}
                  <span style={{ color: "#6b7280" }}>{k.romaji}</span>
                  {" — "}
                  {k.arti ? (
                    <>
                      {k.arti.arti}
                      {k.arti.bacaan && <span style={{ color: "#9ca3af" }}> ({k.arti.bacaan})</span>}
                    </>
                  ) : (
                    <span style={{ color: "#9ca3af" }}>arti tidak ditemukan</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <footer style={{ marginTop: 32, fontSize: 12, color: "#6b7280" }}>
        Arti kata: JMdict © Electronic Dictionary Research and Development Group, CC BY-SA 4.0 (via kotobako-data).
        Memori terjemahan: data/terjemahan-ja-id.json di repo ini (lisensi CC BY 4.0). Terjemahan dari MyMemory butuh internet.
      </footer>
    </main>
  );
}
