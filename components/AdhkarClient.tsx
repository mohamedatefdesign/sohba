'use client';
import Link from 'next/link';
import { CHAPTER_GROUPS, CHAPTER_LIST, chapterHref } from '@/lib/adhkarChapters';
import { matches } from '@/lib/search';
import { Source } from './AdhkarChapter';
import { Count, FORMS, arNum } from './Count';
import NavBar from './NavBar';
import Screen from './Screen';
import SearchField, { useKeptQuery } from './SearchField';

// the counts and the source come from the server page: the index does not need the texts
type Props = { counts?: number[]; source?: string };

function Index({ counts = [], source = '' }: Props) {
  const [q, setQ] = useKeptQuery('adhkar');
  const found = q.trim() ? CHAPTER_LIST.filter((c) => matches(q, c.name)) : CHAPTER_LIST;
  const groups = CHAPTER_GROUPS.map((g) => ({ ...g, list: found.filter((c) => c.group === g.id) })).filter((g) => g.list.length);
  return (
    <div className="adhkar-wrap">
      <Link className="note-card bk-link" href="/booklet" prefetch={false}>
        <span>اعمل كتيّب PDF من الأبواب</span>
      </Link>
      <SearchField value={q} onChange={setQ} label="دوّر على باب" />
      {groups.length ? null : <p className="find-none" role="status">مفيش باب بالاسم ده.</p>}
      {groups.map((g) => (
        <section key={g.id} className="adhkar-group">
          <div className="adhkar-head">
            <h2>{g.label}</h2>
          </div>
          <div className="adhkar-index">
            {g.list.map((c) => {
              const n = counts[CHAPTER_LIST.indexOf(c)];
              return (
                // 132 links: fetching each ahead of the tap would be 132 requests
                <Link className="adhkar-row" key={c.slug} href={chapterHref(c.slug)} prefetch={false}>
                  <span>{c.name}</span>
                  {n ? <span className="adhkar-row-n"><Count n={n} forms={FORMS.dhikr} /></span> : null}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      <Source source={source} card />
    </div>
  );
}

export default function AdhkarClient(props: Props) {
  const total = arNum((props.counts ?? []).reduce((a, b) => a + b, 0));
  const chapters = arNum(CHAPTER_LIST.length);
  const sum = <><bdi className="mock-num">{total}</bdi> ذكرًا في <bdi className="mock-num">{chapters}</bdi> بابًا</>;
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <h1>الأذكار</h1>
              <p>أذكار حصن المسلم · {sum}</p>
            </div>
          </header>
          <Index {...props} />
        </>
      }
      mobile={
        <>
          <NavBar back title="الأذكار" sub={sum} />
          <Index {...props} />
        </>
      }
    />
  );
}
