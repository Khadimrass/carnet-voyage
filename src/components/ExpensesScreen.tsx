import { useState } from "react";
import { categories, categoryOf } from "../categories";
import { longDay, money, plain } from "../format";
import { Icon } from "../icons";
import type { CategoryId, Expense, Trip } from "../types";
import { todayString } from "../budget";
import { t } from "../langue";
import { Langues } from "./Langues";

interface Props {
  trip: Trip;
  expenses: Expense[];
  onEdit: (e: Expense) => void;
}

/** Toutes les dépenses du voyage, rangées par jour, avec un filtre par catégorie. */
export function ExpensesScreen({ trip, expenses, onEdit }: Props) {
  const [filter, setFilter] = useState<CategoryId | null>(null);
  const cur = trip.homeCurrency;
  const used = categories().filter((c) => expenses.some((e) => e.category === c.id));
  const shown = filter ? expenses.filter((e) => e.category === filter) : expenses;
  const total = shown.reduce((sum, e) => sum + e.amountHome, 0);
  const days = Array.from(new Set(shown.map((e) => e.date))).sort().reverse();
  const today = todayString();

  return (
    <section className="list">
      <header className="page-head">
        <div className="page-head__row">
          <h1>{t("Dépenses", "Expenses")}</h1>
          <Langues />
        </div>
        <p>
          {shown.length === 0 ? t("Aucune dépense pour l'instant.", "No expenses yet.") : t(`${shown.length} dépense${shown.length > 1 ? "s" : ""}, ${plain(total)} ${cur} au total`, `${shown.length} expense${shown.length > 1 ? "s" : ""}, ${plain(total)} ${cur} in total`)}
        </p>
      </header>

      {used.length > 1 && (
        <div className="chips" role="group" aria-label={t("Filtrer par catégorie", "Filter by category")}>
          <button type="button" className={`act chip-btn ${filter == null ? "is-on" : ""}`} aria-pressed={filter == null} onClick={() => setFilter(null)}>
            {t("Tout", "All")}
          </button>
          {used.map((c) => (
            <button key={c.id} type="button" className={`act chip-btn ${filter === c.id ? "is-on" : ""}`} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>
              {c.short}
            </button>
          ))}
        </div>
      )}

      {expenses.length === 0 && <p className="empty">{t("Touche le bouton + en bas pour noter ta première dépense.", "Tap the + button below to note your first expense.")}</p>}

      {days.map((d) => {
        const items = shown.filter((e) => e.date === d).sort((a, b) => b.createdAt - a.createdAt);
        return (
          <section key={d} className="day">
            <h2 className="day__head">
              <span>{d === today ? `${t("Aujourd'hui", "Today")}, ${longDay(d).replace(/^\S+ /, "")}` : capitalize(longDay(d))}</span>
              <span>{money(items.reduce((sum, e) => sum + e.amountHome, 0), cur)}</span>
            </h2>
            <div className="panel">
              {items.map((e) => (
                <button key={e.id} type="button" className="act row" data-expense={e.id} onClick={() => onEdit(e)}>
                  <span className={`tile tile--${categoryOf(e.category).tone}`}>
                    <Icon name={e.category} size={20} />
                  </span>
                  <span className="row__main">
                    <span className="row__title">{e.note || categoryOf(e.category).label}</span>
                    <span className="row__sub">{e.payment === "cash" ? t("Espèces", "Cash") : t("Carte", "Card")}</span>
                  </span>
                  <span className="row__amount">{money(e.amount, e.currency)}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </section>
  );
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
