"use client";

import { useState } from "react";
import { recognizeJapanese, type OcrResult } from "@/lib/ocr";

export default function Home() {
  const [vertical, setVertical] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<OcrResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setResult(null);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      setResult(await recognizeJapanese(file, { vertical }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "OCR gagal. Coba foto lain.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ padding: 24, fontFamily: "system-ui, sans-serif", maxWidth: 640 }}>
      <h1>Teks JP → ID</h1>
      <p>Foto teks Jepang. OCR berjalan di perangkatmu.</p>

      <label style={{ display: "block", marginBottom: 12 }}>
        <input
          type="checkbox"
          checked={vertical}
          onChange={(e) => setVertical(e.target.checked)}
        />{" "}
        Teks vertikal (tategaki)
      </label>

      <input
        type="file"
        accept="image/*"
        capture="environment"
        disabled={busy}
        onChange={(e) => onPick(e.target.files?.[0])}
      />

      {busy && <p>Membaca teks… (pertama kali bisa lebih lama karena memuat model)</p>}
      {error && <p role="alert">{error}</p>}

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Foto yang dipilih" style={{ maxWidth: "100%", marginTop: 16 }} />
      )}

      {result && (
        <section style={{ marginTop: 16 }}>
          <p>
            Keyakinan: <strong>{result.confidence}%</strong>
            {result.angle !== 0 && <> · diluruskan {result.angle}°</>}
          </p>
          {result.confidence < 70 && (
            <p>Keyakinan rendah. Coba foto yang lebih tegak dan tajam.</p>
          )}
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 20 }}>
            {result.text || "(tidak ada teks terbaca)"}
          </pre>
        </section>
      )}
    </main>
  );
}
