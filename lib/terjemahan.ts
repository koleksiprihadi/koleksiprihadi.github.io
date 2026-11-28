// Terjemahan Jepang → Indonesia lewat MyMemory (gratis, butuh internet).
// Batas kuota anonim terbatas; hasil disimpan di localStorage agar tidak meminta ulang.

const CACHE_KEY = "terjemahan-ja-id-v1";
const MAX_CHARS = 450;

function loadCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveCache(cache: Record<string, string>) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // penyimpanan penuh atau diblokir: abaikan
  }
}

export async function translateToIndonesian(text: string): Promise<string> {
  const clean = text.trim();
  if (!clean) return "";
  const cache = loadCache();
  if (cache[clean]) return cache[clean];

  const q = clean.slice(0, MAX_CHARS);
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=ja|id`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Terjemahan gagal (${res.status})`);
  const json = (await res.json()) as { responseData?: { translatedText?: string } };
  const out = json.responseData?.translatedText?.trim() ?? "";
  if (out) {
    cache[clean] = out;
    saveCache(cache);
  }
  return out;
}
