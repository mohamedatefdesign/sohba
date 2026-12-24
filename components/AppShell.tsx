'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { APP } from '@/lib/config';
import { clock, nextPrayer } from '@/lib/prayer';
import { NowProvider, useNow } from '@/lib/useNow';
import {
  IconAdhkar, IconClock, IconFriday, IconHadith, IconSabha, IconHome, IconMoon, IconMore, IconPlay, IconQuran, IconRadio, IconRamadan, IconSources, IconWird, IconWirdTab,
} from './icons';
import { loadPlace, usePlace } from '@/lib/place';
import { loadPrefs, useFontId, useMethodId } from '@/lib/prefs';
import { IconSettings } from './icons';
import { PlaceBar } from './PlaceBar';
import ThemeApplier from './ThemeApplier';
import { tabOf, tabTap } from './shellNav';
import { memory, restoreScroll, willReturnTo } from './shellScroll';

const NAV = [
  { href: '/', label: 'الرئيسية', Icon: IconHome },
  { href: '/wird', label: 'الورد', Icon: IconWird },
  { href: '/adhkar', label: 'الأذكار', Icon: IconAdhkar },
  { href: '/sabha', label: 'السبحة', Icon: IconSabha },
  { href: '/quran', label: 'المصحف', Icon: IconQuran },
  { href: '/listen', label: 'استماع', Icon: IconPlay },
  { href: '/times', label: 'المواقيت', Icon: IconClock },
  { href: '/hadith', label: 'الحديث', Icon: IconHadith },
  { href: '/friday', label: 'الجمعة', Icon: IconFriday },
  { href: '/ramadan', label: 'رمضان', Icon: IconRamadan },
  { href: '/radio', label: 'البث الحي', Icon: IconRadio },
  { href: '/sources', label: 'مصادر دينية', Icon: IconSources },
  { href: '/settings', label: 'الإعدادات', Icon: IconSettings },
];

const TABS = [
  { href: '/', label: 'الرئيسية', Icon: IconHome },
  { href: '/quran', label: 'المصحف', Icon: IconQuran },
  { href: '/listen', label: 'استماع', Icon: IconPlay },
  { href: '/times', label: 'المواقيت', Icon: IconClock },
  { href: '/more', label: 'المزيد', Icon: IconMore },
];

function SidebarFoot() {
  const now = useNow();
  const next = now ? nextPrayer(now) : null;
  const c = next ? clock(next.at) : null;
  return (
    <>
      <span>الصلاة الجاية</span>
      <b>{next?.name ?? '—'} <bdi className="mock-num">{c?.time ?? '—:—'}</bdi><span className="mock-mer">{c?.mer ?? ''}</span></b>
    </>
  );
}

export default function AppShell({
  active,
  desktop,
  mobile,
}: {
  active: string;
  desktop: React.ReactNode;
  mobile: React.ReactNode;
}) {
  const pathname = usePathname();
  const place = usePlace();
  const methodId = useMethodId();
  const fontId = useFontId();
  useEffect(() => {
    loadPlace();
    loadPrefs();
  }, []);
  useEffect(() => {
    document.body.classList.toggle('font-amiri', fontId === 'amiri');
    document.body.dataset.font = fontId;
  }, [fontId]);
  const path = (pathname ?? '/').replace(/\/+$/, '') || '/';
  // a tab comes back to where it was left
  useEffect(() => restoreScroll(path), [path]);
  const tapTab = (e: React.MouseEvent, href: string) => {
    if (tabTap(href, path) === 'top') {
      e.preventDefault();
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    } else {
      willReturnTo(href);
    }
  };
  // the stylesheet asks which route it is on
  useEffect(() => {
    // static export hands back '/quran/'; the stylesheet asks for '/quran'
    document.body.dataset.route = (pathname ?? '/').replace(/\/+$/, '') || '/';
    return () => { delete document.body.dataset.route; };
  }, [pathname]);
  // settings changes the very values this key is made of: remounting it would drop focus and scroll
  const placeKey = active === '/settings' ? '' : `${place.id}:${place.lat},${place.lon}:${methodId}:${fontId}`;
  return (
    <NowProvider>
        <ThemeApplier />
        <div className="app-atmo" aria-hidden="true"><span className="th-moon" /></div>
        <div className="app-grain" aria-hidden="true">
          <svg><filter id="app-grain-f"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" /></filter><rect width="100%" height="100%" filter="url(#app-grain-f)" /></svg>
        </div>

        <div className="app-top-place"><PlaceBar /></div>

        <div className="app-desk desk-b">
          <aside className="desk-b-side">
            <div className="desk-side-top">
              <span className="desk-mark" aria-hidden="true"><IconMoon /></span>
              <div className="brand-block">
                <span className="brand-name">{APP.name}</span>
                <span className="brand-tag">{APP.tagline}</span>
              </div>
            </div>

            {/* asked once: above the nav so it is seen without scrolling */}
            <div className="desk-place"><PlaceBar /></div>

            <nav className="desk-nav">
              {NAV.map(({ href, label, Icon }) => (
                <Link key={href} href={href} className={`desk-nav-item${active === href ? ' is-active' : ''}`} aria-current={active === href ? 'page' : undefined}>
                  <span className="desk-nav-ico"><Icon /></span>
                  <span className="desk-nav-label">{label}</span>
                </Link>
              ))}
            </nav>

            <div className="desk-side-ayah">
              <p className="desk-ayah-text">﴿وَاذْكُر رَّبَّكَ إِذَا نَسِيتَ﴾</p>
              <span className="desk-ayah-src">الكهف · <bdi className="mock-num">24</bdi></span>
            </div>

            <div className="desk-side-foot"><SidebarFoot /></div>
          </aside>

          <main key={`${pathname}-${placeKey}`} className="desk-b-main route-in">{desktop}</main>
        </div>

        {/* any link out of a screen notes where that screen was */}
        <div className="app-mobile mock-frame" onClickCapture={(e) => { if ((e.target as HTMLElement).closest('a')) memory.save(path, window.scrollY); }}>
          <div className="mock-screen" dir="rtl" lang="ar">
            <div key={`${pathname}-${placeKey}`} className="mock-body route-in">{mobile}</div>
            <nav className="mock-tabs">
              {TABS.map(({ href, label, Icon }) => {
                // screens without a tab of their own are reached through «المزيد»
                const on = tabOf(active) === href;
                return (
                  <Link key={href} href={href} scroll={false} onClick={(e) => tapTab(e, href)} className={`mock-tab${on ? ' is-active' : ''}`} aria-current={active === href ? 'page' : undefined}>
                    <span className="mock-tab-icon"><Icon /></span>
                    <span className="mock-tab-label">{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
    </NowProvider>
  );
}
