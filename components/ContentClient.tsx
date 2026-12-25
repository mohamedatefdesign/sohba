'use client';
// the topic pages and the two dua lists. the texts arrive as props from the
// server pages, so the data files never reach the browser's JavaScript.
import Link from 'next/link';
import { chapterHref } from '@/lib/adhkarChapters';
import type { HadithText, QuranDua } from '@/lib/duasData';
import { HADITH_DUAS_SOURCE } from '@/lib/hadithDuas';
import { visitAyah } from '@/lib/mushafVisit';
import { QURAN_DUAS_SOURCE } from '@/lib/quranDuas';
import { ALL_SECTIONS } from '@/lib/sections';
import { TEXT_LISTS, TOPICS, TOPIC_GROUPS, topicHref } from '@/lib/topics';
import { Count, FORMS, arNum } from './Count';
import { IconAdhkar, IconChevron, IconHadith, IconQuran } from './icons';
import NavBar from './NavBar';
import { Rows } from './MoreClient';
import Screen from './Screen';
import { willReturnTo } from './shellScroll';

export const TOPICS_NAME = 'أدعية وأذكار حسب الموضوع';

/** one screen in both shells: a title, a way up, and the same body */
function Page({ title, sub, up, body }: { title: string; sub?: React.ReactNode; up: { label: string; href: string }; body: (phone: boolean) => React.ReactNode }) {
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <Link href={up.href} className="adhkar-back" onClick={() => willReturnTo(up.href)}><IconChevron /> {up.label}</Link>
              <h1>{title}</h1>
              {sub ? <p>{sub}</p> : null}
            </div>
          </header>
          {body(false)}
        </>
      }
      mobile={
        <>
          <NavBar back up={up} title={title} sub={sub} />
          {body(true)}
        </>
      }
    />
  );
}

const upToTopics = { label: 'المواضيع', href: '/topics' };

export function TopicsIndex() {
  return (
    <Page
      title={TOPICS_NAME}
      up={{ label: ALL_SECTIONS.tab, href: ALL_SECTIONS.href }}
      body={(phone) => (
        <div className="all-wrap">
          <Rows
            phone={phone}
            label="من القرآن والحديث"
            rows={TEXT_LISTS.map((l) => ({ href: l.href, name: l.title, Icon: l.href === '/quran-duas' ? IconQuran : IconHadith }))}
          />
          {TOPIC_GROUPS.map((g) => (
            <Rows
              key={g.id}
              phone={phone}
              label={g.label}
              rows={TOPICS.filter((t) => t.group === g.id).map((t) => ({
                href: topicHref(t.slug), name: t.title, note: <Count n={t.chapters.length} forms={FORMS.bab} />, Icon: IconAdhkar, prefetch: false as const,
              }))}
            />
          ))}
        </div>
      )}
    />
  );
}

export function TopicPage({ title, chapters, source }: { title: string; chapters: { slug: string; name: string; count: number }[]; source: string }) {
  return (
    <Page
      title={title}
      sub={<Count n={chapters.length} forms={FORMS.bab} />}
      up={upToTopics}
      body={(phone) => (
        <div className="all-wrap">
          <Rows
            phone={phone}
            label="الأبواب"
            rows={chapters.map((c) => ({ href: chapterHref(c.slug), name: c.name, note: <Count n={c.count} forms={FORMS.dhikr} />, Icon: IconAdhkar, prefetch: false as const }))}
          />
          <p className="content-src">من حصن المسلم · <bdi>{source}</bdi> · الأبواب بأسمائها، والألفاظ والأعداد والصوت زي ما هي.</p>
        </div>
      )}
    />
  );
}

const Book = ({ source }: { source: typeof QURAN_DUAS_SOURCE }) => (
  <a href={source.url} target="_blank" rel="noreferrer">«{source.book}»، {source.author}</a>
);

export function QuranDuasPage({ duas }: { duas: QuranDua[] }) {
  return (
    <Page
      title="أدعية من القرآن"
      sub={<><bdi className="mock-num">{arNum(duas.length)}</bdi> موضعًا</>}
      up={upToTopics}
      body={() => (
        <div className="content-list">
          <p className="content-src">
            الآيات من نص المصحف اللي في التطبيق (مشروع <bdi>quran-api</bdi>)، ومعروضة كاملة. اختيار المواضع وترتيبها من <Book source={QURAN_DUAS_SOURCE} />.
          </p>
          {duas.map((d) => (
            <article className="adhkar-card" key={d.k}>
              <p className="dua-ayat">
                {d.ayahs.map((a) => (
                  <span key={a.n}>{a.text} <span className="dua-num">﴿{arNum(a.n)}﴾</span> </span>
                ))}
              </p>
              <div className="dua-foot">
                <span className="dua-ref">
                  سورة {d.name} · {d.ayahs.length > 1 ? <>الآيات {arNum(d.from)}–{arNum(d.from + d.ayahs.length - 1)}</> : <>الآية {arNum(d.from)}</>}
                </span>
                <Link
                  href="/quran"
                  className="dua-open"
                  prefetch={false}
                  onClick={(e) => {
                    // a new tab would not see the lent place
                    if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) visitAyah(d.surah, d.from);
                  }}
                >
                  افتح في المصحف
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    />
  );
}

export function HadithDuasPage({ duas }: { duas: HadithText[] }) {
  return (
    <Page
      title="أدعية من الصحيحين"
      sub={<Count n={duas.length} forms={FORMS.hadith} />}
      up={upToTopics}
      body={() => (
        <div className="content-list">
          <p className="content-src">
            الأحاديث من صحيح البخاري وصحيح مسلم بنصها الكامل زي ما هي في التطبيق. اختيارها من <Book source={HADITH_DUAS_SOURCE} />، والأرقام أرقام sunnah.com.
          </p>
          {duas.map((d) => (
            <article className="adhkar-card" key={d.k}>
              <p className="dua-hadith">{d.text}</p>
              <p className="dua-ref">
                {d.book} · <bdi>{/[a-z]/.test(d.ref) ? d.ref : arNum(Number(d.ref))}</bdi>
                {d.own ? <> · {d.own}</> : null}
              </p>
            </article>
          ))}
        </div>
      )}
    />
  );
}
