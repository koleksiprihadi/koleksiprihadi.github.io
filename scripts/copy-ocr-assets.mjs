// Menyalin aset OCR dari node_modules ke public/ agar bisa jalan offline.
// Dijalankan otomatis sebelum dev dan build.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const tessdataOut = join(root, "public", "tessdata");
const coreOut = join(root, "public", "ocr-core");
mkdirSync(tessdataOut, { recursive: true });
mkdirSync(coreOut, { recursive: true });

// Data bahasa: varian "best_int" (akurasi lebih baik, ukuran lebih besar)
for (const pkg of ["jpn", "jpn_vert"]) {
  const src = join(root, "node_modules", "@tesseract.js-data", pkg, "4.0.0_best_int", `${pkg}.traineddata.gz`);
  copyFileSync(src, join(tessdataOut, `${pkg}.traineddata.gz`));
}

// Worker dan core WebAssembly tesseract.js
copyFileSync(join(root, "node_modules", "tesseract.js", "dist", "worker.min.js"), join(coreOut, "worker.min.js"));
const coreDir = join(root, "node_modules", "tesseract.js-core");
for (const f of readdirSync(coreDir)) {
  if (/^tesseract-core-.*lstm.*\.(js|wasm|wasm\.js)$/.test(f)) copyFileSync(join(coreDir, f), join(coreOut, f));
}
console.log("OCR assets disalin ke public/tessdata dan public/ocr-core");

// Kamus kuromoji untuk romaji offline (dipakai kuroshiro)
const dictOut = join(root, "public", "dict");
mkdirSync(dictOut, { recursive: true });
const dictSrc = join(root, "node_modules", "kuromoji", "dict");
for (const f of readdirSync(dictSrc)) copyFileSync(join(dictSrc, f), join(dictOut, f));
console.log("Kamus kuromoji disalin ke public/dict");
