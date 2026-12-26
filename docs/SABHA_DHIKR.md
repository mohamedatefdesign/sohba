# «سبحة ذكر»: the dhikr mode of the sabha

Branch `feat/sabha-dhikr`, from 2b475f2. Local commits only. Asked by tifo on 2026-12-25.

## Done

- Two modes at the top: «سبحة حرة» (default) and «سبحة ذكر». The choice is remembered.
- Thirteen dhikrs, in the requested order. Each is a category, an item and two offsets into `data/adhkar-full.json` (`lib/dhikr.ts`). No text is typed; `data/` is unchanged. Tests check that each piece is an unbroken run of its item, cut between words, with no brackets or count notes, and that it is the one asked for.
- The chosen dhikr sits above the ring on the solid reading card. A tap opens the list: the bottom sheet on a phone, a panel on desktop. «حصن المسلم» is shown once, on the card.
- Each dhikr keeps its own count, rounds and total. Targets are 33, 99 and the item's own count where it is over 1 (100, 10, 3, 100, 10).
- «ابدأ من الأول» clears only the counter on screen.
- The ring is in the same place in both modes and for all thirteen.
- Backup: export, preview (a new row «أذكار السبحة»), merge, replace. Merge keeps the device's counts and adds the dhikrs the device has not counted.

## Choices I made that you may want to change

- The totals card has three figures: «خلصت» (rounds here), «الحرة» or «الذكر ده» (this counter), «الكلي» (both modes). The old label «العدد الكلي» became «الكلي» to save height.
- «صفّر العدد الكلي» now clears the totals of both modes, because the figure is the sum of both. Its button takes a full row, so its confirm text moves nothing.
- A dhikr's round starts again on a new day, as the free one does.

## The cost: the ring is lower than before

Reserving room for the longest dhikr moves the ring down in both modes. Top of the ring in px, before and after, at viewport heights 852 (320, 393), 956 (440), 900 (1366):

| width | md | xl |
|---|---|---|
| 320 | 304 → 442 | 354 → 521 |
| 393 | 307 → 447 | 361 → 529 |
| 440 | 326 → 433 | 366 → 533 |
| 1366 | 337 → 497 | 368 → 574 |

- At 393 md the whole ring is above the tab bar (ends at 738, bar at 803).
- At 393 xl the ring ends 17px under the tab bar until the page is scrolled.
- On shorter phones than those measured, expect to scroll.
- On desktop the ring is now `min(340px, 34vh)`, at least 240px (306px at 900 high), and the screen scrolls when it does not fit. This changes the free mode too.
- If this is too much, the next step is to move the totals card below the ring. I did not, because it moves something that exists.

## Storage

- `sohba.sabha.dhikr.v1`: `{ mode, pick, each: { "<category>/<item>": { count, laps, target, total, day } } }`. Read leniently on load, checked strictly by the backup.
- `sohba.sabha.v1`: same shape and meaning; it is the free counter.

## Numbers

- typecheck clean; 830 of 830 tests (`--maxWorkers=4`); build passes.
- Browser, 320 / 393 / 440 / 1366, `md` and `xl`, photos 22 and 04 (23 and 18 on desktop), all thirteen dhikrs: ring position identical, no sideways scroll, nothing moved on a tap, a full round or an armed clear.
- Contrast from pixels: two hits, both at 320 `xl` on photo 04, the selected target number (ratio 1.0). At that size the targets row starts in the tab bar's edge zone. The same number scrolled into view reads 9.7:1. All other pieces pass.
- `scripts/bare-scan.mjs` on the sabha and backup-preview states (two new states added): no text on the bare photo; 2913 pieces measured, 0 below AA.
- Glass against 2b475f2: 0 changes on 171 screens outside the sabha. On 18 sabha screens, 3 differences, all `.nav-bar::before` after tapping the ring with reset armed: the taller page has to scroll there, so the bar shows its stuck style.
- Chromium and WebKit with the player bar open (320 `xl`, 393 `md`, 1366 `md`): ring does not move, taps count, mode and dhikr survive a reload, no page errors or 404s.
- The «صفّر العدد الكلي» text was 12.5px at `md` since 2b475f2; it is 13px now.

## Shared files touched

`app/layout.tsx` (one import, new `app/dhikr.css`), `lib/mine/backup.ts`, `components/mine/Backup.tsx`, `scripts/bare-scan.mjs`. `lib/sabha.ts`: the target type is now any number.

## محتاج مراجع شرعي

- Item 0/23 reads «نَبَيِّنَا», with a fatha on the ب. It is shown as the data has it. It looks like a vowel error in the source file.

## Not tested, not run

- The screenshots were not looked at: the image tool fails on this PC and the task allowed no subagents. Layout was checked by measurement only. Please look through them.
- No real iPhone or installed app, no screen reader, no offline run.
- No separate QA agent (no subagents).

## Seen on the way (not changed)

A static export built on Windows writes the router's prefetch files as folders, while the router asks for dot-joined names. On a plain file server they 404, and a phone navigation then reloads the page, which stops playback. The base build has the same layout. My test server mapped the names. Check what the deployed build serves.

Screenshots: `C:/Users/Atef/AppData/Local/hermes/profiles/techlead/cache/scratch/sohba-sabha/shots/` (each dhikr at 393, 1366 and 320 `xl`; the list and the screen at every size).
