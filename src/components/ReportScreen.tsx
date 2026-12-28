import { daysOfTrip, type Summary, toCsv } from "../budget";
import { categories, categoryOf } from "../categories";
import { download, locale, money, plain } from "../format";
import { Icon } from "../icons";
import { usePhase } from "../usePhase";
import { ActionButton } from "./ActionButton";
import type { Expense, Trip } from "../types";
import { t } from "../langue";
import { Langues } from "./Langues";

interface Props {
  trip: Trip;
  expenses: Expense[];
  summary: Summary;
  today: string;
}

export function ReportScreen({ trip, expenses, summary: s, today }: Props) {
  const cur = trip.homeCurrency;
  const [phase, run] = usePhase(2000);
  const days = daysOfTrip(trip);
  const maxDay = Math.max(s.dailyPlanned, ...days.map((d) => s.byDay[d] ?? 0)) * 1.12 || 1;
  const planPct = (s.dailyPlanned / maxDay) * 100;
  const hasFuture = days.some((d) => d > today);
  const cats = categories().map((c) => ({ ...c, spent: s.byCategory[c.id] ?? 0 }))
    .filter((c) => c.spent > 0)
    .sort((a, b) => b.spent - a.spent);
  const maxCat = Math.max(...cats.map((c) => c.spent), 1);
  const cashPct = s.spent > 0 ? Math.round((s.cash / s.spent) * 100) : 0;
  const month = new Date(`${days[0]}T12:00:00`).toLocaleDateString(locale(), { month: "long" });

  return (
    <section className="report">
      <header className="page-head">
        <div className="page-head__row">
          <h1>{t("Bilan", "Report")}</h1>
          <Langues />
        </div>
      </header>

      <section className="panel panel--pad">
        <h2 className="panel__title">{t("Jour par jour", "Day by day")}</h2>
        <p className="panel__sub">
          {s.averagePerDay != null ? t(`Moyenne ${plain(s.averagePerDay)} ${cur} par jour, pour ${plain(s.dailyPlanned)} prévus`, `Average ${plain(s.averagePerDay)} ${cur} a day, for ${plain(s.dailyPlanned)} planned`) : t(`Budget prévu : ${plain(s.dailyPlanned)} ${cur} par jour`, `Planned budget: ${plain(s.dailyPlanned)} ${cur} a day`)}
        </p>
        <figure className="chart" aria-label={t(`Dépenses par jour comparées au budget de ${money(s.dailyPlanned, cur)} par jour`, `Expenses per day compared with the budget of ${money(s.dailyPlanned, cur)} a day`)}>
          <div className="chart__plot">
            <span className="chart__budget" style={{ bottom: `${planPct}%` }} />
            <span className="chart__budget-label" style={{ bottom: `calc(${planPct}% + 4px)` }}>
              budget {plain(s.dailyPlanned)}
            </span>
            <div className="chart__bars">
              {days.map((d) => {
                const v = s.byDay[d] ?? 0;
                const future = d > today;
                return (
                  <div key={d} className="chart__col" title={`${d.slice(8)}${t(" : ", ": ")}${money(v, cur)}`}>
                    {future ? (
                      <span className="chart__bar chart__bar--future" style={{ height: `${planPct}%` }} />
                    ) : (
                      <span className={`chart__bar ${d === today ? "is-today" : ""} ${v > s.dailyPlanned ? "is-over" : ""}`} style={{ height: `${(v / maxDay) * 100}%` }} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="chart__axis">
            {days.map((d) => (
              <span key={d} className={d === today ? "is-today" : ""}>
                {Number(d.slice(8))}
              </span>
            ))}
          </div>
          <figcaption>
            {month.charAt(0).toUpperCase() + month.slice(1)}.{hasFuture ? t(" Les cadres en pointillé sont les jours à venir.", " Dotted frames are the days to come.") : ""}
          </figcaption>
        </figure>
      </section>

      {cats.length > 0 && (
        <section className="panel panel--pad">
          <h2 className="panel__title">{t("Par catégorie", "By category")}</h2>
          <ul className="catbars">
            {cats.map((c) => (
              <li key={c.id}>
                <span className={`tile tile--sm tile--${c.tone}`}>
                  <Icon name={c.id} size={18} />
                </span>
                <span className="catbars__label">{categoryOf(c.id).short}</span>
                <span className="catbars__value">{money(c.spent, cur)}</span>
                <span className="bar catbars__bar">
                  <span style={{ width: `${(c.spent / maxCat) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {s.spent > 0 && (
        <section className="panel panel--pad">
          <h2 className="panel__title">{t("Espèces ou carte", "Cash or card")}</h2>
          <div className="split" role="img" aria-label={t(`Espèces ${cashPct} %, carte ${100 - cashPct} %`, `Cash ${cashPct}%, card ${100 - cashPct}%`)}>
            <span className="split__cash" style={{ width: `${cashPct}%` }} />
            <span className="split__card" style={{ width: `${100 - cashPct}%` }} />
          </div>
          <p className="split__legend">
            <span>
              <strong>{t("Espèces", "Cash")}</strong> {cashPct}{t(" %", "%")}, {money(s.cash, cur)}
            </span>
            <span>
              <strong>{t("Carte", "Card")}</strong> {100 - cashPct}{t(" %", "%")}, {money(s.card, cur)}
            </span>
          </p>
        </section>
      )}

      {expenses.length > 0 ? (
        <ActionButton
          type="button"
          className="btn btn--outline"
          phase={phase}
          busy={t("Préparation…", "Preparing…")}
          done={t("Fichier prêt", "File ready")}
          onClick={() => run(async () => download(`${trip.name.replace(/\W+/g, "-").toLowerCase()}${t("-depenses", "-expenses")}.csv`, "﻿" + toCsv(trip, expenses, (c) => categoryOf(c).label), "text/csv;charset=utf-8"))}
        >
          <Icon name="down" size={20} />
          {t("Exporter pour Excel", "Export for Excel")}
        </ActionButton>
      ) : (
        <p className="empty">{t("Le bilan se remplira au fil de tes dépenses.", "The report will fill in as you spend.")}</p>
      )}
    </section>
  );
}
