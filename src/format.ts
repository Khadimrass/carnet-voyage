const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });
const currencyNames = new Intl.DisplayNames(["fr"], { type: "currency" });

export const countryName = (code: string) => {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
};

export const currencyName = (code: string) => {
  try {
    return currencyNames.of(code) ?? code;
  } catch {
    return code;
  }
};

// Les devises sans centimes en pratique (ariary, franc CFA, livre turque pour de petits montants…).
const NO_DECIMALS = new Set(["MGA", "XOF", "XAF", "KMF", "JPY", "UGX", "TZS", "RWF", "GNF", "IDR"]);

export function money(value: number | null | undefined, currency: string, opts: { compact?: boolean } = {}): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const digits = NO_DECIMALS.has(currency) || Math.abs(value) >= 100 || opts.compact ? 0 : 2;
  try {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
  } catch {
    return `${value.toFixed(digits)} ${currency}`;
  }
}

export function longDay(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

export function shortDay(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Nombre arrondi sans devise, pour les phrases (« 2 084 dépensés sur 8 911 »). */
export function plain(value: number): string {
  return Math.round(value).toLocaleString("fr-FR");
}
