import Kuroshiro from "kuroshiro";
import KuromojiAnalyzer from "kuroshiro-analyzer-kuromoji";

let instance: Promise<Kuroshiro> | null = null;

/** Kuroshiro dengan kamus kuromoji lokal (offline). Hanya dimuat sekali. */
function getKuroshiro(): Promise<Kuroshiro> {
  if (!instance) {
    instance = (async () => {
      const k = new Kuroshiro();
      await k.init(new KuromojiAnalyzer({ dictPath: "/dict/" }));
      return k;
    })();
  }
  return instance;
}

/** Mengubah teks Jepang menjadi romaji dengan spasi antar kata. */
export async function toRomaji(text: string): Promise<string> {
  if (!text.trim()) return "";
  const k = await getKuroshiro();
  return k.convert(text, { to: "romaji", mode: "spaced", romajiSystem: "hepburn" });
}
