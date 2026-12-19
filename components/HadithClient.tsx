'use client';
import { useEffect, useRef, useState } from 'react';
import AppShell from './AppShell';
import { BASE_PATH } from '@/lib/config';
import { IconFriday, IconMore } from './icons';

type Chapter = { id: number; name: string; n: number };
type Hadith = { n: number; t: string };
type Hit = { n: number; c: string; t: string };

const BOOKS = [
  { slug: 'bukhari', name: 'صحيح البخاري', chapters: 97, hadiths: 7277 },
  { slug: 'muslim', name: 'صحيح مسلم', chapters: 57, hadiths: 7459 },
] as const;
type Slug = (typeof BOOKS)[number]['slug'];

const ar = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const url = (p: string) => `${BASE_PATH}/data/hadith/${p}`;

// the two Sahihs, bundled with the app: nothing here waits on a network call
// to an outside service, and the numbering is the printed numbering of each book
function Body() {
  const [slug, setSlug] = useState<Slug | null>(null);
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [open, setOpen] = useState<Chapter | null>(null);
  const [hadiths, setHadiths] = useState<Hadith[] | null>(null);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const cache = useRef<Record<string, Hit[]>>({});

  useEffect(() => {
    if (!slug) return;
    let live = true;
    setChapters(null);
    fetch(url(`${slug}/index.json`))
      .then((r) => r.json())
      .then((d: Chapter[]) => { if (live) setChapters(d); })
      .catch(() => { if (live) setChapters([]); });
    return () => { live = false; };
  }, [slug]);

  useEffect(() => {
    if (!slug || !open) return;
    let live = true;
    setHadiths(null);
    fetch(url(`${slug}/${open.id}.json`))
      .then((r) => r.json())
      .then((d: Hadith[]) => { if (live) setHadiths(d); })
      .catch(() => { if (live) setHadiths([]); });
    return () => { live = false; };
  }, [slug, open]);

  const runSearch = async (term: string) => {
    if (!slug) return;
    const needle = term.trim();
    if (needle.length < 3) { setHits(null); return; }
    setSearching(true);
    try {
      let all = cache.current[slug];
      if (!all) {
        all = await fetch(url(`${slug}-search.json`)).then((r) => r.json());
        cache.current[slug] = all;
      }
      const plain = (s: string) => s.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '');
      const n = plain(needle);
      setHits(all.filter((h) => plain(h.t).includes(n)).slice(0, 40));
    } finally {
      setSearching(false);
    }
  };

  const book = BOOKS.find((b) => b.slug === slug) ?? null;

  return (
    <div className="adhkar-wrap">
      {!slug ? (
        <>
          <div className="adhkar-head">
            <h2>الصحيحان</h2>
            <span><bdi className="mock-num">{ar(154)}</bdi> بابًا · <bdi className="mock-num">{ar(14736)}</bdi> حديثًا</span>
          </div>
          <div className="adhkar-index">
            {BOOKS.map((b) => (
              <button type="button" className="adhkar-row" key={b.slug} onClick={() => { setSlug(b.slug); setOpen(null); setHits(null); setQ(''); }}>
                <span>{b.name}</span>
                <span className="adhkar-row-n"><bdi className="mock-num">{ar(b.hadiths)}</bdi></span>
              </button>
            ))}
          </div>
        </>
      ) : open ? (
        <>
          <button type="button" className="adhkar-back" onClick={() => { setOpen(null); setHadiths(null); }}>› رجوع للأبواب</button>
          <div className="adhkar-head">
            <h2>{open.name}</h2>
            <span><bdi className="mock-num">{ar(open.n)}</bdi> حديثًا</span>
          </div>
          <div className="adhkar-items">
            {hadiths === null ? <span className="adhkar-body">…</span> : hadiths.map((h) => (
              <article className="adhkar-card" key={h.n}>
                <p className="adhkar-body">{h.t}</p>
                <div className="adhkar-foot">
                  <span className="adhkar-rep">{book?.name} · <bdi className="mock-num">{ar(h.n)}</bdi></span>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          <button type="button" className="adhkar-back" onClick={() => { setSlug(null); setChapters(null); setHits(null); setQ(''); }}>› رجوع للصحيحين</button>
          <div className="adhkar-head">
            <h2>{book?.name}</h2>
            <span><bdi className="mock-num">{ar(book?.chapters ?? 0)}</bdi> بابًا</span>
          </div>
          <div className="had-search">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void runSearch(q); }}
              placeholder="ابحث في نص الأحاديث…"
              aria-label="ابحث في نص الأحاديث"
            />
            <button type="button" onClick={() => void runSearch(q)}>{searching ? '…' : 'بحث'}</button>
          </div>
          {hits ? (
            <div className="adhkar-items">
              {hits.length === 0 ? <p className="adhkar-body">لا حديث فيه هذه الكلمة.</p> : hits.map((h) => (
                <article className="adhkar-card" key={`${h.c}-${h.n}`}>
                  <p className="adhkar-body">{h.t}</p>
                  <div className="adhkar-foot">
                    <span className="adhkar-rep">{h.c} · <bdi className="mock-num">{ar(h.n)}</bdi></span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="adhkar-index">
              {(chapters ?? []).map((c) => (
                <button type="button" className="adhkar-row" key={c.id} onClick={() => setOpen(c)}>
                  <span>{c.name}</span>
                  <span className="adhkar-row-n"><bdi className="mock-num">{ar(c.n)}</bdi></span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <p className="adhkar-src">
        النصّ من صحيح البخاري وصحيح مسلم كما في مطبوعاتهما · البيانات مضمّنة داخل التطبيق ولا تُجلب من خدمة خارجية
      </p>
    </div>
  );
}

export default function HadithClient() {
  return (
    <AppShell
      active="/hadith"
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <h1>الحديث</h1>
              <p>الصحيحان · <bdi className="mock-num">{ar(154)}</bdi> بابًا · <bdi className="mock-num">{ar(14736)}</bdi> حديثًا</p>
            </div>
          </header>
          <Body />
        </>
      }
      mobile={
        <>
          <header className="mock-head">
            <div className="mock-head-text">
              <h1 className="mob-title">الحديث</h1>
              <p className="mob-sub">الصحيحان · <bdi className="mock-num">{ar(14736)}</bdi> حديثًا</p>
            </div>
          </header>
          <Body />
        </>
      }
    />
  );
}
