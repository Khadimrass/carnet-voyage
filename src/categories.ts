import type { CategoryId } from "./types";

/** Teinte de la pastille d'une catégorie : rose, menthe ou lilas. */
export type Tone = "pink" | "mint" | "lilac";

export const CATEGORIES: { id: CategoryId; label: string; short: string; tone: Tone }[] = [
  { id: "repas", label: "Repas", short: "Repas", tone: "pink" },
  { id: "transport", label: "Transport", short: "Transport", tone: "mint" },
  { id: "logement", label: "Logement", short: "Logement", tone: "lilac" },
  { id: "activites", label: "Visites et sorties", short: "Sorties", tone: "lilac" },
  { id: "courses", label: "Courses", short: "Courses", tone: "pink" },
  { id: "communication", label: "Téléphone, internet", short: "Téléphone", tone: "mint" },
  { id: "sante", label: "Santé", short: "Santé", tone: "pink" },
  { id: "autres", label: "Autres", short: "Autres", tone: "lilac" },
];

export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
