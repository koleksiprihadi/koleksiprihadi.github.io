import { createWorker, PSM, type Worker } from "tesseract.js";

export type OcrResult = {
  text: string;
  confidence: number;
  angle: number;
};

export type OcrOptions = {
  vertical?: boolean;
};

// Sudut yang dicoba jika hasil awal belum meyakinkan (foto miring)
const ANGLES = [0, 6, -6, 12, -12, 18, -18];
// Kalau confidence sudah di atas ambang ini, berhenti mencoba sudut lain
const GOOD_ENOUGH = 90;

const workers: Partial<Record<"horizontal" | "vertical", Promise<Worker>>> = {};

function getWorker(vertical: boolean): Promise<Worker> {
  const key = vertical ? "vertical" : "horizontal";
  if (!workers[key]) {
    workers[key] = createWorker(vertical ? "jpn_vert" : "jpn", 1, {
      langPath: "/tessdata/",
      corePath: "/ocr-core/",
      workerPath: "/ocr-core/worker.min.js",
      logger: () => {},
    }).then(async (worker) => {
      await worker.setParameters({
        tessedit_pageseg_mode: vertical ? PSM.SINGLE_BLOCK_VERT_TEXT : PSM.AUTO,
      });
      return worker;
    });
  }
  return workers[key]!;
}

function rotatedCanvas(bitmap: ImageBitmap, angle: number): HTMLCanvasElement {
  const rad = (angle * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const w = Math.round(bitmap.width * cos + bitmap.height * sin);
  const h = Math.round(bitmap.width * sin + bitmap.height * cos);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D tidak tersedia di perangkat ini.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.rotate(rad);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  return canvas;
}

/**
 * Mengenali teks Jepang dari gambar. Mencoba beberapa sudut kemiringan
 * dan memilih hasil dengan confidence tertinggi.
 */
export async function recognizeJapanese(
  file: Blob,
  options: OcrOptions = {},
): Promise<OcrResult> {
  const worker = await getWorker(Boolean(options.vertical));
  const bitmap = await createImageBitmap(file);

  let best: OcrResult | null = null;
  try {
    for (const angle of ANGLES) {
      const canvas = rotatedCanvas(bitmap, angle);
      const { data } = await worker.recognize(canvas);
      const result: OcrResult = {
        text: data.text.trim(),
        confidence: Math.round(data.confidence),
        angle,
      };
      if (!best || result.confidence > best.confidence) best = result;
      if (best.confidence >= GOOD_ENOUGH) break;
    }
  } finally {
    bitmap.close();
  }

  return best ?? { text: "", confidence: 0, angle: 0 };
}
