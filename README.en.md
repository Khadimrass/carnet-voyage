# Carnet de voyage: a travel expense notebook

[Français](README.md) | **English**

**Note your travel expenses as you go, even without a network, and know every day how much you have left to spend.**

**Online, in English and in French: https://carnet-voyage.onrender.com/?lang=en** (on a phone: "Add to Home Screen" installs it like an app).

A web app you can install on a phone (PWA), designed for small-budget trips to countries where the network is patchy and where you pay in cash in the local currency, for example a week in Madagascar in ariary with a budget in Turkish lira.

![Screens: today, new expense, scanned receipt, expenses, report, trips, new trip](docs/ecrans.png)

*Screenshots of the French version, with sample expenses.*

## What the app does

| Screen | Role |
|---|---|
| **Today** | What is **left for today** in large type (worked out again every day from what has already been spent), then the day's slip: expenses, total, and two figures for the trip (total left, budget per day afterwards). |
| **Add** (+ button) | **Scan a receipt** first: the amount, date, currency and shop fill in by themselves, with the photo and what was found so you can check. Otherwise, quick entry: amount, currency in one tap, category, cash or card, date, note. |
| **Expenses** | Every expense by day, with each day's total and a filter by category. |
| **Report** | Day-by-day chart against the daily budget (days to come are dotted), split by category, cash against card, CSV export for Excel. |
| **Trips** | Current trip, other trips, exchange rate, backup and restore (JSON). A trip is created in three steps, with typical budgets for the destination. |

## Technical choices

**Offline first.** The data lives in the phone's browser (IndexedDB, through Dexie): nothing goes to a server. A service worker (Workbox through `vite-plugin-pwa`) caches the app, so it opens without a network.

**Currencies.** Rates come from the free [fawazahmed0/exchange-api](https://github.com/fawazahmed0/exchange-api) (200+ currencies, including the ariary), with the project's recommended fallback address, then the last table saved offline. The CFA franc and the Comorian franc use their fixed parity with the euro. You can enter **your own rate** (from the exchange bureau), which takes priority over the market rate. **Each expense keeps the rate of the day it was entered**, so the report does not move when rates change.

**Receipts are read on the phone.** [Tesseract.js](https://github.com/naptha/tesseract.js) (an LSTM neural network compiled to WebAssembly) reads the photo in the browser; no image is sent. The engine and its French and English models are served by the site itself and cached after the first use. The text then goes through [`src/receipt.ts`](src/receipt.ts), which finds the total line ("TOTAL", "Net à payer", "TOPLAM"…) while ignoring subtotals, VAT and change, and reads French, English and Turkish number formats, the date and the currency.

**Budget.** [`src/budget.ts`](src/budget.ts) works out what is left for today: `(budget - spent before today) / days left, today included`, and a projection at the average pace.

**Two languages.** Each text is written in French and in English side by side (`t("français", "English")`), and the choice is kept on the phone. Numbers are read according to the language (`9 000` or `9,000`), and the CSV export uses the separator Excel expects in each language. Saved expenses do not change.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 33 tests (languages, budget, currencies, receipts, local database)
npm run build      # production build in dist/
```

## Known limits

- Reading a receipt depends on the photo: flat, well lit, no folds. The app always asks you to check the amount before saving.
- The first scan downloads about 8 MB (engine and models): do it once with a network before you leave.
- The data stays on the phone: export a backup before you change devices.
