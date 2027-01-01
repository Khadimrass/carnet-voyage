import { useCallback, useEffect, useMemo, useState } from "react";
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
import { t, titrer, useLangue } from "./langue";

type Tab = "today" | "list" | "report" | "trips";
type Sheet = { kind: "expense"; expense: Expense | null } | { kind: "trip"; trip: Trip | null } | null;

const tabs = (): [Tab, string, IconName][] => [
  ["today", t("Aujourd'hui", "Today"), "today"],
  ["list", t("Dépenses", "Expenses"), "list"],
  ["report", t("Bilan", "Report"), "chart"],
  ["trips", t("Voyages", "Trips"), "trips"],
];

export default function App() {
  useLangue();
  const [tab, setTab] = useState<Tab>("today");
  const ecran = tab === "today" ? null : tabs().find(([id]) => id === tab)![1];
  useEffect(() =>
    titrer(
      ecran ? `${ecran} | Carnet de voyage` : t("Carnet de voyage", "Carnet de voyage: travel expenses"),
      t("Note tes dépenses de voyage hors ligne, dans toutes les devises, et sache chaque jour combien il te reste.", "Note your travel expenses offline, in any currency, and know every day how much you have left."),
    ),
  );
  const { rates, status, refresh } = useRates();
  const { trips, trip, expenses, setActive, loading } = useActiveTrip();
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
        <main>
          <TripForm rates={rates} welcome onSaved={() => setTab("today")} />
        </main>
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
        <main>
          <ExpenseForm key={sheet.expense?.id ?? "new"} trip={trip} rates={rates} existing={sheet.expense} onDone={close} />
        </main>
      </div>
    );
  }
  if (sheet?.kind === "trip") {
    return (
      <div className="app">
        <Petals />
        <main>
          <TripForm key={sheet.trip?.id ?? "new"} initial={sheet.trip ?? undefined} rates={rates} onSaved={() => close({ text: sheet.trip ? t("Voyage modifié", "Trip updated") : t("Voyage créé", "Trip created") })} onCancel={() => close()} onDeleted={() => close({ text: t("Voyage supprimé", "Trip deleted") })} />
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <Petals />
      <main className="main">
        {status === "offline" && <p className="offline">{t("Hors ligne : tout fonctionne, les derniers taux enregistrés sont utilisés.", "Offline: everything works, the last saved rates are used.")}</p>}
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
            onEdit={(trip) => open({ kind: "trip", trip })}
          />
        )}
      </main>

      <div role="status">{toast && <Toast key={toast.text} data={toast} onClose={closeToast} />}</div>

      <nav className="tabbar" aria-label="Navigation">
        {tabs().slice(0, 2).map(([id, label, icon]) => (
          <TabButton key={id} on={tab === id} label={label} icon={icon} onClick={() => setTab(id)} />
        ))}
        <button type="button" className="act fab" aria-label={t("Ajouter une dépense", "Add an expense")} onClick={() => editExpense(null)}>
          <Icon name="plus" size={28} stroke={2.4} />
        </button>
        {tabs().slice(2).map(([id, label, icon]) => (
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
