'use client';
import { useEffect, useLayoutEffect, useState } from 'react';
import { APP } from '@/lib/config';
import { CITIES, usePlace, setPlace } from '@/lib/place';
import { FONT_OPTIONS, METHOD_OPTIONS, THEME_OPTIONS, TYPE_OPTIONS, useFontId, setFontId, useMethodId, setMethodId, useName, setName, useThemeId, setThemeId, useThemeAuto, setThemeAuto, useTypeId, setTypeId } from '@/lib/prefs';
import { ADHAN_LIMIT, ADHAN_VOICES, DEFAULT_PREFS, primeChime, getAdhanPrefs, setAdhanPrefs, type AdhanPrefs } from '@/lib/adhan';
import { RECITERS, useLive } from './live';
import Screen from './Screen';
import NavBar from './NavBar';
import { Choice, CityRow, Group, Switch } from './Grouped';
import ReciterPicker from './ReciterPicker';
import { PhotoField, PhotoRow } from './PhotoPicker';
import { PageColourField, PageColourGroup } from './PageColour';
import BackupPanel from './mine/Backup';

function Avatar({ size }: { size: number }) {
  const name = useName();
  const letter = name.trim() ? name.trim()[0] : 'م';
  return <span className="set-avatar" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{letter}</span>;
}

function NameField() {
  const name = useName();
  const [v, setV] = useState('');
  useEffect(() => setV(name), [name]);
  return (
    <div className="set-field">
      <label className="set-label" htmlFor="set-name"><b>الاسم</b><i>تظهر به التحية وعلى دائرة الحساب، ويُحفظ على جهازك فقط</i></label>
      <div className="set-name-row">
        <Avatar size={38} />
        <input
          id="set-name"
          className="set-input"
          value={v}
          onChange={(e) => { setV(e.target.value); setName(e.target.value); }}
          placeholder="اكتب اسمك"
          maxLength={40}
          autoComplete="off"
        />
      </div>
    </div>
  );
}

function CityField() {
  const place = usePlace();
  const known = CITIES.some((c) => c.id === place.id);
  return (
    <div className="set-field">
      <label className="set-label" htmlFor="set-city"><b>المدينة</b><i>مواقيت الصلاة تُحسب لها على الجهاز</i></label>
      <select
        id="set-city"
        className="set-select"
        value={known ? place.id : 'current'}
        onChange={(e) => {
          const c = CITIES.find((x) => x.id === e.target.value);
          if (c) setPlace({ ...c, source: 'manual' });
        }}
      >
        {known ? null : <option value="current">{place.label}</option>}
        {CITIES.map((c) => (
          <option key={c.id} value={c.id}>{c.label}</option>
        ))}
      </select>
    </div>
  );
}

