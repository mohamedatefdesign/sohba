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

**Partly done:** `--ink`, `--ink-2`, `--accent`, `--ink-inverse` exist in `theme.css` and replace the
literals that had exactly those values. Still open: the day `!important` block, the exception list and
about 170 other literal colours. Removing the block changes how the day skin looks, so it needs a yes.

## 2. Mobile cost of `backdrop-filter`
Liquid Glass runs blur(14px) + saturate(135%) on every card. Not yet profiled on a
real phone. If scrolling drops frames, raise the blur radius only on large cards and
drop it on list rows.

## 3. Open product questions for Mohamed
- «اسمع الصفحة»: keep or remove.
- استماع in the desktop sidebar: keep or remove.
- Hide the 83 surahs محمد رفعت has no recording of.

## مفتوح
- **الشمس مش بتتشاف على القوس في ثيم النهار**: القوس نفسه بقى بيقرأ (٢.٣٦–٢.٥:١)، لكن `.sky-body` و`.sky-wash` و`.sky-bloom` كلهم `mix-blend-mode: screen` — ضوء أبيض على كارت فاتح، فمفيش قرص شمس على القوس. الاختيارات: قرص ذهبي `#c9a04a` بوضع blend عادي، أو نسيب القوس خط مرسوم، أو نشيل القوس والشمس من ثيم النهار خالص.
- **كارت الحديث في ثيم النهار — اتعمل نصه**: المادة اتغمقت درجة والوزن اتخن (ضربة شعرة ٠.٢px)، والحبر زي ما هو. اللي لسه مفتوح: أميري فيه ٤٠٠ و٧٠٠ بس، فـ500 مش موجود في الخط. لو محمد لسه حاسه باهت، الرافعتين الباقيين: أميري ٧٠٠ (تقيل) أو مقاس ١٤ → ١٥px.

## من شغل الأساسات (docs/PHASES_REPORT.md)
- أحاديث الشريط في الرئيسية مقصوصة: القرار عندك، والمقارنة في `docs/HADITH_TICKER_REVIEW.md`.
- أغلب أرقام صحيح مسلم والموطأ لسه «ترقيم النسخة».
- البحث في الأحاديث ما بيشتغلش أوفلاين (ملفات البحث حوالي ٣٩ ميجا).

- رابط التحميل المسبق للصفحات (`__next.*.txt`) بيرجع 404 في build ويندوز.

## من شغل الـUI polish (docs/UI_POLISH_REPORT.md)
- المصحف على 320 صغير.
- كروت ورد الرئيسية على النهار حدودها خفيفة.
- بحث في الاستماع وفلتر لأبواب الأذكار: مستنيين قرار.
- سبحة الورد بتصفّر بضغطة زيادة بعد ٣٣: مستنية قرار.
- قنوات متكررة في صفحة الراديو، وعمودين الإمساك/الفجر متطابقين في جدول رمضان.

## من شغل الموبايل (docs/IOS_MOBILE_REPORT.md)
- تجربة على iPhone حقيقي: safe areas، الكيبورد، السحب، قفل الـscroll.
- landscape: الظاهر من صفحة المصحف حوالي 240px.
- مصحف الموبايل مابيتبعش التلاوة للصفحة اللي بعدها لو التلاوة من استماع (كان كده قبل الشغل).
- CSS مابقاش مستخدم: `.set-mob`، `.mob-back`.

## من شغل الأساس (docs/UI_FOUNDATION_REPORT.md)
- لقطات قبل/بعد محتاجة عين، وتجربة على iPhone حقيقي قبل الدمج.
- layout shift من وصول الخط على أول تحميل (`/hadith` على 393 = 0.29): preload لملفين Plex العربي.
- رمضان: قايمة الشهر من غير placeholder.
- `xl`: سطر المشغّل التاني بيتقطع على 393، وجدول الأسبوع على 320 أرقامه متلزقة.
- build ويندوز بيكتب ملفات `__next.*.txt` في فولدرات؛ السيرفر المحلي لازم يقدّم الأسماء اللي بنقط.
