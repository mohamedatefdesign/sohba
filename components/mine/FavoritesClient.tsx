'use client';
// the saved references, each shown from the app's own data and opened in place.
// one that no longer resolves stays in the list and says so.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { arNum } from '@/components/Count';
import collections from '@/data/hadith-collections.json';
import { CHAPTER_LIST, chapterHref } from '@/lib/adhkarChapters';
import { BASE_PATH } from '@/lib/config';
import { hadithNumber, numberingNote } from '@/lib/hadithRef';
import { resolveDhikr, resolveHadith, type AdhkarFile, type HadithRow } from '@/lib/mine/refs';
import { FAVORITES, refKey, toggleFavorite, type Favorite } from '@/lib/mine/schemas';
import { save, useCollection } from '@/lib/mine/use';
import { BackupReminder } from './Backup';
import BackupPanel from './Backup';
import { Alert, MyScreen, Undo, failure } from './common';

/** the adhkar file, fetched only when a saved dhikr has to be shown */
function useAdhkarFile(wanted: boolean) {
  const [file, setFile] = useState<AdhkarFile | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!wanted || file) return;
    import('@/data/adhkar-full.json').then((m) => setFile(m.default as unknown as AdhkarFile), () => setFailed(true));
  }, [wanted, file]);
  return { file, failed };
}

type Loaded = HadithRow[] | 'missing' | 'failed' | null;
// one request per book however many cards want it, and a few at a time
const books = new Map<string, Promise<Loaded>>();
const AT_ONCE = 4;
let busy = 0;
const queue: (() => void)[] = [];

function getBook(path: string): Promise<Loaded> {
  const known = books.get(path);
  if (known) return known;
  const wanted = (async (): Promise<Loaded> => {
    if (busy >= AT_ONCE) await new Promise<void>((go) => queue.push(go));
    else busy++;
    try {
      const r = await fetch(`${BASE_PATH}/data/hadith/${path}.json`);
      if (r.status === 404) return 'missing';
      const d: unknown = await r.json();
      if (!r.ok || !Array.isArray(d)) throw new Error(path);
      return d as HadithRow[];
    } catch {
      // asked again the next time the page opens
      books.delete(path);
      return 'failed';
    } finally {
      // the place is handed to the next one waiting
      const next = queue.shift();
      if (next) next();
      else busy--;
    }
  })();
  books.set(path, wanted);
  return wanted;
}

function useBook(col: string, book: string): Loaded {
  const [rows, setRows] = useState<Loaded>(null);
  useEffect(() => {
    let live = true;
    void getBook(`${col}/${book}`).then((got) => { if (live) setRows(got); });
    return () => { live = false; };
  }, [col, book]);
  return rows;
}

const MISSING = 'المحفوظ ده مش لاقيينه في بيانات التطبيق دلوقتي.';
const Remove = ({ onRemove, what }: { onRemove: () => void; what: string }) => (
  <button type="button" className="rd-btn" aria-label={`شيل ${what} من المفضلة`} onClick={onRemove}>شيله</button>
);

function ChapterRow({ f, onRemove }: { f: Extract<Favorite, { kind: 'chapter' }>; onRemove: () => void }) {
  const chapter = CHAPTER_LIST.find((c) => c.slug === f.slug);
  return (
    <article className="set-card my-glass my-item">
      <p className="adhkar-body">{chapter ? chapter.name : MISSING}</p>
      <div className="my-row">
        {chapter ? <Link className="rd-btn is-primary" href={chapterHref(chapter.slug)} prefetch={false}>افتح الباب</Link> : null}
        <Remove what={chapter?.name ?? 'الباب'} onRemove={onRemove} />
      </div>
    </article>
  );
}

