"use client";

import { useEffect, useMemo, useState } from "react";
import { recognizeJapanese, type OcrResult } from "@/lib/ocr";
import { toRomaji } from "@/lib/romaji";
import { cleanJapaneseSpacing, splitLines } from "@/lib/teks";
import { cariArti } from "@/lib/kamus";
import { pecahKata, perluArti } from "@/lib/analisis";
import { cariBarisUtuh, cariFrasa, type EntriMemori } from "@/lib/memori";
import { sudahDiaktifkan, terjemahkanNllb } from "@/lib/nllb";
import { cariIndikasi, kategoriTerberat, muatIndikasi, type Indikasi, type Temuan } from "@/lib/halal";
import KataDialog, { type KataTampil } from "@/components/KataDialog";
import Sorot from "@/components/Sorot";
import Kepala from "@/components/Kepala";

type Baris = {
  jepang: string;
  romaji: string;
  indonesia: string | null;
  sumber?: "memori" | "nllb";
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
  const [indikasi, setIndikasi] = useState<Indikasi[]>([]);

  useEffect(() => {
    muatIndikasi().then(setIndikasi).catch(() => setIndikasi([]));
  }, []);

  // Indikasi dihitung per baris, untuk teks Jepang dan terjemahan Indonesia
  const temuanPerBaris = useMemo(
    () =>
      baris.map((b) => ({
        ja: cariIndikasi(b.jepang, indikasi, "ja"),
        id: b.indonesia ? cariIndikasi(b.indonesia, indikasi, "id") : ([] as Temuan[]),
      })),
    [baris, indikasi],
  );

  const jumlahBerIndikasi = temuanPerBaris.filter(
    (t) => kategoriTerberat([...t.ja, ...t.id]) === "babi" || kategoriTerberat([...t.ja, ...t.id]) === "alkohol",
  ).length;
  const jumlahPerluDicek = temuanPerBaris.filter(
    (t) => kategoriTerberat([...t.ja, ...t.id]) === "perlu-dicek",
  ).length;

  async function onPick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setOcr(null);
    setBaris([]);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      setStatus("Membaca teks");
      const hasil = await recognizeJapanese(file, { vertical });
      setOcr(hasil);
      const daftar = splitLines(cleanJapaneseSpacing(hasil.text));

      setStatus("Membuat romaji dan arti");
      const dasar: Baris[] = [];
      for (const g of daftar) {
        const kataMentah = await pecahKata(g);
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
          jepang: g,
          romaji: await toRomaji(g),
          indonesia: null,
          kata,
          frasa: await cariFrasa(g).catch(() => []),
        });
      }
      setBaris([...dasar]);

      setStatus("Menerjemahkan");
      const hasilTerjemah: Baris[] = [];
      for (const b of dasar) {
        const utuh = await cariBarisUtuh(b.jepang).catch(() => null);
        if (utuh) {
          hasilTerjemah.push({ ...b, indonesia: utuh.terjemahan, sumber: "memori" });
          continue;
        }
        if (!sudahDiaktifkan()) {
          hasilTerjemah.push({ ...b, galat: "Aktifkan NLLB-200 di tab Pengaturan untuk terjemahan mesin" });
          continue;
        }
        try {
          hasilTerjemah.push({ ...b, indonesia: await terjemahkanNllb(b.jepang), sumber: "nllb" });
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
    <main className="wadah">
      <Kepala aktif="pindai" />

      {!sudahDiaktifkan() && (
        <p className="kaca catatan" style={{ marginTop: "1rem", padding: "0.8rem 1rem" }}>
          Terjemahan mesin belum aktif. Unduh model di <a href="/pengaturan/">Pengaturan</a>.
        </p>
      )}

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
        <p role="alert" className="kaca" style={{ marginTop: "1rem", padding: "0.9rem 1rem", color: "var(--peringatan)" }}>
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

      {jumlahBerIndikasi > 0 && (
        <section className="banner-halal" role="status" style={{ marginTop: "1rem" }}>
          <strong>Ada indikasi non-halal</strong>
          <span className="catatan">
            {jumlahBerIndikasi} baris mengandung kata babi atau alkohol (bertanda merah). Ini indikasi dari kata saja, bukan sertifikasi. Periksa label halal resmi.
          </span>
        </section>
      )}
      {jumlahPerluDicek > 0 && (
        <p className="catatan" style={{ marginTop: "0.5rem" }}>
          {jumlahPerluDicek} baris perlu dicek kehalalannya (bertanda kuning).
        </p>
      )}

      <div style={{ display: "grid", gap: "0.9rem", marginTop: "1rem" }}>
        {baris.map((b, i) => (
          <article key={i} className="kaca" style={{ padding: "1.1rem 1.1rem 1rem" }}>
            <p className="jepang" style={{ fontSize: "var(--teks-xl)", margin: 0 }}>
              <Sorot teks={b.jepang} temuan={temuanPerBaris[i]?.ja ?? []} />
            </p>
            <p className="kata-romaji" style={{ fontSize: "var(--teks-besar)", margin: "0.4rem 0 0" }}>{b.romaji}</p>
            <p style={{ margin: "0.7rem 0 0", fontSize: "var(--teks-besar)" }}>
              {b.indonesia ? (
                <Sorot teks={b.indonesia} temuan={temuanPerBaris[i]?.id ?? []} />
              ) : b.galat ? (
                <span className="lembut">{b.galat}</span>
              ) : (
                <span className="lembut">…</span>
              )}
            </p>
            {(b.sumber || b.frasa.length > 0) && (
              <p className="catatan" style={{ margin: "0.5rem 0 0" }}>
                {b.sumber === "memori" ? "Dari memori terkurasi" : b.sumber === "nllb" ? "Dari NLLB-200 di perangkat" : null}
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
        Arti kata: JMdict (CC BY-SA 4.0). Terjemahan mesin: NLLB-200 oleh Meta (CC BY-NC 4.0, nonkomersial). Memori dan daftar indikasi: folder data/ di repo ini.
      </footer>

      <div className="bilah-bawah">
        <div className="bilah-isi">
          <span className="catatan">{baris.length > 0 ? `${baris.length} baris` : "Belum ada foto"}</span>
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
