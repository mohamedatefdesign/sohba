'use client';
/* The adhkar booklet: choose chapters, look, then the browser's own print makes
   the paper or the PDF. No library. The printed copy is a second one, put
   straight under <body>, so nothing of the app's layout touches the pages. */
import { useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { PAPERS, chosenChapters, toggle, type BookletChapter, type Paper } from '@/lib/booklet';
import { CHAPTER_GROUPS, CHAPTER_LIST } from '@/lib/adhkarChapters';
import { APP } from '@/lib/config';
import { matches } from '@/lib/search';
import { Count, FORMS, arNum } from './Count';
import NavBar from './NavBar';
import Screen, { Slot } from './Screen';
import SearchField, { useKeptQuery } from './SearchField';

// the shell draws the screen twice (phone and wide): one choice for both, and it
// stays while the reader looks at another screen
type Choice = { chosen: ReadonlySet<string>; paper: Paper };
const EMPTY: Choice = { chosen: new Set(), paper: 'A5' };
let choice = EMPTY;
const watching = new Set<() => void>();
const set = (next: Partial<Choice>) => {
  choice = { ...choice, ...next };
  watching.forEach((f) => f());
};
const useChoice = () => useSyncExternalStore((f) => { watching.add(f); return () => { watching.delete(f); }; }, () => choice, () => EMPTY);

export function BookletDoc({ chapters, source }: { chapters: BookletChapter[]; source: string }) {
  return (
    <div className="bk-doc" dir="rtl" lang="ar">
      {chapters.map((c, n) => (
        <section className="bk-chapter" key={c.slug}>
          <h2>{c.name}</h2>
          {c.items.map((it, i) => (
            <div className="bk-item" key={i}>
              <p className="bk-text">{it.text}</p>
              {it.count ? <p className="bk-count">التكرار: <bdi>{arNum(it.count)}</bdi></p> : null}
              {/* with the last dhikr, so it is never alone at the head of a page */}
              {i === c.items.length - 1 ? <p className="bk-source">حصن المسلم · {APP.name}</p> : null}
              {/* the address once, at the end of the booklet */}
              {i === c.items.length - 1 && n === chapters.length - 1 ? <p className="bk-source">المصدر: <bdi>{source}</bdi></p> : null}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

// margins and the paper size are asked for only while this screen is open
const pageRule = (paper: Paper) =>
  `@page { size: ${paper}; margin: 12mm 12mm 16mm; @bottom-center { content: counter(page); font-family: 'IBM Plex Sans Arabic', sans-serif; font-size: 9pt; color: #000; } }`;

function Printed({ chapters, source }: { chapters: BookletChapter[]; source: string }) {
  const { chosen, paper } = useChoice();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const wide = useContext(Slot) === 'desk';
  if (!mounted || !wide) return null;
  const list = chosenChapters(chapters, chosen);
  return createPortal(
    <div className="bk-print">
      <style>{pageRule(paper)}</style>
      {list.length ? <BookletDoc chapters={list} source={source} /> : <p dir="rtl">لسه ما اخترتش أي باب.</p>}
    </div>,
    document.body,
  );
}

// straight from the tap: Safari may refuse a print that comes later. the faces are
// already here, the preview is drawn in them
const print = () => window.print();

function Body({ chapters, source }: { chapters: BookletChapter[]; source: string }) {
  const { chosen, paper } = useChoice();
  const [q, setQ] = useKeptQuery('booklet');
  const list = chosenChapters(chapters, chosen);
  const found = q.trim() ? CHAPTER_LIST.filter((c) => matches(q, c.name)) : CHAPTER_LIST;
  const items = list.reduce((n, c) => n + c.items.length, 0);
  return (
    <div className="adhkar-wrap">
      <div className="adhkar-card">
        <p className="bk-how"><b>على iPhone:</b> من Safari دوس «مشاركة» ثم «طباعة»، وبعدين زرار المشاركة اللي فوق المعاينة ثم «حفظ في الملفات».</p>
        <p className="bk-how">على الكمبيوتر أو أندرويد: دوس «اطبع» واختار «حفظ كـ PDF».</p>
      </div>
      <SearchField value={q} onChange={setQ} label="دوّر على باب" />
      <div className="adhkar-card bk-pick">
        {found.length ? null : <p role="status">مفيش باب بالاسم ده.</p>}
        {CHAPTER_GROUPS.map((g) => {
          const rows = found.filter((c) => c.group === g.id);
          return rows.length ? (
            <fieldset key={g.id}>
              <legend>{g.label}</legend>
              {rows.map((c) => (
                <label className="bk-row" key={c.slug}>
                  <input type="checkbox" checked={chosen.has(c.slug)} onChange={() => set({ chosen: toggle(choice.chosen, [c.slug]) })} />
                  <span>{c.name}</span>
                </label>
              ))}
            </fieldset>
          ) : null;
        })}
      </div>
      <div className="adhkar-card bk-bar">
        <button type="button" className="rd-btn" onClick={() => set({ chosen: new Set(CHAPTER_LIST.map((c) => c.slug)) })}>كل الأبواب</button>
        <button type="button" className="rd-btn" disabled={!list.length} onClick={() => set({ chosen: new Set() })}>امسح الاختيار</button>
        <div className="rd-seg" role="group" aria-label="مقاس الورق">
          {PAPERS.map((p) => (
            <button type="button" key={p} aria-pressed={paper === p} onClick={() => set({ paper: p })}>{p}</button>
          ))}
        </div>
        <button type="button" className="rd-btn is-primary" disabled={!list.length} onClick={print}>اطبع أو احفظ PDF</button>
        <p className="bk-chosen" role="status">
          {list.length ? <>اخترت <Count n={list.length} forms={FORMS.bab} />، فيهم <Count n={items} forms={FORMS.dhikr} />.</> : 'اختار باب أو أكتر علشان تشوف المعاينة.'}
        </p>
      </div>
      {list.length ? (
        <div className="bk-preview" tabIndex={0} role="region" aria-label="معاينة الكتيّب">
          <BookletDoc chapters={list} source={source} />
        </div>
      ) : null}
    </div>
  );
}

export default function BookletClient({ chapters, source }: { chapters: BookletChapter[]; source: string }) {
  const up = { label: 'الأذكار', href: '/adhkar' };
  return (
    <>
      <Screen
        desktop={
          <>
            <header className="desk-b-head">
              <div className="desk-b-head-text">
                <h1>كتيّب الأذكار</h1>
                <p>اختار الأبواب واطبعها أو احفظها PDF</p>
              </div>
            </header>
            <Body chapters={chapters} source={source} />
          </>
        }
        mobile={
          <>
            <NavBar back up={up} title="كتيّب الأذكار" sub="اختار الأبواب واطبعها أو احفظها PDF" />
            <Body chapters={chapters} source={source} />
          </>
        }
      />
      <Printed chapters={chapters} source={source} />
    </>
  );
}
