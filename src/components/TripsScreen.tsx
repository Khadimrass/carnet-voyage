import { useEffect, useRef, useState } from "react";
import { convert } from "../currency";
import { exportBackup, importBackup } from "../db";
import { countryName, download, money, shortDay } from "../format";
import { Icon, SwapIcon } from "../icons";
import type { RatesTable, Trip } from "../types";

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

export function TripsScreen({ trips, active, rates, ratesStatus, onRefreshRates, onSelect, onEdit }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const others = trips.filter((t) => t.id !== active.id);
  const rate = active.localCurrency !== active.homeCurrency ? convert(1, active.homeCurrency, active.localCurrency, rates, active) : null;

  // Taux mis à jour : une coche pendant deux secondes
  useEffect(() => {
    if (!updated) return;
    const t = setTimeout(() => setUpdated(false), 2000);
    return () => clearTimeout(t);
  }, [updated]);

  const restore = async (file: File) => {
    try {
      const res = await importBackup(JSON.parse(await file.text()));
      setMessage(`Sauvegarde restaurée : ${res.trips} voyage(s), ${res.expenses} dépense(s).`);
    } catch (err) {
      setMessage((err as Error).message || "Ce fichier n'est pas une sauvegarde du Carnet de voyage.");
    }
  };

  return (
    <section className="trips">
      <header className="page-head">
        <h1>Voyages</h1>
      </header>

      <section className="hero-card">
        <p className="hero-card__kicker">En cours</p>
        <p className="hero-card__title">{active.name}</p>
        <p className="hero-card__sub">
          {countryName(active.destination) !== active.name ? `${countryName(active.destination)}, du` : "Du"} {shortDay(active.startDate)} au {shortDay(active.endDate)}, budget {money(active.budgetTotal, active.homeCurrency)}
        </p>
        <button type="button" className="hero-card__btn" onClick={() => onEdit(active)}>
          <Icon name="edit" size={18} />
          Modifier le voyage
        </button>
      </section>

      <section className="group">
        <h2 className="group__title">Tes voyages</h2>
        <div className="panel">
          {others.map((t) => (
            <button key={t.id} type="button" className="row" onClick={() => onSelect(t.id!)}>
              <span className="row__main">
                <span className="row__title">{t.name}</span>
                <span className="row__sub">
                  Du {shortDay(t.startDate)} au {shortDay(t.endDate)}, budget {money(t.budgetTotal, t.homeCurrency)}
                </span>
              </span>
              <Icon name="chev" size={18} />
            </button>
          ))}
          <button type="button" className="row row--action" data-new-trip onClick={() => onEdit(null)}>
            <Icon name="plus" size={20} stroke={2.2} />
            Nouveau voyage
          </button>
        </div>
      </section>

      {rate != null && (
        <section className="group">
          <h2 className="group__title">Taux de change</h2>
          <div className="panel panel--pad">
            <p className="rate">
              1 {active.homeCurrency} = {rate.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} {active.localCurrency}
            </p>
            <p className="panel__sub">
              {active.localPerHome
                ? "C'est ton taux du bureau de change."
                : rates
                  ? `Taux du marché du ${new Date(`${rates.date}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.`
                  : "Aucun taux enregistré."}{" "}
              Chaque dépense garde le taux du jour où tu l'as saisie.
              {ratesStatus === "offline" && " Hors ligne : les derniers taux enregistrés sont utilisés."}
              {ratesStatus === "error" && " Impossible de charger les taux pour l'instant."}
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn--soft" onClick={async () => setUpdated(await onRefreshRates())} disabled={ratesStatus === "loading"}>
                <SwapIcon first="refresh" then="check" second={updated} size={18} />
                {ratesStatus === "loading" ? "Mise à jour…" : updated ? "Taux à jour" : "Mettre à jour"}
              </button>
              <button type="button" className="btn btn--soft" onClick={() => onEdit(active)}>
                Taux du bureau
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="group">
        <h2 className="group__title">Sauvegarde</h2>
        <div className="panel panel--pad">
          <p className="panel__sub">Tes données restent sur ce téléphone. Exporte une sauvegarde avant de changer de téléphone ou de vider le navigateur.</p>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn--lilac"
              onClick={async () => download(`carnet-voyage-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await exportBackup(), null, 1), "application/json")}
            >
              <Icon name="down" size={18} />
              Exporter
            </button>
            <button type="button" className="btn btn--soft" onClick={() => fileRef.current?.click()}>
              <Icon name="up" size={18} />
              Restaurer
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
          </div>
          {message && (
            <p className="panel__sub" role="status">
              {message}
            </p>
          )}
        </div>
      </section>
    </section>
  );
}
