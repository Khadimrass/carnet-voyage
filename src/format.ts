import { t } from "./langue";

/** Dates et nombres : à la française ou à l'anglaise. */
export const locale = () => t("fr-FR", "en-GB");

const names = (type: "region" | "currency") => ({ fr: new Intl.DisplayNames(["fr"], { type }), en: new Intl.DisplayNames(["en-GB"], { type }) });
const regions = names("region");
const currencies = names("currency");

export const countryName = (code: string) => {
  try {
    return t(regions.fr, regions.en).of(code) ?? code;
  } catch {
    return code;
  }
};

export const currencyName = (code: string) => {
  try {
    return t(currencies.fr, currencies.en).of(code) ?? code;
  } catch {
    return code;
  }
};

// Les devises sans centimes en pratique (ariary, franc CFA, livre turque pour de petits montants…).
const NO_DECIMALS = new Set(["MGA", "XOF", "XAF", "KMF", "JPY", "UGX", "TZS", "RWF", "GNF", "IDR", "KRW", "VND", "CLP", "ISK", "BIF", "DJF", "COP", "KHR", "LBP"]);

export function money(value: number | null | undefined, currency: string, opts: { compact?: boolean } = {}): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const digits = NO_DECIMALS.has(currency) || Math.abs(value) >= 100 || opts.compact ? 0 : 2;
  try {
    return new Intl.NumberFormat(locale(), { style: "currency", currency, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
  } catch {
    return `${value.toFixed(digits)} ${currency}`;
  }
}

export function longDay(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
}

export function shortDay(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short" });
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

/** Un nombre tapé : « 9 000 », « 9,000 » ou « 12,5 ». Trois chiffres après une virgule : des milliers en anglais. */
export const typedNumber = (text: string) => Number(t(text, text.replace(/,(?=\d{3}(\D|$))/g, "")).replace(/\s/g, "").replace(",", "."));

/** Nombre arrondi sans devise, pour les phrases (« 2 084 dépensés sur 8 911 »). */
export function plain(value: number): string {
  return Math.round(value).toLocaleString(locale());
}
