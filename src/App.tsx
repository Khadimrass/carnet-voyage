import { useCallback, useMemo, useState } from "react";
import { summarize, todayString } from "./budget";
import { ExpenseForm } from "./components/ExpenseForm";
import { ExpensesScreen } from "./components/ExpensesScreen";
import { Petals } from "./components/Petals";
import { ReportScreen } from "./components/ReportScreen";
import { Toast, type ToastData } from "./components/Toast";
import { TodayScreen } from "./components/TodayScreen";
import { TripForm } from "./components/TripForm";
import { TripsScreen } from "./components/TripsScreen";
import { Icon, type IconName } from "./icons";
import { morph } from "./morph";
import type { Expense, Trip } from "./types";
import { useActiveTrip, useRates } from "./useAppData";

type Tab = "today" | "list" | "report" | "trips";
type Sheet = { kind: "expense"; expense: Expense | null } | { kind: "trip"; trip: Trip | null } | null;

const TABS: [Tab, string, IconName][] = [
  ["today", "Aujourd'hui", "today"],
  ["list", "Dépenses", "list"],
  ["report", "Bilan", "chart"],
  ["trips", "Voyages", "trips"],
];

export default function App() {
  const { rates, status, refresh } = useRates();
  const { trips, trip, expenses, setActive, loading } = useActiveTrip();
  const [tab, setTab] = useState<Tab>("today");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const today = todayString();
  const summary = useMemo(() => (trip ? summarize(trip, expenses, today) : null), [trip, expenses, today]);

  if (loading) return <div className="app" />;

  // Premier lancement : création du premier voyage, sans barre de navigation.
  if (!trip) {
    return (
      <div className="app">
        <Petals />
        <TripForm rates={rates} welcome onSaved={() => setTab("today")} />
      </div>
    );
  }

  // L'élément touché grandit en écran, et l'écran redevient cet élément à la fermeture.
  const open = (s: Sheet) =>
    morph(
      originOf(s),
      () => {
        setToast(null);
        setSheet(s);
      },
      ".screen",
    );
  const editExpense = (e: Expense | null) => open({ kind: "expense", expense: e });
  const close = (done?: ToastData) =>
    morph(
      ".screen",
      () => {
        setSheet(null);
        if (done) setToast(done);
      },
      originOf(sheet),
    );

  if (sheet?.kind === "expense") {
    return (
      <div className="app">
        <Petals />
        <ExpenseForm key={sheet.expense?.id ?? "new"} trip={trip} rates={rates} existing={sheet.expense} onDone={close} />
      </div>
    );
  }
  if (sheet?.kind === "trip") {
    return (
      <div className="app">
        <Petals />
        <TripForm key={sheet.trip?.id ?? "new"} initial={sheet.trip ?? undefined} rates={rates} onSaved={() => close({ text: sheet.trip ? "Voyage modifié" : "Voyage créé" })} onCancel={() => close()} onDeleted={() => close({ text: "Voyage supprimé" })} />
      </div>
    );
  }

  return (
    <div className="app">
      <Petals />
      <main className="main">
        {status === "offline" && <p className="offline">Hors ligne : tout fonctionne, les derniers taux enregistrés sont utilisés.</p>}
        {tab === "today" && summary && <TodayScreen trip={trip} expenses={expenses} summary={summary} today={today} rates={rates} onEdit={editExpense} />}
        {tab === "list" && <ExpensesScreen trip={trip} expenses={expenses} onEdit={editExpense} />}
        {tab === "report" && summary && <ReportScreen trip={trip} expenses={expenses} summary={summary} today={today} />}
        {tab === "trips" && (
          <TripsScreen
            trips={trips ?? []}
            active={trip}
            rates={rates}
            ratesStatus={status}
            onRefreshRates={() => refresh(true)}
            onSelect={(id) => {
              setActive(id);
              setTab("today");
            }}
            onEdit={(t) => open({ kind: "trip", trip: t })}
          />
        )}
      </main>

      <div role="status">{toast && <Toast key={toast.text} data={toast} onClose={closeToast} />}</div>

      <nav className="tabbar" aria-label="Navigation">
        {TABS.slice(0, 2).map(([id, label, icon]) => (
          <TabButton key={id} on={tab === id} label={label} icon={icon} onClick={() => setTab(id)} />
        ))}
        <button type="button" className="act fab" aria-label="Ajouter une dépense" onClick={() => editExpense(null)}>
          <Icon name="plus" size={28} stroke={2.4} />
        </button>
        {TABS.slice(2).map(([id, label, icon]) => (
          <TabButton key={id} on={tab === id} label={label} icon={icon} onClick={() => setTab(id)} />
        ))}
      </nav>
    </div>
  );
}

/** L'élément de l'écran principal d'où part (et où revient) l'animation. */
function originOf(s: Sheet): string {
  if (s?.kind === "expense") return s.expense?.id ? `[data-expense="${s.expense.id}"]` : ".fab";
  return s?.trip ? ".hero-card" : "[data-new-trip]";
}

function TabButton({ on, label, icon, onClick }: { on: boolean; label: string; icon: IconName; onClick: () => void }) {
  return (
    <button type="button" className={`tab ${on ? "is-on" : ""}`} aria-current={on ? "page" : undefined} onClick={onClick}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}
