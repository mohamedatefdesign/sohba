import { describe, expect, it } from 'vitest';
import { dragCloses, scrollMemory, tabOf, tabTap } from '@/components/shellNav';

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
