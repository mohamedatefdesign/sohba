import { describe, expect, it } from 'vitest';
import { fitPage, PAGE_RATIO, PITCH, READ_FS } from '@/components/pageFit';

const EM = 16.03;

describe('fitPage', () => {
  it('takes the whole width on a phone, with larger type than the old 14.1px', () => {
    const f = fitPage(385, 707, EM)!;
    expect(f.width).toBeCloseTo(385, 5);
    expect(f.fs).toBeGreaterThan(17);
    expect(f.fs * EM + 2 * f.band).toBeCloseTo(f.width, 5);
  });
  it('never stretches the spacing past the printed proportions', () => {
    const f = fitPage(385, 2000, EM)!;
    expect(f.height).toBeCloseTo(f.width * PAGE_RATIO, 5);
    expect(f.pitch).toBeLessThan(1.9);
  });
  it('lets a short screen scroll instead of shrinking the type', () => {
    const f = fitPage(367, 400, EM)!;
    expect(f.width).toBeCloseTo(367, 5);
    expect(f.height).toBeGreaterThan(400);
    expect(f.pitch).toBeCloseTo(PITCH, 5);
  });
  it('fits a tablet inside the free height', () => {
    const f = fitPage(752, 879, EM)!;
    expect(f.fs).toBeGreaterThan(READ_FS);
    expect(f.height).toBeLessThanOrEqual(879.001);
    expect(f.width).toBeLessThan(752);
  });
  it('waits for a real box', () => {
    expect(fitPage(0, 500, EM)).toBeNull();
  });
});
