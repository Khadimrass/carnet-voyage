import { describe, expect, it } from "vitest";
import { parseAmount, parseDate, parseReceipt } from "../src/receipt";

// Textes de tickets écrits pour les tests, au format typique d'une sortie OCR.
describe("parseAmount", () => {
  it.each([
    ["12 500", 12500],
    ["12.500", 12500],
    ["1,250,000", 1250000],
    ["12,50", 12.5],
    ["1.234,56", 1234.56],
    ["1,234.56", 1234.56],
    ["45", 45],
    ["abc", null],
  ])("%s → %s", (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected);
  });
});

describe("monnaies à trois décimales", () => {
  it("12.500 vaut douze dinars et demi en Tunisie, douze mille cinq cents ailleurs", () => {
    expect(parseAmount("12.500", "TND")).toBe(12.5);
    expect(parseAmount("12,500", "KWD")).toBe(12.5);
    expect(parseAmount("12.500", "TRY")).toBe(12500);
  });
  it("le ticket, ou à défaut le voyage, dit la monnaie", () => {
    expect(parseReceipt("CAFE DE TUNIS\nTOTAL 12,500 DT")).toMatchObject({ amount: 12.5, currency: "TND" });
    expect(parseReceipt("CAFE DE TUNIS\nTOTAL 12.500", "TND").amount).toBe(12.5);
    expect(parseReceipt("DUBAI MART\nTOTAL 45.00 DH", "AED").currency).toBe("AED");
    expect(parseReceipt("MARJANE\nTOTAL 45.00 DH", "MAD").currency).toBe("MAD");
  });
});

describe("parseDate", () => {
  it("refuse un jour qui n'existe pas et lit l'ordre américain", () => {
    expect(parseDate("31/02/2027")).toBeNull();
    expect(parseDate("29/02/2028")).toBe("2028-02-29");
    expect(parseDate("05/25/2027")).toBe("2027-05-25");
  });

  it("lit les formats courants", () => {
    expect(parseDate("Le 25/05/2027 à 12:40")).toBe("2027-05-25");
    expect(parseDate("25.05.27")).toBe("2027-05-25");
    expect(parseDate("2027-05-25")).toBe("2027-05-25");
    expect(parseDate("pas de date")).toBeNull();
  });
});

describe("parseReceipt", () => {
  it("ticket malgache en ariary", () => {
    const g = parseReceipt(`HOTELY TSARA
Lot II A 45 Antananarivo
Tel: 034 12 345 67
25/05/2027
Romazava 1 x 12 000
Jus de coco 1 x 3 500
TOTAL 15 500 Ar
Espèces reçues 20 000
Rendu 4 500`);
    expect(g.amount).toBe(15500);
    expect(g.currency).toBe("MGA");
    expect(g.date).toBe("2027-05-25");
    expect(g.merchant).toBe("HOTELY TSARA");
  });

  it("fiş turc avec KDV et TOPLAM", () => {
    const g = parseReceipt(`MIGROS
TARIH: 09.12.2026
EKMEK 15,00
SU 12,50
KDV 2,75
TOPLAM ₺27,50
NAKIT 50,00
PARA ÜSTÜ 22,50`);
    expect(g.amount).toBe(27.5);
    expect(g.currency).toBe("TRY");
    expect(g.date).toBe("2026-12-09");
  });

  it("préfère « net à payer » au sous-total", () => {
    const g = parseReceipt(`Café de Paris
Sous-total 18,00
TVA 1,80
Net à payer
19,80 €`);
    expect(g.amount).toBe(19.8);
    expect(g.currency).toBe("EUR");
  });

  it("repli sur le plus grand montant sans mot-clé", () => {
    const g = parseReceipt(`Taxi-brousse Tana - Antsirabe
Place 25 000`);
    expect(g.amount).toBe(25000);
  });
});
