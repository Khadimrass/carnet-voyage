import { useMemo, useState } from "react";
import { tripDays } from "../budget";
import { availableCurrencies, convert, COUNTRY_CURRENCY } from "../currency";
import { db, deleteTrip, setSetting } from "../db";
import { countryName, currencyName, locale, money, typedNumber } from "../format";
import { SwapIcon } from "../icons";
import { ConfirmDialog } from "./ConfirmDialog";
import { Flag } from "./Flag";
import { Langues } from "./Langues";
import { Menu } from "./Menu";
import { DAILY_PRESETS } from "../presets";
import type { RatesTable, Trip } from "../types";
import { langue, t } from "../langue";

const countryChoices = () =>
  Object.keys(COUNTRY_CURRENCY)
  .map((code) => ({ value: code, label: countryName(code), keywords: code, icon: <Flag code={code} /> }))
  .sort((a, b) => a.label.localeCompare(b.label, locale()));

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
  const l = langue();
  const countries = useMemo(countryChoices, [l]);
  const currencies = useMemo(() => availableCurrencies(rates).map((c) => ({ value: c, label: c, detail: currencyName(c) })), [rates, l]);

  const days = f.startDate && f.endDate && f.endDate >= f.startDate ? tripDays(f) : null;
  const presetTotal = (perDay: number) => {
    const v = preset ? convert(perDay, preset.currency, f.homeCurrency, rates) : null;
    return v != null && days ? Math.round(v * days) : null;
  };
  const low = preset ? presetTotal(preset.low) : null;
  const comfort = preset ? presetTotal(preset.comfort) : null;
  const budget = choice === "low" ? low : choice === "comfort" ? comfort : typedNumber(f.ownBudget);
  const marketRate = convert(1, f.homeCurrency, f.localCurrency, rates);

  const change = (k: keyof typeof f, value: string) => {
    if (k === "destination") {
      setF({ ...f, destination: value, localCurrency: COUNTRY_CURRENCY[value] ?? f.localCurrency, name: f.name === countryName(f.destination) ? countryName(value) : f.name });
      if (!DAILY_PRESETS[value]) setChoice("own");
    } else {
      setF({ ...f, [k]: value });
    }
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => change(k, e.target.value);

  const next = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (step === 1) {
      if (!f.startDate || !f.endDate || f.endDate < f.startDate) return setError(t("La date de retour doit être après la date de départ.", "The return date must be after the departure date."));
      return setStep(2);
    }
    if (step === 2) {
      if (!(budget != null && budget > 0)) return setError(choice === "own" ? t("Indique un budget total supérieur à zéro.", "Enter a total budget above zero.") : t("Ce repère n'est pas disponible sans les taux de change : choisis « Mon propre montant ».", "This reference is not available without exchange rates: choose \"My own amount\"."));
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
          <button type="button" className="icon-btn" aria-label={step > 1 ? t("Étape précédente", "Previous step") : t("Fermer", "Close")} onClick={back}>
            <SwapIcon first="close" then="back" second={step > 1} size={24} />
          </button>
        ) : (
          <span className="icon-btn" aria-hidden="true" />
        )}
        <p className="topbar__step">{t(`Étape ${step} sur 3`, `Step ${step} of 3`)}</p>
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
            {welcome && (
              <div className="welcome-row">
                <p className="welcome" lang="fr">
                  Carnet de voyage
                </p>
                <Langues />
              </div>
            )}
            <h1 className="question">{initial ? t("Modifier le voyage", "Edit the trip") : t("Où pars-tu ?", "Where are you going?")}</h1>
            {welcome && <p className="lede">{t("Note tes dépenses sur place, même sans réseau, et sache chaque jour combien il te reste.", "Note your expenses as you go, even without a network, and know every day how much you have left.")}</p>}
            <div className="field">
              <span aria-hidden="true">{t("Pays visité", "Country visited")}</span>
              <Menu label={t("Pays visité", "Country visited")} search={t("Chercher un pays", "Find a country")} value={f.destination} choices={countries} onChange={(v) => change("destination", v)} />
            </div>
            <label className="field">
              <span>{t("Nom du voyage", "Trip name")}</span>
              <input value={f.name} onChange={set("name")} maxLength={60} />
            </label>
            <div className="two">
              <label className="field">
                <span>{t("Départ", "Departure")}</span>
                <input type="date" value={f.startDate} onChange={set("startDate")} />
              </label>
              <label className="field">
                <span>{t("Retour", "Return")}</span>
                <input type="date" value={f.endDate} onChange={set("endDate")} />
              </label>
            </div>
            <div className="field">
              <span aria-hidden="true">{t("Ta monnaie, pour le budget", "Your currency, for the budget")}</span>
              <Menu label={t("Ta monnaie, pour le budget", "Your currency, for the budget")} search={t("Chercher une monnaie", "Find a currency")} value={f.homeCurrency} choices={currencies} onChange={(v) => change("homeCurrency", v)} />
            </div>
            {initial && (
              <button type="button" className="link link--danger" onClick={() => setConfirming(true)}>
                {t("Supprimer ce voyage", "Delete this trip")}
              </button>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="question">
              {t(`Quel budget pour ${days} jour${days === 1 ? "" : "s"} ${preposition(f.destination)} ${countryName(f.destination)} ?`, `What budget for ${days} day${days === 1 ? "" : "s"} in ${countryName(f.destination)}?`)}
            </h1>
            <p className="lede">{t("Sur place, sans le vol. Tu pourras le changer plus tard.", "On the ground, without the flight. You can change it later.")}</p>
            <div className="choices" role="radiogroup" aria-label="Budget">
              {preset && low != null && (
                <Option on={choice === "low"} onPick={() => setChoice("low")} title={t("Petit budget", "Small budget")} sub={t(`${money(preset.low, preset.currency, { compact: true })} par jour : guesthouses, gargotes, transports locaux`, `${money(preset.low, preset.currency, { compact: true })} a day: guesthouses, street food, local transport`)} value={money(low, f.homeCurrency)} />
              )}
              {preset && comfort != null && (
                <Option on={choice === "comfort"} onPick={() => setChoice("comfort")} title={t("Plus confortable", "More comfortable")} sub={t(`${money(preset.comfort, preset.currency, { compact: true })} par jour : hôtels simples, restaurants`, `${money(preset.comfort, preset.currency, { compact: true })} a day: simple hotels, restaurants`)} value={money(comfort, f.homeCurrency)} />
              )}
              <Option on={choice === "own"} onPick={() => setChoice("own")} title={t("Mon propre montant", "My own amount")} />
              {choice === "own" && (
                <label className="field">
                  <span>{t("Budget total", "Total budget")} ({f.homeCurrency})</span>
                  <input inputMode="decimal" value={f.ownBudget} onChange={set("ownBudget")} placeholder={t("ex. 9000", "e.g. 9000")} autoFocus />
                </label>
              )}
              {budget != null && budget > 0 && days && (
                <p className="lede">
                  {t(`Soit ${money(budget / days, f.homeCurrency)} par jour.`, `That is ${money(budget / days, f.homeCurrency)} a day.`)}
                </p>
              )}
              {preset && (
                <p className="source">
                  {t(`Repères pour ${countryName(f.destination)} d'après`, `Reference figures for ${countryName(f.destination)} from`)}{" "}
                  <a href={preset.source} target="_blank" rel="noreferrer">
                    Le Mag Voyage
                  </a>
                  {low != null ? t(", convertis au taux du jour.", ", converted at today's rate.") : t(". Les taux de change ne sont pas encore chargés : connecte-toi pour voir ces repères dans ta monnaie.", ". Exchange rates are not loaded yet: go online to see these figures in your currency.")}
                </p>
              )}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="question">{t("Et sur place ?", "And on the ground?")}</h1>
            <p className="lede">{t("La monnaie que tu utiliseras pour payer. Elle est proposée d'après le pays.", "The currency you will pay with. It is suggested from the country.")}</p>
            <div className="field">
              <span aria-hidden="true">{t("Monnaie sur place", "Local currency")}</span>
              <Menu label={t("Monnaie sur place", "Local currency")} search={t("Chercher une monnaie", "Find a currency")} value={f.localCurrency} choices={currencies} onChange={(v) => change("localCurrency", v)} />
            </div>
            {f.localCurrency !== f.homeCurrency && (
              <label className="field">
                <span>
                  {t(`Ton taux du bureau de change, facultatif : 1 ${f.homeCurrency} = combien de ${f.localCurrency} ?`, `Your exchange bureau rate, optional: 1 ${f.homeCurrency} = how many ${f.localCurrency}?`)}
                </span>
                <input type="number" inputMode="decimal" min={0} step="any" value={f.localPerHome} onChange={set("localPerHome")} placeholder={marketRate ? t(`taux du marché : ${marketRate.toFixed(2)}`, `market rate: ${marketRate.toFixed(2)}`) : t("ex. 95", "e.g. 95")} />
                <small>{t("S'il est rempli, il remplace le taux du marché pour les nouvelles dépenses.", "If filled in, it replaces the market rate for new expenses.")}</small>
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
        <button className="act btn">{step < 3 ? t("Continuer", "Continue") : initial ? t("Enregistrer", "Save") : t("Créer le voyage", "Create the trip")}</button>
      </div>

      {confirming && initial && (
        <ConfirmDialog
          title={t(`Supprimer « ${initial.name} » ?`, `Delete "${initial.name}"?`)}
          text={t("Le voyage et toutes ses dépenses seront effacés de ce téléphone. Rien ne pourra être récupéré.", "The trip and all its expenses will be erased from this phone. Nothing can be recovered.")}
          action={t("Supprimer", "Delete")}
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </form>
  );
}

function Option({ on, onPick, title, sub, value }: { on: boolean; onPick: () => void; title: string; sub?: string; value?: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`act option ${on ? "is-on" : ""}`} onClick={onPick}>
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
