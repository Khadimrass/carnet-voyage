import { flushSync } from "react-dom";

let tagged: HTMLElement | null = null;
let latest: ViewTransition | null = null;

/** Un seul élément à la fois porte le nom suivi par l'animation. */
function tag(el: HTMLElement | null) {
  if (tagged) tagged.style.viewTransitionName = "";
  tagged = el;
  if (el) el.style.viewTransitionName = "grow";
}

/**
 * Change d'écran en faisant grandir l'élément `from` jusqu'à l'élément `to` (ou l'inverse) : on voit que c'est le même objet.
 * Sans prise en charge par le navigateur, ou si les animations sont réduites, l'écran change simplement.
 */
export function morph(from: string, update: () => void, to: string): void {
  const start = document.querySelector<HTMLElement>(from);
  if (!start || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return update();

  tag(start);
  const transition = document.startViewTransition(() => {
    tag(null);
    flushSync(update);
    tag(document.querySelector<HTMLElement>(to));
  });
  latest = transition;
  transition.ready.catch(() => {}); // animation sautée : sans gravité
  transition.finished.catch(() => {}).then(() => {
    if (latest === transition) tag(null);
  });
}
