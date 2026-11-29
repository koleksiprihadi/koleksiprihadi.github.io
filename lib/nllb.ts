// Terjemahan mesin Jepang → Indonesia lewat NLLB-200 (distilled 600M, ONNX ter-kuantisasi) di perangkat.
// Model TIDAK diunduh otomatis: unduhan mulai hanya setelah pengguna mencentang opsi.
// Unduhan bertahap dan bisa dilanjutkan (lihat unduhNllb.ts).

import { MODEL_ID, hapusModel, sudahDiCache, unduhNllb } from "./unduhNllb";

export { MODEL_ID, hapusModel };

const KUNCI_AKTIF = "nllb-aktif";
const KUNCI_SEDANG = "nllb-sedang"; // "1" selama unduhan berjalan; bila masih ada saat dibuka, lanjutkan

export type TahapNllb = "belum" | "tersimpan" | "mengunduh" | "memuat" | "siap" | "gagal";

export type StatusNllb = {
  tahap: TahapNllb;
  persen: number;
  berkas: string;
  galat?: string;
};

type Penerjemah = (
  teks: string,
  opsi: Record<string, unknown>,
) => Promise<Array<{ translation_text: string }>>;

let status: StatusNllb = { tahap: "belum", persen: 0, berkas: "" };
let penerjemah: Penerjemah | null = null;
let muatan: Promise<void> | null = null;
const pendengar = new Set<() => void>();

function ubah(patch: Partial<StatusNllb>) {
  status = { ...status, ...patch };
  pendengar.forEach((f) => f());
}

export function getStatusNllb(): StatusNllb {
  return status;
}

export function langgananNllb(f: () => void): () => void {
  pendengar.add(f);
  return () => {
    pendengar.delete(f);
  };
}

function baca(kunci: string): string | null {
  try {
    return localStorage.getItem(kunci);
  } catch {
    return null;
  }
}

function tulis(kunci: string, nilai: string | null) {
  try {
    if (nilai === null) localStorage.removeItem(kunci);
    else localStorage.setItem(kunci, nilai);
  } catch {
    // penyimpanan diblokir: abaikan
  }
}

export function sudahDiaktifkan(): boolean {
  return baca(KUNCI_AKTIF) === "1";
}

export function simpanAktif(nilai: boolean) {
  tulis(KUNCI_AKTIF, nilai ? "1" : "0");
}

// Dipanggil saat halaman dibuka: hanya membaca status, tidak memuat atau mengunduh apa pun
export async function segarkanStatus() {
  if (status.tahap === "mengunduh" || status.tahap === "memuat" || status.tahap === "siap") return;
  const ada = await sudahDiCache();
  ubah({ tahap: ada ? "tersimpan" : "belum", persen: 0, berkas: "", galat: undefined });
}

// Dipanggil saat halaman kembali terlihat atau dibuka ulang. Lanjutkan unduhan yang terputus,
// hanya jika pengguna sudah mencentang dan unduhan memang sedang berjalan saat terputus.
export function lanjutkanBila() {
  if (!sudahDiaktifkan() || baca(KUNCI_SEDANG) !== "1" || muatan || penerjemah) return;
  muatNllb().catch(() => {});
}

// Unduh (bila belum lengkap) lalu muat model ke memori. Dipanggil dari centang atau saat menerjemahkan.
export function muatNllb(): Promise<void> {
  if (penerjemah) return Promise.resolve();
  if (muatan) return muatan;

  muatan = (async () => {
    try {
      if (!(await sudahDiCache())) {
        tulis(KUNCI_SEDANG, "1");
        ubah({ tahap: "mengunduh", persen: 0, berkas: "", galat: undefined });
        await unduhNllb((k) => {
          ubah({
            tahap: "mengunduh",
            persen: k.total ? Math.floor((k.diunduh * 100) / k.total) : 0,
            berkas: k.berkas,
          });
        });
      }
      tulis(KUNCI_SEDANG, null);

      ubah({ tahap: "memuat", persen: 100, berkas: "" });
      const { pipeline, env } = await imporTransformers();
      env.backends.onnx.wasm!.wasmPaths = "/ort/"; // runtime lokal, agar tetap jalan offline
      penerjemah = (await pipeline("translation", MODEL_ID, { dtype: "q8" })) as unknown as Penerjemah;
      ubah({ tahap: "siap", persen: 100, berkas: "" });
    } catch (e) {
      penerjemah = null;
      // Potongan yang sudah tersimpan tetap ada; sedang-flag dibiarkan agar bisa dilanjutkan
      ubah({ tahap: "gagal", galat: e instanceof Error ? e.message : "Unduhan gagal" });
      throw e;
    } finally {
      muatan = null;
    }
  })();

  return muatan;
}

// Modul transformers.js dimuat sebagai chunk terpisah; kegagalan jaringan sesaat dicoba ulang
async function imporTransformers() {
  for (let i = 0; i < 3; i++) {
    try {
      return await import("@huggingface/transformers");
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw new Error("Modul gagal dimuat. Buka ulang halaman, lalu centang lagi.");
}

// Dipanggil saat hapus model dari pengaturan
export async function hapusModelDanStatus() {
  penerjemah = null;
  tulis(KUNCI_SEDANG, null);
  await hapusModel();
  ubah({ tahap: "belum", persen: 0, berkas: "", galat: undefined });
}

export async function terjemahkanNllb(teks: string): Promise<string> {
  const bersih = teks.trim();
  if (!bersih) return "";
  if (!penerjemah) {
    if (status.tahap === "mengunduh") throw new Error(`Model masih diunduh (${status.persen}%)`);
    await muatNllb();
  }
  if (!penerjemah) throw new Error("Model NLLB belum siap");
  const [hasil] = await penerjemah(bersih, {
    src_lang: "jpn_Jpan",
    tgt_lang: "ind_Latn",
    max_new_tokens: 256,
  });
  return hasil?.translation_text?.trim() ?? "";
}
