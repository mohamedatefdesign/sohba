import { describe, expect, it } from 'vitest';
import { findAll } from '@/components/MoreClient';
import { SECTIONS } from '@/lib/sections';

describe('search on the all-sections page', () => {
  it('finds a section by its name, its sidebar name or another word for it', () => {
    const ids = (q: string) => findAll(q).sections.map((s) => s.id);
    expect(ids('المصحف')).toContain('quran');
    expect(ids('الاعدادات')).toEqual(['settings']);
    expect(ids('مسبحه')).toEqual(['sabha']);
    expect(ids('راديو')).toEqual(['radio']);
    for (const s of SECTIONS) expect(ids(s.name), s.id).toContain(s.id);
  });

  it('finds adhkar chapters too, and says nothing for nothing', () => {
    expect(findAll('السفر').chapters.map((c) => c.slug)).toContain('travel');
    expect(findAll('الاستيقاظ').chapters.map((c) => c.slug)).toEqual(['waking']);
    expect(findAll('بيتزا')).toEqual({ sections: [], chapters: [] });
    expect(findAll('  ')).toEqual({ sections: [], chapters: [] });
  });
});
