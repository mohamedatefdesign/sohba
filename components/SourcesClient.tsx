'use client';
import { APP } from '@/lib/config';
import AppShell from './AppShell';
import { IconSources } from './icons';

// every link here was opened and read before it shipped; the line under each
// name says what the place is, not what the app does with it.
const SOURCES = [
  {
    href: 'https://sunnah.com/riyadussalihin',
    name: 'sunnah.com',
    kind: 'حديث',
    note: 'مكتبة الحديث: رياض الصالحين وغيره من الكتب التسعة، بالنص والبحث وأرقام الأحاديث.',
  },
  {
    href: 'https://ar.wikisource.org/wiki/%D8%B1%D9%8A%D8%A7%D8%B6_%D8%A7%D9%84%D8%B5%D8%A7%D9%84%D8%AD%D9%8A%D9%86_(%D8%AF%D8%A7%D8%B1_%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D9%86)',
    name: 'ويكي مصدر · رياض الصالحين',
    kind: 'حديث',
    note: 'نص رياض الصالحين كاملاً على ويكي مصدر، طبعة دار الريان.',
  },
  {
    href: 'https://ar.wikisource.org/wiki/%D8%A7%D9%84%D8%A8%D8%AF%D8%A7%D9%8A%D8%A9_%D9%88%D8%A7%D9%84%D9%86%D9%87%D8%A7%D9%8A%D8%A9',
    name: 'ويكي مصدر · البداية والنهاية',
    kind: 'تاريخ',
    note: 'تاريخ ابن كثير كاملاً، صفحة الأجزاء اللي منها تفتح أي جزء.',
  },
  {
    href: 'https://quran.com/ar',
    name: 'quran.com',
    kind: 'قرآن وتفسير',
    note: 'نص القرآن والتفسير: ابن كثير والطبري والسعدي، مع التلاوة.',
  },
  {
    href: 'https://shamela.ws',
    name: 'المكتبة الشاملة',
    kind: 'طبعات محققة',
    note: 'الطبعات المحققة بالحواشي — المكان اللي يرجع له اللي عايز نصاً مضبوطاً.',
  },
];

function Row({ href, name, kind, note }: (typeof SOURCES)[number]) {
  return (
    <a className="mob-item src-item" href={href} target="_blank" rel="noopener noreferrer">
      <span className="mob-item-ico"><IconSources /></span>
      <span className="mob-item-text">
        <b>{name} <i className="src-kind">{kind}</i></b>
        <i>{note}</i>
      </span>
      <span className="mob-item-chev src-out" aria-hidden="true">↗</span>
    </a>
  );
}

function DeskRow({ href, name, kind, note }: (typeof SOURCES)[number]) {
  return (
    <a className="src-drow" href={href} target="_blank" rel="noopener noreferrer">
      <span className="src-dname">{name} <i className="src-kind">{kind}</i></span>
      <span className="src-dnote">{note}</span>
      <span className="src-out" aria-hidden="true">↗</span>
    </a>
  );
}

function List() {
  return (
    <div className="mob-list">
      {SOURCES.map((s) => <Row key={s.href} {...s} />)}
    </div>
  );
}

function Note() {
  return (
    <p className="calc-note">
      اللينكات بتفتح برة التطبيق. {APP.name} مبيحتفظش بنسخة من الكتب دي؛ اللي عايز يرجع للأصل يفتحه من هنا.
    </p>
  );
}

export default function SourcesClient() {
  return (
    <AppShell
      active="/sources"
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <h1>مصادر دينية</h1>
              <p>المصادر اللي ترجع لها للنص الأصلي</p>
            </div>
          </header>
          <section className="desk-card src-desk">
            {SOURCES.map((s) => <DeskRow key={s.href} {...s} />)}
          </section>
          <Note />
        </>
      }
      mobile={
        <>
          <header className="mock-head">
            <div className="mock-head-text">
              <h1 className="mob-title">مصادر دينية</h1>
              <p className="mob-sub">للرجوع للنص الأصلي</p>
            </div>
          </header>
          <List />
          <Note />
        </>
      }
    />
  );
}
