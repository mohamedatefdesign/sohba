# Release 4: one release with everything

Branch `integrate/release-4`, from live `origin/main` (560fed1). Local commits only: nothing was pushed or deployed.

## Done

Merged: share as image and booklet, mushaf page colours, solid backgrounds, «سبحة ذكر», the mushaf e-book (487ce8d), «عبادتي» (de2112f). Both sides were kept in every conflict (styles, imports, backup keys, backup rows, the merge of a backup into the device, tests).

Fixed at the seams:

- **«صفحة» on a narrow mushaf, night.** The scanner's 1.14:1 came from a real fault, also on live: the word did not fit its button and ran under the gold play button (the drawn ink on its own glass read 8.47:1 at 320 `md`). The first fix (5725117) was replaced by the e-book's icon-only play button on narrow phones and by the tools mark below.
- **The tools mark tifo chose (option 2).** Phone: two sliders over the page number, in place of «صفحة». Desktop: the same icon in place of the caret, «صفحة» stays. The accessible name still says the page and «أدوات المصحف».
- **Sabha.** «صفّر العدد الكلي» is at the foot under «ابدأ من الأول», same two-step confirmation, nothing moves. More air over the ring. Desktop list rows fill the panel.
- **Settings at 320 `xl`.** The background row's label is no longer cut into when the value is long (also seen on live).
- **Scanner.** New states for the share sheet, booklet and page colour menu, the two solid colours in the contrast run, lines cut by their own scrolling box are skipped, screenshots are named by screen too.

## A correction to the source text

tifo decided on 2026-12-26 to correct one vowel: «نَبَيِّنَا» is now «نَبِيِّنَا» (fatha to kasra on the ب) in أذكار الصباح والمساء, item 23.

- `data/adhkar-full.json` and `data/adhkar.json`, one byte each. This is a named exception to the rule that `data/` does not change.
- **The upstream file (github.com/rn0x/Adhkar-json) has the error.** `scripts/fetch-adhkar.mjs` would bring it back; `tests/content/nabiyyina.test.ts` fails if it does.
- The entry is in «سبحة ذكر» again, 13 in all.
- A favourite saved on live holds a hash of the old text. It still resolves and still toggles (`lib/mine/schemas.ts`, `CORRECTED`). The stored reference is not rewritten.

## Numbers, on the final merge

| Check | Result |
|---|---|
| typecheck | clean |
| tests (`--maxWorkers=4`) | 928 of 928, 47 files |
| build | passes |
| Without JavaScript | 171 routes, 0 bad, 0 404 (Chromium and WebKit, after flattening `__next`) |
| With JavaScript | 29 routes cold, 47 sections followed in the app, 0 console errors, 0 404 (both engines) |
| Offline after one visit | 22 routes, 0 bad (both engines) |
| `bare-scan`, default run | 223 states, 0 broken, 0 text on the bare photo, 0 oversized blurred surfaces, reading cards all solid |
| Contrast, photo 22 (phone) | 113 states, 9,599 pieces, 0 below AA |
| Contrast, photo 04 (phone) | 113 states, 9,607 pieces, 2 below AA (the 404 page, see Open) |
| Contrast, cream | 223 states, 24,350 pieces, 1 below AA (scanner artifact, below) |
| Contrast, navy | 223 states, 24,358 pieces, 0 below AA |

The one cream hit is `wird-adhkar-open`: a dhikr clamped to 3 lines whose hidden lines 4 to 13 are sampled. Live reads 1.11 for the same state on photo 23.

The WebKit offline run logs «due to access control checks» page errors. The live build does the same (13 routes, 13 such errors).

### Mushaf

- Page geometry: 60 cases (320, 393, 1366; `md` and `xl`; two backgrounds each), 2,760 elements. «original» against live and the four other colours against 487ce8d: **0 differences** in Chromium and in WebKit.
- A loaded page on cream and navy, all five page colours, 393, 320 and 1366: 30 looks, 0 fail, 0 low contrast.
- Tools button: 80 looks (320 to 440, four sizes, pages 1 and 604): no overlap, no overflow, 44px high, number at least 13px; 52 by 44 at 393 `md`.

| Background | Number (needs 4.5) | Icon (needs 3) |
|---|---|---|
| 22 | 11.02 to 12.99 | 7.69 to 7.75 |
| 04 | 6.52 to 8.16 | 5.52 to 5.94 |
| cream | 9.96 to 12.56 | 6.72 to 6.73 |
| navy | 7.53 to 7.67 | 5.05 |

