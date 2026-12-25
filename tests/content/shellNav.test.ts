import { describe, expect, it } from 'vitest';
import { dragCloses, EDGE, levelScroll, navState, scrollMemory, swipeTurn, tabOf, tabTap } from '@/components/shellNav';

describe('phone shell', () => {
  it('files every other screen under «المزيد»', () => {
    expect(tabOf('/quran')).toBe('/quran');
    expect(tabOf('/settings')).toBe('/more');
    expect(tabOf('/wird')).toBe('/more');
  });
  it('scrolls to the top only on the screen already shown', () => {
    expect(tabTap('/more', '/more')).toBe('top');
    expect(tabTap('/more', '/settings')).toBe('open');
  });
  it('shows the bar material and the small title together, once the large title is under the bar', () => {
    // at rest, even where the title already measures under the bar
    expect(navState(0, 90, 103, false)).toEqual({ stuck: false, small: false });
    expect(navState(20, 140, 103, false)).toEqual({ stuck: false, small: false });
    expect(navState(40, 105, 103, false)).toEqual({ stuck: true, small: true });
    // a bar with a way back covers what moves under it, the title still waits
    expect(navState(8, 140, 103, true)).toEqual({ stuck: true, small: false });
  });
  it('remembers tab roots only', () => {
    const m = scrollMemory();
    m.save('/listen', 420);
    m.save('/settings', 90);
    expect(m.read('/listen')).toBe(420);
    expect(m.read('/settings')).toBe(0);
    expect(m.read('/')).toBe(0);
  });
  it('closes a sheet on a long drag or a flick, not on a nudge', () => {
    expect(dragCloses(200, 900, 600)).toBe(true);
    expect(dragCloses(60, 60, 600)).toBe(true);
    expect(dragCloses(60, 600, 600)).toBe(false);
    expect(dragCloses(0, 10, 600)).toBe(false);
  });
});

describe('page swipe', () => {
  const turn = (x0: number, x1: number, dy = 0) => swipeTurn({ x: x0, y: 300 }, { x: x1, y: 300 + dy }, 393, EDGE);
  it('brings the next page on a swipe to the right, and goes back to the left', () => {
    expect(turn(100, 250)).toBe('next');
    expect(turn(250, 100)).toBe('prev');
  });
  it('ignores a tap, a short drag and a vertical scroll', () => {
    expect(turn(200, 200)).toBeNull();
    expect(turn(200, 230)).toBeNull();
    expect(turn(200, 280, 120)).toBeNull();
  });
  it('leaves both screen edges to the system', () => {
    expect(turn(10, 200)).toBeNull();
    expect(turn(385, 100)).toBeNull();
    expect(turn(EDGE, 200)).toBe('next');
    expect(swipeTurn({ x: 10, y: 0 }, { x: 200, y: 0 }, 393)).toBe('next');
  });
});

describe('levels inside a screen', () => {
  it('gives each list back its own place, newest first', () => {
    const l = levelScroll();
    l.down(640);
    l.down(1200);
    expect(l.up()).toBe(1200);
    expect(l.up()).toBe(640);
    expect(l.up()).toBe(0);
  });
});