function MethodField() {
  const id = useMethodId();
  return (
    <div className="set-field">
      <label className="set-label" htmlFor="set-method"><b>طريقة الحساب</b><i>«تلقائي» يختار طريقة المدينة، والمواقيت تُحسب على جهازك</i></label>
      <select id="set-method" className="set-select" value={id} onChange={(e) => setMethodId(e.target.value as typeof id)}>
        {METHOD_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </div>
  );
}

function ReciterField() {
  const { reciter, setReciter } = useLive();
  return (
    <div className="set-field">
      <label className="set-label" htmlFor="set-reciter"><b>المقرئ الافتراضي</b><i>يُفتح به القارئ والتلاوة في الداخل</i></label>
      <select id="set-reciter" className="set-select" value={reciter} onChange={(e) => setReciter(e.target.value)}>
        {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
    </div>
  );
}

function useAdhan() {
  const { unlockAdhan, stopAdhan } = useLive();
  const [prefs, setPrefs] = useState<AdhanPrefs | null>(null);
  useLayoutEffect(() => setPrefs(getAdhanPrefs()), []);
  const patch = (p: Partial<AdhanPrefs>) => setPrefs(setAdhanPrefs(p));
  const toggle = () => {
    if (!prefs) return;
    if (prefs.on) {
      stopAdhan();
    } else {
      // the same tap the adhan card needs: it unlocks sound and asks to notify
      unlockAdhan();
      primeChime();
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
    }
    patch({ on: !prefs.on });
  };
  // the rows are there from the first paint, holding the defaults until read
  return { prefs: prefs ?? DEFAULT_PREFS, patch, toggle };
}

function AdhanField() {
  const { prefs, patch, toggle } = useAdhan();
  return (
    <div className="set-field">
      <span className="set-label"><b>تنبيه الأذان</b><i>{ADHAN_LIMIT}</i></span>
      <div className="set-inline">
        <button
          type="button"
          className={`set-toggle${prefs.on ? ' is-on' : ''}`}
          aria-pressed={prefs.on}
          aria-label={`تنبيه الأذان: ${prefs.on ? 'مُشغَّل' : 'مُوقَف'}`}
          onClick={toggle}
        >
          <span className="set-toggle-dot" aria-hidden="true" />
          {prefs.on ? 'مُشغَّل' : 'مُوقَف'}
        </button>
        <select className="set-select set-select-sm" value={prefs.voice} onChange={(e) => patch({ voice: e.target.value })} aria-label="صوت المؤذن">
          {ADHAN_VOICES.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        <select className="set-select set-select-sm" value={prefs.offset} onChange={(e) => patch({ offset: Number(e.target.value) })} aria-label="التنبيه قبل الأذان">
          {[0, 5, 10, 15].map((m) => <option key={m} value={m}>{m === 0 ? 'بلا تنبيه مسبق' : `قبل الأذان بـ ${m} دقائق`}</option>)}
        </select>
      </div>
    </div>
  );
}

function FontField() {
  const id = useFontId();
  return (
    <div className="set-field">
      <span className="set-label"><b>الخط</b><i>للي بيجد الخط الحالي صعب في القراءة</i></span>
      <div className="set-fonts">
        {FONT_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`set-font${id === o.id ? ' is-on' : ''}${o.id === 'amiri' ? ' is-amiri' : ''}`}
            aria-pressed={id === o.id}
            onClick={() => setFontId(o.id)}
          >
            <b>{o.label}</b>
            <i>{o.note}</i>
            <span className="set-font-demo">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ · ٢٤ ذكرًا</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SizeField() {
  const id = useTypeId();
  return (
    <div className="set-field">
      <span className="set-label"><b>حجم الخط</b><i>يكبّر واجهة التطبيق كلها — سطور المصحف تفضل بحجمها</i></span>
      <div className="set-sizes" role="group" aria-label="حجم الخط">
        {TYPE_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`set-size${id === o.id ? ' is-on' : ''}`}
            aria-pressed={id === o.id}
            onClick={() => setTypeId(o.id)}
          >
            <b style={{ fontSize: `${16 * o.scale}px` }}>أ</b>
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ThemeField() {
  const id = useThemeId();
  const auto = useThemeAuto();
  return (
    <div className="set-field">
      <span className="set-label"><b>المظهر</b><i>الشكل بس — نفس التخطيط والأحجام، ألوان وخلفية مختلفة</i></span>
      <div className="set-fonts">
        {THEME_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`set-font${id === o.id ? ' is-on' : ''}`}
            aria-pressed={id === o.id}
            onClick={() => setThemeId(o.id)}
          >
            <b>{o.label}</b>
            <i>{o.note}</i>
          </button>
        ))}
      </div>
      <div className="set-adhan-row">
        <button
          type="button"
          className={`set-toggle${auto ? ' is-on' : ''}`}
          aria-pressed={auto}
          onClick={() => setThemeAuto(!auto)}
        >
          <span className="set-toggle-dot" aria-hidden="true" />
          {auto ? 'مُشغَّل' : 'مُوقَف'}
        </button>
        <span className="set-hint">بدّل للمظهر الليلي تلقائيًا من المغرب للفجر</span>
      </div>
    </div>
  );
}

function Note({ card }: { card?: boolean }) {
  return (
    <p className={`set-note${card ? ' note-card' : ''}`}>
      كل ما في هذه الصفحة محفوظ على جهازك وحده — لا حساب ولا سيرفر. مسح بيانات المتصفح يمسحه.
    </p>
  );
}

const OFFSETS = [0, 5, 10, 15];
const offsetLabel = (m: number) => (m === 0 ? 'بلا تنبيه مسبق' : `قبل الأذان بـ ${m} دقائق`);

/** the same settings as inset grouped lists, the way a phone lists them */
function PhoneFields() {
  const name = useName();
  const [typed, setTyped] = useState('');
  useEffect(() => setTyped(name), [name]);
  const method = useMethodId();
  const { reciter, setReciter } = useLive();
  const { prefs, patch, toggle } = useAdhan();
  const theme = useThemeId();
  const auto = useThemeAuto();
  const font = useFontId();
  return (
    <div className="grp-list">
      <Group label="حسابك" note="تظهر به التحية وعلى دائرة الحساب، ويُحفظ على جهازك فقط">
        <label className="grp-row">
          <span className="grp-text"><b>الاسم</b></span>
          <input className="grp-input" value={typed} onChange={(e) => { setTyped(e.target.value); setName(e.target.value); }} placeholder="اكتب اسمك" maxLength={40} autoComplete="off" />
        </label>
      </Group>

      <Group label="المواقيت" note="«تلقائي» يختار طريقة المدينة، والمواقيت تُحسب على جهازك">
        <CityRow />
        <label className="grp-row">
          <span className="grp-text"><b>طريقة الحساب</b></span>
          <select className="grp-select" value={method} onChange={(e) => setMethodId(e.target.value as typeof method)}>
            {METHOD_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
      </Group>

      <Group label="القرآن" note="يُفتح به القارئ والتلاوة في الداخل">
        <ReciterPicker value={reciter} onChange={setReciter} variant="menu" row />
      </Group>

      <PageColourGroup />

      <Group label="الأذان" note={ADHAN_LIMIT}>
        <Switch label="تنبيه الأذان" on={prefs.on} onToggle={toggle} />
        <label className="grp-row">
          <span className="grp-text"><b>المؤذن</b></span>
          <select className="grp-select" value={prefs.voice} onChange={(e) => patch({ voice: e.target.value })}>
            {ADHAN_VOICES.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="grp-row">
          <span className="grp-text"><b>التنبيه المسبق</b></span>
          <select className="grp-select" value={prefs.offset} onChange={(e) => patch({ offset: Number(e.target.value) })}>
            {OFFSETS.map((m) => <option key={m} value={m}>{offsetLabel(m)}</option>)}
          </select>
        </label>
      </Group>

      <Group label="المظهر" note="الشكل بس — نفس التخطيط والأحجام، ألوان وخلفية مختلفة">
        <PhotoRow />
        {THEME_OPTIONS.map((o) => <Choice key={o.id} title={o.label} note={o.note} on={theme === o.id} onPick={() => setThemeId(o.id)} />)}
        <Switch label="المظهر الليلي تلقائيًا من المغرب للفجر" on={auto} onToggle={() => setThemeAuto(!auto)} />
      </Group>

      <Group label="الخط" note="للي بيجد الخط الحالي صعب في القراءة">
        {FONT_OPTIONS.map((o) => (
          <Choice
            key={o.id}
            title={o.label}
            note={o.note}
            extra={<span className={`set-font-demo${o.id === 'amiri' ? ' is-amiri' : ''}`}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ · ٢٤ ذكرًا</span>}
            on={font === o.id}
            onPick={() => setFontId(o.id)}
          />
        ))}
      </Group>

      <Group>
        <div className="grp-pad"><SizeField /></div>
      </Group>
    </div>
  );
}

export default function SettingsClient() {
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text"><h1>الإعدادات</h1><p>{APP.name} · {APP.tagline}</p></div>
          </header>
          <div className="set-grid">
            <section className="set-card">
              <h2>حسابك</h2>
              <NameField />
              <Note />
            </section>
            <section className="set-card">
              <h2>المواقيت</h2>
              <CityField />
              <MethodField />
            </section>
            <section className="set-card">
              <h2>القرآن والأذان</h2>
              <ReciterField />
              <PageColourField />
              <AdhanField />
            </section>
            <section className="set-card">
              <h2>الخط</h2>
              <FontField />
              <SizeField />
            </section>
            <section className="set-card">
              <h2>المظهر</h2>
              <PhotoField />
              <ThemeField />
            </section>
            <BackupPanel />
            <section className="set-card">
              <h2>عن التطبيق</h2>
              <p className="set-about">
                مواقيت الصلاة تُحسب على جهازك · المصحف بالرسم العثماني · الأذكار من حصن المسلم · الحديث من مجموعات مضمّنة · البث من mp3quran وmisrquran.
              </p>
            </section>
          </div>
        </>
      }
      mobile={
        <>
          <NavBar back title="الإعدادات" sub={`${APP.name} · ${APP.tagline}`} />
          <PhoneFields />
          <div className="my-wrap"><BackupPanel /></div>
          <Note card />
        </>
      }
    />
  );
}
