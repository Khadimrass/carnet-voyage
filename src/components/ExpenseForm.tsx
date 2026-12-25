import { useEffect, useMemo, useRef, useState } from "react";
import { todayString } from "../budget";
import { CATEGORIES } from "../categories";
import { availableCurrencies, rateBetween } from "../currency";
import { db } from "../db";
import { currencyName, money, plain, shortDay } from "../format";
import { Icon } from "../icons";
import { Menu } from "./Menu";
import type { ToastData } from "./Toast";
import type { CategoryId, Expense, Payment, RatesTable, Trip } from "../types";

interface Props {
  trip: Trip;
  rates: RatesTable | null;
  existing?: Expense | null;
  /** Ferme l'écran ; avec un message, l'action a réussi. */
  onDone: (toast?: ToastData) => void;
}

interface Scan {
  photo: string;
  found: boolean;
  totalLine: string | null;
  date: string | null;
  dateInTrip: boolean;
  merchant: string | null;
}

/** Ajout ou modification d'une dépense. Le scan du ticket vient en premier ; la saisie à la main reste à côté. */
export function ExpenseForm({ trip, rates, existing, onDone }: Props) {
  const [amount, setAmount] = useState(existing ? String(existing.amount) : "");
  const [currency, setCurrency] = useState(existing?.currency ?? trip.localCurrency);
  const [category, setCategory] = useState<CategoryId>(existing?.category ?? "repas");
  const [payment, setPayment] = useState<Payment>(existing?.payment ?? "cash");
  const [date, setDate] = useState(existing?.date ?? clampToTrip(todayString(), trip));
  const [note, setNote] = useState(existing?.note ?? "");
  const [manualRate, setManualRate] = useState("");
  const [fromReceipt, setFromReceipt] = useState(existing?.fromReceipt ?? false);
  const [ocr, setOcr] = useState<{ progress: number; step: string } | null>(null);
  const [scan, setScan] = useState<Scan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const currencies = useMemo(() => availableCurrencies(rates), [rates]);

  useEffect(() => () => void (scan && URL.revokeObjectURL(scan.photo)), [scan]);

  // Taux : figé sur la dépense existante si la devise n'a pas changé.
  const keepRate = existing && existing.currency === currency;
  const autoRate = keepRate ? existing!.homePerUnit : rateBetween(currency, trip.homeCurrency, rates, trip);
  const rate = autoRate ?? (manualRate ? 1 / Number(manualRate) : null);
  const value = Number(amount.replace(/\s/g, "").replace(",", "."));
  const inHome = rate != null && value > 0 ? value * rate : null;

  const read = async (file: File) => {
    setError(null);
    setOcr({ progress: 0, step: "Démarrage" });
    try {
      const { readReceipt } = await import("../ocr");
      const res = await readReceipt(file, (progress, step) => setOcr({ progress, step }));
      if (res.amount != null) setAmount(String(res.amount));
      if (res.currency && currencies.includes(res.currency)) setCurrency(res.currency);
      const inTrip = res.date != null && res.date >= trip.startDate && res.date <= trip.endDate;
      if (inTrip) setDate(res.date!);
      if (res.merchant && !note) setNote(res.merchant);
      setFromReceipt(true);
      setScan({ photo: URL.createObjectURL(file), found: res.amount != null, totalLine: res.totalLine, date: res.date, dateInTrip: inTrip, merchant: res.merchant });
    } catch {
      setError(
        navigator.onLine
          ? "La lecture du ticket a échoué. Saisis le montant à la main."
          : "Le premier scan a besoin d'internet pour télécharger le modèle de lecture. Saisis le montant à la main pour l'instant.",
      );
    } finally {
      setOcr(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!(value > 0)) return setError("Indique un montant.");
    if (rate == null) return setError(`Indique le taux : combien de ${currency} pour 1 ${trip.homeCurrency} ?`);
    const expense: Expense = {
      ...(existing ?? { createdAt: Date.now() }),
      tripId: trip.id!,
      amount: value,
      currency,
      homePerUnit: rate,
      amountHome: value * rate,
      category,
      date,
      note: note.trim(),
      payment,
      fromReceipt,
    } as Expense;
    setSaving(true);
    try {
      await db.expenses.put(expense);
      onDone({ text: existing ? "Dépense modifiée" : `Dépense ajoutée : ${money(value, currency)}` });
    } catch {
      setSaving(false);
      setError("L'enregistrement a échoué : le téléphone manque peut-être de place. Ta saisie est toujours là, réessaie.");
    }
  };

  const remove = async () => {
    if (!existing?.id) return;
    await db.expenses.delete(existing.id);
    onDone({ text: "Dépense supprimée", undo: () => db.expenses.put(existing) });
  };

  const quick = Array.from(new Set([trip.localCurrency, trip.homeCurrency]));
  const others = useMemo(() => currencies.filter((c) => c !== trip.localCurrency && c !== trip.homeCurrency).map((c) => ({ value: c, label: c, detail: currencyName(c) })), [currencies, trip]);
  const title = existing ? "Modifier la dépense" : scan ? "Ticket lu" : "Nouvelle dépense";
  const cta = existing ? "Enregistrer" : scan && value > 0 ? `Ajouter ${plain(value)} ${currency}` : "Ajouter la dépense";

  return (
    <form className="screen" onSubmit={save} noValidate>
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Annuler" onClick={() => onDone()}>
          <Icon name="close" size={24} />
        </button>
        <h1 className="topbar__title">{title}</h1>
        <span className="icon-btn" aria-hidden="true" />
      </header>

      <div className="screen__body">
        {!existing && !scan && (
          <>
            <button type="button" className="act scan-card" onClick={() => fileRef.current?.click()} disabled={ocr != null}>
              <span className="scan-card__icon">
                <Icon name="camera" size={26} />
              </span>
              <span>
                <span className="scan-card__title">{ocr ? `${ocr.step}… ${Math.round(ocr.progress * 100)} %` : "Scanner un ticket"}</span>
                <span className="scan-card__sub">Le montant, la date et le commerce se remplissent seuls</span>
              </span>
              {ocr && <span className="scan-card__fill" style={{ transform: `scaleX(${ocr.progress})` }} />}
            </button>
            <p className="divider">ou saisis le montant</p>
          </>
        )}

        {scan && (
          <>
            <div className="scan-result">
              <img className="scan-result__photo" src={scan.photo} alt="Photo du ticket" />
              <ul className="scan-result__found">
                {scan.found ? (
                  <li>
                    <Icon name="check" size={18} stroke={2.2} />
                    <span>{scan.totalLine ? <>Montant trouvé sur la ligne <strong>{scan.totalLine}</strong></> : "Montant le plus probable trouvé"}</span>
                  </li>
                ) : (
                  <li className="is-missing">
                    <Icon name="info" size={18} />
                    <span>Montant introuvable sur la photo</span>
                  </li>
                )}
                {scan.date && scan.dateInTrip && (
                  <li>
                    <Icon name="check" size={18} stroke={2.2} />
                    <span>Date : {shortDay(scan.date)}</span>
                  </li>
                )}
                {scan.date && !scan.dateInTrip && (
                  <li className="is-missing">
                    <Icon name="info" size={18} />
                    <span>Date du ticket ({shortDay(scan.date)}) hors du voyage : non reprise</span>
                  </li>
                )}
                {scan.merchant && (
                  <li>
                    <Icon name="check" size={18} stroke={2.2} />
                    <span>{scan.merchant}</span>
                  </li>
                )}
                <li>
                  <button type="button" className="link" onClick={() => fileRef.current?.click()} disabled={ocr != null}>
                    {ocr ? `${ocr.step}… ${Math.round(ocr.progress * 100)} %` : "Reprendre la photo"}
                  </button>
                </li>
              </ul>
            </div>
            <p className="notice">
              <Icon name="info" size={18} />
              <span>
                {scan.found
                  ? "Vérifie le montant avant d'enregistrer : la lecture peut se tromper sur une photo floue."
                  : "Saisis le montant à la main. Une photo bien droite et nette aide beaucoup."}
              </span>
            </p>
          </>
        )}
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files?.[0] && read(e.target.files[0])} />

        <div className="amount">
          <label className="amount__field">
            <span className="sr-only">Montant</span>
            <input
              className="amount__input"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.,\s]/g, ""))}
              placeholder="0"
              aria-describedby="amount-home"
            />
            <span className="amount__cur" aria-hidden="true">
              {currency}
            </span>
          </label>
          <div className="amount__row">
            <div className="seg" role="group" aria-label="Devise">
              {quick.map((c) => (
                <button key={c} type="button" className={`act seg__btn ${currency === c ? "is-on" : ""}`} aria-pressed={currency === c} onClick={() => setCurrency(c)}>
                  {c}
                </button>
              ))}
              <Menu
                label="Autre devise"
                search="Chercher une monnaie"
                empty="Autre"
                className={quick.includes(currency) ? "" : "is-on"}
                value={quick.includes(currency) ? "" : currency}
                choices={others}
                onChange={setCurrency}
              />
            </div>
            <span className="amount__home" id="amount-home">
              {currency !== trip.homeCurrency ? `≈ ${inHome != null ? money(inHome, trip.homeCurrency) : `0 ${trip.homeCurrency}`}` : ""}
            </span>
          </div>
        </div>

        {autoRate == null && (
          <label className="field">
            <span>
              Pas de taux hors ligne pour {currency} : 1 {trip.homeCurrency} = combien de {currency} ?
            </span>
            <input type="number" inputMode="decimal" step="any" min={0} value={manualRate} onChange={(e) => setManualRate(e.target.value)} />
          </label>
        )}

        <fieldset className="cats">
          <legend className="sr-only">Catégorie</legend>
          {CATEGORIES.map((c) => (
            <label key={c.id} className={`act cat ${category === c.id ? "is-on" : ""}`}>
              <input type="radio" name="category" value={c.id} checked={category === c.id} onChange={() => setCategory(c.id)} />
              <span className={`tile tile--${c.tone}`}>
                <Icon name={c.id} size={20} />
              </span>
              <span>{c.short}</span>
            </label>
          ))}
        </fieldset>

        <div className="pay-row">
          <div className="seg seg--grow" role="group" aria-label="Paiement">
            {(["cash", "card"] as Payment[]).map((p) => (
              <button key={p} type="button" className={`act seg__btn ${payment === p ? "is-on" : ""}`} aria-pressed={payment === p} onClick={() => setPayment(p)}>
                {p === "cash" ? "Espèces" : "Carte"}
              </button>
            ))}
          </div>
          <label className="act pill">
            <Icon name="cal" size={18} />
            <span>{date === todayString() ? "Aujourd'hui" : shortDay(date)}</span>
            <input type="date" aria-label="Date" value={date} min={trip.startDate} max={trip.endDate} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
        </div>

        <label className="field">
          <span>Note</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} placeholder="ex. taxi-brousse Tana – Antsirabe" />
        </label>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {existing && (
          <button type="button" className="link link--danger" onClick={remove}>
            Supprimer cette dépense
          </button>
        )}
      </div>

      <div className="cta">
        <button className="act btn" disabled={saving}>{cta}</button>
      </div>
    </form>
  );
}

function clampToTrip(day: string, trip: Trip): string {
  if (day < trip.startDate) return trip.startDate;
  if (day > trip.endDate) return trip.endDate;
  return day;
}
