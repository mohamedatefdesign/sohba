'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CHAPTER_LIST, chapterHref } from '@/lib/adhkarChapters';
import { APP } from '@/lib/config';
import { matches } from '@/lib/search';
import { ALL_SECTIONS, GROUPS, LISTED, SECTIONS, type Section } from '@/lib/sections';
import { findTopics, topicHref } from '@/lib/topics';
import { Group } from './Grouped';
import { IconAdhkar, IconChevron } from './icons';
import NavBar from './NavBar';
import Screen from './Screen';
import SearchField, { useKeptQuery } from './SearchField';
import { memory, scrolledTo } from './shellScroll';

type Row = Pick<Section, 'href' | 'name' | 'Icon'> & { note?: React.ReactNode; prefetch?: false };

/** a titled list: the inset group on a phone, glass cards on a wide screen */
export function Rows({ label, rows, phone }: { label: string; rows: Row[]; phone?: boolean }) {
  if (phone) {
    return (
      <Group label={label} long={rows.length > 5}>
        {rows.map(({ href, name, note, Icon, prefetch }) => (
          <Link className="grp-row" href={href} key={href} prefetch={prefetch}>
            <span className="grp-ico"><Icon /></span>
            <span className="grp-text"><b>{name}</b>{note ? <i>{note}</i> : null}</span>
            <IconChevron className="grp-chev" />
          </Link>
        ))}
      </Group>
    );
  }
  return (
    <section className="all-group">
      <h2>{label}</h2>
      <div className="mob-list all-grid">
        {rows.map(({ href, name, note, Icon, prefetch }) => (
          <Link className="mob-item" href={href} key={href} prefetch={prefetch}>
            <span className="mob-item-ico"><Icon /></span>
            <span className="mob-item-text"><b>{name}</b>{note ? <i>{note}</i> : null}</span>
            <span className="mob-item-chev" aria-hidden="true"><IconChevron /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** the sections and the adhkar chapters that answer the query */
export function findAll(q: string) {
  return {
    sections: SECTIONS.filter((s) => matches(q, s.name, s.side ?? '', ...s.words)),
    chapters: CHAPTER_LIST.filter((c) => matches(q, c.name)),
  };
}

function Body({ phone }: { phone?: boolean }) {
  const [q, setQ] = useKeptQuery('all');
  const router = useRouter();
  const asked = q.trim();
  const { sections, chapters } = findAll(q);
  const topics = findTopics(q);
  const first = sections[0]?.href ?? (topics[0] ? topicHref(topics[0].slug) : chapters[0] ? chapterHref(chapters[0].slug) : null);
  return (
    <div className="all-wrap">
      <SearchField
        value={q}
        onChange={setQ}
        label="دوّر على قسم أو موضوع أو باب"
        onEnter={() => {
          if (!first) return;
          memory.save(ALL_SECTIONS.href, scrolledTo());
          router.push(first);
        }}
      />
      {!asked ? (
        <>
          {GROUPS.map((g) => <Rows key={g.id} phone={phone} label={g.label} rows={LISTED.filter((s) => s.group === g.id)} />)}
          <section className="stub">
            <h2>{APP.name} · {APP.tagline}</h2>
            <p>مواقيت الصلاة بتتحسب على جهازك (وطريقة الحساب من الإعدادات) · البث من mp3quran · المصحف بالرسم العثماني من مشروع quran-api · الأذكار من حصن المسلم.</p>
            <p>كل حاجة بتتحفظ على جهازك، مفيش حساب ومفيش سيرفر.</p>
          </section>
        </>
      ) : first ? (
        <>
          {sections.length ? <Rows phone={phone} label="الأقسام" rows={sections} /> : null}
          {topics.length ? (
            <Rows phone={phone} label="المواضيع" rows={topics.map((t) => ({ href: topicHref(t.slug), name: t.title, Icon: IconAdhkar, prefetch: false as const }))} />
          ) : null}
          {chapters.length ? (
            <Rows phone={phone} label="أبواب الأذكار" rows={chapters.map((c) => ({ href: chapterHref(c.slug), name: c.name, Icon: IconAdhkar, prefetch: false as const }))} />
          ) : null}
        </>
      ) : (
        <p className="find-none" role="status">مفيش نتيجة لـ «{asked}».</p>
      )}
    </div>
  );
}

export default function MoreClient() {
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text"><h1>{ALL_SECTIONS.name}</h1><p>{APP.name} · {APP.tagline}</p></div>
          </header>
          <Body />
        </>
      }
      mobile={
        <>
          <NavBar title={ALL_SECTIONS.name} sub={`${APP.name} · ${APP.tagline}`} />
          <Body phone />
        </>
      }
    />
  );
}
