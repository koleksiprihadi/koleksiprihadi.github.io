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
