// Deteksi indikasi non-halal (babi, alkohol) pada teks Jepang dan Indonesia.
// Ini indikasi untuk membantu membaca, bukan sertifikasi halal.

export type Kategori = "babi" | "alkohol" | "perlu-dicek" | "pengecualian";

export type Indikasi = {
  kata: string;
  bahasa: "ja" | "id";
  kategori: Kategori;
};

export type Temuan = {
  mulai: number;
  akhir: number;
  kata: string;
  kategori: Exclude<Kategori, "pengecualian">;
};

let daftar: Promise<Indikasi[]> | null = null;

export function muatIndikasi(): Promise<Indikasi[]> {
  if (!daftar) {
    daftar = fetch("/memori/halal-indikasi.json").then((r) => {
      if (!r.ok) throw new Error("Daftar indikasi tidak tersedia");
      return r.json();
    });
  }
  return daftar;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Mencari indikasi di dalam teks. Kata yang lebih panjang didahulukan,
 * dan area "pengecualian" (misalnya 居酒屋) tidak dihitung sebagai alkohol.
 */
export function cariIndikasi(teks: string, daftarKata: Indikasi[], bahasa: "ja" | "id"): Temuan[] {
  const dipakai = new Uint8Array(teks.length);
  const hasil: Temuan[] = [];

  const sesuai = daftarKata
    .filter((d) => d.bahasa === bahasa)
    .sort((a, b) => b.kata.length - a.kata.length);

  // Tandai area pengecualian lebih dulu
  for (const d of sesuai.filter((d) => d.kategori === "pengecualian")) {
    for (const m of teks.matchAll(new RegExp(escapeRegex(d.kata), "g"))) {
      dipakai.fill(1, m.index, m.index + d.kata.length);
    }
  }

  for (const d of sesuai.filter((d) => d.kategori !== "pengecualian")) {
    const pola = bahasa === "id"
      ? new RegExp(`\\b${escapeRegex(d.kata)}\\b`, "gi")
      : new RegExp(escapeRegex(d.kata), "g");
    for (const m of teks.matchAll(pola)) {
      const i = m.index ?? 0;
      const akhir = i + m[0].length;
      if (dipakai.subarray(i, akhir).some((v) => v !== 0)) continue;
      dipakai.fill(2, i, akhir);
      hasil.push({ mulai: i, akhir, kata: m[0], kategori: d.kategori as Temuan["kategori"] });
    }
  }

  return hasil.sort((a, b) => a.mulai - b.mulai);
}

/** Kategori terberat dalam satu baris, untuk ringkasan. */
export function kategoriTerberat(temuan: Temuan[]): Temuan["kategori"] | null {
  if (temuan.some((t) => t.kategori === "babi")) return "babi";
  if (temuan.some((t) => t.kategori === "alkohol")) return "alkohol";
  if (temuan.some((t) => t.kategori === "perlu-dicek")) return "perlu-dicek";
  return null;
}
