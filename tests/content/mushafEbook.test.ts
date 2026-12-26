import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dragAxis, dragEnd, dragStarts, EDGE } from '@/components/shellNav';
import { applyBackup, buildBackup, parseBackup, summary } from '@/lib/mine/backup';
import { BOOKMARKS, addBookmark, insertAt, type Bookmark } from '@/lib/mine/schemas';
import { read, update } from '@/lib/mine/store';
import { visitAyah, lendPos } from '@/lib/mushafVisit';
import { JUZ_LIST, juzOfPage, pageOfAyah, parsePageNumber, progress } from '@/lib/mushafNav';
import { AWAKE_KEY, DIM_ALPHA, DIM_KEY, parseDim } from '@/lib/mushafPrefs';
import { PAGE_COLOURS } from '@/lib/pageColour';
import { QURAN_PAGE_KEY, QURAN_POS_KEY, lastPlace, parsePageNote, saveAyah, savePage } from '@/lib/quranPos';
import { foldVerse, joinSplit, prepare, searchQuran, type Surahfile } from '@/lib/quranSearch';
import { keepAwake } from '@/lib/wakeLock';
import { fakeStorage } from '../mine/helpers';

let storage: ReturnType<typeof fakeStorage>;
beforeEach(() => { storage = fakeStorage(); });

const place = () => lastPlace(storage.getItem(QURAN_POS_KEY), storage.getItem(QURAN_PAGE_KEY));
const NOW = new Date('2026-12-26T10:00:00Z');

describe('the place, saved by page', () => {
  it('a device from the live version keeps its place: the tapped ayah', () => {
    storage.setItem(QURAN_POS_KEY, '{"surah":2,"ayah":255}');
    expect(place()).toMatchObject({ kind: 'ayah', surah: 2, ayah: 255, page: null });
  });

  it('a page read after the tap is newer, and the tapped ayah is left alone', () => {
    saveAyah(storage, 2, 255, 42);
    expect(place()).toMatchObject({ kind: 'ayah', ayah: 255, page: 42 });
    savePage(storage, 300, 18);
    expect(place()).toMatchObject({ kind: 'page', page: 300, surah: 18 });
    expect(storage.getItem(QURAN_POS_KEY)).toBe('{"surah":2,"ayah":255}');
  });

  it('an ayah written since, by anything, is newer than the page', () => {
    savePage(storage, 300, 18);
    storage.setItem(QURAN_POS_KEY, '{"surah":3,"ayah":1}');
    expect(place()).toMatchObject({ kind: 'ayah', surah: 3, ayah: 1 });
  });

  it('a visit opens the ayah and then gives the reader his page back', () => {
    saveAyah(storage, 2, 255, 42);
    savePage(storage, 300, 18);
    const giveBack = lendPos(storage, 36, 1);
    expect(place()).toMatchObject({ kind: 'ayah', surah: 36 });
    giveBack();
    expect(place()).toMatchObject({ kind: 'page', page: 300 });
    expect(typeof visitAyah).toBe('function');
  });

  it('junk is nothing', () => {
    for (const raw of [null, '', '{', '[]', '{"page":0}', '{"page":605,"surah":1,"pos":null}', '{"page":2,"surah":200,"pos":null}', '{"page":2,"surah":2,"pos":5}']) {
      expect(parsePageNote(raw), String(raw)).toBeNull();
    }
    expect(place()).toBeNull();
  });
});

