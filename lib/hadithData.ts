/* Loading the bundled hadith files. A failure is an error, never an empty list. */
export type Row = [number, string, string];
export type Hit = { slug: string; n: number; sid: string; t: string };

const plain = (s: string) => s.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

export const needleOf = (term: string) => plain(term.trim());

export async function getList<T>(url: string): Promise<T[]> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const d: unknown = await r.json();
  if (!Array.isArray(d)) throw new Error(`not a list: ${url}`);
  return d as T[];
}

/** Searches the given collections; `cache` only ever receives files that arrived whole. */
export async function searchHadiths(
  term: string,
  list: { slug: string; name: string }[],
  cache: Record<string, Row[]>,
  url: (p: string) => string,
) {
  const needle = needleOf(term);
  const searched: string[] = [];
  const hits: Hit[] = [];
  for (const c of list) {
    const rows = cache[c.slug] ?? (cache[c.slug] = await getList<Row>(url(`${c.slug}-search.json`)));
    searched.push(c.name);
    for (const [n, sid, t] of rows) {
      if (plain(t).includes(needle)) hits.push({ slug: c.slug, n, sid, t });
      if (hits.length >= 60) return { searched, hits };
    }
  }
  return { searched, hits };
}
