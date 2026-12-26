'use client';
// search in the Quran, on the device. the text is asked for only when this is
// opened; a result is the ayah to the letter, as the app's file has it
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { BASE_PATH } from '@/lib/config';
import { pageOfAyah } from '@/lib/mushafNav';
import { loadQuran, quranReady, queryPattern, searchQuran, type Verse } from '@/lib/quranSearch';
import { surahName } from '@/lib/surahs';
import { arNum } from './Count';

const STEP = 40;
// what was typed stays while the reader goes to a result and comes back
let typed = '';

export default function QuranSearch({ onOpen }: { onOpen: (page: number, ayah: string) => void }) {
  const [verses, setVerses] = useState<Verse[] | null>(quranReady);
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [q, setQ] = useState(typed);
  const [shown, setShown] = useState(STEP);
  const later = useDeferredValue(q);

  useEffect(() => {
    if (verses) return;
    let alive = true;
    setFailed(false);
    loadQuran(BASE_PATH, (n) => { if (alive) setDone(n); }).then(
      (v) => { if (alive) setVerses(v); },
      () => { if (alive) setFailed(true); },
    );
    return () => { alive = false; };
  }, [nonce, verses]);

  const found = useMemo(() => (verses ? searchQuran(verses, later) : []), [verses, later]);
  const asked = queryPattern(later) !== null;

  return (
    <div className="mx-search">
      <input
        type="search"
        className="mx-input"
        data-autofocus
        value={q}
        onChange={(e) => { typed = e.target.value; setQ(typed); setShown(STEP); }}
        placeholder="اكتب كلمة أو جزء من آية"
        aria-label="ابحث في القرآن"
        enterKeyHint="search"
      />
      {!verses ? (
        failed ? (
          <div className="mx-note" role="alert">
            <p>نص المصحف ما وصلش كله. وصل <bdi>{arNum(done)}</bdi> من ١١٤ سورة.</p>
            <button type="button" className="mx-btn" onClick={() => setNonce((n) => n + 1)}>جرّب تاني</button>
          </div>
        ) : (
          <div className="mx-note">
            <progress max={114} value={done} aria-label="تحميل نص المصحف" />
            <p role="status">بنجهّز نص المصحف: <bdi>{arNum(done)}</bdi> من ١١٤</p>
          </div>
        )
      ) : (
        <>
          <p className="mx-note" role="status">
            {!asked ? 'اكتب حرفين على الأقل' : found.length ? <>النتائج: <bdi>{arNum(found.length)}</bdi></> : 'مفيش آية فيها الكلام ده'}
          </p>
          <ul className="mx-list">
            {found.slice(0, shown).map((v) => (
              <li key={`${v.s}:${v.a}`}>
                <button type="button" className="mx-hit" onClick={() => onOpen(pageOfAyah(v.s, v.a), `${v.s}:${v.a}`)}>
                  <span className="mx-ayah">{v.text}</span>
                  <span className="mx-where">سورة {surahName(v.s)} · الآية {arNum(v.a)}</span>
                </button>
              </li>
            ))}
          </ul>
          {found.length > shown ? (
            <button type="button" className="mx-btn" onClick={() => setShown((n) => n + STEP)}>اعرض كمان</button>
          ) : null}
        </>
      )}
    </div>
  );
}
