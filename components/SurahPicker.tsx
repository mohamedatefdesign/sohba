'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Count, FORMS } from './Count';

type Surah = { n: number; name: string; verses: number; meccan: boolean };

const clean = (s: string) =>
  s
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();

const ar = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

// the surah choice on web: one trigger in the reader header and, when opened, a
// list you can type into. it replaced the 114-row column beside the reader.
export default function SurahPicker({
  surahs,
  value,
  onPick,
}: {
  surahs: Surah[];
  value: number;
  onPick: (n: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [pos, setPos] = useState<{ top: number; right: number; maxH: number; width: number } | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const current = surahs.find((s) => s.n === value) ?? surahs[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQ('');
      return;
    }
    const t = window.setTimeout(() => input.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [open]);

  // anchored in the viewport so no card can clip the list
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const el = trigger.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const width = Math.max(260, Math.min(360, Math.round(r.width) + 120));
      // the list never leaves the screen, whichever edge its trigger sits on
      const right = Math.min(
        Math.max(12, Math.round(window.innerWidth - r.right)),
        Math.max(12, Math.round(window.innerWidth - width - 12))
      );
      const below = Math.round(window.innerHeight - r.bottom - 16);
      const above = Math.round(r.top - 24);
      const belowEnough = below >= 380;
      const top = belowEnough ? Math.round(r.bottom + 8) : Math.max(12, r.top - 8 - Math.min(380, above));
      const maxH = Math.max(180, Math.min(380, belowEnough ? below : above));
      setPos({ top, right, maxH, width });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  const list = useMemo(() => {
    const needle = clean(q);
    if (!needle) return surahs;
    return surahs.filter((s) => clean(s.name).includes(needle) || String(s.n) === needle);
  }, [q, surahs]);

  const pick = (n: number) => {
    onPick(n);
    setOpen(false);
  };

  return (
    <div className={`surah-pick${open ? ' is-open' : ''}`} ref={box}>
      <button
        type="button"
        ref={trigger}
        className="surah-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <h2>سورة {current?.name}</h2>
        <span className="surah-caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="surah-menu" role="listbox" aria-label="السورة" style={pos ? { top: pos.top, right: pos.right, maxHeight: pos.maxH, width: pos.width } : undefined}>
          <div className="surah-search">
            <input
              ref={input}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && list[0]) pick(list[0].n);
              }}
              placeholder="اكتب اسم السورة أو رقمها"
              aria-label="ابحث عن سورة"
            />
            <span className="surah-count"><Count n={list.length} forms={FORMS.surah} /></span>
          </div>
          <div className="surah-list">
            {list.map((s) => (
              <button
                key={s.n}
                type="button"
                role="option"
                aria-selected={s.n === value}
                className={`surah-row${s.n === value ? ' is-on' : ''}`}
                onClick={() => pick(s.n)}
              >
                <span className="surah-row-n"><bdi className="mock-num">{ar(s.n)}</bdi></span>
                <span className="surah-row-name">{s.name}</span>
                <span className="surah-row-v"><Count n={s.verses} forms={FORMS.ayah} /></span>
              </button>
            ))}
            {list.length === 0 ? <p className="surah-none">مفيش سورة بالاسم ده</p> : null}
          </div>
        </div>
      )}
    </div>
  );
}
