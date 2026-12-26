// what the adhkar booklet holds: the chosen chapters, in the data's own order
export type BookletChapter = { slug: string; name: string; items: { text: string; count: number | null }[] };

export const PAPERS = ['A5', 'A4'] as const;
export type Paper = (typeof PAPERS)[number];

export const chosenChapters = (all: BookletChapter[], chosen: ReadonlySet<string>) => all.filter((c) => chosen.has(c.slug));

/** every chapter of a list in, or all of them out if they already are */
export function toggle(chosen: ReadonlySet<string>, slugs: string[]): Set<string> {
  const next = new Set(chosen);
  const all = slugs.every((s) => next.has(s));
  for (const s of slugs) if (all) next.delete(s); else next.add(s);
  return next;
}
