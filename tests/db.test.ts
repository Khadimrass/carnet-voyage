import { beforeEach, describe, expect, it } from "vitest";
import { db, deleteTrip, exportBackup, importBackup } from "../src/db";
import type { Trip } from "../src/types";

const trip: Trip = {
  name: "Madagascar", destination: "MG", startDate: "2027-05-25", endDate: "2027-05-31",
  homeCurrency: "TRY", localCurrency: "MGA", budgetTotal: 7000, categoryPlan: {}, localPerHome: null, createdAt: 1,
};

beforeEach(async () => {
  await db.trips.clear();
  await db.expenses.clear();
});

describe("base locale", () => {
  it("supprime un voyage avec ses dépenses", async () => {
    const id = (await db.trips.add(trip)) as number;
    await db.expenses.add({ tripId: id, amount: 1, currency: "MGA", homePerUnit: 0.01, amountHome: 0.01, category: "repas", date: "2027-05-25", note: "", payment: "cash", fromReceipt: false, createdAt: 1 });
    await deleteTrip(id);
    expect(await db.trips.count()).toBe(0);
    expect(await db.expenses.count()).toBe(0);
  });

  it("sauvegarde puis restaure sans écraser", async () => {
    const id = (await db.trips.add(trip)) as number;
    await db.expenses.bulkAdd([1, 2].map((n) => ({ tripId: id, amount: n, currency: "MGA", homePerUnit: 0.01, amountHome: n / 100, category: "repas" as const, date: "2027-05-25", note: "", payment: "cash" as const, fromReceipt: false, createdAt: n })));
    const backup = JSON.parse(JSON.stringify(await exportBackup()));
    const res = await importBackup(backup);
    expect(res).toEqual({ trips: 1, expenses: 2 });
    expect(await db.trips.count()).toBe(2);
    const trips = await db.trips.toArray();
    const restoredId = trips.find((t) => t.id !== id)!.id!;
    expect(await db.expenses.where("tripId").equals(restoredId).count()).toBe(2);
  });

  it("refuse un fichier qui n'est pas une sauvegarde", async () => {
    await expect(importBackup({ foo: 1 })).rejects.toThrow("sauvegarde");
  });
});
