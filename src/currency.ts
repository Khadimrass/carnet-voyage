import type { RatesTable, Trip } from "./types";

/**
 * Taux de change : API gratuite fawazahmed0/exchange-api (200+ devises, dont l'ariary),
 * avec l'adresse de secours recommandée par le projet, puis le dernier tableau enregistré.
 */
export const RATE_SOURCES = [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.min.json",
  "https://latest.currency-api.pages.dev/v1/currencies/eur.min.json",
];

// Parités fixes : utiles hors ligne même sans tableau de taux.
const PEGGED_TO_EUR: Record<string, number> = { xof: 655.957, xaf: 655.957, kmf: 491.96775 };

export async function fetchRates(fetcher: typeof fetch = fetch): Promise<RatesTable> {
  let lastError: unknown;
  for (const url of RATE_SOURCES) {
    try {
      const res = await fetcher(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { date: string; eur: Record<string, number> };
      if (!data?.eur?.try) throw new Error("Réponse inattendue");
      return { date: data.date, fetchedAt: Date.now(), eur: { ...data.eur, ...PEGGED_TO_EUR, eur: 1 } };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Taux indisponibles");
}

function perEur(code: string, table: RatesTable | null): number | null {
  const c = code.toLowerCase();
  if (c === "eur") return 1;
  if (PEGGED_TO_EUR[c]) return PEGGED_TO_EUR[c];
  const v = table?.eur[c];
  return v && v > 0 ? v : null;
}

/**
 * Combien de `to` vaut 1 `from`. Le taux manuel du voyage (bureau de change) est prioritaire
 * pour la paire devise locale / devise du budget.
 */
export function rateBetween(from: string, to: string, table: RatesTable | null, trip?: Pick<Trip, "homeCurrency" | "localCurrency" | "localPerHome">): number | null {
  const f = from.toUpperCase();
  const t = to.toUpperCase();
  if (f === t) return 1;
  if (trip?.localPerHome && trip.localPerHome > 0) {
    if (f === trip.localCurrency && t === trip.homeCurrency) return 1 / trip.localPerHome;
    if (f === trip.homeCurrency && t === trip.localCurrency) return trip.localPerHome;
  }
  const a = perEur(f, table);
  const b = perEur(t, table);
  return a && b ? b / a : null;
}

export function convert(amount: number, from: string, to: string, table: RatesTable | null, trip?: Pick<Trip, "homeCurrency" | "localCurrency" | "localPerHome">): number | null {
  const r = rateBetween(from, to, table, trip);
  return r == null ? null : amount * r;
}

export function availableCurrencies(table: RatesTable | null): string[] {
  const common = ["MGA", "TRY", "EUR", "USD", "XOF", "XAF", "MAD", "GBP", "CHF", "AED", "ZAR", "KES", "MUR", "SCR", "EGP", "ETB", "TZS"];
  const fromTable = table ? Object.keys(table.eur).filter((c) => /^[a-z]{3}$/.test(c)).map((c) => c.toUpperCase()) : [];
  return Array.from(new Set([...common, ...fromTable.sort()]));
}

/** Devise principale par pays (les plus utiles ; sinon choix manuel). */
export const COUNTRY_CURRENCY: Record<string, string> = {
  MG: "MGA", TR: "TRY", SN: "XOF", CI: "XOF", ML: "XOF", BF: "XOF", NE: "XOF", TG: "XOF", BJ: "XOF", GW: "XOF",
  CM: "XAF", GA: "XAF", CG: "XAF", TD: "XAF", CF: "XAF", GQ: "XAF", KM: "KMF", MA: "MAD", TN: "TND", DZ: "DZD",
  EG: "EGP", ET: "ETB", KE: "KES", TZ: "TZS", UG: "UGX", RW: "RWF", ZA: "ZAR", MU: "MUR", SC: "SCR", RE: "EUR",
  YT: "EUR", GH: "GHS", NG: "NGN", GM: "GMD", GN: "GNF", MR: "MRU", CV: "CVE", AE: "AED", QA: "QAR", SA: "SAR",
  FR: "EUR", DE: "EUR", NL: "EUR", BE: "EUR", ES: "EUR", IT: "EUR", PT: "EUR", GR: "EUR", AT: "EUR", IE: "EUR",
  GB: "GBP", CH: "CHF", US: "USD", CA: "CAD", JP: "JPY", CN: "CNY", IN: "INR", TH: "THB", ID: "IDR", MY: "MYR",
  BR: "BRL", MX: "MXN", RU: "RUB", GE: "GEL", AZ: "AZN", UZ: "UZS",
  // Zone euro, Croatie (2023) et Bulgarie (2026) comprises.
  LU: "EUR", FI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR", SI: "EUR", SK: "EUR", MT: "EUR", CY: "EUR", HR: "EUR", BG: "EUR", ME: "EUR",
  PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON", SE: "SEK", NO: "NOK", DK: "DKK", IS: "ISK", RS: "RSD", AL: "ALL", BA: "BAM", MK: "MKD",
  UA: "UAH", MD: "MDL", AM: "AMD", KZ: "KZT", JO: "JOD", OM: "OMR", KW: "KWD", BH: "BHD", IL: "ILS", LB: "LBP",
  VN: "VND", KR: "KRW", SG: "SGD", HK: "HKD", TW: "TWD", PH: "PHP", KH: "KHR", LK: "LKR", NP: "NPR", PK: "PKR", BD: "BDT", MV: "MVR",
  AU: "AUD", NZ: "NZD", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN",
  BW: "BWP", NA: "NAD", MZ: "MZN", MW: "MWK", ZM: "ZMW", DJ: "DJF", BI: "BIF", AO: "AOA", LR: "LRD",
};
