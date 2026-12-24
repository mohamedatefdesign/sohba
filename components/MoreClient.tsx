'use client';
import Link from 'next/link';
import { APP } from '@/lib/config';
import AppShell from './AppShell';
import NavBar from './NavBar';
import { Group } from './Grouped';
import { IconAdhkar, IconChevron, IconClock, IconFriday, IconHadith, IconSabha, IconSettings, IconQuran, IconRadio, IconRamadan, IconSources, IconWird } from './icons';

const ITEMS = [
  { href: '/wird', label: 'الورد', note: 'القرآن والأذكار والتسبيح وتقدّم اليوم', Icon: IconWird },
  { href: '/adhkar', label: 'الأذكار', note: '١٣٢ بابًا من حصن المسلم', Icon: IconAdhkar },
  { href: '/sabha', label: 'السبحة', note: 'عدّاد التسبيح لوحده', Icon: IconSabha },
  { href: '/quran', label: 'القرآن', note: 'المصحف كامل، ١١٤ سورة', Icon: IconQuran },
  { href: '/times', label: 'المواقيت', note: 'مواقيت الصلاة والأسبوع', Icon: IconClock },
  { href: '/hadith', label: 'الحديث', note: '٩ مجموعات حديثية، وفيها بحث', Icon: IconHadith },
  { href: '/friday', label: 'يوم الجمعة', note: 'خطة اليوم واللي عليك فيه', Icon: IconFriday },
  { href: '/ramadan', label: 'رمضان', note: 'مواعيد الشهر يوم بيوم', Icon: IconRamadan },
  { href: '/radio', label: 'البث الحي', note: 'قنوات مباشرة وإذاعات', Icon: IconRadio },
  { href: '/sources', label: 'مصادر دينية', note: 'sunnah.com وويكي مصدر وquran.com والشاملة', Icon: IconSources },
  { href: '/settings', label: 'الإعدادات', note: 'المدينة والأذان والخط والمظهر', Icon: IconSettings },
];

function List() {
  return (
    <div className="mob-list">
      {ITEMS.map(({ href, label, note, Icon }) => (
        <Link className="mob-item" href={href} key={href}>
          <span className="mob-item-ico"><Icon /></span>
          <span className="mob-item-text"><b>{label}</b><i>{note}</i></span>
          <span className="mob-item-chev" aria-hidden="true"><IconChevron /></span>
        </Link>
      ))}
    </div>
  );
}

const GROUPS = [
  { label: 'العبادة', hrefs: ['/wird', '/adhkar', '/sabha', '/quran', '/times'] },
  { label: 'قراءة واستماع', hrefs: ['/hadith', '/radio'] },
  { label: 'المواسم', hrefs: ['/friday', '/ramadan'] },
  { label: 'التطبيق', hrefs: ['/sources', '/settings'] },
];

function Grouped() {
  return (
    <>
      {GROUPS.map((g) => (
        <Group key={g.label} label={g.label}>
          {g.hrefs.map((h) => {
            const { href, label, note, Icon } = ITEMS.find((i) => i.href === h)!;
            return (
              <Link className="grp-row" href={href} key={href}>
                <span className="grp-ico"><Icon /></span>
                <span className="grp-text"><b>{label}</b><i>{note}</i></span>
                <IconChevron className="grp-chev" />
              </Link>
            );
          })}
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
    <AppShell
      active="/more"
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
