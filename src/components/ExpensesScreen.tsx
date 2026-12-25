import { useState } from "react";
import { CATEGORIES, categoryOf } from "../categories";
import { longDay, money, plain } from "../format";
import { Icon } from "../icons";
import type { CategoryId, Expense, Trip } from "../types";
import { todayString } from "../budget";

interface Props {
  trip: Trip;
  expenses: Expense[];
  onEdit: (e: Expense) => void;
}

/** Toutes les dépenses du voyage, rangées par jour, avec un filtre par catégorie. */
export function ExpensesScreen({ trip, expenses, onEdit }: Props) {
  const [filter, setFilter] = useState<CategoryId | null>(null);
  const cur = trip.homeCurrency;
  const used = CATEGORIES.filter((c) => expenses.some((e) => e.category === c.id));
  const shown = filter ? expenses.filter((e) => e.category === filter) : expenses;
  const total = shown.reduce((t, e) => t + e.amountHome, 0);
  const days = Array.from(new Set(shown.map((e) => e.date))).sort().reverse();
  const today = todayString();

  return (
    <section className="list">
      <header className="page-head">
        <h1>Dépenses</h1>
        <p>
          {shown.length === 0 ? "Aucune dépense pour l'instant." : `${shown.length} dépense${shown.length > 1 ? "s" : ""}, ${plain(total)} ${cur} au total`}
        </p>
      </header>

      {used.length > 1 && (
        <div className="chips" role="group" aria-label="Filtrer par catégorie">
          <button type="button" className={`act chip-btn ${filter == null ? "is-on" : ""}`} aria-pressed={filter == null} onClick={() => setFilter(null)}>
            Tout
          </button>
          {used.map((c) => (
            <button key={c.id} type="button" className={`act chip-btn ${filter === c.id ? "is-on" : ""}`} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>
              {c.short}
            </button>
          ))}
        </div>
      )}

      {expenses.length === 0 && <p className="empty">Touche le bouton + en bas pour noter ta première dépense.</p>}

      {days.map((d) => {
        const items = shown.filter((e) => e.date === d).sort((a, b) => b.createdAt - a.createdAt);
        return (
          <section key={d} className="day">
            <h2 className="day__head">
              <span>{d === today ? `Aujourd'hui, ${longDay(d).replace(/^\S+ /, "")}` : capitalize(longDay(d))}</span>
              <span>{money(items.reduce((t, e) => t + e.amountHome, 0), cur)}</span>
            </h2>
            <div className="panel">
              {items.map((e) => (
                <button key={e.id} type="button" className="act row" data-expense={e.id} onClick={() => onEdit(e)}>
                  <span className={`tile tile--${categoryOf(e.category).tone}`}>
                    <Icon name={e.category} size={20} />
                  </span>
                  <span className="row__main">
                    <span className="row__title">{e.note || categoryOf(e.category).label}</span>
                    <span className="row__sub">{e.payment === "cash" ? "Espèces" : "Carte"}</span>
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

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
