import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BookletDoc } from '@/components/BookletClient';
import { CHAPTER_LIST } from '@/lib/adhkarChapters';
import { CATEGORIES, SOURCE } from '@/lib/adhkarData';
import { chosenChapters, toggle } from '@/lib/booklet';

const all = CHAPTER_LIST.map((c, i) => ({ slug: c.slug, name: c.name, items: CATEGORIES[i].items }));
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

describe('the booklet', () => {
  it('keeps the data order whatever order was tapped', () => {
    expect(chosenChapters(all, new Set(['sleep', 'morning-evening'])).map((c) => c.slug)).toEqual(['morning-evening', 'sleep']);
  });

  it('adds a chapter, and takes it out again', () => {
    const one = toggle(new Set(), ['sleep']);
    expect([...one]).toEqual(['sleep']);
    expect(toggle(one, ['sleep']).size).toBe(0);
    expect([...toggle(one, ['sleep', 'waking'])].sort()).toEqual(['sleep', 'waking']);
  });

  it('prints every dhikr word for word with its count, a source line per chapter and the address once', () => {
    const html = renderToStaticMarkup(createElement(BookletDoc, { chapters: all, source: SOURCE }));
    const texts = [...html.matchAll(/<p class="bk-text">([\s\S]*?)<\/p>/g)].map((m) => unescape(m[1]));
    const items = all.flatMap((c) => c.items);
    expect(texts).toEqual(items.map((i) => i.text));
    expect(html.match(/class="bk-count"/g)).toHaveLength(items.filter((i) => i.count).length);
    expect(html.match(/class="bk-source"/g)).toHaveLength(all.length + 1);
    expect(html.split(SOURCE)).toHaveLength(2);
    expect(html.lastIndexOf(SOURCE)).toBeGreaterThan(html.lastIndexOf('class="bk-text"'));
  });
});