describe('bookmarks', () => {
  const page: Bookmark = { id: 'aaaaaaaaaaaa', page: 42, surah: 0, ayah: 0, name: '', at: 1 };
  const ayah: Bookmark = { id: 'bbbbbbbbbbbb', page: 42, surah: 2, ayah: 255, name: 'الكرسي', at: 2 };
  const add = (b: Bookmark) => update(BOOKMARKS, (f) => addBookmark(f, b));
  const built = () => {
    const b = buildBackup(NOW);
    if (!b.ok) throw new Error(b.error);
    return b;
  };

  it('keeps a page and an ayah on it, once each, newest first', () => {
    add(page);
    add(ayah);
    add({ ...page, id: 'cccccccccccc' });
    expect(read(BOOKMARKS).items.map((b) => b.id)).toEqual([ayah.id, page.id]);
    expect(insertAt(read(BOOKMARKS).items.slice(1), 0, ayah).map((b) => b.id)).toEqual([ayah.id, page.id]);
  });

  it('refuses what is not a place', () => {
    for (const bad of [{ page: 0 }, { page: 605 }, { surah: 2 }, { ayah: 3 }, { surah: 1, ayah: 8 }, { name: 'x'.repeat(61) }, { name: 'a\nb' }, { id: 'X' }]) {
      expect(update(BOOKMARKS, (f) => addBookmark(f, { ...page, ...bad } as Bookmark)).ok, JSON.stringify(bad)).toBe(false);
    }
    expect(read(BOOKMARKS).items).toEqual([]);
  });

  it('are in the backup and come back on a wiped device', () => {
    add(ayah);
    saveAyah(storage, 2, 255, 42);
    storage.setItem(AWAKE_KEY, '0');
    storage.setItem(DIM_KEY, '3');
    const { text, backup } = built();
    expect(backup.keys[QURAN_PAGE_KEY]).toBeDefined();
    expect(backup.keys[DIM_KEY]).toBe('3');
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(summary(parsed.backup).bookmarks).toBe(1);
    storage.map.clear();
    expect(applyBackup(parsed.backup, 'replace', 5).ok).toBe(true);
    expect(read(BOOKMARKS).items).toEqual([ayah]);
    expect(storage.getItem(AWAKE_KEY)).toBe('0');
  });

  it('a file from before them imports, and leaves the device’s bookmarks', () => {
    storage.setItem(QURAN_POS_KEY, '{"surah":3,"ayah":1}');
    const old = built();
    expect(old.text).not.toContain('bookmarks');
    storage.map.clear();
    add(page);
    savePage(storage, 500, 60);
    const parsed = parseBackup(old.text);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(applyBackup(parsed.backup, 'replace', 5).ok).toBe(true);
    expect(read(BOOKMARKS).items).toEqual([page]);
    // the imported ayah is not hidden behind the page this device had read
    expect(place()).toMatchObject({ kind: 'ayah', surah: 3 });
  });

  it('a merge joins them and keeps the device’s own', () => {
    add(page);
    const file = built().backup;
    file.mine.bookmarks = { items: [{ ...ayah, id: page.id }, { ...page, id: 'dddddddddddd' }] };
    expect(applyBackup(file, 'merge', 5).ok).toBe(true);
    const got = read(BOOKMARKS).items;
    expect(got.map((b) => b.ayah)).toEqual([0, 255]);
    expect(new Set(got.map((b) => b.id)).size).toBe(2);
  });

  it('a wrong field refuses the whole file', () => {
    add(page);
    const v = JSON.parse(built().text);
    v.mine.bookmarks.items[0].page = '42';
    expect(parseBackup(JSON.stringify(v)).ok).toBe(false);
    for (const [key, value] of [[DIM_KEY, '9'], [AWAKE_KEY, 'yes'], [QURAN_PAGE_KEY, '{}']]) {
      const w = JSON.parse(built().text);
      w.keys[key] = value;
      expect(parseBackup(JSON.stringify(w)).ok, key).toBe(false);
    }
  });
});

describe('navigation and progress', () => {
  it('takes a page number in Arabic, Persian and Latin digits', () => {
    expect([parsePageNumber('42'), parsePageNumber(' ٤٢ '), parsePageNumber('۶۰۴'), parsePageNumber('1')]).toEqual([42, 42, 604, 1]);
    for (const bad of ['', '0', '605', '-1', '4.5', 'abc', '٤٢a', '00042']) expect(parsePageNumber(bad), bad).toBeNull();
  });

  it('the thirty juz open on the pages of the Madani mushaf', () => {
    expect(JUZ_LIST.map((j) => j.page)).toEqual([1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582]);
    expect(juzOfPage(21)).toBe(1);
    expect(juzOfPage(604)).toBe(30);
  });

  it('counts the page, the percent and what is left', () => {
    expect(progress(1, 1)).toMatchObject({ percent: 0, juz: 1, juzLeft: 20, surah: 1, surahLeft: 0 });
    expect(progress(2, 2)).toMatchObject({ surah: 2, surahLeft: 47, juzLeft: 19 });
    expect(progress(604, 114)).toMatchObject({ percent: 100, juz: 30, juzLeft: 0, surahLeft: 0 });
    // a surah that is not on the page is not counted against it
    expect(progress(300, 2).surah).toBe(18);
  });
});

describe('the turn that follows the finger', () => {
  it('turns past a quarter of the width or on a flick, and returns otherwise', () => {
    expect(dragEnd(120, 0, 393)).toBe('next');
    expect(dragEnd(-120, 0, 393)).toBe('prev');
    expect(dragEnd(60, 0.1, 393)).toBeNull();
    expect(dragEnd(60, 0.8, 393)).toBe('next');
    expect(dragEnd(150, -0.8, 393)).toBeNull();
    expect(dragEnd(10, 2, 393)).toBeNull();
  });
  it('leaves scrolls and the screen edges alone', () => {
    expect(dragAxis(3, 2)).toBeNull();
    expect(dragAxis(20, 4)).toBe('x');
    expect(dragAxis(6, 20)).toBe('y');
    expect([dragStarts(10, 393, EDGE), dragStarts(380, 393, EDGE), dragStarts(200, 393, EDGE)]).toEqual([false, false, true]);
  });
});

