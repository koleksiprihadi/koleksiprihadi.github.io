// Menyalin runtime ONNX (WebAssembly) ke public/ort agar NLLB bisa jalan offline.
// Bobot model NLLB TIDAK disalin ke sini: diunduh dari Hugging Face hanya setelah pengguna mencentang opsi.
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const src = join(root, "node_modules", "onnxruntime-web", "dist");
const out = join(root, "public", "ort");
mkdirSync(out, { recursive: true });

for (const f of readdirSync(src)) {
  // Varian CPU (simd-threaded) dan jsep; varian asyncify/jspi tidak dipakai
  if (/^ort-wasm-simd-threaded(\.jsep)?\.(mjs|wasm)$/.test(f)) copyFileSync(join(src, f), join(out, f));
}
console.log("Runtime ONNX disalin ke public/ort");
