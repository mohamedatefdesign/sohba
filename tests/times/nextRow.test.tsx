import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PrayerStrip from '@/components/PrayerStrip';
import TimesClient from '@/components/TimesClient';
import { clock, instantOf, nextPrayer, placeDay } from '@/lib/prayer';

// the row marked as next shows the time of the prayer being counted down to

const at = vi.hoisted(() => ({ now: new Date() }));
vi.mock('@/lib/useNow', () => ({ useNow: () => at.now, NowProvider: ({ children }: { children: unknown }) => children }));
vi.mock('@/components/Screen', () => ({ default: ({ desktop, mobile }: { desktop: React.ReactNode; mobile: React.ReactNode }) => <><div id="desk">{desktop}</div><div id="mob">{mobile}</div></> }));
vi.mock('@/components/NavBar', () => ({ default: () => null }));
vi.mock('@/components/AdhanCard', () => ({ default: () => null }));
vi.mock('@/components/calc/NightCard', () => ({ default: () => null }));

/** every row or cell carrying `mark`, as the clock it prints */
const marked = (html: string, mark: RegExp) => [...html.matchAll(mark)].map((m) => html.slice(m.index).match(/mock-num">(\d{1,2}:\d{2})</)![1]);

// a winter evening after Isha, when tomorrow's Fajr is a minute later than today's
const base = new Date('2026-12-24T10:00:00Z');
const today = placeDay(base)!;
const afterIsha = new Date(instantOf(today, today.isha) + 30 * 60000);

describe('after Isha', () => {
  beforeEach(() => { at.now = afterIsha; });
  const tomorrow = () => clock(nextPrayer(afterIsha)!.at).time;

  it('counts down to a Fajr that differs from today\'s', () => {
    expect(nextPrayer(afterIsha)!.key).toBe('fajr');
    expect(tomorrow()).not.toBe(clock(today.fajr).time);
  });

  it('shows that time in the marked row, on the phone and the wide screen', () => {
    const [desk, mob] = renderToStaticMarkup(<TimesClient />).split('id="mob"');
    expect(marked(desk, /desk-now-row is-next/g)).toEqual([tomorrow()]);
    // the phone's row note sits between its name and its time
    expect(marked(mob.slice(mob.indexOf('mob-rows')), /mob-row is-next/g)).toEqual([tomorrow()]);
  });

  it('shows it in the lit cell of the home strip', () => {
    expect(marked(renderToStaticMarkup(<PrayerStrip now={afterIsha} />), /mock-prayer-cell is-active/g)).toEqual([tomorrow()]);
  });
});

describe('by day', () => {
  it('the marked row is today\'s own time', () => {
    at.now = new Date(instantOf(today, today.dhuhr) + 60000);
    const [desk] = renderToStaticMarkup(<TimesClient />).split('id="mob"');
    expect(marked(desk, /desk-now-row is-next/g)).toEqual([clock(today.asr).time]);
  });
});
