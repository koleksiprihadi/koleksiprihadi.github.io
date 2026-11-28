// Memori terjemahan: pasangan teks Jepang → Indonesia yang dikurasi di repo (data/terjemahan-ja-id.json).
// Bekerja sepenuhnya offline. Dicocokkan lewat normalisasi dan kemiripan, karena OCR sering salah sedikit.

export type EntriMemori = { ja: string; id: string };

export type Cocok = {
  terjemahan: string; // untuk seluruh baris
  kemiripan: number;
} | null;

let memori: Promise<EntriMemori[]> | null = null;

function muat(): Promise<EntriMemori[]> {
  if (!memori) {
    memori = fetch("/memori/terjemahan-ja-id.json").then((r) => {
      if (!r.ok) throw new Error("Memori terjemahan tidak tersedia");
      return r.json();
    });
  }
  return memori;
}

/** Menyamakan variasi penulisan: bentuk lebar/sempit, spasi, dan tanda baca. */
export function normalisasi(teks: string): string {
  return teks
    .normalize("NFKC")
    .replace(/[\s「」『』（）()、。,.・：:！!？?～~\-―ー－]/g, "")
    .replace(/ー+/g, "ー");
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

function kemiripan(a: string, b: string): number {
  const maks = Math.max(a.length, b.length);
  return maks === 0 ? 1 : 1 - levenshtein(a, b) / maks;
}

/** Mencari terjemahan untuk satu baris utuh. Ambang 0,85 agar tidak salah cocok. */
export async function cariBarisUtuh(baris: string): Promise<Cocok> {
  const list = await muat();
  const n = normalisasi(baris);
  if (n.length < 3) return null;
  let terbaik: { e: EntriMemori; skor: number } | null = null;
  for (const e of list) {
    const skor = kemiripan(n, normalisasi(e.ja));
    if (!terbaik || skor > terbaik.skor) terbaik = { e, skor };
  }
  if (terbaik && terbaik.skor >= 0.85) {
    return { terjemahan: terbaik.e.id, kemiripan: terbaik.skor };
  }
  return null;
}

/** Frasa yang dikenali di dalam baris (untuk baris yang tidak cocok utuh). */
export async function cariFrasa(baris: string): Promise<EntriMemori[]> {
  const list = await muat();
  const n = normalisasi(baris);
  const ditemukan: EntriMemori[] = [];
  // Frasa terpanjang lebih dulu, lalu hindari tumpang-tindih
  const urut = [...list].sort((a, b) => normalisasi(b.ja).length - normalisasi(a.ja).length);
  let sisa = n;
  for (const e of urut) {
    const k = normalisasi(e.ja);
    if (k.length >= 3 && sisa.includes(k)) {
      ditemukan.push(e);
      sisa = sisa.replace(k, "\u0000".repeat(k.length));
    }
  }
  return ditemukan;
}
