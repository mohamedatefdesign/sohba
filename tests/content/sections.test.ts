import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ALL_SECTIONS, GROUPS, SECTIONS } from '@/lib/sections';

const APP = fileURLToPath(new URL('../../app/(app)', import.meta.url));

/** every folder under the shell that exports a page; a [param] folder belongs to the screen above it */
const routes = (dir = APP, at = ''): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.isDirectory()) return e.name.startsWith('[') ? [] : routes(`${dir}/${e.name}`, `${at}/${e.name}`);
  return e.name === 'page.tsx' ? [at || '/'] : [];
});

describe('the sections registry', () => {
  it('lists every exported route once, and nothing that is not exported', () => {
    expect([...SECTIONS.map((s) => s.href), ALL_SECTIONS.href].sort()).toEqual(routes().sort());
    for (const s of SECTIONS) expect(existsSync(`${APP}${s.href === '/' ? '' : s.href}/page.tsx`), s.href).toBe(true);
  });

  it('has unique ids and names, a known group and no empty field', () => {
    for (const k of ['id', 'name', 'href'] as const) expect(new Set(SECTIONS.map((s) => s[k])).size, k).toBe(SECTIONS.length);
    for (const s of SECTIONS) {
      expect(GROUPS.map((g) => g.id), s.id).toContain(s.group);
      expect(s.name && s.note && s.words.length, s.id).toBeTruthy();
    }
    for (const g of GROUPS) expect(SECTIONS.some((s) => s.group === g.id), g.id).toBe(true);
  });

  it('fills the home grid with sections the tab bar does not hold', () => {
    const quick = SECTIONS.filter((s) => s.quick).map((s) => s.href);
    expect(quick).toHaveLength(8);
    for (const tab of ['/', '/quran', '/listen', '/times', '/more']) expect(quick).not.toContain(tab);
    // the wird already has its card on home: the grid gives that place to settings
    expect(quick).not.toContain('/wird');
    expect(quick).toContain('/settings');
  });
});
