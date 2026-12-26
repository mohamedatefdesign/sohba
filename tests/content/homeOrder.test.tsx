import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import HomeClient from '@/components/HomeClient';

// the prayer strip belongs to the hero card above it; the hour's cards come after

vi.mock('@/lib/useNow', () => ({ useNow: () => null, NowProvider: ({ children }: { children: unknown }) => children }));
vi.mock('@/components/Screen', () => ({ default: ({ desktop, mobile }: { desktop: React.ReactNode; mobile: React.ReactNode }) => <><div id="desk">{desktop}</div><div id="mob">{mobile}</div></> }));
vi.mock('@/components/NavBar', () => ({ default: () => null }));
vi.mock('@/components/LiveCard', () => ({ default: () => null }));

describe('the home order', () => {
  it('is hero, prayer strip, the now cards, «عبادتي», then the grid, on the phone and the wide screen', () => {
    for (const tree of renderToStaticMarkup(<HomeClient />).split('id="mob"')) {
      const at = ['hero-sky', 'mock-strip', 'now-row', 'ib-home', 'class="quick"'].map((mark) => tree.indexOf(mark));
      expect(at.every((i) => i >= 0), String(at)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });
});
