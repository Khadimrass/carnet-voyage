import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useState } from "react";
import { fetchRates } from "./currency";
import { db, getRates, getSetting, saveRates, setSetting } from "./db";
import type { RatesTable } from "./types";

const STALE_MS = 12 * 3600_000;

export function useRates() {
  const [rates, setRates] = useState<RatesTable | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "offline" | "error">("idle");

  const refresh = useCallback(async (force = false): Promise<boolean> => {
    const cached = (await getRates()) ?? null;
    if (cached) setRates(cached);
    if (!force && cached && Date.now() - cached.fetchedAt < STALE_MS) return true;
    if (!navigator.onLine) {
      setStatus("offline");
      return false;
    }
    setStatus("loading");
    try {
      const fresh = await fetchRates();
      await saveRates(fresh);
      setRates(fresh);
      setStatus("idle");
      return true;
    } catch {
      setStatus(cached ? "offline" : "error");
      return false;
    }
  }, []);

  useEffect(() => {
    refresh();
    const onOnline = () => refresh();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [refresh]);

  return { rates, status, refresh };
}

export function useActiveTrip() {
  const trips = useLiveQuery(() => db.trips.orderBy("startDate").reverse().toArray(), []);
  const storedId = useLiveQuery(() => getSetting<number>("activeTripId"), []);
  const activeId = storedId ?? trips?.[0]?.id ?? null;
  const trip = trips?.find((t) => t.id === activeId) ?? trips?.[0] ?? null;
  const expenses = useLiveQuery(() => (trip?.id ? db.expenses.where("tripId").equals(trip.id).toArray() : []), [trip?.id]);
  const setActive = useCallback((id: number) => setSetting("activeTripId", id), []);
  return { trips, trip, expenses: expenses ?? [], setActive, loading: trips === undefined };
}
