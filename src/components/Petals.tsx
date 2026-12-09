/**
 * Pétales de sakura en décor, derrière tout le contenu. Positions fixes (pas d'aléatoire au rendu)
 * pour que l'écran ne « bouge » pas d'un rendu à l'autre. Masqué aux lecteurs d'écran.
 */
const PETAL = "M12 2.5 L13.6 5.2 C17.6 7.4 18.8 14 12 21.5 C5.2 14 6.4 7.4 10.4 5.2 Z";
const COLORS = ["#FBC3DD", "#D9CBFD", "#BFEBD5", "#FDD5E6", "#E6DBFE"];

// [gauche %, haut %, taille px, rotation°]
const SPOTS: [number, number, number, number][] = [
  [64, 0, 24, 30], [77, 5, 20, -40], [92, 11, 28, 15], [-2, 18, 26, -60], [94, 30, 22, 50],
  [1, 39, 30, 20], [90, 50, 24, -25], [-3, 61, 22, 65], [92, 72, 28, -10], [3, 76, 20, 40],
  [87, 83, 26, 75], [46, -1, 18, -20], [-1, 7, 22, 35], [95, 21, 18, -55], [-3, 31, 20, 10],
  [94, 45, 22, 60], [-1, 52, 26, -35], [94, 59, 20, 25], [0, 69, 24, -70], [95, 78, 22, 45],
  [38, 86, 20, -15], [15, 84, 24, 55], [77, 88, 22, -45],
];

function Flower({ left, top, size, rot, petal, center }: { left: string; top: string; size: number; rot: number; petal: string; center: string }) {
  return (
    <svg className="petals__item" width={size} height={size} viewBox="0 0 24 24" style={{ left, top, transform: `rotate(${rot}deg)` }}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d="M12 12 C9.2 9.6 9.4 5.2 11.2 3.6 L12 4.8 L12.8 3.6 C14.6 5.2 14.8 9.6 12 12 Z" fill={petal} transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="1.9" fill={center} />
      <circle cx="12" cy="12" r="0.8" fill="#FFF5F8" />
    </svg>
  );
}

export function Petals() {
  return (
    <div className="petals" aria-hidden="true">
      <Flower left="calc(100% - 68px)" top="-18px" size={64} rot={12} petal="#FBC3DD" center="#F08DBA" />
      <Flower left="calc(100% - 94px)" top="30px" size={34} rot={-20} petal="#E3D7FE" center="#B9A2F8" />
      <Flower left="-22px" top="71%" size={54} rot={30} petal="#CDEFDD" center="#6CC79C" />
      <Flower left="calc(100% - 38px)" top="56%" size={40} rot={50} petal="#FCD3E6" center="#F08DBA" />
      <Flower left="-14px" top="27%" size={36} rot={-15} petal="#E3D7FE" center="#B9A2F8" />
      {SPOTS.map(([l, t, s, r], i) => (
        <svg key={i} className="petals__item" width={s} height={s} viewBox="0 0 24 24" style={{ left: `${l}%`, top: `${t}%`, transform: `rotate(${r}deg)`, opacity: [0.75, 0.9, 1][i % 3] }}>
          <path d={PETAL} fill={COLORS[i % COLORS.length]} />
          <path d="M12 7v9" stroke="#fff" strokeOpacity=".6" strokeWidth="1" strokeLinecap="round" />
        </svg>
      ))}
    </div>
  );
}
