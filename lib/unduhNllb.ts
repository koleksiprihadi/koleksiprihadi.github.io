// Unduhan model NLLB yang bisa dilanjutkan.
// Berkas dipecah per potongan (Range request). Setiap potongan disimpan ke IndexedDB,
// jadi kalau layar mati atau halaman dimuat ulang, unduhan lanjut dari potongan terakhir.
// Setelah lengkap, berkas dirakit dan disimpan di Cache Storage dengan kunci yang sama
// seperti yang dipakai transformers.js, sehingga model tidak diunduh dua kali.
import { del, get, keys, set } from "idb-keyval";

export const MODEL_ID = "Xenova/nllb-200-distilled-600M";
const BASE = `https://huggingface.co/${MODEL_ID}/resolve/main/`;
export const NAMA_CACHE = "transformers-cache";
const UKURAN_POTONG = 8 * 1024 * 1024;
const KUNCI_DAFTAR = "nllb:daftar";
const AWALAN_POTONG = "nllb:potongan:";

// Berkas ONNX yang dipakai pipeline q8 (encoder dan decoder ter-kuantisasi)
export const BERKAS_ONNX = [
  "onnx/encoder_model_quantized.onnx",
  "onnx/decoder_model_merged_quantized.onnx",
];

export type Berkas = { path: string; size: number };
export type KemajuanUnduh = { diunduh: number; total: number; berkas: string };

function kunciPotongan(path: string, i: number) {
  return `${AWALAN_POTONG}${path}:${i}`;
}

// Daftar berkas dari API Hugging Face. Ukuran pasti didapat dari sini sebelum unduhan.
export async function ambilDaftarBerkas(): Promise<Berkas[]> {
  const tersimpan = await get<Berkas[]>(KUNCI_DAFTAR);
  if (tersimpan) return tersimpan;

  const res = await fetch(`https://huggingface.co/api/models/${MODEL_ID}/tree/main?recursive=true`);
  if (!res.ok) throw new Error(`Daftar berkas gagal diambil (${res.status})`);
  const semua = (await res.json()) as { path: string; size?: number; type: string }[];

  const root = semua.filter(
    (f) => f.type === "file" && !f.path.includes("/") && /\.(json|model|txt)$/.test(f.path),
  );
  const onnx = semua.filter((f) => f.type === "file" && BERKAS_ONNX.includes(f.path));
  for (const wajib of BERKAS_ONNX) {
    if (!onnx.some((f) => f.path === wajib)) throw new Error(`Berkas ${wajib} tidak ada di repo model`);
  }

  const daftar: Berkas[] = [...root, ...onnx].map((f) => ({ path: f.path, size: f.size ?? 0 }));
  if (daftar.some((b) => b.size <= 0)) throw new Error("Ukuran berkas model tidak terbaca");
  await set(KUNCI_DAFTAR, daftar);
  return daftar;
}

// Model dianggap lengkap bila berkas ONNX utamanya sudah ada di Cache Storage
export async function sudahDiCache(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  const cache = await caches.open(NAMA_CACHE);
  for (const w of BERKAS_ONNX) {
    if (!(await cache.match(BASE + w))) return false;
  }
  return true;
}

async function ambilPotongan(path: string, dari: number, sampai: number): Promise<Blob> {
  // Coba ulang beberapa kali: sinyal jaringan di HP sering putus sesaat
  let terakhir: unknown;
  for (let coba = 0; coba < 4; coba++) {
    try {
      const res = await fetch(BASE + path, { headers: { Range: `bytes=${dari}-${sampai}` } });
      if (res.status !== 206) throw new Error("Server tidak mendukung unduhan bertahap");
      return await res.blob();
    } catch (e) {
      terakhir = e;
      await new Promise((r) => setTimeout(r, 1000 * (coba + 1)));
    }
  }
  throw terakhir instanceof Error ? terakhir : new Error("Unduhan potongan gagal");
}

// Unduh semua berkas yang belum ada. Aman dipanggil ulang: potongan yang sudah tersimpan dilewati.
export async function unduhNllb(onKemajuan: (k: KemajuanUnduh) => void): Promise<void> {
  const berkas = await ambilDaftarBerkas();
  const total = berkas.reduce((a, b) => a + b.size, 0);
  const cache = await caches.open(NAMA_CACHE);

  // Hitung apa yang sudah ada, supaya bar langsung melanjutkan dari posisi terakhir
  let diunduh = 0;
  for (const b of berkas) {
    if (await cache.match(BASE + b.path)) {
      diunduh += b.size;
      continue;
    }
    const n = Math.ceil(b.size / UKURAN_POTONG);
    for (let i = 0; i < n; i++) {
      const p = await get<Blob>(kunciPotongan(b.path, i));
      if (p) diunduh += p.size;
    }
  }
  onKemajuan({ diunduh, total, berkas: "" });

  // Minta penyimpanan persisten agar browser tidak membersihkan potongan
  await navigator.storage?.persist?.().catch(() => false);

  for (const b of berkas) {
    if (await cache.match(BASE + b.path)) continue;
    const nama = b.path.split("/").pop() ?? b.path;
    const n = Math.ceil(b.size / UKURAN_POTONG);

    for (let i = 0; i < n; i++) {
      const kunci = kunciPotongan(b.path, i);
      if (await get(kunci)) continue;
      const dari = i * UKURAN_POTONG;
      const sampai = Math.min(b.size, dari + UKURAN_POTONG) - 1;
      const potongan = await ambilPotongan(b.path, dari, sampai);
      await set(kunci, potongan);
      diunduh += potongan.size;
      onKemajuan({ diunduh, total, berkas: nama });
    }

    // Rakit berkas dari potongan, simpan ke cache dengan kunci yang dibaca transformers.js
    const bagian: Blob[] = [];
    for (let i = 0; i < n; i++) {
      const p = await get<Blob>(kunciPotongan(b.path, i));
      if (!p) throw new Error(`Potongan ${nama} hilang, coba lagi`);
      bagian.push(p);
    }
    const utuh = new Blob(bagian, { type: "application/octet-stream" });
    await cache.put(
      BASE + b.path,
      new Response(utuh, {
        headers: { "Content-Type": "application/octet-stream", "Content-Length": String(utuh.size) },
      }),
    );
    for (let i = 0; i < n; i++) await del(kunciPotongan(b.path, i));
  }

  await del(KUNCI_DAFTAR);
}

// Hapus semua data model: cache dan potongan yang belum selesai
export async function hapusModel(): Promise<void> {
  if (typeof caches !== "undefined") {
    const cache = await caches.open(NAMA_CACHE);
    for (const req of await cache.keys()) {
      if (req.url.includes(MODEL_ID)) await cache.delete(req);
    }
  }
  for (const k of await keys()) {
    if (typeof k === "string" && (k.startsWith(AWALAN_POTONG) || k === KUNCI_DAFTAR)) await del(k);
  }
}
