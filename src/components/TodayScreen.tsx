import type { Summary } from "../budget";
import { categoryOf } from "../categories";
import { convert } from "../currency";
import { longDay, money, plain } from "../format";
import { Icon } from "../icons";
import type { Expense, RatesTable, Trip } from "../types";

interface Props {
  trip: Trip;
  expenses: Expense[];
  summary: Summary;
  today: string;
  rates?: RatesTable | null;
  onEdit: (e: Expense) => void;
}

/** L'écran du jour : ce qu'il reste à dépenser aujourd'hui en grand, puis le ticket des dépenses du jour. */
export function TodayScreen({ trip, expenses, summary: s, today, rates = null, onEdit }: Props) {
  const cur = trip.homeCurrency;
  const day = s.phase === "during" ? today : s.phase === "before" ? trip.startDate : trip.endDate;
  const items = expenses.filter((e) => e.date === day).sort((a, b) => a.createdAt - b.createdAt);
  const dayTotal = items.reduce((t, e) => t + e.amountHome, 0);

  const hero =
    s.phase === "during" && s.todayLeft != null
      ? { label: s.todayLeft < 0 ? "Dépassement du jour" : "Reste pour aujourd'hui", value: Math.abs(s.todayLeft), over: s.todayLeft < 0 }
      : s.phase === "before"
        ? { label: "Budget par jour", value: s.dailyPlanned, over: false }
        : { label: s.remaining < 0 ? "Dépassement du budget" : "Reste sur le budget", value: Math.abs(s.remaining), over: s.remaining < 0 };
  const heroLocal = trip.localCurrency !== cur ? convert(hero.value, cur, trip.localCurrency, rates, trip) : null;

  const spentShare = trip.budgetTotal > 0 ? Math.min(100, (s.spent / trip.budgetTotal) * 100) : 0;
  const margin = s.perDayFromNow != null ? s.perDayFromNow - s.dailyPlanned : null;

  return (
    <section className="today">
      <header className="today__head">
        <div>
          <p className="today__date">{s.phase === "during" ? capitalize(longDay(today)) : s.phase === "before" ? `Départ ${longDay(trip.startDate)}` : "Voyage terminé"}</p>
          <h1>{trip.name}</h1>
        </div>
        {s.phase === "during" && s.dayNumber != null && (
          <span className="chip">
            Jour {s.dayNumber} sur {s.days}
          </span>
        )}
      </header>

      <div className="slip">
        <div className={`slip__hero ${hero.over ? "is-over" : ""}`}>
          <p className="slip__hero-label">{hero.label}</p>
          <p className="slip__hero-value">{money(hero.value, cur)}</p>
          {heroLocal != null && <p className="slip__hero-local">soit environ {money(heroLocal, trip.localCurrency)}</p>}
        </div>
        <div className="slip__rule" />
        {items.length === 0 ? (
          <p className="slip__empty">{s.phase === "during" ? "Aucune dépense aujourd'hui. Touche + pour en ajouter une." : "Aucune dépense ce jour-là."}</p>
        ) : (
          <ul className="slip__lines" aria-label={`Dépenses du ${longDay(day)}`}>
            {items.map((e) => (
              <li key={e.id}>
                <button type="button" className="slip__line" data-expense={e.id} onClick={() => onEdit(e)}>
                  <span className="slip__icon">
                    <Icon name={e.category} size={20} />
                  </span>
                  <span className="slip__label">{e.note || categoryOf(e.category).label}</span>
                  <span className="slip__amount">
                    {money(e.amount, e.currency)}
                    {e.currency !== cur && <span className="slip__home">{money(e.amountHome, cur)}</span>}
                  </span>
                  <span className="slip__chev">
                    <Icon name="chev" size={16} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="slip__total">
          <span>Total du jour</span>
          <span>{money(s.phase === "during" ? s.todaySpent : dayTotal, cur)}</span>
        </p>
        {items.length > 0 && <p className="slip__hint">Touche une ligne pour la modifier.</p>}
      </div>

      <section aria-label="Le voyage" className="cards">
        <div className="card">
          <p className="card__label">Reste sur le voyage</p>
          <p className={`card__value ${s.remaining < 0 ? "is-over" : ""}`}>{money(s.remaining, cur)}</p>
          <div className="bar" role="img" aria-label={`${Math.round(spentShare)} % du budget dépensé`}>
            <span style={{ width: `${spentShare}%` }} />
          </div>
          <p className="card__note">
            {plain(s.spent)} dépensés sur {plain(trip.budgetTotal)}
          </p>
        </div>
        <div className="card">
          <p className="card__label">{s.phase === "during" ? "Ensuite, par jour" : "Prévu par jour"}</p>
          <p className="card__value">{money(s.phase === "during" ? (s.perDayFromNow ?? s.dailyPlanned) : s.dailyPlanned, cur)}</p>
          {s.phase === "during" && margin != null && Math.abs(margin) >= 1 && (
            <p className={`card__note card__note--strong ${margin < 0 ? "is-over" : "is-under"}`}>
              {margin > 0 ? `${plain(margin)} de plus que prévu\u00a0: tu as de la marge` : `${plain(-margin)} de moins que prévu\u00a0: ralentis un peu`}
            </p>
          )}
          {s.phase === "during" && s.perDayFromNow == null && <p className="card__note">Dernier jour du voyage.</p>}
        </div>
      </section>
    </section>
  );
}

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
