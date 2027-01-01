import { useRef, useState } from "react";
import { convert } from "../currency";
import { exportBackup, importBackup } from "../db";
import { countryName, download, locale, money, shortDay } from "../format";
import { Icon } from "../icons";
import type { RatesTable, Trip } from "../types";
import { usePhase } from "../usePhase";
import { ActionButton } from "./ActionButton";
import { t } from "../langue";
import { Langues } from "./Langues";

interface Props {
  trips: Trip[];
  active: Trip;
  rates: RatesTable | null;
  ratesStatus: string;
  /** Renvoie true si les taux sont à jour. */
  onRefreshRates: () => Promise<boolean>;
  onSelect: (id: number) => void;
  onEdit: (t: Trip | null) => void;
}

/** « Du 25 mai au 31 mai, budget 8 911 TRY » */
const period = (trip: Trip) => {
  const [start, end, budget] = [shortDay(trip.startDate), shortDay(trip.endDate), money(trip.budgetTotal, trip.homeCurrency)];
  return t(`Du ${start} au ${end}, budget ${budget}`, `${start} to ${end}, budget ${budget}`);
};

export function TripsScreen({ trips, active, rates, ratesStatus, onRefreshRates, onSelect, onEdit }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const [updating, runUpdate] = usePhase(2000);
  const [exporting, runExport] = usePhase(2000);
  const [restoring, runRestore] = usePhase(2000);
  const fileRef = useRef<HTMLInputElement>(null);
  const others = trips.filter((trip) => trip.id !== active.id);
  const rate = active.localCurrency !== active.homeCurrency ? convert(1, active.homeCurrency, active.localCurrency, rates, active) : null;

  const restore = async (file: File) => {
    try {
      await runRestore(async () => {
        const res = await importBackup(JSON.parse(await file.text()));
        setMessage(t(`Sauvegarde restaurée : ${res.trips} voyage(s), ${res.expenses} dépense(s).`, `Backup restored: ${res.trips} trip(s), ${res.expenses} expense(s).`));
      });
    } catch (err) {
      setMessage((err as Error).message || t("Ce fichier n'est pas une sauvegarde du Carnet de voyage.", "This file is not a backup of this app."));
    }
  };

  return (
    <section className="trips">
      <header className="page-head">
        <div className="page-head__row">
          <h1>{t("Voyages", "Trips")}</h1>
          <Langues />
        </div>
      </header>

      <section className="hero-card">
        <p className="hero-card__kicker">{t("En cours", "Current")}</p>
        <p className="hero-card__title">{active.name}</p>
        <p className="hero-card__sub">
          {countryName(active.destination) !== active.name && `${countryName(active.destination)}. `}
          {period(active)}
        </p>
        <button type="button" className="act hero-card__btn" onClick={() => onEdit(active)}>
          <Icon name="edit" size={18} />
          {t("Modifier le voyage", "Edit the trip")}
        </button>
      </section>

      <section className="group">
        <h2 className="group__title">{t("Tes voyages", "Your trips")}</h2>
        <div className="panel">
          {others.map((trip) => (
            <button key={trip.id} type="button" className="act row" onClick={() => onSelect(trip.id!)}>
              <span className="row__main">
                <span className="row__title">{trip.name}</span>
                <span className="row__sub">
                  {period(trip)}
                </span>
              </span>
              <Icon name="chev" size={18} />
            </button>
          ))}
          <button type="button" className="act row row--action" data-new-trip onClick={() => onEdit(null)}>
            <Icon name="plus" size={20} stroke={2.2} />
            {t("Nouveau voyage", "New trip")}
          </button>
        </div>
      </section>

      {rate != null && (
        <section className="group">
          <h2 className="group__title">{t("Taux de change", "Exchange rate")}</h2>
          <div className="panel panel--pad">
            <p className="rate">
              1 {active.homeCurrency} = {rate.toLocaleString(locale(), { maximumFractionDigits: 2 })} {active.localCurrency}
            </p>
            <p className="panel__sub">
              {active.localPerHome
                ? t("C'est ton taux du bureau de change.", "This is your exchange bureau rate.")
                : rates
                  ? `${t("Taux du marché du", "Market rate of")} ${new Date(`${rates.date}T12:00`).toLocaleDateString(locale(), { day: "numeric", month: "long" })}.`
                  : t("Aucun taux enregistré.", "No saved rate.")}{" "}
              {t("Chaque dépense garde le taux du jour où tu l'as saisie.", "Each expense keeps the rate of the day you entered it.")}
              {ratesStatus === "offline" && t(" Hors ligne : les derniers taux enregistrés sont utilisés.", " Offline: the last saved rates are used.")}
              {ratesStatus === "error" && t(" Impossible de charger les taux pour l'instant.", " Rates cannot be loaded for now.")}
            </p>
            <div className="btn-row">
              <ActionButton type="button" className="btn btn--soft" phase={updating} busy={t("Mise à jour…", "Updating…")} done={t("Taux à jour", "Rates up to date")} onClick={() => void runUpdate(onRefreshRates)}>
                <Icon name="refresh" size={18} />
                {t("Mettre à jour", "Update")}
              </ActionButton>
              <button type="button" className="act btn btn--soft" onClick={() => onEdit(active)}>
                {t("Taux du bureau", "Bureau rate")}
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="group">
        <h2 className="group__title">{t("Sauvegarde", "Backup")}</h2>
        <div className="panel panel--pad">
          <p className="panel__sub">{t("Tes données restent sur ce téléphone. Exporte une sauvegarde avant de changer de téléphone ou de vider le navigateur.", "Your data stays on this phone. Export a backup before you change phones or clear the browser.")}</p>
          <div className="btn-row">
            <ActionButton
              type="button"
              className="btn btn--lilac"
              phase={exporting}
              busy={t("Export…", "Exporting…")}
              done={t("Exporté", "Exported")}
              onClick={() => runExport(async () => download(`carnet-voyage-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await exportBackup(), null, 1), "application/json"))}
            >
              <Icon name="down" size={18} />
              {t("Exporter", "Export")}
            </ActionButton>
            <ActionButton type="button" className="btn btn--soft" phase={restoring} busy={t("Lecture…", "Reading…")} done={t("Restauré", "Restored")} onClick={() => fileRef.current?.click()}>
              <Icon name="up" size={18} />
              {t("Restaurer", "Restore")}
            </ActionButton>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
          </div>
          {message && (
            <p className="panel__sub" role="status">
              {message}
            </p>
          )}
        </div>
      </section>

      <p className="panel__sub">
        {t("Le code de l'application est public :", "The code of this app is public:")}{" "}
        <a href="https://github.com/Khadimrass/carnet-voyage" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </p>
    </section>
  );
}
