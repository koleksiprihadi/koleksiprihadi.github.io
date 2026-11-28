import kuromoji, { type IpadicFeatures, type Tokenizer } from "kuromoji";

export type Token = {
  permukaan: string; // bentuk di teks
  dasar: string; // bentuk kamus (basic_form)
  pos: string;
};

let tokenizer: Promise<Tokenizer<IpadicFeatures>> | null = null;

function getTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  if (!tokenizer) {
    tokenizer = new Promise((resolve, reject) => {
      kuromoji.builder({ dicPath: "/dict/" }).build((err, t) => {
        if (err) reject(err);
        else resolve(t);
      });
    });
  }
  return tokenizer;
}

/** Memecah kalimat menjadi kata. Partikel dan simbol tidak perlu dicari artinya. */
export async function pecahKata(teks: string): Promise<Token[]> {
  const t = await getTokenizer();
  return t.tokenize(teks).map((k) => ({
    permukaan: k.surface_form,
    dasar: k.basic_form && k.basic_form !== "*" ? k.basic_form : k.surface_form,
    pos: k.pos,
  }));
}

/** Kata isi yang layak dicari artinya (bukan partikel, bantu, atau simbol). */
export function perluArti(t: Token): boolean {
  return ["名詞", "動詞", "形容詞", "副詞"].includes(t.pos);
}
