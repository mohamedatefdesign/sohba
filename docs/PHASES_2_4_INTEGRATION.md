# Phases 2, 3 and 4 on one branch

Branch `integrate/phases-2-4`, from live `origin/main` (ffb6fee). Local commits only: nothing pushed, merged to main or deployed.

## Step 1, the countdown release

`release/countdown` = 9d748bc (Tech Lead verified it and opened PR #7). It has `fix/bare-text-on-photo`, `fix/times-countdown` and the countdown polish. The branch was not moved.

It does **not** have the two fixes below. The Fajr row bug is in it and in the live version; the Cairo radio is down in both. If they should ship before the integration, they need to be carried to a branch from main.

## Merge

`feat/calculations` (75dfc71), `feat/my-data` (336507e), `feat/content-sections` (f361fc9). Conflicts kept both sides: route list, section registry, style imports, hadith cards (drawn in steps and with the save button and link target), settings (backup panel and the carded note).

## Fixed at the seams

- A saved hadith link draws up to its card, then scrolls. Checked on the last hadith of `abudawud/2` (card 769 of 769), cold and from Favourites, phone and wide, `md` and `xl`.
- No new list is a blurred surface over 1000px at 320 `xl` or at 1025.
- `sohba.fasting.owed` is in export, preview (its own line), merge (device's number stays) and replace.
- The fasting countdown is the shared h:mm:ss.
- Tracking uses the app's prayer names; stored ids are unchanged.
- The two solid-card workarounds are removed. Putting them back changes 0 of 456 cards.
- `/more/` rows per group: العبادة 8, بتاعي 4, قراءة واستماع 3, المواسم 3, التطبيق 4.
- `docs/REVIEW_PACK_AR.md` has the three fasting questions, with no ruling.

## Added after maintenance

**Next Fajr after Isha.** The row marked as next now shows the time being counted down to, on the Times page (phone and wide) and in the Home prayer strip, which had the same fault. The time calculation is unchanged.

**Cairo Quran radio.** The official stream stays first. `data/channels.json` gives the `egypt` channel and radio a `fallback`, `https://stream.zeno.fm/tv0x28xvyc9uv`, a relay and not the official source (said in `source`). It is used when the official stream errors (media element, hls.js fatal error, refused `play()`) or makes no sound for 6 seconds. The name stays, the picture window closes and is not offered. The next tap on the station tries the official one again. A pause and resume from the bar stays on the relay. A phone that refuses the late `play()` gets the play button, and one tap starts the relay.

This is the one change to playback and to an existing `data/` file. Stations without a fallback (recitation, dhikr, the other radios and TV) keep the old retry rule, with one addition: a fatal hls.js error on a TV channel now counts at once instead of waiting for the 25 second timeout.

`scripts/radio-check.mjs` (Chromium, https page, generated sound): 16 of 16. Main dead or hanging moves to the relay (hanging: 6.4 to 6.6 s), both dead shows the error, main working never asks for the relay, recitation behaves as before.

Real network, Chromium, https page, 2026-12-25:

| Station | Result |
|---|---|
| Cairo | official refused (`ERR_CERT_DATE_INVALID`), relay plays after 1.9 s |
| Saudi (radiojar) | plays after 7 s. The redirect is to `http://`; Chromium ends on an https node |
| Ahmad Al-Ajmy (qurango) | plays |
| Both TV channels | play |

No fallback was added for Saudi: it did not fail. Safari may treat its `http://` redirect differently, and that is not verified.

## Security review

Codex `gpt-6.3-astra`, read-only, on e2c9049: 221 s, 90,185 tokens. All six findings were valid and are fixed.

| Id | Severity | Fix |
|---|---|---|
| SEC-01 | high | «بدّل» after a downloaded safety copy waits for «الملف اتحفظ» |
| SEC-02 | medium | the edit form is keyed by its person |
| SEC-03 | medium | tracking days limited to 2000 to 2099, so far dates cannot push today out |
| SEC-04 | medium | wird parts limited to real places, once each; counters are no longer capped at 1e9 |
| SEC-05 | low | a note cleared on the device stays cleared after merge |
| SEC-06 | low | import limit 40 MB, above what one site can store |

SEC-05 has a cost: a note written on another device is not merged into the same person if this device's note is empty. The fixes were not reviewed again by Codex.

## Verification

- Typecheck, 812 tests in 36 files (`--maxWorkers=4`) and the build pass.
- Glass against ffb6fee, 7 looks (phone classic, day, night, photo 22; wide classic, photo 23, night): **0 changed or gone**, 1130 (phone) and 1339 (wide) elements per look. New glass, all intended: the night card on Times, the backup panel in Settings, the new rows on `/more/`. The full run was made before the two later fixes; Home, Times, Radio and Listen were compared again after them, also 0. Two states once differed under parallel load and matched when run alone.
- `bare-scan.mjs` with the new screens and hidden states (175 states): **0 bare text**, 0 blurred surfaces over 1000px, reading cards solid.
- Contrast, photos 22, 17, 04, 16 (7734 to 7743 pieces each) and 23, 18, 08 (12091 to 12145): below 4.5:1 only
  - the default 404 page over night photos (about 1.2:1), the same on the live build and already listed in `BARE_TEXT_FIX.md`. **So "0 below 4.5" is not fully met.**
  - a sidebar label caught mid-change under parallel load; the states run alone are clean.
- Routes: 168 load without JavaScript, 0 404 after `flatten-next.mjs`, in Chromium and WebKit. Every listed section followed inside the app: 0 console errors, 0 404. One WebKit run crashed its page once and passed on the rerun.
- Offline after one visit: 17 routes, Chromium and WebKit. In WebKit the server hangs up instead of the context going offline (Playwright limit).
- Upgrade from the live build with its service worker (wird, place, photo, reader, mushaf position): 0 keys lost, 0 values changed, the same on screen.
- Sheets: `sohba-int/shots/final/`, 15 screens. Photos 22 and 04 are phone photos, so 1366 uses 23 and 18.

## Not tested

- A real iPhone or Safari. Playwright's WebKit on Windows plays none of the live streams, including ones this branch does not touch, so radio on iOS is unverified. The late `play()` refusal is simulated.
- The adhan sound was not played in a browser; its code did not change.

## Open

1. The 404 page's contrast over night photos.
2. In one card of `/hadith-duas/` at 393, the closing quote and period wrap to their own line. The text is verbatim and was not touched.
3. Saudi radio on Safari.
4. The review pack waits for a scholar.

## Role costs

| Role | Model | Time | Tokens |
|---|---|---|---|
| security review | gpt-6.3-astra | 221 s | 90,185 |
| screenshot check, step 1 | claude-sonnet-5-6 | 20 s | 22,822 |
| sheet check | claude-sonnet-5-6 | 55 s | 105,811 |

## Three last changes before the release (from tifo)

**Home order.** Hero, prayer strip, the hour's cards, grid, on phone and desktop (`tests/content/homeOrder.test.tsx`). Gaps are equal: 12px on phones, 16px wide. To stop things moving while the page loads: the empty strip is as tall as the filled one, and with `xl` text up to 420px the countdown has its own line from the first paint.

**Still moves:** on a first visit at 320 `xl`, the hero's date line wraps late and pushes the page down 60px. The live build does the same.

Also changed on Home: below 375px with `xl` text the five times sit in two rows (3 and 2). In one row العشاء was cut off, on live too. The small ص / م is no longer faded over a photo (one read 4.43:1 in the strip's new place).

**Reader counter (2.32:1).** The measurement, not a state. The button was enabled. `bare-scan.mjs` sampled the digit's font box, which is taller than its line and reaches above the round button onto the dark bar; it now samples only inside the element. On the drawn ink, «٣» and «١٠٠» are at least 5.9:1 (10th percentile) in classic, day, night and photos 22, 17, 04, 16, at 320 `xl` and 393. The disabled state shows a check mark and no number (3.2:1). No style changed.

**Sabha totals.** One glass card with «خلصت» and «العدد الكلي», shown from 0, instead of the small laps line. «ابدأ من الأول» now clears the round and the rounds only; «صفّر العدد الكلي» clears the overall count, also in two steps. Same key and shape, old data kept (`lib/sabha.ts`, `tests/content/sabha.test.ts`). The two clear buttons are stacked so the longer question moves nothing. The armed «ابدأ من الأول» had lost its glass and read 3.95:1 on photo 18, on live too; its tint now sits over the glass. A round was never counted by a change of target, and still is not.

Checked: Home and Sabha at 320, 393, 440 and 1366, photos 22 and 04 (23 and 18 wide), `md` and `xl`, Sabha with the player bar open and closed; `bare-scan.mjs` on their states: 0 bare text, 3967 contrast pieces, 0 below 4.5:1. Screenshots in `sohba-int/shots/home-order/`. The full glass, route and offline runs above were not repeated after these three changes.

The raw `out` folder, without `flatten-next.mjs`, can show a blank page after a quick in-app navigation, because the navigation files 404. The live build does the same; the flattened copy did not (4 of 4).

## Shared PC

The heavy lock was left behind several times, mostly by another session's runs and twice by this one when a tool timeout cut a run off (those two were released at once). A stale lock is taken over only after 20 minutes. Waiting on the lock, stale or busy, cost this run well over an hour.
