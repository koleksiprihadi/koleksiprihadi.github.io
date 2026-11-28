// Menyalin memori terjemahan dari data/ ke public/memori/ agar bisa dipakai offline.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const out = join(root, "public", "memori");
mkdirSync(out, { recursive: true });
copyFileSync(join(root, "data", "terjemahan-ja-id.json"), join(out, "terjemahan-ja-id.json"));
copyFileSync(join(root, "data", "halal-indikasi.json"), join(out, "halal-indikasi.json"));
console.log("Memori terjemahan dan daftar indikasi halal disalin ke public/memori");
