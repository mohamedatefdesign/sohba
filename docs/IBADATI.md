# «عبادتي»

Branch `feat/ibadati`, from `origin/main` at 560fed1. Local commits only: nothing pushed or deployed.

## Done
1. Home card after the now cards: five prayers in one row with their times, then at most four other items, the count, and a link to the page. Order hero, prayer strip, now cards is unchanged.
2. Prayers: one checkbox each with its time, and a separate «في المسجد» mark that counts nowhere. A box can be ticked before its time, with no comment.
3. Ready list (10 items): on or off, and reorder. Own items stay and can be reordered. الورد, أذكار الصباح and أذكار المساء are on by default, so an existing page does not change.
4. Automatic ticks, each saying where it came from, undoable, then off for that day: الورد from the wird page; أذكار الصباح / المساء / بعد الصلاة / النوم from a chapter finished in the reader (one-dhikr-at-a-time view).
5. Weekdays per item (not for the five prayers).
6. Month grid (week starts Saturday), a tap opens the day, Hijri date marked «تقديري». Each cell has the day, the number done and a bar.
7. Last 7 days in counts, with forms for one, two and few.
8. The day follows the chosen place's clock, also past midnight on an open page.

Renamed to «عبادتي» in the UI, registry and search; «متابعة العبادة» and «المتابعة» still find it. Route `/tracking/` is unchanged.

## Behaviour to know
- **السبحة is manual.** `sohba.sabha.v1` keeps a running count of rounds, not rounds per day, and a target change also sets the count to 0 for the day. It cannot show that a round was finished today. The sabha files are untouched, and the choice panel says so.
- The morning and evening adhkar are one chapter. Finished from fajr to asr it ticks الصباح, from asr to midnight المساء, and before fajr neither.
- A chapter finished after midnight counts for the new day.
- Turning an item on counts it from that day. Turning it off, or limiting its weekdays, removes it from today. A past day still shows what was ticked on it, but unticked past days follow the current choices, so their totals can change.
- The wird tick could not be undone before; now it can.
- The wird page records its day by the device's date (unchanged); «عبادتي» uses the place's date.

## Storage keys
No new key, and no version bump. `sohba.mine.tracking` gained optional fields, each written only when it holds something: `auto`, `off`, `mosque`, `order`, `shown`, `since`, `week`. `custom` and `days` are as before. Old backups import unchanged. A merge changes nothing ticked or chosen on the device; where the device never chose, the file's choice is taken.

An older app version reading the new data ignores the new fields, and keeps a `.bak` copy before writing over them. A backup made now is refused by the older version.

## Numbers
- typecheck clean. Full suite: 835 tests in 39 files pass (`--maxWorkers=4`), 17 of them new in `tests/mine/worship.test.ts`. Build passes.
- Behaviour in a real browser: Chromium 37/37, WebKit 37/37, offline after one visit included, no console errors. One earlier WebKit run logged two Next prefetches cancelled by the script's own navigation («access control checks»).
- Upgrade: ticks and an own item made on a 560fed1 build, then this build at the same address. Stored text identical, same score, both engines.
- Layout (320, 393, 440, 1366; three base themes, photos 22/04 and 23/18; md and xl): no sideways scroll, nothing outside its card, no text under 13px. Final Chromium run: 72 cases at 320/393/1366, 0 problems.
- Contrast from pixels (320 and 1366): nothing of «عبادتي» below AA after two fixes. What is still below is on pieces this work did not edit:
  - the prayer strip's «م» at 1366/xl/day (3.98 Chromium, 4.25 WebKit), the same on base;
  - sidebar labels on wide screens (about 2.5 to 3 in WebKit on base; in Chromium one classic/xl reading of 3.60, not compared with base);
  - the radio card's chip on Home at 320 in WebKit, with readings from 1.00 to 4.09 that change between runs. I did not confirm it against base at the same scroll position.
- Home card height before the app's scripts and after, with little and much stored: identical in 16/16 (engine, width, type).
- `bare-scan.mjs` with 5 new states, in 8 slices: 187 states, 0 broken, 0 text on the bare photo, 0 blurred surfaces over 1000px at 320/xl and 1025/xl, long reading cards all solid.
- Glass against 560fed1 (16 routes, 5 looks): glass rules identical on 80/80. Pixels differ on Home and «كل الأقسام» (intended); two other differences did not repeat (1 pixel by 2 levels, 9 pixels by 1 level, each also seen between two renders of one build).

Screenshots: `AppData/Local/hermes/profiles/techlead/cache/scratch/sohba-ibadati/shots/`.

## Not tested
- Nobody has looked at the screenshots: image viewing failed in this session, so layout was checked by measurement only.
- No real phone, installed app or screen reader.
- The browser upgrade test did not carry an installed service worker across the two builds.
- The month, week and choice panel were not compared visually with any design.
- The raw Windows `out/` needs `flatten-next.mjs` or prefetches 404, as on base; browser checks ran on the flattened copy.

## Open questions
1. Is the fajr/asr split right for ticking الصباح and المساء from the one chapter, or should it only offer both and let the user pick?
2. Should the sabha keep rounds per day (a change to its files), so its item can tick itself?
3. Should past days keep the item list they had at the time? That needs a history of choices.

## Needs a religious reviewer
Sunan rawatib, Duha, witr and qiyam are not ready items; the user can add them by name. No ruling, reward or recommended day appears in the new copy.
