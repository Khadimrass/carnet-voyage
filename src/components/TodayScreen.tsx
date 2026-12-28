import type { Summary } from "../budget";
import { categoryOf } from "../categories";
import { convert } from "../currency";
import { longDay, money, plain } from "../format";
import { Icon } from "../icons";
import type { Expense, RatesTable, Trip } from "../types";
import { t } from "../langue";
import { Langues } from "./Langues";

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
  const dayTotal = items.reduce((sum, e) => sum + e.amountHome, 0);

  const hero =
    s.phase === "during" && s.todayLeft != null
      ? { label: s.todayLeft < 0 ? t("Dépassement du jour", "Over for today") : t("Reste pour aujourd'hui", "Left for today"), value: Math.abs(s.todayLeft), over: s.todayLeft < 0 }
      : s.phase === "before"
        ? { label: t("Budget par jour", "Budget per day"), value: s.dailyPlanned, over: false }
        : { label: s.remaining < 0 ? t("Dépassement du budget", "Over budget") : t("Reste sur le budget", "Left in the budget"), value: Math.abs(s.remaining), over: s.remaining < 0 };
  const heroLocal = trip.localCurrency !== cur ? convert(hero.value, cur, trip.localCurrency, rates, trip) : null;

  const spentShare = trip.budgetTotal > 0 ? Math.min(100, (s.spent / trip.budgetTotal) * 100) : 0;
  const margin = s.perDayFromNow != null ? s.perDayFromNow - s.dailyPlanned : null;

  return (
    <section className="today">
      <header className="today__head">
        <div>
          <p className="today__date">{s.phase === "during" ? capitalize(longDay(today)) : s.phase === "before" ? t(`Départ ${longDay(trip.startDate)}`, `Leaving ${longDay(trip.startDate)}`) : t("Voyage terminé", "Trip over")}</p>
          <h1>{trip.name}</h1>
        </div>
        <div className="today__side">
          <Langues />
          {s.phase === "during" && s.dayNumber != null && (
            <span className="chip">
              {t(`Jour ${s.dayNumber} sur ${s.days}`, `Day ${s.dayNumber} of ${s.days}`)}
            </span>
          )}
        </div>
      </header>

      <div className="slip">
        <div className={`slip__hero ${hero.over ? "is-over" : ""}`}>
          <p className="slip__hero-label">{hero.label}</p>
          <p className="slip__hero-value">{money(hero.value, cur)}</p>
          {heroLocal != null && <p className="slip__hero-local">{t("soit environ", "about")} {money(heroLocal, trip.localCurrency)}</p>}
        </div>
        <div className="slip__rule" />
        {items.length === 0 ? (
          <p className="slip__empty">{s.phase === "during" ? t("Aucune dépense aujourd'hui. Touche + pour en ajouter une.", "No expenses today. Tap + to add one.") : t("Aucune dépense ce jour-là.", "No expenses that day.")}</p>
        ) : (
          <ul className="slip__lines" aria-label={t(`Dépenses du ${longDay(day)}`, `Expenses for ${longDay(day)}`)}>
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
          <span>{t("Total du jour", "Day's total")}</span>
          <span>{money(s.phase === "during" ? s.todaySpent : dayTotal, cur)}</span>
        </p>
        {items.length > 0 && <p className="slip__hint">{t("Touche une ligne pour la modifier.", "Tap a line to edit it.")}</p>}
      </div>

      <section aria-label={t("Le voyage", "The trip")} className="cards">
        <div className="card">
          <p className="card__label">{t("Reste sur le voyage", "Left for the trip")}</p>
          <p className={`card__value ${s.remaining < 0 ? "is-over" : ""}`}>{money(s.remaining, cur)}</p>
          <div className="bar" role="img" aria-label={t(`${Math.round(spentShare)} % du budget dépensé`, `${Math.round(spentShare)}% of the budget spent`)}>
            <span style={{ width: `${spentShare}%` }} />
          </div>
          <p className="card__note">
            {t(`${plain(s.spent)} dépensés sur ${plain(trip.budgetTotal)}`, `${plain(s.spent)} spent out of ${plain(trip.budgetTotal)}`)}
          </p>
        </div>
        <div className="card">
          <p className="card__label">{s.phase === "during" ? t("Ensuite, par jour", "Then, per day") : t("Prévu par jour", "Planned per day")}</p>
          <p className="card__value">{money(s.phase === "during" ? (s.perDayFromNow ?? s.dailyPlanned) : s.dailyPlanned, cur)}</p>
          {s.phase === "during" && margin != null && Math.abs(margin) >= 1 && (
            <p className={`card__note card__note--strong ${margin < 0 ? "is-over" : "is-under"}`}>
              {margin > 0 ? t(`${plain(margin)} de plus que prévu\u00a0: tu as de la marge`, `${plain(margin)} more than planned: you have room`) : t(`${plain(-margin)} de moins que prévu\u00a0: ralentis un peu`, `${plain(-margin)} less than planned: slow down a little`)}
            </p>
          )}
          {s.phase === "during" && s.perDayFromNow == null && <p className="card__note">{t("Dernier jour du voyage.", "Last day of the trip.")}</p>}
        </div>
      </section>
    </section>
  );
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
