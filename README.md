# Carnet de voyage

**Note tes dépenses de voyage sur place, même sans réseau, et sache chaque jour combien il te reste à dépenser.**

**Démo : https://carnet-voyage.onrender.com** (sur le téléphone : « Ajouter à l'écran d'accueil » pour l'installer comme une appli).

Application web installable sur le téléphone (PWA), pensée pour les voyages à petit budget dans des pays où le réseau
manque et où l'on paie en espèces dans la monnaie locale — par exemple une semaine à Madagascar en ariary avec un budget
en livres turques.

> *English summary — Offline-first travel expense tracker (React + TypeScript PWA). Expenses are stored on the device
> (IndexedDB via Dexie), converted between 200+ currencies with daily rates or the traveller's own exchange-bureau rate,
> and checked against the trip budget every day. Receipt photos are read on the device with Tesseract (WebAssembly LSTM
> OCR, self-hosted, works offline after first use) and parsed for total, currency and date. 27 unit tests (Vitest).*

![Écrans : aujourd'hui, saisie, ticket lu, dépenses, bilan, voyages, nouveau voyage](docs/ecrans.png)

*Captures réalisées avec des dépenses d'exemple.*

## Ce que fait l'appli

| Écran | Rôle |
|---|---|
| **Aujourd'hui** | Ce qu'il **reste pour aujourd'hui** en grand (recalculé chaque jour selon ce qui a déjà été dépensé), puis le ticket du jour : dépenses, total, et deux repères sur le voyage (reste total, budget par jour ensuite). |
| **Ajouter** (bouton +) | **Scanner un ticket** en premier : le montant, la date, la devise et le commerce se remplissent seuls, avec la photo et ce qui a été trouvé pour vérifier. Sinon, saisie rapide : montant, devise en un geste, catégorie, espèces ou carte, date, note. |
| **Dépenses** | Toutes les dépenses rangées par jour, avec le total de chaque jour et un filtre par catégorie. |
| **Bilan** | Graphique jour par jour face au budget quotidien (jours à venir en pointillé), répartition par catégorie, espèces contre carte, export CSV pour Excel. |
| **Voyages** | Voyage en cours, autres voyages, taux de change, sauvegarde et restauration (JSON). Création d'un voyage en trois étapes, avec des budgets types pour la destination. |

Interface en pastels clairs (rose, lilas, menthe) avec des pétales de sakura, polices Nunito et Courier Prime
(pour le ticket), cibles tactiles d'au moins 44 px.

## Les choix techniques

**Hors ligne d'abord.** Les données vivent dans le navigateur du téléphone (IndexedDB, via Dexie) : rien ne part sur
un serveur. Un service worker (Workbox via `vite-plugin-pwa`) met l'application en cache ; elle s'installe sur l'écran
d'accueil et s'ouvre sans réseau.

**Devises.** Les taux viennent de l'API gratuite [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api)
(200+ devises dont l'ariary), avec l'adresse de secours recommandée par le projet, puis le dernier tableau enregistré
hors ligne. Le franc CFA et le franc comorien utilisent leur parité fixe avec l'euro. On peut saisir **son propre taux**
(celui du bureau de change), prioritaire sur le taux du marché. **Chaque dépense garde le taux du jour de sa saisie** :
le bilan ne bouge pas quand les cours changent.

**Lecture des tickets sur le téléphone.** [Tesseract.js](https://github.com/naptha/tesseract.js) (réseau de neurones
LSTM compilé en WebAssembly) lit la photo dans le navigateur ; aucune image n'est envoyée. Le moteur et les modèles
français et anglais sont servis par le site lui-même (`public/ocr`, copiés depuis `node_modules` au build) et gardés en
cache après le premier usage. La photo est réduite et passée en niveaux de gris avant la lecture.
Le texte obtenu passe ensuite dans [`src/receipt.ts`](src/receipt.ts) : repérage de la ligne de total (« TOTAL »,
« Net à payer », « TOPLAM »…) en ignorant sous-totaux, TVA/KDV et monnaie rendue, lecture des formats de nombres
français, anglais et turcs (`12 500`, `12.500`, `1.234,56`, `1,234.56`), de la date et de la devise (Ar, ₺, €, FCFA…).

**Budget.** [`src/budget.ts`](src/budget.ts) calcule, pour le jour en cours, ce qu'il reste à dépenser :
`(budget − dépensé avant aujourd'hui) / jours restants, aujourd'hui compris`, ainsi que la projection au rythme moyen.

## Lancer en local

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 27 tests (calculs de budget, devises, lecture des tickets, base locale)
npm run build      # build de production dans dist/
```

## Déployer gratuitement (Render, site statique)

1. Sur [Render](https://dashboard.render.com) : **New → Static Site**, puis choisis ce dépôt.
2. **Build Command :** `npm ci && npm run build` ; **Publish Directory :** `dist`.
3. Crée le site. Aucune variable d'environnement n'est nécessaire. Les sites statiques ne se mettent pas en veille.

Sur le téléphone, ouvre le site puis « Ajouter à l'écran d'accueil » pour l'installer comme une appli.

## Structure

```
src/
├── App.tsx                  navigation entre les écrans
├── budget.ts                calculs : reste du jour, projection, CSV
├── currency.ts              taux de change, repli hors ligne, taux manuel
├── receipt.ts               extraction montant / devise / date d'un ticket
├── ocr.ts                   lecture de la photo (Tesseract, sur l'appareil)
├── db.ts                    base locale IndexedDB (Dexie), sauvegarde / restauration
├── icons.tsx                icônes SVG (catégories, navigation)
└── components/              écrans Aujourd'hui, Ajouter, Dépenses, Bilan, Voyages, Nouveau voyage
tests/                       Vitest + fake-indexeddb
scripts/copy-ocr-assets.mjs  copie du moteur OCR dans public/ocr
```

## Limites connues

- La lecture d'un ticket dépend de la photo : ticket à plat, bien éclairé, sans pli. L'appli demande toujours de vérifier
  le montant avant d'enregistrer.
- Le premier scan télécharge environ 8 Mo (moteur + modèles) : à faire une fois avec du réseau avant le départ.
- Les données restent sur le téléphone : exporte une sauvegarde avant de changer d'appareil.

## Pistes d'évolution

- Dépenses partagées entre plusieurs voyageurs (qui doit combien à qui).
- Synchronisation chiffrée facultative entre deux appareils.
- Repères de budget quotidien pour plus de pays.
