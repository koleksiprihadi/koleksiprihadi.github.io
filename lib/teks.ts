const CJK = "\\u3000-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uff00-\\uffef";

/**
 * Tesseract sering menyisipkan spasi di antara karakter Jepang.
 * Spasi di antara dua karakter Jepang dihapus; spasi lain dibiarkan.
 */
export function cleanJapaneseSpacing(text: string): string {
  const re = new RegExp(`([${CJK}])\\\\s+(?=[${CJK}])`, "g");
  return text.replace(re, "$1");
}

export function splitLines(text: string): string[] {
  return text
    .split(/\\r?\\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

/**
 * Menggabungkan baris OCR menjadi kalimat.
 * Baris dipisah lagi di tanda akhir kalimat (。！？) dan di label yang berakhir titik dua (：).
 * Kalimat yang sangat panjang dipecah agar muat untuk terjemahan.
 */
export function gabungKalimat(baris: string[], maksPanjang = 120): string[] {
  const hasil: string[] = [];
  let buf = "";

  const dorong = (s: string) => {
    const t = s.trim();
    if (t) hasil.push(t);
  };

  for (const b of baris) {
    buf += b;
    const bagian = buf.split(/(?<=[。！？])/);
    for (let i = 0; i < bagian.length - 1; i++) dorong(bagian[i]);
    buf = bagian[bagian.length - 1];

    if (/[:：]$/.test(buf)) {
      dorong(buf);
      buf = "";
    } else if (buf.length > maksPanjang) {
      dorong(buf);
      buf = "";
    }
  }
  dorong(buf);
  return hasil;
}
