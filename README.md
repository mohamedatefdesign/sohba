# صُحبة — Sohba

رفيقك في الدنيا. A Quran companion web app: prayer times, wird, mushaf, Friday, Ramadan and live Quran radio.

Next.js (App Router) with `output: 'export'` — a fully static site, no server and no database.
All state lives in the browser (`localStorage`). Arabic RTL throughout.

## Run

```bash
npm install
npm run dev        # http://localhost:3000/sohba/
npm run build      # static export into out/
npm run typecheck
npm test           # vitest, runs offline
```

## Data

The JSON under `data/` and `public/` is committed, so the build needs no network. Some of it can be
regenerated:

- `scripts/fetch-adhkar.mjs` — adhkar text (Hisn al-Muslim)
- `scripts/fetch-quran-meta.mjs` — surah names and juz ranges
- `scripts/build-quran-text.mjs` — one text file per surah in `public/quran/`

The mushaf page layout is not bundled (its repo has no licence). The app fetches it at a pinned commit,
from jsDelivr with raw.githubusercontent as fallback. `node scripts/check-mushaf-source.mjs` checks all
604 pages against `data/mushaf-pages.json` and `scripts/mushaf-pages.sha256`.

Prayer times are computed on the device. `tests/times/` compares them with Aladhan reference fixtures.

## Offline

The app is installable and has a service worker. Read `docs/SERVICE_WORKER.md` before changing
`public/sw.js`; it also documents the kill switch. There is no push server, so the adhan only sounds
while the app is open.

## Layout

- `app/` — routes, the design system CSS, and the two shells (sidebar wide, bottom tabs narrow)
- `components/` — the cards and the app shell
- `lib/` — prayer-time maths, wird store, config (`APP` holds the product name)
- `data/` — generated, committed JSON
