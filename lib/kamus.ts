export type Entri = {
  bacaan: string;
  arti: string;
  pos: string;
};

let cache: Promise<Record<string, [string, string, string]>> | null = null;

/** Kamus dimuat sekali dari public/kamus/kamus.json (di-cache service worker). */
function muatKamus() {
  if (!cache) {
    cache = fetch("/kamus/kamus.json").then((r) => {
      if (!r.ok) throw new Error("Kamus tidak tersedia");
      return r.json();
    });
  }
  return cache;
}

export async function cariArti(kata: string): Promise<Entri | null> {
  const kamus = await muatKamus();
  const hit = kamus[kata];
  return hit ? { bacaan: hit[0], arti: hit[1], pos: hit[2] } : null;
}
