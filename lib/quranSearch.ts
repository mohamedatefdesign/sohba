// search in the Quran, on the device, over the app's own text in public/quran.
// the text is Uthmani and the reader types everyday spelling, so both sides are
// folded before they are compared. the file is never changed and a result is
// shown exactly as the file has it.
//
// folded text uses a few capital marks for a letter that may or may not be typed:
//   D a small alef            W a waw carrying a small alef (الصلوٰة)
//   M an alef maqsura with a small alef    H a hamza with no letter of its own
//   O a small waw   Y a small ya   N a small noon   L the second lam of «الّيل»

const OPTIONAL = '[DHOYNL]*';

const LETTER = /[\u0621-\u063A\u0641-\u064A]/;

/** the file splits a word before its silent alef or alef maqsura: «مُغَٰضِبࣰ ا».
    no word is a lone alef, so such a piece belongs to the word before it */
export const joinSplit = (s: string) => s.replace(/\s+(?=[اى][^\u0621-\u064A\u0671\s]*(?:\s|$))/g, '');

/** hamza forms, ya, ta marbuta: the same on both sides */
const letters = (s: string) => s.replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه');

export function foldVerse(verse: string): string {
  const s = joinSplit(verse.normalize('NFC').replace(/\u200F/g, ''));
  let out = '';
  // the two letters before this one, past any marks
  const last = () => out[out.length - 1];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === ' ') {
      if (out && last() !== ' ') out += ' ';
    } else if (c === 'ء' || c === '\u0654' || c === '\u0655') out += 'H';
    else if (LETTER.test(c) || c === 'ٱ') out += c === 'ى' ? 'ي' : letters(c);
    else if (c === '\u0670') {
      // whatever it sits on: the letter is the last one written
      if (last() === 'و') out = out.slice(0, -1) + 'W';
      else if (maqsura(s, i)) out = out.slice(0, -1) + 'M';
      else out += 'D';
    } else if (c === '\u06E5') out += 'O';
    else if (c === '\u06E6' || c === '\u06E7') out += 'Y';
    else if (c === '\u06E8') out += 'N';
    else if (c === '\u0651' && last() === 'ل' && out[out.length - 2] === 'ا') out += 'L';
  }
  return out.trim();
}

/** is the letter under the small alef at `i` an alef maqsura */
function maqsura(s: string, i: number) {
  for (let j = i - 1; j >= 0; j--) if (LETTER.test(s[j])) return s[j] === 'ى';
  return false;
}

export function foldQuery(query: string): string {
  return letters(query.normalize('NFC'))
    .replace(/ى/g, 'ي')
    .replace(/[^\u0621-\u063A\u0641-\u064A ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** how many letters a search needs */
export const MIN_LETTERS = 2;

/** the folded query as a pattern over folded verses; null when it is too short */
export function queryPattern(query: string): RegExp | null {
  const q = foldQuery(query);
  if (q.replace(/ /g, '').length < MIN_LETTERS) return null;
  const parts: string[] = [];
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (c === ' ') {
      // «يا أيها» and «ها أنتم» are one word in the text
      parts.push(/(^| )(يا|ها)$/.test(q.slice(0, i)) ? ' ?' : ' ');
    } else if (c === 'و' && q[i + 1] === 'ا') {
      parts.push(`(?:[وO]${OPTIONAL}[اD]|W)`);
      i++;
    } else if (c === 'ا') parts.push('[اDWM]');
    else if (c === 'و') parts.push('[وWO]');
    else if (c === 'ي') parts.push('[يMY]');
    else if (c === 'ن') parts.push('[نN]');
    else if (c === 'ل') parts.push('[لL]');
    else if (c === 'ء') parts.push('H?');
    else if (c === 'ؤ') parts.push('[ؤوH]');
    else if (c === 'ئ') parts.push('[ئيHY]');
    else parts.push(c);
  }
  return new RegExp(parts.join(OPTIONAL));
}

export type Verse = { s: number; a: number; text: string; folded: string };
export type Surahfile = { n: number; verses: string[] };

export const prepare = (files: Surahfile[]): Verse[] =>
  [...files]
    .sort((x, y) => x.n - y.n)
    .flatMap((f) => f.verses.map((text, i) => ({ s: f.n, a: i + 1, text, folded: foldVerse(text) })));

/** in the order of the mushaf */
export function searchQuran(verses: Verse[], query: string): Verse[] {
  const re = queryPattern(query);
  return re ? verses.filter((v) => re.test(v.folded)) : [];
}

/* ---- loading the text, only once search is opened ------------------------ */

let loaded: Verse[] | null = null;
const files = new Map<number, Surahfile>();

export const quranReady = () => loaded;

/** every surah, a few at a time; what arrived is kept for the next try */
export async function loadQuran(base: string, onProgress: (done: number) => void): Promise<Verse[]> {
  if (loaded) return loaded;
  let next = 1;
  let failed = false;
  onProgress(files.size);
  const one = async () => {
    while (next <= 114 && !failed) {
      const n = next++;
      if (files.has(n)) continue;
      try {
        const r = await fetch(`${base}/quran/${n}.json`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = (await r.json()) as Surahfile;
        if (d?.n !== n || !Array.isArray(d.verses) || !d.verses.length) throw new Error(`surah ${n}: not the text`);
        files.set(n, d);
        onProgress(files.size);
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, one));
  // another call may have left some behind after a failure
  if (files.size !== 114) throw new Error('the text is not complete');
  loaded = prepare([...files.values()]);
  return loaded;
}
