import { describe, expect, it } from "vitest";
import { daysOfTrip, summarize, toCsv, tripDays } from "../src/budget";
import type { Expense, Trip } from "../src/types";

const trip: Trip = {
  id: 1, name: "Madagascar", destination: "MG", startDate: "2027-05-25", endDate: "2027-05-31",
  homeCurrency: "TRY", localCurrency: "MGA", budgetTotal: 7000, categoryPlan: {}, localPerHome: null, createdAt: 0,
};

const exp = (date: string, amountHome: number, extra: Partial<Expense> = {}): Expense => ({
  tripId: 1, amount: amountHome * 100, currency: "MGA", homePerUnit: 0.01, amountHome, category: "repas",
  date, note: "", payment: "cash", fromReceipt: false, createdAt: 0, ...extra,
});

describe("budget", () => {
  it("compte les jours du voyage, bornes comprises", () => {
    expect(tripDays(trip)).toBe(7);
    expect(daysOfTrip(trip)).toHaveLength(7);
    expect(daysOfTrip(trip)[6]).toBe("2027-05-31");
  });

  it("avant le départ : budget réparti sur tout le voyage", () => {
    const s = summarize(trip, [], "2027-05-20");
    expect(s.phase).toBe("before");
    expect(s.dailyPlanned).toBe(1000);
    expect(s.perDayFromNow).toBe(1000);
  });

  it("pendant : ce qu'il reste pour aujourd'hui tient compte des jours passés", () => {
    // Jour 3 : 2 jours déjà passés avec 3000 dépensés, 200 aujourd'hui.
    const s = summarize(trip, [exp("2027-05-25", 1500), exp("2027-05-26", 1500), exp("2027-05-27", 200, { payment: "card" })], "2027-05-27");
    expect(s.dayNumber).toBe(3);
    expect(s.daysLeft).toBe(5);
    expect(s.todayAllowance).toBe((7000 - 3000) / 5); // 800
    expect(s.todayLeft).toBe(600);
    expect(s.remaining).toBe(3800);
    expect(s.perDayFromNow).toBe(3800 / 4);
    expect(s.cash).toBe(3000);
    expect(s.card).toBe(200);
    expect(Math.round(s.projectedTotal!)).toBe(Math.round((3200 / 3) * 7));
  });

  it("une dépense payée avant le départ ne gonfle pas le rythme quotidien", () => {
    // Hôtel réglé en avance : 3000. Puis 500 par jour pendant deux jours.
    const s = summarize(trip, [exp("2027-04-10", 3000), exp("2027-05-25", 500), exp("2027-05-26", 500)], "2027-05-26");
    expect(s.averagePerDay).toBe(500);
    expect(s.projectedTotal).toBe(3000 + 500 * 7);
    expect(s.spent).toBe(4000);
  });

  it("après le retour : total final", () => {
    const s = summarize(trip, [exp("2027-05-25", 6000)], "2027-06-02");
    expect(s.phase).toBe("after");
    expect(s.projectedTotal).toBe(6000);
  });

  it("export CSV avec point-virgule et échappement", () => {
    const csv = toCsv(trip, [exp("2027-05-25", 10, { note: 'Taxi; "aéroport"' })], () => "Repas");
    expect(csv.split("\n")[1]).toBe('2027-05-25;Repas;"Taxi; ""aéroport""";1000;MGA;10,00;espèces');
    // Un point serait lu comme du texte par l'Excel français, et la colonne ne s'additionnerait pas.
    expect(toCsv(trip, [exp("2027-05-25", 10, { amount: 12.5 })], () => "Repas").split("\n")[1]).toContain(";12,5;MGA;10,00;");
  });
});
