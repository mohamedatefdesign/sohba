'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Count, FORMS } from './Count';
import Menu from './Menu';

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
  note,
}: {
  /** a second line under the name, for the phone's top bar */
  note?: React.ReactNode;
  surahs: Surah[];
  value: number;
  onPick: (n: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const current = surahs.find((s) => s.n === value) ?? surahs[0];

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
        {note ? <span className="surah-note">{note}</span> : null}
      </button>

      <Menu open={open} anchor={trigger} onClose={() => setOpen(false)} className="surah-menu" width={320} title="السورة">
        <div className="surah-body">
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
          <div className="surah-list" role="listbox" aria-label="السورة">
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
      </Menu>
    </div>
  );
}
