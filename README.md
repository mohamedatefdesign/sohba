# صُحبة — Sohba

رفيقك في الدنيا. A Quran companion web app: prayer times, wird, mushaf, Friday, Ramadan and live Quran radio.

Next.js (App Router) with `output: 'export'` — a fully static site, no server and no database.
All state lives in the browser (`localStorage`). Arabic RTL throughout.

## Run

```bash
npm install
npm run dev      # http://localhost:3000/sohba/
npm run build    # static export into out/
```

## Data

`scripts/fetch-data.mjs` regenerates `data/` from the live sources (Aladhan prayer times for Cairo,
mp3quran channels and radios, and the Bukhari hadith matns used by the home ticker). The generated
JSON is committed so the build needs no network.

## Layout

- `app/` — routes, the design system CSS, and the two shells (sidebar wide, bottom tabs narrow)
- `components/` — the cards and the app shell
- `lib/` — prayer-time maths, wird store, config (`APP` holds the product name)
- `data/` — generated, committed JSON