function DhikrRow({ f, data, onRemove }: { f: Extract<Favorite, { kind: 'dhikr' }>; data: ReturnType<typeof useAdhkarFile>; onRemove: () => void }) {
  const found = data.file ? resolveDhikr(data.file, f) : undefined;
  return (
    <article className="my-item">
      <div className="adhkar-card my-read">
        {found ? <small className="my-own">{found.chapter}</small> : null}
        <p className="adhkar-body">{found ? found.text : found === null ? MISSING : data.failed ? 'الذكر ما وصلش. جرّب تاني.' : 'بنجيب الذكر…'}</p>
      </div>
      <div className="set-card my-glass my-foot">
        {found ? <Link className="rd-btn is-primary" href={`${chapterHref(f.slug)}#d=${found.i}`} prefetch={false}>افتحه في بابه</Link> : null}
        <Remove what="الذكر" onRemove={onRemove} />
      </div>
    </article>
  );
}

function HadithRowCard({ f, onRemove }: { f: Extract<Favorite, { kind: 'hadith' }>; onRemove: () => void }) {
  const rows = useBook(f.col, f.book);
  const found = Array.isArray(rows) ? resolveHadith(rows, f) : null;
  const name = collections.find((c) => c.slug === f.col)?.name;
  const gone = rows === 'missing' || (Array.isArray(rows) && !found);
  return (
    <article className="my-item">
      <div className="adhkar-card my-read">
        <p className="adhkar-body">{found ? found.t : gone ? MISSING : rows === 'failed' ? 'الحديث ما وصلش. اتأكد من النت وافتح الصفحة تاني.' : 'بنجيب الحديث…'}</p>
        <span className="adhkar-rep">{name ?? f.col} · <bdi className="mock-num">{hadithNumber(f.col, found?.n ?? f.n).label}</bdi></span>
        {found ? <small className="my-own">{numberingNote(f.col)}</small> : null}
      </div>
      <div className="set-card my-glass my-foot">
        {found ? <Link className="rd-btn is-primary" href={`/hadith#h=${f.col}/${f.book}/${found.n}`} prefetch={false}>افتحه في بابه</Link> : null}
        <Remove what="الحديث" onRemove={onRemove} />
      </div>
    </article>
  );
}

const GROUPS = [['chapter', 'أبواب الأذكار'], ['dhikr', 'أذكار'], ['hadith', 'أحاديث']] as const;

function Body() {
  const favorites = useCollection(FAVORITES);
  const items = favorites?.items ?? [];
  const data = useAdhkarFile(items.some((f) => f.kind === 'dhikr'));
  const [removed, setRemoved] = useState<Favorite | null>(null);
  const [error, setError] = useState('');

  const remove = (f: Favorite) => {
    const done = save(FAVORITES, (x) => toggleFavorite(x, f, f.at));
    setError(failure(done));
    if (done.ok) setRemoved(f);
  };
  const undo = () => {
    const f = removed!;
    const done = save(FAVORITES, (x) => ({ items: [f, ...x.items].sort((a, b) => b.at - a.at) }));
    setError(failure(done));
    if (done.ok) setRemoved(null);
  };

  return (
    <>
      <BackupReminder />
      <Alert text={error} />
      {removed ? <Undo label="اتشال من المفضلة." onUndo={undo} /> : null}
      {items.length ? null : (
        <p className="set-card my-glass my-empty">
          لسه مفيش حاجة هنا. دوس على القلب جنب أي ذكر أو باب أو حديث علشان تلاقيه هنا.
          {' '}<Link href="/adhkar">الأذكار</Link> · <Link href="/hadith">الحديث</Link>
        </p>
      )}
      {GROUPS.map(([kind, label]) => {
        const rows = items.filter((f) => f.kind === kind);
        return rows.length ? (
          <section className="my-group" key={kind} aria-label={label}>
            <h2 className="my-head">{label} <span>{arNum(rows.length)}</span></h2>
            {rows.map((f) =>
              f.kind === 'chapter' ? <ChapterRow key={refKey(f)} f={f} onRemove={() => remove(f)} />
                : f.kind === 'dhikr' ? <DhikrRow key={refKey(f)} f={f} data={data} onRemove={() => remove(f)} />
                  : <HadithRowCard key={refKey(f)} f={f} onRemove={() => remove(f)} />,
            )}
          </section>
        ) : null;
      })}
      <BackupPanel />
    </>
  );
}

export default function FavoritesClient() {
  return (
    <MyScreen title="المفضلة" sub="اللي حفظته من الأذكار والحديث · على جهازك">
      <Body />
    </MyScreen>
  );
}
