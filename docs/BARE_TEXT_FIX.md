# Text on the bare photo, and hadith cards that vanish on iPhone

Branch `fix/bare-text-on-photo`, with `feat/home-sections` at 71bf303 merged in.

## What was wrong

- The phone week table had an almost clear fill and was in no glass list.
- The first contrast runs opened each route in its first state only.
- Hadith cards had no surface: an older `.adhkar-card` rule overrode the opaque one.
- On iPhone, cards with `backdrop-filter` stopped being painted after a very tall one. The likely cause is the height of the blurred layer. It cannot be reproduced in Playwright.

## What changed

- Week table: the existing glass card, in every look. On day skins the today row uses the day skin's selected colour. At 320 and 360 px with larger text, the table's text is capped so a time fits its column (never under 13px).
- Hadith cards, hadith results and the adhkar list view: opaque `--read-surface`, no blur, filter, will-change or blend.
- Notes longer than one line sit on the existing glass card (`.note-card`): Times, adhkar index, hadith top and foot, search summaries, sabha, Ramadan, sources, settings, the failed-load message.
- Settings group notes moved inside their group's card.
- Friday's timeline times and the full-screen mushaf page counter (wide) sit on a card.
- Back links use the photo's darkest ink on day photos. `shell.css` is untouched.
- Long hadith chapters are drawn in steps: 5 cards, then 3 at a time, well ahead of the reader. A button at the end does the same for keyboard and screen reader.

## Blurred surfaces that could pass 1000px

| Surface | Height found | Now |
| --- | --- | --- |
| Hadith cards (live site) | up to 3511px at 440 wide | solid |
| Search results on «الأقسام» | 8732px and 1138px at 320 `xl` | solid when more than 5 rows |
| Open Wird part (Quran, adhkar) | 11259px at 320 `xl` | solid while open |
| Settings card with the photo picker open | 4081px at 1025 `xl` | solid while open |
| Ramadan month table, wide | 1140px at 1025 `xl` | solid |

Short cards are unchanged. The scan finds none over 1000px at 320 or 1025 wide with `xl` text.

## States walked (phone 393 and wide 1366)

- Home: first, first visit, city sheet, continue-reading.
- Mushaf: first, surah menu, surah not found, reciter menu, full screen, failed load.
- Listen: first, reciter menu, playing.
- Times: today, week.
- More: first, results, no results.
- Wird: first, adhkar open, tasbih open, all closed.
- Adhkar: index, results, no results. Chapter: one by one, whole list, end.
- Sabha: first, reset armed.
- Hadith: collections, short query, nothing opened, chapters, list, `muslim/50` at rest and scrolled to its longest, results (two queries, one in Muslim), no results, failed load.
- Friday: first, one item checked. Ramadan: first, day card. Radio. Sources.
- Settings: first, city sheet, reciter sheet, photo picker.
- The default 404 page.

Not walked: the mushaf's page-turn countdown, the adhan banner, the video window, live radio playing.

## What stays on the photo, and why

Page titles and their one-line subtitle, section headings, one-line notes and counts, back links, and the surah name in the phone mushaf's top bar (it is that screen's title).

## Measured

- Week table: 56 cases (320, 360, 393, 430; `md`, `xl`; classic, day, night, photos 22, 17, 04, 16). Column offset 0px, smallest text 13px, no spill, no sideways scroll, today row marked.
- Reading cards: computed background alpha 1 and no `backdrop-filter` in classic, day, night and photo 22.
- Contrast from pixels (10th percentile of what lies under each piece), photos 22, 17, 04, 16 at 393 and 23, 18, 08 at 1366: 4200 to 6800 pieces per photo. Below AA only on the default 404 page over night photos (see open points).
- Glass against 71bf303, seven looks: 8150 elements that already had it, 23 differences, all intended (today row on day skins, long result box, open Wird part, Ramadan month, photo picker card).
- Glass against 2463975: the wide look shows only intended differences. The phone look also shows 46 on the navigation bar, which come with the merged base.

### Long chapters at CPU 4x (three runs each)

| Chapter | Open, before | Open, now | Worst scroll frame, before | now |
| --- | --- | --- | --- | --- |
| `abudawud/2` (769) | 4.3 to 5.4 s | 0.52 to 0.57 s | 50 ms | 100 to 133 ms |
| `bukhari/64` (526) | 4.4 to 5.0 s | 0.50 to 0.58 s | 50 ms | 183 to 217 ms |

For scale, a 13-hadith chapter drawn whole opens in 0.42 to 0.44 s and has a worst frame of 317 to 400 ms on the same setup. All 769 cards arrive in order with the same text, and nothing above the reader moves.

## Open points

1. The iPhone painting fault needs a check on the real device.
2. Opening is slightly over the 500 ms target, and adding a step drops frames at CPU 4x.
3. Find-in-page reaches only the cards drawn so far.
4. The default 404 page draws black text over night photos (about 1.2:1). It is not one of the app's screens and was left alone.
5. The before and after sheets have not been looked at by eye.

## Running the check

```
npm run build
node scripts/bare-scan.mjs <folder with playwright installed> [out]
node scripts/bare-scan.mjs <folder with playwright installed> out --contrast --photos=22
```

The full run takes longer than ten minutes; `--only=<state ids>` splits it. The unit test `tests/content/surfaces.test.ts` keeps the stylesheets in line without a browser.
