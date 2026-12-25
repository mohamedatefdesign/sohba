'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Screen from './Screen';
import NavBar from './NavBar';
import { useLevels } from './useLevels';
import { BASE_PATH } from '@/lib/config';
import { IconFriday } from './icons';
import { Count, FORMS } from './Count';
import collectionsJson from '@/data/hadith-collections.json';
import { LoadFail, Skeleton, useSlow } from './skel';
import { getList, needleOf, searchHadiths, type Hit, type Row } from '@/lib/hadithData';
import { hadithNumber, numberingNote } from '@/lib/hadithRef';
import ShareButton from './ShareButton';

type Collection = { slug: string; name: string; hadiths: number; chapters: number; mb: number };
type Chapter = { id: string; a: number; b: number; n: number; en: string; ar?: string };
type Hadith = { n: number; t: string };

const ar = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const url = (p: string) => `${BASE_PATH}/data/hadith/${p}`;

// the longest chapter holds 769 hadiths: they are drawn a step at a time, well
// ahead of the reader. what is below is only added to, so nothing above moves
const FIRST = 5;
const STEP = 3;
function InSteps<T>({ items, children }: { items: T[]; children: (item: T) => ReactNode }) {
  const [shown, setShown] = useState(FIRST);
  const more = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = more.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const seen = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setShown((n) => n + STEP); },
      // a wide screen scrolls its own column, a phone the page
      { root: el.closest('.desk-b-main'), rootMargin: '0px 0px 4000px 0px' },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [shown]);
  return (
    <>
      {items.slice(0, shown).map(children)}
      {/* also the way on for a keyboard or a screen reader */}
      {shown < items.length ? <button type="button" ref={more} className="rd-btn had-more note-card" onClick={() => setShown((n) => n + STEP)}>اعرض المزيد</button> : null}
    </>
  );
}

