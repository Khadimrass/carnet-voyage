// Copie les fichiers du moteur de lecture (Tesseract) dans public/ocr pour les servir depuis le site :
// pas de dépendance à un CDN, et mise en cache hors ligne par le service worker.
import { cpSync, mkdirSync } from "node:fs";

const out = "public/ocr";
mkdirSync(`${out}/lang`, { recursive: true });
cpSync("node_modules/tesseract.js/dist/worker.min.js", `${out}/worker.min.js`);
for (const f of ["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"]) {
  cpSync(`node_modules/tesseract.js-core/${f}`, `${out}/${f}`);
}
for (const lang of ["fra", "eng"]) {
  cpSync(`node_modules/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`, `${out}/lang/${lang}.traineddata.gz`);
}
console.log("Fichiers OCR copiés dans public/ocr");
