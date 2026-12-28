import Dexie, { type EntityTable } from "dexie";
import type { Expense, RatesTable, Trip } from "./types";
import { t } from "./langue";

interface Setting {
  key: string;
  value: unknown;
}

/** Base locale du téléphone (IndexedDB) : tout fonctionne sans réseau et rien ne quitte l'appareil. */
export const db = new Dexie("carnet-voyage") as Dexie & {
  trips: EntityTable<Trip, "id">;
  expenses: EntityTable<Expense, "id">;
  settings: EntityTable<Setting, "key">;
};

db.version(1).stores({
  trips: "++id, startDate",
  expenses: "++id, tripId, date, [tripId+date]",
  settings: "key",
});

export async function getSetting<T>(key: string): Promise<T | undefined> {
  return (await db.settings.get(key))?.value as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value });
}

export const getRates = () => getSetting<RatesTable>("rates");
export const saveRates = (t: RatesTable) => setSetting("rates", t);

export async function deleteTrip(id: number): Promise<void> {
  await db.transaction("rw", db.trips, db.expenses, async () => {
    await db.expenses.where("tripId").equals(id).delete();
    await db.trips.delete(id);
  });
}

export interface Backup {
  app: "carnet-voyage";
  version: 1;
  exportedAt: string;
  trips: Trip[];
  expenses: Expense[];
}

export async function exportBackup(): Promise<Backup> {
  return {
    app: "carnet-voyage",
    version: 1,
    exportedAt: new Date().toISOString(),
    trips: await db.trips.toArray(),
    expenses: await db.expenses.toArray(),
  };
}

/** Restaure une sauvegarde : les voyages sont ajoutés (jamais écrasés), avec de nouveaux identifiants. */
export async function importBackup(data: unknown): Promise<{ trips: number; expenses: number }> {
  const b = data as Backup;
  if (!b || b.app !== "carnet-voyage" || !Array.isArray(b.trips) || !Array.isArray(b.expenses)) {
    throw new Error(t("Ce fichier n'est pas une sauvegarde du carnet.", "This file is not a backup of this app."));
  }
  let expenses = 0;
  await db.transaction("rw", db.trips, db.expenses, async () => {
    for (const trip of b.trips) {
      const { id: oldId, ...rest } = trip;
      const newId = await db.trips.add(rest as Trip);
      const items = b.expenses.filter((e) => e.tripId === oldId).map(({ id: _id, ...e }) => ({ ...e, tripId: newId as number }));
      await db.expenses.bulkAdd(items as Expense[]);
      expenses += items.length;
    }
  });
  return { trips: b.trips.length, expenses };
}