// every collection is bundled with the app and loaded only when it is opened;
// the text is never rewritten; which number is printed beside it: lib/hadithRef
function Body({ phone }: { phone?: boolean }) {
  // the list of collections is part of the app, not something to fetch: a
  // runtime request for a static file can come back empty (a 404 cached while a
  // deploy is landing) and the page then shows a heading over nothing at all
  const [cols, setCols] = useState<Collection[]>(collectionsJson as Collection[]);
  const [slug, setSlug] = useState<string | null>(null);
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [open, setOpen] = useState<Chapter | null>(null);
  const [hadiths, setHadiths] = useState<Hadith[] | null>(null);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [searched, setSearched] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [nonce, setNonce] = useState(0);
  // a failed fetch is said out loud; it must not read as "nothing here"
  const [failed, setFailed] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const run = useRef(0);
  const opened = useRef<Set<string>>(new Set());
  const cache = useRef<Record<string, Row[]>>({});
  const levels = useLevels(open ? 2 : slug ? 1 : 0);
  const toChapters = () => { setOpen(null); setHadiths(null); };
  const toCollections = () => { setSlug(null); setChapters(null); };

  useEffect(() => {
    if (!slug) return;
    let live = true;
    setChapters(null);
    setFailed(false);
    getList<Chapter>(url(`${slug}/index.json`))
      .then((d) => { if (live) setChapters(d); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [slug, nonce]);

  useEffect(() => {
    if (!slug || !open) return;
    let live = true;
    setHadiths(null);
    setFailed(false);
    getList<Hadith>(url(`${slug}/${open.id}.json`))
      .then((d) => { if (live) setHadiths(d); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [slug, open, nonce]);

  const search = async (term: string) => {
    const mine = ++run.current;
    setSearchFailed(false);
    if (needleOf(term).length < 3) { setHits(null); setBusy(false); return; }
    setBusy(true);
    try {
      const found = await searchHadiths(term, (cols ?? []).filter((c) => opened.current.has(c.slug)), cache.current, url);
      if (mine !== run.current) return;
      setSearched(found.searched);
      setHits(found.hits);
    } catch {
      if (mine !== run.current) return;
      setHits(null);
      setSearchFailed(true);
    }
    setBusy(false);
  };

  // a wait only exists while something is actually being fetched: the list of
  // collections comes with the app, so it never shows a skeleton
  const chaptersSlow = useSlow(!!slug && !open && chapters === null);
  const hadithsSlow = useSlow(!!open && hadiths === null);
  const searchSlow = useSlow(busy);
  const col = (cols ?? []).find((c) => c.slug === slug) ?? null;
  const notLoaded = (cols ?? []).filter((c) => !opened.current.has(c.slug)).map((c) => c.name);

  return (
    <>
    {phone ? (
      <NavBar
        back
        up={open
          ? { label: 'الأبواب', onUp: () => { levels.up(); toChapters(); } }
          : slug ? { label: 'المجموعات', onUp: () => { levels.up(); toCollections(); } } : null}
        title="الحديث"
        sub={<>٩ مجموعات · <bdi className="mock-num">{ar(36064)}</bdi> حديثًا</>}
      />
    ) : null}
    <div className="adhkar-wrap">
      {/* where the text comes from, said on the page and not only in a footnote */}
      <p className="had-credit note-card">
        مصدر نصوص الأحاديث:{' '}
        <a href="https://github.com/fawazahmed0/hadith-api" target="_blank" rel="noopener noreferrer">fawazahmed0/hadith-api</a>
        {' '}· {numberingNote(slug)}
      </p>
      {!slug ? (
        <>
          <div className="had-search">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void search(q); }}
              placeholder="ابحث في نص الأحاديث…"
              aria-label="ابحث في نص الأحاديث"
            />
            <button type="button" onClick={() => void search(q)}>{busy ? '…' : 'بحث'}</button>
          </div>
          {searchFailed || searchSlow ? <LoadFail onRetry={() => void search(q)} note="البحث ما كملش" /> : null}
          {q.trim() && needleOf(q).length < 3 ? <p className="had-note note-card" role="status">اكتب ثلاثة أحرف على الأقل.</p> : null}
          {hits && !searched.length ? <p className="had-note note-card" role="status">افتح مجموعة أولًا ليُبحث فيها.</p> : null}
          {hits && searched.length ? (
            <>
              {hits.length >= 60 ? <p className="had-note note-card" role="status">تظهر أول ٦٠ نتيجة فقط، ولم يكتمل البحث. ضيّق كلمة البحث.</p> : null}
              <p className="had-note note-card">
                بحث في: {searched.length ? searched.join('، ') : 'لا شيء بعد'}
                {notLoaded.length ? ` · لم يُبحث بعد (يُضاف عند فتحه): ${notLoaded.join('، ')}` : ''}
              </p>
              <div className="adhkar-items">
                {hits.length === 0 ? <p className="adhkar-body">لا حديث فيه هذه الكلمة في المجموعات المفتوحة.</p> : hits.filter((h) => h.t.trim()).map((h) => (
                  <article className="adhkar-card" key={`${h.slug}-${h.n}`}>
                    <p className="adhkar-body">{h.t}</p>
                    <div className="adhkar-foot">
                      <span className="adhkar-rep">{(cols ?? []).find((c) => c.slug === h.slug)?.name} · <bdi className="mock-num">{hadithNumber(h.slug, h.n).label}</bdi></span>
                      <ShareButton text={h.t} source={`${(cols ?? []).find((c) => c.slug === h.slug)?.name} · ${hadithNumber(h.slug, h.n).label}`} />
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="adhkar-index had-cols">
              {(cols ?? []).map((c) => (
                <button type="button" className="adhkar-row" key={c.slug} onClick={() => { if (phone) levels.down(); opened.current.add(c.slug); setSlug(c.slug); setOpen(null); setHits(null); setQ(''); run.current++; setBusy(false); setSearchFailed(false); }}>
                  <span>
                    {c.name}
                    <i className="had-range"> · <Count n={c.chapters} forms={FORMS.bab} /></i>
                  </span>
                  <span className="adhkar-row-n"><Count n={c.hadiths} forms={FORMS.hadith} /></span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : open ? (
        <>
          {phone ? null : <button type="button" className="adhkar-back" onClick={toChapters}>› رجوع للأبواب</button>}
          <div className="adhkar-head">
            <h2>{open.ar ?? `${col?.name} · الكتاب ${ar(Number(open.id))}`}</h2>
            <span><Count n={open.n} forms={FORMS.hadith} /></span>
          </div>
          <div className="adhkar-items">
            {hadiths === null ? (
              failed || hadithsSlow ? <LoadFail onRetry={() => setNonce((n) => n + 1)} note="أحاديث الباب ما وصلتش" /> : <Skeleton rows={4} h={96} />
            ) : (
              <InSteps key={`${slug}/${open.id}`} items={hadiths.filter((h) => h.t.trim())}>
                {(h) => (
                  <article className="adhkar-card" key={h.n}>
                    <p className="adhkar-body">{h.t}</p>
                    <div className="adhkar-foot">
                      <span className="adhkar-rep">{col?.name} · <bdi className="mock-num">{hadithNumber(slug, h.n).label}</bdi></span>
                      <ShareButton text={h.t} source={`${col?.name} · ${hadithNumber(slug, h.n).label}`} />
                    </div>
                  </article>
                )}
              </InSteps>
            )}
          </div>
        </>
      ) : (
        <>
          {phone ? null : <button type="button" className="adhkar-back" onClick={toCollections}>› رجوع للمجموعات</button>}
          <div className="adhkar-head">
            <h2>{col?.name}</h2>
            <span><Count n={col?.hadiths ?? 0} forms={FORMS.hadith} /></span>
          </div>
          <div className="adhkar-index">
            {chapters === null ? (
              failed || chaptersSlow ? <LoadFail onRetry={() => setNonce((n) => n + 1)} note="أبواب المجموعة ما وصلتش" /> : <Skeleton rows={6} h={72} />
            ) : null}
            {(chapters ?? []).map((c) => (
              <button type="button" className="adhkar-row" key={c.id} onClick={() => { if (phone) levels.down(); setOpen(c); }}>
                <span>
                  {c.ar ?? <span>الكتاب <bdi className="mock-num">{ar(Number(c.id))}</bdi></span>}
                  <i className="had-range"> · الكتاب <bdi className="mock-num">{ar(Number(c.id))}</bdi></i>
                </span>
                <span className="adhkar-row-n"><Count n={c.n} forms={FORMS.hadith} /></span>
              </button>
            ))}
          </div>
        </>
      )}
      <p className="adhkar-src note-card">
        النصّ العربي من مجموعات حديثية مضمّنة داخل التطبيق (fawazahmed0/hadith-api، رخصة Unlicense)، بلا دمج ولا إعادة صياغة
      </p>
    </div>
    </>
  );
}

export default function HadithClient() {
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <h1>الحديث</h1>
              <p>٩ مجموعات · <bdi className="mock-num">{ar(36064)}</bdi> حديثًا · تُفتح المجموعة عند الطلب</p>
            </div>
          </header>
          <Body />
        </>
      }
      mobile={<Body phone />}
    />
  );
}