describe('the screen stays awake', () => {
  const fake = () => {
    const locks: { released: boolean; release: () => Promise<void> }[] = [];
    let on = () => {};
    const doc = { visibilityState: 'visible', addEventListener: (_: string, fn: () => void) => { on = fn; }, removeEventListener: () => { on = () => {}; } };
    const request = vi.fn(async () => {
      const l = { released: false, release: async () => { l.released = true; } };
      locks.push(l);
      return l;
    });
    return { nav: { wakeLock: { request } }, doc, locks, request, change: () => on() };
  };
  const tick = () => new Promise((r) => setTimeout(r));

  it('asks when visible, again on return, and releases on leaving', async () => {
    const f = fake();
    const stop = keepAwake(f.nav, f.doc);
    await tick();
    expect(f.request).toHaveBeenCalledTimes(1);
    f.locks[0].released = true; // the system lets go when the page is hidden
    f.doc.visibilityState = 'hidden';
    f.change();
    await tick();
    expect(f.request).toHaveBeenCalledTimes(1);
    f.doc.visibilityState = 'visible';
    f.change();
    await tick();
    expect(f.request).toHaveBeenCalledTimes(2);
    stop();
    expect(f.locks[1].released).toBe(true);
    f.change();
    await tick();
    expect(f.request).toHaveBeenCalledTimes(2);
  });

  it('a lock that arrives after leaving is released, and no support is no error', async () => {
    const f = fake();
    keepAwake(f.nav, f.doc)();
    await tick();
    expect(f.locks[0].released).toBe(true);
    expect(() => keepAwake({}, f.doc)()).not.toThrow();
  });
});

describe('page dimming', () => {
  it('is off unless a step was chosen', () => {
    expect([null, '', 'x', '9', '-1', '1.5'].map(parseDim)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(parseDim('4')).toBe(4);
  });

  it('keeps black ink at 7:1 on every page colour at the darkest step, under the ayah mark too', () => {
    const css = readFileSync('app/pagecolour.css', 'utf8');
    const lum = (c: number[]) => c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
    const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const keep = 1 - DIM_ALPHA[DIM_ALPHA.length - 1];
    for (const { id } of PAGE_COLOURS) {
      const rule = css.split('\n').find((l) => l.startsWith(`[data-mushaf='${id}']`))!;
      const paper = hex(/--mp-paper: (#[0-9a-f]{6})/.exec(rule)![1]);
      const here = /--mp-here: rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/.exec(rule);
      const marked = here ? paper.map((v, i) => v * (1 - Number(here[4])) + Number(here[i + 1]) * Number(here[4])) : paper;
      for (const back of [paper, marked]) expect((lum(back.map((v) => v * keep)) + 0.05) / 0.05, id).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('search in the Quran', () => {
  const files: Surahfile[] = Array.from({ length: 114 }, (_, i) => JSON.parse(readFileSync(`public/quran/${i + 1}.json`, 'utf8')));
  const verses = prepare(files);
  const hits = (q: string) => searchQuran(verses, q).map((v) => `${v.s}:${v.a}`);

  it.each([
    ['الحمد لله رب العالمين', '1:2'],
    ['الرحمن الرحيم', '1:3'],
    ['مالك يوم الدين', '1:4'],
    ['ذلك الكتاب لا ريب فيه هدى للمتقين', '2:2'],
    ['الذين يؤمنون بالغيب', '2:3'],
    ['يا أيها الناس اعبدوا ربكم', '2:21'],
    ['وأقيموا الصلاة وآتوا الزكاة', '2:43'],
    ['وإذ ابتلى إبراهيم ربه', '2:124'],
    ['الله لا إله إلا هو الحي القيوم', '2:255'],
    ['ولا يئوده حفظهما', '2:255'],
    ['السماوات والأرض', '2:255'],
    ['أصحاب الكهف والرقيم', '18:9'],
    ['كهيعص', '19:1'],
    ['وذا النون إذ ذهب مغاضبا فظن', '21:87'],
    ['ولمن دخل بيتي مؤمنا وللمؤمنين والمؤمنات', '71:28'],
    ['والليل إذا يغشى', '92:1'],
    ['إن مع العسر يسرا', '94:6'],
    ['تطلع على الأفئدة', '104:7'],
    ['إنا أعطيناك الكوثر', '108:1'],
    ['قل هو الله أحد', '112:1'],
    ['قُلْ أَعُوذُ بِرَبِّ النَّاسِ', '114:1'],
  ])('%s finds %s', (q, at) => expect(hits(q)).toContain(at));

  it('a phrase that is one ayah’s own finds that ayah only', () => {
    expect(hits('وذا النون')).toEqual(['21:87']);
    expect(hits('إنا أعطيناك الكوثر')).toEqual(['108:1']);
  });

  it('shows the ayah to the letter and changes no file', () => {
    const raw = files[20].verses[86];
    expect(searchQuran(verses, 'ذا النون')[0].text).toBe(raw);
    expect(raw).toContain('مُغَٰضِبࣰ ا');
    expect(joinSplit(raw)).not.toContain('مُغَٰضِبࣰ ا');
  });

  it('folds away tashkeel, alef forms, ya and ta marbuta; too little is no search', () => {
    expect(hits('الصلاه')).toEqual(hits('ٱلصَّلَاةُ'));
    expect(hits('علي')).toEqual(hits('على'));
    expect(hits('ا')).toEqual([]);
    expect(hits('   ')).toEqual([]);
    expect(hits('زخخخ')).toEqual([]);
    expect(foldVerse('ٱلَّذِي')).toBe('الLذي');
  });

  it('the pages of the results exist', () => expect(pageOfAyah(21, 87)).toBe(329));
});
