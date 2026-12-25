'use client';
import { useEffect, useLayoutEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { APP } from '@/lib/config';
import { clock, nextPrayer } from '@/lib/prayer';
import { NowProvider, useNow } from '@/lib/useNow';
import { IconClock, IconHome, IconMoon, IconPlay, IconQuran } from './icons';
import { ALL_SECTIONS, SECTIONS } from '@/lib/sections';
import { loadPlace, usePlace } from '@/lib/place';
import { loadPrefs, useFontId, useMethodId, usePrefsLoaded } from '@/lib/prefs';
import { PlaceBar } from './PlaceBar';
import ThemeApplier from './ThemeApplier';
import { Slot } from './Screen';
import { routeOf, sectionOf, tabOf, tabTap } from './shellNav';
import { memory, restoreScroll, scrolledTo, willReturnTo } from './shellScroll';

// every section, and after home the page that lists and searches them
const NAV = [SECTIONS[0], { ...ALL_SECTIONS, side: undefined }, ...SECTIONS.slice(1)].map((s) => ({ href: s.href, label: s.side ?? s.name, Icon: s.Icon }));

const TABS = [
  { href: '/', label: 'الرئيسية', Icon: IconHome },
  { href: '/quran', label: 'المصحف', Icon: IconQuran },
  { href: '/listen', label: 'استماع', Icon: IconPlay },
  { href: '/times', label: 'المواقيت', Icon: IconClock },
  { href: ALL_SECTIONS.href, label: ALL_SECTIONS.tab, Icon: ALL_SECTIONS.Icon },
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

export default function AppShell({ children }: { children: React.ReactNode }) {
  // static export hands back '/quran/'; the tabs and the stylesheet ask for '/quran'
  const path = routeOf(usePathname());
  // a chapter page looks and navigates like the adhkar screen it belongs to
  const section = sectionOf(path);
  const place = usePlace();
  const methodId = useMethodId();
  const fontId = useFontId();
  const ready = usePrefsLoaded();
  useEffect(() => {
    loadPlace();
    loadPrefs();
  }, []);
  useEffect(() => {
    // until the stored choice is read, what the boot script wrote stands
    if (!ready) return;
    document.body.classList.toggle('font-amiri', fontId === 'amiri');
    document.body.dataset.font = fontId;
  }, [ready, fontId]);
  // a tab comes back to where it was left
  useLayoutEffect(() => restoreScroll(path), [path]);
  // on a short wide screen the sidebar's list scrolls: the current row stays in sight
  useEffect(() => {
    // a frame later: the city card above the list has taken its room by then
    const frame = requestAnimationFrame(() => document.querySelector('.desk-nav-item.is-active')?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(frame);
  }, [section, ready, place]);
  const tapTab = (e: React.MouseEvent, href: string) => {
    if (tabTap(href, path) === 'top') {
      e.preventDefault();
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    } else {
      willReturnTo(href);
    }
  };
  // the stylesheet asks which route it is on: replaced in place, before the new
  // screen is painted, and never taken away in between
  useLayoutEffect(() => {
    document.body.dataset.route = section;
  }, [section]);
  // settings changes the very values this key is made of: remounting it would drop focus and scroll
  const placeKey = path === '/settings' ? '' : `${place.id}:${place.lat},${place.lon}:${methodId}:${fontId}`;
  return (
    <NowProvider>
        <ThemeApplier />
        <div className="app-atmo" aria-hidden="true" />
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
                <Link key={href} href={href} className={`desk-nav-item${section === href ? ' is-active' : ''}`} aria-current={path === href ? 'page' : section === href ? 'true' : undefined}>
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

          <main key={`${path}-${placeKey}`} className="desk-b-main" onClickCapture={(e) => { if ((e.target as HTMLElement).closest('a')) memory.save(path, scrolledTo()); }}>
            <Slot.Provider value="desk">{children}</Slot.Provider>
          </main>
        </div>

        {/* any link out of a screen notes where that screen was */}
        <div className="app-mobile mock-frame" onClickCapture={(e) => { if ((e.target as HTMLElement).closest('a')) memory.save(path, window.scrollY); }}>
          <div className="mock-screen" dir="rtl" lang="ar">
            <div key={`${path}-${placeKey}`} className="mock-body">
              <Slot.Provider value="mobile">{children}</Slot.Provider>
            </div>
            <nav className="mock-tabs">
              {TABS.map(({ href, label, Icon }) => {
                // screens without a tab of their own are reached through «الأقسام»
                const on = tabOf(path) === href;
                return (
                  <Link key={href} href={href} scroll={false} onClick={(e) => tapTab(e, href)} className={`mock-tab${on ? ' is-active' : ''}`} aria-current={path === href ? 'page' : undefined}>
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
