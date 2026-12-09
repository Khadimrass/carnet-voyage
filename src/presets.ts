/** Repères de budget quotidien (par personne, hors vol), avec leur source. À compléter pays par pays. */
export const DAILY_PRESETS: Record<string, { low: number; comfort: number; currency: string; source: string }> = {
  MG: {
    low: 23,
    comfort: 41,
    currency: "EUR",
    source: "https://www.lemagvoyage.fr/madagascar/mois-moins-cher-partir-madagascar/",
  },
};
