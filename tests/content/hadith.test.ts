import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import collections from '@/data/hadith-collections.json';
import refs from '@/data/hadith-refs.json';
import hashes from './hadith-text-hashes.json';
import { getList, searchHadiths } from '@/lib/hadithData';
import { hadithNumber, numberingNote } from '@/lib/hadithRef';

const root = new URL('../../', import.meta.url);
const json = (p: string) => JSON.parse(readFileSync(new URL(p, root), 'utf-8'));
const sha = (t: string[]) => createHash('sha256').update(t.join('\u0000'), 'utf-8').digest('hex');
const DIR = 'public/data/hadith/';
type Row = [number, string, string];

describe('hadith text is byte-identical', () => {
  // hashes were taken before any change to the numbering work
  it.each(Object.entries(hashes))('%s', (file, want) => {
    const texts: string[] = file === 'data/hadiths.json'
      ? json(file).hadiths.map((h: { text: string }) => h.text)
      : file.endsWith('-search.json')
        ? json(DIR + file).map((r: Row) => r[2])
        : json(DIR + file).map((h: { t: string }) => h.t);
    expect({ count: texts.length, sha256: sha(texts) }).toEqual(want);
  });
});

describe('search and chapter view agree', () => {
  it.each(collections.map((c) => c.slug))('%s', (slug) => {
    const fromChapters = json(`${DIR}${slug}/index.json`).flatMap((c: { id: string }) =>
      json(`${DIR}${slug}/${c.id}.json`).map((h: { n: number; t: string }) => `${c.id}|${h.n}|${h.t}`));
    const fromSearch = json(`${DIR}${slug}-search.json`).map(([n, sid, t]: Row) => `${sid}|${n}|${t}`);
    expect(sha(fromSearch.sort())).toBe(sha(fromChapters.sort()));
  });
});

describe('numbers', () => {
  it('labels Muslim with the sunnah.com reference, not the upstream running number', () => {
    expect(hadithNumber('muslim', 1951)).toEqual({ label: '844a', sunnah: true });
  });
  it('says so when a number was not verified', () => {
    expect(hadithNumber('malik', 930)).toEqual({ label: 'ترقيم النسخة ٩٣٠', sunnah: false });
    expect(hadithNumber('bukhari', 402.2)).toEqual({ label: 'ترقيم النسخة ٤٠٢.٢', sunnah: false });
    expect(hadithNumber('muslim', 1).sunnah).toBe(false);
  });
  it('keeps verified collections as printed, with letters where sunnah.com has them', () => {
    expect(hadithNumber('bukhari', 6309)).toEqual({ label: '٦٣٠٩', sunnah: true });
    expect(hadithNumber('bukhari', 2214.2)).toEqual({ label: '2214b', sunnah: true });
    expect(hadithNumber('abudawud', 1).sunnah).toBe(true);
  });
  it('only names entries that exist', () => {
    for (const [slug, r] of Object.entries(refs)) {
      const have = new Set(json(`${DIR}${slug}-search.json`).map((x: Row) => String(x[0])));
      expect(Object.keys(r.refs).filter((n) => !have.has(n)), slug).toEqual([]);
    }
  });
  it('has a credit line for every collection that does not overclaim', () => {
    expect(numberingNote('malik')).toContain('مش مطابقة');
    expect(numberingNote('muslim')).toContain('ترقيم النسخة');
    expect(numberingNote(null)).toContain('ترقيم النسخة');
    for (const c of collections) expect(numberingNote(c.slug)).not.toBe('');
  });
});

describe('loading', () => {
  afterEach(() => vi.unstubAllGlobals());
  const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });

  it('treats a 404 and a non-list body as failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(reply([], false)).mockResolvedValueOnce(reply({})));
    await expect(getList('/x')).rejects.toThrow();
    await expect(getList('/x')).rejects.toThrow();
  });

  it('a failed search rejects, and the retry fetches again', async () => {
    const fetch = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(reply([[1, '1', 'إنما الأعمال بالنيات']]));
    vi.stubGlobal('fetch', fetch);
    const cache = {};
    const list = [{ slug: 'nawawi', name: 'النووية' }];
    await expect(searchHadiths('الاعمال', list, cache, (p) => p)).rejects.toThrow('offline');
    const found = await searchHadiths('الاعمال', list, cache, (p) => p);
    expect(found.hits).toEqual([{ slug: 'nawawi', n: 1, sid: '1', t: 'إنما الأعمال بالنيات' }]);
    expect(found.searched).toEqual(['النووية']);
    await searchHadiths('النيات', list, cache, (p) => p);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
