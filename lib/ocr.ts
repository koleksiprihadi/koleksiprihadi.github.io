import { createWorker, PSM, type Worker } from "tesseract.js";

const HAS_JAPANESE = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/;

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

const workers = new Map<string, Promise<Worker>>();

function getWorker(vertical: boolean, psm?: PSM): Promise<Worker> {
  const mode = psm ?? (vertical ? PSM.SINGLE_BLOCK_VERT_TEXT : PSM.AUTO);
  const key = `${vertical ? "jpn_vert" : "jpn"}:${mode}`;
  let pending = workers.get(key);
  if (!pending) {
    pending = createWorker(vertical ? "jpn_vert" : "jpn", 1, {
      langPath: "/tessdata/",
      corePath: "/ocr-core/",
      workerPath: "/ocr-core/worker.min.js",
      logger: () => {},
    }).then(async (worker) => {
      await worker.setParameters({ tessedit_pageseg_mode: mode });
      return worker;
    });
    workers.set(key, pending);
  }
  return pending;
}

/** Skor hanya dihitung jika benar-benar ada karakter Jepang yang terbaca. */
function scoreOf(text: string, confidence: number): number {
  return HAS_JAPANESE.test(text) ? confidence : 0;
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
  const vertical = Boolean(options.vertical);
  const bitmap = await createImageBitmap(file);

  let best: OcrResult | null = null;
  let bestScore = -1;

  const tryPass = async (worker: Worker, angles: number[]) => {
    for (const angle of angles) {
      const canvas = rotatedCanvas(bitmap, angle);
      const { data } = await worker.recognize(canvas);
      const text = data.text.trim();
      const confidence = Math.round(data.confidence);
      const score = scoreOf(text, confidence);
      if (score > bestScore) {
        bestScore = score;
        best = { text, confidence, angle };
      }
      // Berhenti hanya jika ada teks Jepang yang terbaca dengan keyakinan tinggi
      if (score >= GOOD_ENOUGH) return true;
    }
    return false;
  };

  try {
    const primary = await getWorker(vertical);
    const found = await tryPass(primary, ANGLES);

    // Fallback: teks jarang atau tersebar (misalnya label, papan) sering lolos dengan mode sparse
    if (!found && bestScore <= 0) {
      const sparse = await getWorker(vertical, PSM.SPARSE_TEXT);
      await tryPass(sparse, ANGLES);
    }
  } finally {
    bitmap.close();
  }

  return best ?? { text: "", confidence: 0, angle: 0 };
}
