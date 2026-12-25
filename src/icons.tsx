import type { CategoryId } from "./types";

const PATHS = {
  repas: '<path d="M7 3v7a2 2 0 0 0 2 2v9M5 3v5M9 3v5M17 21v-8h-2.5V9c0-3 1-5.2 2.5-6z"/>',
  transport: '<rect x="4" y="3.5" width="16" height="13.5" rx="2.5"/><path d="M4 11h16M7.5 21v-4M16.5 21v-4M7.5 14h.01M16.5 14h.01"/>',
  logement: '<path d="M3 19V6M3 15h18v4M21 15v-2.5A3.5 3.5 0 0 0 17.5 9H11v6"/><circle cx="7" cy="11.5" r="2"/>',
  activites: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14.5 7.5v9" stroke-dasharray="1.6 2.2"/>',
  courses: '<path d="M3 4h2l2.4 11h10.8L21 8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  communication: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18h2"/>',
  sante: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  autres: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  camera: '<path d="M4 8.5h3.2L9 5.5h6l1.8 3H20V19H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  today: '<path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z"/><path d="M9 8h6M9 12h6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  chart: '<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>',
  trips: '<rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><path d="M9 7.5V4.5h6v3M3 13h18"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  up: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
} as const;

export type IconName = keyof typeof PATHS;

/** Deux icônes superposées : l'une se fond dans l'autre quand `second` change. */
export function SwapIcon({ first, then, second, size, stroke }: { first: IconName; then: IconName; second: boolean; size?: number; stroke?: number }) {
  return (
    <span className={`swap ${second ? "is-second" : ""}`}>
      <Icon name={first} size={size} stroke={stroke} />
      <Icon name={then} size={size} stroke={stroke} />
    </span>
  );
}

export function Icon({ name, size = 22, stroke = 1.8 }: { name: IconName | CategoryId; size?: number; stroke?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}
