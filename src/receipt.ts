/**
 * Extraction du montant, de la devise et de la date à partir du texte d'un ticket de caisse (sortie OCR).
 * Heuristiques prévues pour des tickets en français, anglais et turc, avec des formats de nombres variés :
 * 12 500 / 12.500 / 12,50 / 1.234,56 / 1,234.56.
 */

export interface ReceiptGuess {
  amount: number | null;
  currency: string | null;
  date: string | null; // AAAA-MM-JJ
  merchant: string | null;
  totalLine: string | null;
}

const TOTAL_WORDS = /(total\s*ttc|net\s*[àa]\s*payer|montant\s*total|[àa]\s*payer|toplam|genel\s*toplam|total|montant|amount\s*due|grand\s*total|somme|tutar)/i;
const IGNORE_WORDS = /(sous[-\s]?total|subtotal|ara\s*toplam|tva|kdv|vat|rendu|monnaie|change|para\s*üstü|nakit|esp[èe]ces\s*re[çc]ues|tel[:\s]|t[ée]l[ée]phone|nif|stat|siret|n°)/i;

const CURRENCY_HINTS: [RegExp, string][] = [
  [/\b(ariary|mga)\b|\d\s*ar\b/i, "MGA"],
  [/₺|\b(tl|try)\b/i, "TRY"],
  [/€|\beur(o|os)?\b/i, "EUR"],
  [/\b(fcfa|cfa|xof)\b/i, "XOF"],
  [/\b(xaf)\b/i, "XAF"],
  [/\$|\busd\b/i, "USD"],
  [/£|\bgbp\b/i, "GBP"],
  [/\b(dh|mad)\b/i, "MAD"],
];

/** Convertit un nombre écrit à la française, à l'anglaise ou à la turque. */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[^\d.,\s']/g, "").trim().replace(/[\s']/g, "");
  if (!s || !/\d/.test(s)) return null;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    // Le dernier séparateur est le séparateur décimal.
    const dec = lastDot > lastComma ? "." : ",";
    const thou = dec === "." ? "," : ".";
    s = s.split(thou).join("").replace(dec, ".");
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? "," : ".";
    const parts = s.split(sep);
    const tail = parts[parts.length - 1];
    if (parts.length > 2 || tail.length === 3) {
      s = parts.join(""); // séparateur de milliers : 12.500 ou 1,250,000
    } else {
      s = parts.slice(0, -1).join("") + "." + tail; // décimales : 12,50
    }
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const NUMBER = /\d{1,3}(?:[\s.,']\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?/g;

function amountsIn(line: string): number[] {
  return (line.match(NUMBER) ?? []).map(parseAmount).filter((n): n is number => n != null);
}

export function parseDate(text: string): string | null {
  const iso = text.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (iso) return fmt(+iso[1], +iso[2], +iso[3]);
  const dmy = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (dmy) {
    let y = +dmy[3];
    if (y < 100) y += 2000;
    return fmt(y, +dmy[2], +dmy[1]);
  }
  return null;
}

function fmt(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function guessCurrency(text: string): string | null {
  for (const [re, code] of CURRENCY_HINTS) if (re.test(text)) return code;
  return null;
}

export function parseReceipt(text: string): ReceiptGuess {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let best: { amount: number; line: string; score: number } | null = null;

  lines.forEach((line, i) => {
    if (IGNORE_WORDS.test(line) && !/total\s*ttc|net\s*[àa]\s*payer|genel\s*toplam/i.test(line)) return;
    if (!TOTAL_WORDS.test(line)) return;
    // Le montant peut être sur la même ligne ou sur la suivante.
    let values = amountsIn(line.replace(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g, ""));
    if (!values.length && lines[i + 1]) values = amountsIn(lines[i + 1]);
    if (!values.length) return;
    const amount = Math.max(...values);
    const strong = /ttc|payer|genel|grand|due/i.test(line) ? 2 : 1;
    const score = strong * 1e12 + i; // plus bas sur le ticket = plus probable
    if (!best || score > best.score) best = { amount, line, score };
  });

  let amount: number | null = best ? (best as { amount: number }).amount : null;
  if (amount == null) {
    // Repli : le plus grand montant « monétaire » du ticket (hors dates, téléphones, numéros).
    const candidates = lines
      .filter((l) => !IGNORE_WORDS.test(l) && !parseDate(l))
      .flatMap(amountsIn)
      .filter((n) => n < 1e9);
    amount = candidates.length ? Math.max(...candidates) : null;
  }

  const merchant = lines.find((l) => /[a-zA-ZÀ-ÿ]{3,}/.test(l) && !TOTAL_WORDS.test(l) && !parseDate(l)) ?? null;
  return {
    amount,
    currency: guessCurrency(text),
    date: parseDate(text),
    merchant: merchant ? merchant.slice(0, 60) : null,
    totalLine: best ? (best as { line: string }).line : null,
  };
}