### Home order (hero, strip, now cards, «عبادتي», grid; top in px)

| Width | hero | strip | now | عبادتي | grid |
|---|---|---|---|---|---|
| 320 `xl` | 151 | 748 | 949 | 1065 | 1509 |
| 393 `md` | 118 | 520 | 616 | 702 | 1064 |
| 1366 `md` | 162 | 518 | 625 | 715 | 1085 |

Same on photos 22 and 04 (23 and 18 on desktop), no sideways scroll, no errors.

### Upgrade from live (Chromium and WebKit)

Data saved by the live build with its service worker, then the new build on the same origin: 19 keys, **0 lost, 0 changed**. Sabha count, reading place, ticks, favourites (also the one saved with the old spelling), my duas, theme, photo, type size and font read the same.

A backup file made by the live build's own export button imports into an empty new build, both «ضيف» and «بدّل»: 14 keys and 4 collections, 0 differing.

`tests/mine/release4.test.ts` takes every new key and record (page colour, solid backgrounds, dhikr counters, reading page, screen awake, dimming, bookmarks, every «عبادتي» field) through export and import.

### Glass against live 560fed1

Phone classic, day, night; desktop day (23), night. About 110 states each, 0 broken. 20 states have no live counterpart (booklet, share sheet, page colour, mushaf tools, search and bookmarks, dhikr mode, the new tracking panels). Every difference:

| Difference | Why |
|---|---|
| `section.my-tasks` cards gone on the tracking page | «عبادتي»: one glass card per group became one for the prayers, then a card per item (`li.set-card`), plus the month card (`ib-month`) |
| `span.pg-count` gone, `button.pg-count` new (desktop full screen) | the e-book made it the tools button. Glass values identical; width 120 to 142px |
| `div.nav-bar::before` in `sabha-clear-armed` (phone) | scroll position only: the button is at the foot, so the page is scrolled (y 169, live 0). At the same position the bar's glass is identical, day and night |
| New only: `ib-home`, `bk-link`, `mx` tiles, `grp-box`, sabha mode row and second clear button, booklet chrome | new features |

### Measured before the last merges, on parts they do not touch

- Sabha ring, top in px (5491cc5). «before» is the sabha branch as in `docs/SABHA_DHIKR.md`. Nothing moved when either clear was armed; 17 to 24px of air over the ring.

| Width | live | before | now |
|---|---|---|---|
| 320 `md` / `xl` | 304 / 354 | 442 / 521 | 406 / 476 |
| 393 `md` / `xl` | 307 / 361 | 447 / 529 | 411 / 484 |
| 440 `md` / `xl` | 326 / 366 | 433 / 533 | 397 / 488 |
| 1366 `md` / `xl` | 337 / 368 | 497 / 574 | 452 / 524 |

- Share picture (5491cc5, same code on 5725117): drawn in the theme's own colours on both solid backgrounds. Cream and plain day: background 249,250,245, 15.3:1. Navy and plain night: 16,23,42, 13.42:1. Phone and desktop.
- Rows per group (5725117; phone, 393 and 320): Settings: حسابك 1, المواقيت 2, القرآن 1, لون الصفحة 5, الأذان 3, المظهر 5, الخط 3. `/more/`: العبادة 9, بتاعي 4, قراءة واستماع 3, المواسم 3, التطبيق 4. No sideways scroll. The booklet is one entry in the sections list and a link from the adhkar index.

## Not tested

- **No screenshot was looked at.** Image viewing fails on this host (permission error on the vision cache). Layout claims above come from measurements; the sheets need a human eye.
- No real iPhone or Android: no installed PWA, printing, share target, wake lock or audio.
- Contrast on desktop photos 23, 18 and 08 and phone photos 16 and 17 was not run on the final merge. It was run before the e-book and «عبادتي» merges.
- Glass in the desktop classic look was only half run, before the merges.

## Open

- **404 page on phone, night, photo 04: 1.17:1.** Real (measured from the drawn pixels) and the same on live. It is Next's default page. Not fixed here: outside this release's changes.
- The same page on desktop photo 18 read 1.31 before the merges, with two desktop rail labels at 3.99 and 4.09. Not re-run.
- At large type the sabha ring is still well below where live has it (see the table).
- The upstream adhkar file still has the «نبينا» error.

Screenshots and sheets: `C:/Users/Atef/AppData/Local/hermes/profiles/techlead/cache/scratch/sohba-int2/shots/` (`sheet-<phone|wide>-<22|04|cream|navy>.png`, every scanned state in `states/`).
