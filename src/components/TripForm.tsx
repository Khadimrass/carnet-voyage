import { useMemo, useState } from "react";
import { tripDays } from "../budget";
import { availableCurrencies, convert, COUNTRY_CURRENCY } from "../currency";
import { db, deleteTrip, setSetting } from "../db";
import { countryName, currencyName, money, plain } from "../format";
import { SwapIcon } from "../icons";
import { ConfirmDialog } from "./ConfirmDialog";
import { DAILY_PRESETS } from "../presets";
import type { RatesTable, Trip } from "../types";

const COUNTRIES = Object.keys(COUNTRY_CURRENCY)
  .map((code) => ({ code, name: countryName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, "fr"));

interface Props {
  initial?: Trip;
  rates: RatesTable | null;
  welcome?: boolean;
  onSaved: (id: number) => void;
  onCancel?: () => void;
  onDeleted?: () => void;
}

type Choice = "low" | "comfort" | "own";

/** Création ou modification d'un voyage en trois étapes : où et quand, le budget, la monnaie sur place. */
export function TripForm({ initial, rates, welcome, onSaved, onCancel, onDeleted }: Props) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({
    name: initial?.name ?? "Madagascar",
    destination: initial?.destination ?? "MG",
    startDate: initial?.startDate ?? "2027-05-25",
    endDate: initial?.endDate ?? "2027-05-31",
    homeCurrency: initial?.homeCurrency ?? "TRY",
    localCurrency: initial?.localCurrency ?? "MGA",
    ownBudget: initial?.budgetTotal ? String(Math.round(initial.budgetTotal)) : "",
    localPerHome: initial?.localPerHome?.toString() ?? "",
  });
  const preset = DAILY_PRESETS[f.destination];
  const [choice, setChoice] = useState<Choice>(initial || !preset ? "own" : "low");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currencies = useMemo(() => availableCurrencies(rates), [rates]);

  const days = f.startDate && f.endDate && f.endDate >= f.startDate ? tripDays(f) : null;
  const presetTotal = (perDay: number) => {
    const v = preset ? convert(perDay, preset.currency, f.homeCurrency, rates) : null;
    return v != null && days ? Math.round(v * days) : null;
  };
  const low = preset ? presetTotal(preset.low) : null;
  const comfort = preset ? presetTotal(preset.comfort) : null;
  const budget = choice === "low" ? low : choice === "comfort" ? comfort : Number(f.ownBudget.replace(/\s/g, "").replace(",", "."));
  const marketRate = convert(1, f.homeCurrency, f.localCurrency, rates);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.value;
    if (k === "destination") {
      setF({ ...f, destination: value, localCurrency: COUNTRY_CURRENCY[value] ?? f.localCurrency, name: f.name === countryName(f.destination) ? countryName(value) : f.name });
      if (!DAILY_PRESETS[value]) setChoice("own");
    } else {
      setF({ ...f, [k]: value });
    }
  };

  const next = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (step === 1) {
      if (!f.startDate || !f.endDate || f.endDate < f.startDate) return setError("La date de retour doit être après la date de départ.");
      return setStep(2);
    }
    if (step === 2) {
      if (!(budget != null && budget > 0)) return setError(choice === "own" ? "Indique un budget total supérieur à zéro." : "Ce repère n'est pas disponible sans les taux de change : choisis « Mon propre montant ».");
      return setStep(3);
    }
    const trip: Trip = {
      ...(initial ?? { categoryPlan: {}, createdAt: Date.now() }),
      name: f.name.trim() || countryName(f.destination),
      destination: f.destination,
      startDate: f.startDate,
      endDate: f.endDate,
      homeCurrency: f.homeCurrency,
      localCurrency: f.localCurrency,
      budgetTotal: budget!,
      localPerHome: f.localPerHome ? Number(f.localPerHome) : null,
    } as Trip;
    const id = (await db.trips.put(trip)) as number;
    await setSetting("activeTripId", id);
    onSaved(id);
  };

  const back = () => {
    setError(null);
    if (step > 1) setStep(step - 1);
    else onCancel?.();
  };

  const remove = async () => {
    if (!initial?.id) return;
    await deleteTrip(initial.id);
    onDeleted?.();
  };

  return (
    <form className="screen" onSubmit={next} noValidate>
      <header className="topbar">
        {step > 1 || onCancel ? (
          <button type="button" className="icon-btn" aria-label={step > 1 ? "Étape précédente" : "Fermer"} onClick={back}>
            <SwapIcon first="close" then="back" second={step > 1} size={24} />
          </button>
        ) : (
          <span className="icon-btn" aria-hidden="true" />
        )}
        <p className="topbar__step">Étape {step} sur 3</p>
        <span className="icon-btn" aria-hidden="true" />
      </header>
      <div className="steps" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} className={n <= step ? "is-done" : ""} />
        ))}
      </div>

      <div className="screen__body">
        {step === 1 && (
          <>
            {welcome && <p className="welcome">Carnet de voyage</p>}
            <h1 className="question">{initial ? "Modifier le voyage" : "Où pars-tu ?"}</h1>
            {welcome && <p className="lede">Note tes dépenses sur place, même sans réseau, et sache chaque jour combien il te reste.</p>}
            <label className="field">
              <span>Pays visité</span>
              <select value={f.destination} onChange={set("destination")}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Nom du voyage</span>
              <input value={f.name} onChange={set("name")} maxLength={60} />
            </label>
            <div className="two">
              <label className="field">
                <span>Départ</span>
                <input type="date" value={f.startDate} onChange={set("startDate")} />
              </label>
              <label className="field">
                <span>Retour</span>
                <input type="date" value={f.endDate} onChange={set("endDate")} />
              </label>
            </div>
            <label className="field">
              <span>Ta monnaie, pour le budget</span>
              <select value={f.homeCurrency} onChange={set("homeCurrency")}>
                {currencies.map((c) => (
                  <option key={c} value={c}>
                    {c}, {currencyName(c)}
                  </option>
                ))}
              </select>
            </label>
            {initial && (
              <button type="button" className="link link--danger" onClick={() => setConfirming(true)}>
                Supprimer ce voyage
              </button>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="question">
              Quel budget pour {days} jour{days === 1 ? "" : "s"} {preposition(f.destination)} {countryName(f.destination)} ?
            </h1>
            <p className="lede">Sur place, sans le vol. Tu pourras le changer plus tard.</p>
            <div className="choices" role="radiogroup" aria-label="Budget">
              {preset && low != null && (
                <Option on={choice === "low"} onPick={() => setChoice("low")} title="Petit budget" sub={`${plain(preset.low)} ${preset.currency === "EUR" ? "€" : preset.currency} par jour : guesthouses, gargotes, transports locaux`} value={money(low, f.homeCurrency)} />
              )}
              {preset && comfort != null && (
                <Option on={choice === "comfort"} onPick={() => setChoice("comfort")} title="Plus confortable" sub={`${plain(preset.comfort)} ${preset.currency === "EUR" ? "€" : preset.currency} par jour : hôtels simples, restaurants`} value={money(comfort, f.homeCurrency)} />
              )}
              <Option on={choice === "own"} onPick={() => setChoice("own")} title="Mon propre montant" />
              {choice === "own" && (
                <label className="field">
                  <span>Budget total ({f.homeCurrency})</span>
                  <input inputMode="decimal" value={f.ownBudget} onChange={set("ownBudget")} placeholder="ex. 9000" autoFocus />
                </label>
              )}
              {budget != null && budget > 0 && days && (
                <p className="lede">
                  Soit {money(budget / days, f.homeCurrency)} par jour.
                </p>
              )}
              {preset && (
                <p className="source">
                  Repères pour {countryName(f.destination)} d'après{" "}
                  <a href={preset.source} target="_blank" rel="noreferrer">
                    Le Mag Voyage
                  </a>
                  {low != null ? ", convertis au taux du jour." : ". Les taux de change ne sont pas encore chargés : connecte-toi pour voir ces repères dans ta monnaie."}
                </p>
              )}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="question">Et sur place ?</h1>
            <p className="lede">La monnaie que tu utiliseras pour payer. Elle est proposée d'après le pays.</p>
            <label className="field">
              <span>Monnaie sur place</span>
              <select value={f.localCurrency} onChange={set("localCurrency")}>
                {currencies.map((c) => (
                  <option key={c} value={c}>
                    {c}, {currencyName(c)}
                  </option>
                ))}
              </select>
            </label>
            {f.localCurrency !== f.homeCurrency && (
              <label className="field">
                <span>
                  Ton taux du bureau de change, facultatif : 1 {f.homeCurrency} = combien de {f.localCurrency} ?
                </span>
                <input type="number" inputMode="decimal" min={0} step="any" value={f.localPerHome} onChange={set("localPerHome")} placeholder={marketRate ? `taux du marché : ${marketRate.toFixed(2)}` : "ex. 95"} />
                <small>S'il est rempli, il remplace le taux du marché pour les nouvelles dépenses.</small>
              </label>
            )}
          </>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className="cta">
        <button className="btn">{step < 3 ? "Continuer" : initial ? "Enregistrer" : "Créer le voyage"}</button>
      </div>

      {confirming && initial && (
        <ConfirmDialog
          title={`Supprimer « ${initial.name} » ?`}
          text="Le voyage et toutes ses dépenses seront effacés de ce téléphone. Rien ne pourra être récupéré."
          action="Supprimer"
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </form>
  );
}

function Option({ on, onPick, title, sub, value }: { on: boolean; onPick: () => void; title: string; sub?: string; value?: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`option ${on ? "is-on" : ""}`} onClick={onPick}>
      <span>
        <span className="option__title">{title}</span>
        {sub && <span className="option__sub">{sub}</span>}
      </span>
      {value && <span className="option__value">{value}</span>}
    </button>
  );
}

// « à Madagascar », « au Sénégal », « en Turquie » : simplifié, « à » par défaut.
const AU = new Set(["SN", "MA", "CM", "BF", "TG", "BJ", "NE", "TD", "GA", "CA", "JP", "MX", "PT", "BR", "PE", "VN", "KE", "NG", "GH", "MR", "ML"]);
const EN = new Set(["TR", "FR", "DE", "ES", "IT", "TN", "DZ", "EG", "CI", "GN", "TZ", "ET", "ZA", "IN", "CN", "TH", "ID", "GR", "BE", "CH", "RW", "UG", "ZM"]);
function preposition(code: string) {
  return AU.has(code) ? "au" : EN.has(code) ? "en" : "à";
}
