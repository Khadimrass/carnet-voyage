import type { CategoryId, Expense, Trip } from "./types";
import { t } from "./langue";

const DAY = 86_400_000;

export function parseDay(d: string): number {
  const [y, m, day] = d.split("-").map(Number);
  return Date.UTC(y, m - 1, day);
}

export function toDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function todayString(now = new Date()): string {
  return toDay(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function tripDays(trip: Pick<Trip, "startDate" | "endDate">): number {
  return Math.max(1, Math.round((parseDay(trip.endDate) - parseDay(trip.startDate)) / DAY) + 1);
}

export function daysOfTrip(trip: Pick<Trip, "startDate" | "endDate">): string[] {
  const start = parseDay(trip.startDate);
  return Array.from({ length: tripDays(trip) }, (_, i) => toDay(start + i * DAY));
}

export type Phase = "before" | "during" | "after";

export interface Summary {
  phase: Phase;
  days: number;
  dayNumber: number | null; // jour en cours (1..days) pendant le voyage
  daysLeft: number; // jours restants, aujourd'hui compris
  spent: number;
  remaining: number;
  dailyPlanned: number;
  todaySpent: number;
  todayAllowance: number | null; // ce qu'on peut dépenser aujourd'hui pour tenir le budget
  todayLeft: number | null;
  perDayFromNow: number | null; // budget restant réparti sur les jours restants (après aujourd'hui compris)
  averagePerDay: number | null;
  projectedTotal: number | null;
  byDay: Record<string, number>;
  byCategory: Partial<Record<CategoryId, number>>;
  cash: number;
  card: number;
}

export function summarize(trip: Trip, expenses: Expense[], today: string): Summary {
  const days = tripDays(trip);
  const now = parseDay(today);
  const start = parseDay(trip.startDate);
  const end = parseDay(trip.endDate);
  const phase: Phase = now < start ? "before" : now > end ? "after" : "during";

  const byDay: Record<string, number> = {};
  const byCategory: Partial<Record<CategoryId, number>> = {};
  let spent = 0;
  let cash = 0;
  let onTheRoad = 0; // dépensé pendant le voyage, jusqu'à aujourd'hui
  let card = 0;
  for (const e of expenses) {
    spent += e.amountHome;
    if (e.date >= trip.startDate && e.date <= trip.endDate && e.date <= today) onTheRoad += e.amountHome;
    byDay[e.date] = (byDay[e.date] ?? 0) + e.amountHome;
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amountHome;
    if (e.payment === "cash") cash += e.amountHome;
    else card += e.amountHome;
  }

  const dailyPlanned = trip.budgetTotal / days;
  const remaining = trip.budgetTotal - spent;
  const todaySpent = byDay[today] ?? 0;

  if (phase !== "during") {
    const elapsed = phase === "after" ? days : 0;
    return {
      phase, days, dayNumber: null, daysLeft: phase === "before" ? days : 0, spent, remaining, dailyPlanned, todaySpent,
      todayAllowance: null, todayLeft: null,
      perDayFromNow: phase === "before" ? remaining / days : null,
      averagePerDay: elapsed ? onTheRoad / elapsed : null,
      projectedTotal: phase === "after" ? spent : null,
      byDay, byCategory, cash, card,
    };
  }

  const dayNumber = Math.round((now - start) / DAY) + 1;
  const daysLeft = days - dayNumber + 1;
  const spentBeforeToday = spent - todaySpent;
  const todayAllowance = (trip.budgetTotal - spentBeforeToday) / daysLeft;
  const averagePerDay = onTheRoad / dayNumber;
  return {
    phase, days, dayNumber, daysLeft, spent, remaining, dailyPlanned, todaySpent,
    todayAllowance,
    todayLeft: todayAllowance - todaySpent,
    perDayFromNow: daysLeft > 1 ? remaining / (daysLeft - 1) : null,
    averagePerDay,
    // Projection : ce qui est payé avant le départ ou d'avance compte une fois, le reste suit
    // le rythme moyen observé depuis le début du voyage.
    projectedTotal: spent - onTheRoad + averagePerDay * days,
    byDay, byCategory, cash, card,
  };
}

/** Lignes CSV : Excel attend « ; » et la virgule décimale en français, « , » et le point en anglais. */
export function toCsv(trip: Trip, expenses: Expense[], categoryLabel: (c: CategoryId) => string): string {
  const sep = t(";", ",");
  const head = t(["date", "catégorie", "note", "montant", "devise", `montant_${trip.homeCurrency}`, "paiement"], ["date", "category", "note", "amount", "currency", `amount_${trip.homeCurrency}`, "payment"]);
  const number = (v: string) => t(v.replace(".", ","), v);
  const esc = (v: string) => (v.includes(sep) || /["\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = [...expenses]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((e) =>
      [e.date, categoryLabel(e.category), e.note, number(String(e.amount)), e.currency, number(e.amountHome.toFixed(2)), e.payment === "cash" ? t("espèces", "cash") : t("carte", "card")].map(esc).join(sep),
    );
  return [head.join(sep), ...rows].join("\n");
}
