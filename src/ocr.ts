/**
 * Lecture d'un ticket de caisse directement sur le téléphone avec Tesseract (réseau de neurones LSTM compilé
 * en WebAssembly). Aucune image n'est envoyée à un serveur. Le moteur et les modèles de langue (français, anglais)
 * sont servis par le site lui-même (dossier /ocr), téléchargés au premier usage puis gardés en cache par le
 * service worker : la lecture fonctionne ensuite hors ligne.
 */
import { parseReceipt, type ReceiptGuess } from "./receipt";
import { t } from "./langue";

export interface OcrResult extends ReceiptGuess {
  text: string;
  confidence: number;
}

const MAX_SIDE = 1600;

async function downscale(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  // Niveaux de gris : un peu plus de contraste pour le papier thermique.
  ctx.filter = "grayscale(1) contrast(1.25)";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.9));
}

export async function readReceipt(file: File, onProgress?: (p: number, step: string) => void, localCurrency?: string): Promise<OcrResult> {
  const { createWorker } = await import("tesseract.js");
  onProgress?.(0.02, t("Préparation de la photo", "Preparing the photo"));
  const image = await downscale(file);
  const base = import.meta.env.BASE_URL;
  const worker = await createWorker(["fra", "eng"], 1, {
    workerPath: `${base}ocr/worker.min.js`,
    corePath: `${base}ocr/`,
    langPath: `${base}ocr/lang`,
    gzip: true,
    logger: (m: { status: string; progress: number }) => {
      const step = m.status.includes("loading") ? t("Chargement du modèle (premier usage seulement)", "Loading the model (first use only)") : t("Lecture du ticket", "Reading the receipt");
      onProgress?.(m.progress, step);
    },
  });
  try {
    const { data } = await worker.recognize(image);
    return { ...parseReceipt(data.text, localCurrency), text: data.text, confidence: data.confidence };
  } finally {
    await worker.terminate();
  }
}
