export type CategoryId = "logement" | "repas" | "transport" | "activites" | "courses" | "sante" | "communication" | "autres";

export type Payment = "cash" | "card";

export interface Trip {
  id?: number;
  name: string;
  destination: string; // code pays ISO2
  startDate: string; // AAAA-MM-JJ
  endDate: string;
  homeCurrency: string; // devise d'affichage du budget (ex. TRY)
  localCurrency: string; // devise du pays visité (ex. MGA)
  budgetTotal: number; // en homeCurrency
  categoryPlan: Partial<Record<CategoryId, number>>; // en homeCurrency, facultatif
  localPerHome: number | null; // taux manuel : 1 homeCurrency = X localCurrency (ex. taux du bureau de change)
  createdAt: number;
}

export interface Expense {
  id?: number;
  tripId: number;
  amount: number;
  currency: string;
  homePerUnit: number; // taux figé au moment de la saisie : 1 unité de `currency` = X homeCurrency
  amountHome: number;
  category: CategoryId;
  date: string; // AAAA-MM-JJ
  note: string;
  payment: Payment;
  fromReceipt: boolean;
  createdAt: number;
}

export interface RatesTable {
  date: string; // date de publication des taux
  fetchedAt: number;
  eur: Record<string, number>; // 1 EUR = X devise (codes en minuscules)
}
