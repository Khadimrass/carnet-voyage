import type { CategoryId } from "./types";
import { t } from "./langue";

/** Teinte de la pastille d'une catégorie : rose, menthe ou lilas. */
export type Tone = "pink" | "mint" | "lilac";

type Category = { id: CategoryId; label: string; short: string; tone: Tone };

export const categories = (): Category[] => [
  { id: "repas", label: t("Repas", "Meals"), short: t("Repas", "Meals"), tone: "pink" },
  { id: "transport", label: "Transport", short: "Transport", tone: "mint" },
  { id: "logement", label: t("Logement", "Lodging"), short: t("Logement", "Lodging"), tone: "lilac" },
  { id: "activites", label: t("Visites et sorties", "Visits and outings"), short: t("Sorties", "Outings"), tone: "lilac" },
  { id: "courses", label: t("Courses", "Groceries"), short: t("Courses", "Groceries"), tone: "pink" },
  { id: "communication", label: t("Téléphone, internet", "Phone, internet"), short: t("Téléphone", "Phone"), tone: "mint" },
  { id: "sante", label: t("Santé", "Health"), short: t("Santé", "Health"), tone: "pink" },
  { id: "autres", label: t("Autres", "Other"), short: t("Autres", "Other"), tone: "lilac" },
];

export const categoryOf = (id: CategoryId): Category => {
  const all = categories();
  return all.find((c) => c.id === id) ?? all[all.length - 1];
};
