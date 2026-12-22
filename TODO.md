# TODO — technical debt, recorded not fixed

## 1. Text colours are literals, not tokens (blocks clean theming)
`app.css` + `design.css` carry ~2,600 lines with text colours written inline
(`rgba(244,241,232,…)`, `#f6efe0`, `#e8c98c`, …). The light "day" skin therefore
flips ink with `!important` plus an exception list for the surfaces that stay dark
(`.hero-sky`, `.mock-sky`, `.player-bar`, `.video-win`, `.live-overlay-wait`).

What the proper fix looks like, when it is scheduled:
1. Add `--ink`, `--ink-2`, `--accent`, `--ink-inverse` to `:root` in `app/theme.css`.
2. Replace every text `color:` in `app.css`/`design.css` with the matching token.
3. Drop the `!important` block and the exception list from `body[data-theme="day"]`.
4. Verify day/classic/night screenshots of: home, times, quran (normal + full screen),
   adhkar, hadith, listen, settings, friday, radio.

## 2. Mobile cost of `backdrop-filter`
Liquid Glass runs blur(14px) + saturate(135%) on every card. Not yet profiled on a
real phone. If scrolling drops frames, raise the blur radius only on large cards and
drop it on list rows.

## 3. Open product questions for Mohamed
- «اسمع الصفحة»: keep or remove.
- Tab bar height (now 76px on mobile).
- استماع in the desktop sidebar: keep or remove.
- Hide the 83 surahs محمد رفعت has no recording of.

## مفتوح
- **ورقة اليوم في رمضان مش بتفتح على الديسكتوب**: الشيت بيتولد جوه `.app-mobile` اللي `display:none` فوق ١٠٢٥px، فمفيش ورقة على ١٢٨٠ (مقيس: ٢٩ زرار `.mob-row` عرضهم ٠، والشيت ٠×٠). على ٣٦٤ بيفتح ويقرأ تمام. الحل: portal للشيت على `body` أو نسخة ديسكتوب من الزرار.
- **القوس السماوي في كارت النهار مش بيتشاف**: خطه غامق ٠.٥٢ على زجاج أبيض برضه مش بيقرأ؛ محتاج إما خط أتقل أو الرسمة تتحول لخط أرضية (horizon) بدل قوس واحد.
- **كارت الحديث في ثيم النهار**: النص `#1f2419` على `rgb(208,220,211)` = ١٠.٧٤–١١.٢٣:١ (مقيس من بكسلات اللقطة). مش فشل تباين؛ الإحساس إنه رمادي جاي من خط ١٤px رفيع على كارت فاتح جدًا. لو محمد حاسه باهت، الرافعة هي وزن الخط (500) أو تغميق لون الكارت شوية.
