// matching the way people type Arabic: no diacritics, and the letters that are
// written several ways count as one. only for finding: nothing shown is changed.

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

export const fold = (s: string) =>
  s
    // some names in the data are written in presentation forms (ﺗﻬنئة)
    .normalize('NFKC')
    .replace(MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ةۀ]/g, 'ه')
    .replace(/[ىی]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** every word of the query is somewhere in the text. an empty query matches nothing */
export function matches(query: string, ...texts: string[]) {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return false;
  const hay = fold(texts.join(' '));
  return words.every((w) => hay.includes(w));
}
