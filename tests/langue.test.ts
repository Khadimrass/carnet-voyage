import { afterEach, describe, expect, it } from "vitest";
import { changerLangue, deviner, t } from "../src/langue";
import { toCsv } from "../src/budget";
import { categories, categoryOf } from "../src/categories";
import { countryName, currencyName, money, plain, typedNumber } from "../src/format";
import type { Expense, Trip } from "../src/types";

afterEach(() => changerLangue("fr"));

describe("la langue", () => {
  it("suit l'adresse, puis le choix gardé, puis le navigateur", () => {
    expect(deviner("?lang=en", "fr", "fr-FR")).toBe("en");
    expect(deviner("", "fr", "en-US")).toBe("fr");
    expect(deviner("", null, "fr-SN")).toBe("fr");
    expect(deviner("", null, "tr-TR")).toBe("en");
    expect(deviner("?lang=xx", "autre", "de")).toBe("en");
  });
  it("change le texte, l'attribut de la page et le choix gardé", () => {
    changerLangue("en");
    expect(t("oui", "yes")).toBe("yes");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("langue")).toBe("en");
    changerLangue("fr");
    expect(t("oui", "yes")).toBe("oui");
  });
});

describe("en anglais", () => {
  it("écrit les noms, les nombres et les montants", () => {
    changerLangue("en");
    expect(countryName("SN")).toBe("Senegal");
    expect(currencyName("MGA")).toBe("Malagasy Ariary");
    expect(plain(8911)).toBe("8,911");
    expect(money(12.5, "EUR")).toBe("€12.50");
    expect(categoryOf("courses").short).toBe("Groceries");
  });

  it("lit les nombres tapés selon la langue", () => {
    expect([typedNumber("9 000"), typedNumber("12,5"), typedNumber("12,500")]).toEqual([9000, 12.5, 12.5]);
    changerLangue("en");
    expect([typedNumber("9,000"), typedNumber("1,250,000"), typedNumber("12.5"), typedNumber("12,5")]).toEqual([9000, 1250000, 12.5, 12.5]);
  });

  it("garde les mêmes catégories, donc les mêmes dépenses", () => {
    const fr = categories().map((c) => c.id);
    changerLangue("en");
    expect(categories().map((c) => c.id)).toEqual(fr);
  });

  it("exporte un CSV à la virgule, que l'Excel anglais ouvre en colonnes", () => {
    changerLangue("en");
    const trip = { homeCurrency: "TRY" } as Trip;
    const e = { date: "2027-05-25", category: "repas", note: "Lunch, market", amount: 1000, currency: "MGA", amountHome: 10, payment: "cash", createdAt: 0 } as Expense;
    expect(toCsv(trip, [e], (c) => categoryOf(c).label).split("\n")).toEqual(["date,category,note,amount,currency,amount_TRY,payment", '2027-05-25,Meals,"Lunch, market",1000,MGA,10.00,cash']);
  });
});
