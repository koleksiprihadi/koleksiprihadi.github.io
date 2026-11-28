// Membuat kamus ringkas dari data JMdict (CC BY-SA 4.0) untuk pencarian arti per kata.
// Output: public/kamus/kamus.json berisi { kata: [bacaan, arti ringkas, pos] }
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const src = join(root, "node_modules", "kotobako-data", "kotobako-static.json");
const outDir = join(root, "public", "kamus");
mkdirSync(outDir, { recursive: true });

const data = JSON.parse(readFileSync(src, "utf8"));
const kamus = {};
for (const e of data.datasets.vocab) {
  const arti = (e.meanings ?? []).slice(0, 3).join("; ");
  if (!arti) continue;
  const entri = [e.reading ?? "", arti, e.pos ?? ""];
  // Simpan di bawah kata utama dan bentuk alternatifnya; tidak menimpa entri yang sudah ada
  for (const kunci of [e.word, e.altWord].filter(Boolean)) {
    if (!kamus[kunci]) kamus[kunci] = entri;
  }
}
writeFileSync(join(outDir, "kamus.json"), JSON.stringify(kamus));
console.log(`Kamus dibuat: ${Object.keys(kamus).length} entri (sumber: ${data.version})`);
