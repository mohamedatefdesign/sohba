'use client';
import Link from 'next/link';
import { APP } from '@/lib/config';
import Screen from './Screen';
import NavBar from './NavBar';
import { Group } from './Grouped';
import { IconChevron } from './icons';
import { GROUPS, SECTIONS } from '@/lib/sections';

function List() {
  return (
    <div className="mob-list">
      {SECTIONS.map(({ href, name: label, note, Icon }) => (
        <Link className="mob-item" href={href} key={href}>
          <span className="mob-item-ico"><Icon /></span>
          <span className="mob-item-text"><b>{label}</b><i>{note}</i></span>
          <span className="mob-item-chev" aria-hidden="true"><IconChevron /></span>
        </Link>
      ))}
    </div>
  );
}

function Grouped() {
  return (
    <>
      {GROUPS.map((g) => (
        <Group key={g.id} label={g.label}>
          {SECTIONS.filter((s) => s.group === g.id).map(({ href, name, note, Icon }) => (
            <Link className="grp-row" href={href} key={href}>
              <span className="grp-ico"><Icon /></span>
              <span className="grp-text"><b>{name}</b><i>{note}</i></span>
              <IconChevron className="grp-chev" />
            </Link>
          ))}
        </Group>
      ))}
    </>
  );
}

function About() {
  return (
    <section className="stub">
      <h2>{APP.name} · {APP.tagline}</h2>
      <p>مواقيت الصلاة بتتحسب على جهازك (وطريقة الحساب من الإعدادات) · البث من mp3quran · المصحف بالرسم العثماني من مشروع quran-api · الأذكار من حصن المسلم.</p>
      <p>كل حاجة بتتحفظ على جهازك، مفيش حساب ومفيش سيرفر.</p>
    </section>
  );
}

export default function MoreClient() {
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text"><h1>المزيد</h1><p>{APP.name} · {APP.tagline}</p></div>
          </header>
          <List />
          <About />
        </>
      }
      mobile={
        <>
          <NavBar title="المزيد" sub={`${APP.name} · ${APP.tagline}`} />
          <Grouped />
          <About />
        </>
      }
    />
  );
}
