import { describe, expect, it, vi } from "vitest";
import { convert, fetchRates, rateBetween } from "../src/currency";
import type { RatesTable } from "../src/types";

const table: RatesTable = { date: "2026-12-09", fetchedAt: 0, eur: { eur: 1, try: 55, mga: 5200, usd: 1.15 } };

describe("conversion", () => {
  it("passe par l'euro", () => {
    expect(convert(5200, "MGA", "TRY", table)).toBeCloseTo(55);
    expect(rateBetween("TRY", "TRY", table)).toBe(1);
  });

  it("franc CFA à parité fixe, même sans tableau", () => {
    expect(convert(655.957, "XOF", "EUR", null)).toBeCloseTo(1);
  });

  it("le taux manuel du bureau de change est prioritaire", () => {
    const trip = { homeCurrency: "TRY", localCurrency: "MGA", localPerHome: 100 };
    expect(convert(10_000, "MGA", "TRY", table, trip)).toBe(100);
    expect(convert(1, "TRY", "MGA", table, trip)).toBe(100);
    // Les autres paires gardent le tableau.
    expect(convert(1, "EUR", "TRY", table, trip)).toBe(55);
  });

  it("devise inconnue : pas de conversion", () => {
    expect(convert(1, "ABC", "TRY", table)).toBeNull();
  });
});

describe("fetchRates", () => {
  it("utilise l'adresse de secours si la première échoue", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("réseau"))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ date: "2026-12-09", eur: { try: 55, mga: 5200 } }) });
    const t = await fetchRates(fetcher as unknown as typeof fetch);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(t.eur.mga).toBe(5200);
    expect(t.eur.xof).toBe(655.957);
  });

  it("échoue proprement hors ligne", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("hors ligne"));
    await expect(fetchRates(fetcher as unknown as typeof fetch)).rejects.toThrow();
  });
});
