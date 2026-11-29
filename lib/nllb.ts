// Terjemahan mesin Jepang → Indonesia lewat NLLB-200 (distilled 600M, ONNX ter-kuantisasi) di perangkat.
// Model TIDAK diunduh otomatis. Unduhan mulai hanya saat pengguna mencentang opsi (lihat komponen PengaturanNllb).
// Setelah terunduh, model disimpan di Cache Storage (transformers-cache) dan bisa dipakai offline.

export const MODEL_ID = "Xenova/nllb-200-distilled-600M";
const NAMA_CACHE = "transformers-cache";
const KUNCI_AKTIF = "nllb-aktif";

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

export function sudahDiaktifkan(): boolean {
  try {
    return localStorage.getItem(KUNCI_AKTIF) === "1";
  } catch {
    return false;
  }
}

export function simpanAktif(nilai: boolean) {
  try {
    localStorage.setItem(KUNCI_AKTIF, nilai ? "1" : "0");
  } catch {
    // penyimpanan diblokir: abaikan
  }
}

// Cek tanpa mengunduh: apakah berkas model sudah ada di Cache Storage
export async function cekTersimpan(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const cache = await caches.open(NAMA_CACHE);
    const kunci = await cache.keys();
    const berkasModel = kunci.filter((r) => r.url.includes("nllb-200-distilled-600M") && r.url.endsWith(".onnx"));
    return berkasModel.length >= 2; // encoder + decoder
  } catch {
    return false;
  }
}

// Dipanggil saat halaman dibuka: hanya membaca status, tidak memuat apa pun
export async function segarkanStatus() {
  if (status.tahap === "mengunduh" || status.tahap === "memuat" || status.tahap === "siap") return;
  const ada = await cekTersimpan();
  ubah({ tahap: ada ? "tersimpan" : "belum", persen: 0, berkas: "", galat: undefined });
}

// Unduh (bila belum ada) lalu muat model ke memori. Hanya dipanggil dari centang atau saat menerjemahkan.
// Modul transformers.js dimuat sebagai chunk terpisah; kegagalan jaringan sesaat dicoba ulang
async function imporTransformers() {
  for (let i = 0; i < 3; i++) {
    try {
      return await import("@huggingface/transformers");
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw new Error("Modul gagal dimuat. Tutup tab, buka ulang halaman, lalu centang lagi.");
}

export function muatNllb(): Promise<void> {
  if (penerjemah) return Promise.resolve();
  if (muatan) return muatan;

  muatan = (async () => {
    try {
      const { pipeline, env } = await imporTransformers();
      env.backends.onnx.wasm!.wasmPaths = "/ort/"; // runtime lokal, agar tetap jalan offline

      const persenPerBerkas = new Map<string, number>();
      const hitung = () => {
        const nilai = [...persenPerBerkas.values()];
        return nilai.length ? Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length) : 0;
      };

      ubah({ tahap: "mengunduh", persen: 0, berkas: "", galat: undefined });

      penerjemah = (await pipeline("translation", MODEL_ID, {
        dtype: "q8",
        progress_callback: (p: { status: string; file?: string; progress?: number }) => {
          if (!p.file) return;
          if (p.status === "initiate") persenPerBerkas.set(p.file, 0);
          if (p.status === "progress") persenPerBerkas.set(p.file, p.progress ?? 0);
          if (p.status === "done") persenPerBerkas.set(p.file, 100);
          if (p.status === "initiate" || p.status === "progress" || p.status === "done") {
            ubah({ tahap: "mengunduh", persen: hitung(), berkas: p.file.split("/").pop() ?? p.file });
          }
        },
      })) as unknown as Penerjemah;

      ubah({ tahap: "siap", persen: 100, berkas: "" });
    } catch (e) {
      penerjemah = null;
      ubah({ tahap: "gagal", galat: e instanceof Error ? e.message : "Gagal memuat model" });
      throw e;
    } finally {
      muatan = null;
    }
  })();

  return muatan;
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
