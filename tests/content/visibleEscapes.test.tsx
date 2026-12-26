// no screen may print a character code where the character was meant: a lost
// backslash turns a no-break space into the text «00a0»
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LiveProvider } from '@/components/live';
import { Slot } from '@/components/Screen';
import { SOURCE, chapterBySlug } from '@/lib/adhkarData';
import { dhikrTexts } from '@/lib/dhikrData';

const clock = vi.hoisted(() => ({ now: null as Date | null }));
vi.mock('@/lib/useNow', () => ({ useNow: () => clock.now, NowProvider: ({ children }: { children: unknown }) => children }));
vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ push: () => {} }) }));

const SCREENS = ['Home', 'Quran', 'Listen', 'Times', 'More', 'Wird', 'Adhkar', 'Sabha', 'Hadith', 'Friday', 'Ramadan', 'Radio', 'Sources', 'Settings'];
const ESCAPE = /(\\u[0-9a-f]{4}|(?<![0-9a-z#])(00a0|200[b-f]|u00[0-9a-f]{2}|u06[0-9a-f]{2}))(?![0-9a-z])/i;

const text = (screen: ReactElement, slot: 'desk' | 'mobile') =>
  renderToStaticMarkup(<LiveProvider><Slot.Provider value={slot}>{screen}</Slot.Provider></LiveProvider>)
    .replace(/<[^>]*>/g, ' ');

describe('visible text', () => {
  // the chapter page is the one screen that takes its content as props
  it('a chapter page prints no character code and its dhikr verbatim', async () => {
    clock.now = null;
    const Chapter = (await import('@/components/AdhkarChapter')).default;
    const chapter = chapterBySlug('sleep')!;
    for (const slot of ['desk', 'mobile'] as const) {
      const shown = text(<Chapter slug="sleep" chapter={chapter} source={SOURCE} />, slot);
      expect(shown.match(ESCAPE)?.[0]).toBeUndefined();
      // every dhikr of the chapter is in the exported page, not only the first
      for (const it of chapter.items) expect(shown).toContain(renderToStaticMarkup(<>{it.text}</>));
    }
  });

  it('the pattern knows an escape from a number', () => {
    for (const bad of ['00a0', ' \\u00a0 ', 'u0640', '200f']) expect(bad).toMatch(ESCAPE);
    for (const good of ['2000', '100 من 200', '12:00', 'صفحة 200']) expect(good).not.toMatch(ESCAPE);
  });

  // before the clock is known, then at a morning, when most prayers are ahead
  for (const [when, now] of [['no clock yet', null], ['morning', new Date('2026-12-24T05:00:00Z')]] as const) {
    it.each(SCREENS)(`%s prints no character code (${when})`, async (name) => {
      clock.now = now;
      const Client = (await import(`../../components/${name}Client.tsx`)).default;
      for (const slot of ['desk', 'mobile'] as const) {
        // the sabha takes its dhikr texts from the server page
        const shown = text(<Client {...(name === 'Sabha' ? { dhikr: dhikrTexts() } : {})} />, slot);
        expect(shown.trim().length).toBeGreaterThan(0);
        expect(shown.match(ESCAPE)?.[0]).toBeUndefined();
      }
    });
  }
});
