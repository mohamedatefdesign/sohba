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
No new key, and no version bump. `sohba.mine.tracking` gained optional fields, each written only when it holds something: `auto`, `off`, `mosque`, `order`, `shown`, `since`, `week`. `custom` and `days` are as before. Old backups import unchanged. A merge changes nothing ticked or chosen on the device.

An older app version reading the new data ignores the new fields, and keeps a `.bak` copy before writing over them. A backup made now is refused by the older version.

## Numbers
NUMBERS

## Not tested
NOTTESTED

## Open questions
1. Is the fajr/asr split right for ticking الصباح and المساء from the one chapter, or should it only offer both and let the user pick?
2. Should the sabha keep rounds per day (a change to its files), so its item can tick itself?
3. Should past days keep the item list they had at the time? That needs a history of choices.

## Needs a religious reviewer
Sunan rawatib, Duha, witr and qiyam are not ready items; the user can add them by name. No ruling, reward or recommended day appears in the new copy.
