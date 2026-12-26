'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { PHOTOS, SOLIDS, photoById, solidById, type PhotoMode, type PhotoSet } from '@/lib/photos';
import { getThemeAuto, getThemeId, setPhoto, setThemeId, usePhotoChoice, useThemeId } from '@/lib/prefs';
import BottomSheet from './BottomSheet';
import { IconCheck, IconChevron } from './icons';

const TITLE = 'الخلفية';
const ORIGINAL = 'الصورة الأصلية';
const GROUPS: { mode: PhotoMode; label: string; of: string; from: string }[] = [
  { mode: 'day', label: 'نهار', of: 'للنهار', from: 'من الفجر' },
  { mode: 'night', label: 'ليل', of: 'لليل', from: 'من المغرب' },
];

/**
 * keeps the choice and shows it at once. tapping the other mode's photo moves
 * the look to that mode, unless the automatic look owns it: then the photo waits
 * for its time, and we say when
 */
function choose(set: PhotoSet, mode: PhotoMode, id: string | null): string {
  const g = GROUPS.find((x) => x.mode === mode)!;
  const name = (solidById(id ?? undefined) ?? photoById(id ?? undefined))?.name;
  const said = name ? `اخترت «${name}» ${g.of}.` : `رجعت للصورة الأصلية ${g.of}.`;
  setPhoto(set, mode, id);
  const showing = document.body.dataset.theme;
  if (showing === mode) return said;
  if (getThemeAuto()) return `${said} المظهر التلقائي شغال، فهتظهر ${g.from}.`;
  if (getThemeId() !== mode) setThemeId(mode);
  return `${said} حوّلنا المظهر إلى ${g.label} علشان تشوفها.`;
}

/** the thumbnails. rendered only while the picker is open, so nothing loads before */
function Panel({ set }: { set: PhotoSet }) {
  const choice = usePhotoChoice();
  const [said, setSaid] = useState('');
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);

  // with this many photos the chosen one may be far down: bring it into view
  useEffect(() => {
    box.current?.querySelector('[data-now]')?.scrollIntoView({ block: 'nearest' });
  }, []);
  const now = typeof document === 'undefined' ? undefined : document.body.dataset.theme;

  return (
    <div ref={box} className={`ph-panel ph-${set}`}>
      <p className="ph-said" role="status">{said}</p>
      {GROUPS.map((g) => {
        const chosen = choice[set][g.mode];
        const tile = (id: string | null, name: string, credit: string | null, art: React.ReactNode) => (
          <button
            key={id ?? 'original'}
            type="button"
            className="ph-tile"
            aria-pressed={(chosen ?? null) === id}
            data-now={g.mode === now && (chosen ?? null) === id ? '' : undefined}
            onClick={() => setSaid(choose(set, g.mode, id))}
          >
            <span className="ph-art">
              {art}
              <span className="ph-check" aria-hidden="true"><IconCheck /></span>
            </span>
            <b>{name}</b>
            {credit ? <span className="ph-by">تصوير <bdi>{credit}</bdi></span> : null}
          </button>
        );
        return (
          <section key={g.mode} role="group" aria-labelledby={`${uid}-${g.mode}`}>
            <h3 id={`${uid}-${g.mode}`}>{g.label}</h3>
            <div className="ph-grid">
              {tile(null, ORIGINAL, null, <span className={`ph-plain is-${g.mode}`} />)}
              {SOLIDS.filter((s) => s.mode === g.mode).map((s) =>
                tile(s.id, s.name, null, <span className="ph-plain" style={{ background: s.colour }} />),
              )}
              {PHOTOS.filter((p) => p.set === set && p.mode === g.mode).map((p) =>
                // eslint-disable-next-line @next/next/no-img-element
                tile(p.id, p.name, p.by, <img src={p.thumb} alt="" loading="lazy" decoding="async" width={set === 'phone' ? 200 : 300} height={set === 'phone' ? 300 : 200} />),
              )}
            </div>
          </section>
        );
      })}
      <p className="ph-note">الصور من Unsplash، و«السادة» لون من غير صورة. «الأصلية» هي شكل التطبيق من غير تغيير.</p>
    </div>
  );
}

/** the photo showing now, for the row that opens the picker */
function useShowing(set: PhotoSet) {
  const theme = useThemeId();
  const choice = usePhotoChoice();
  const mode = typeof document === 'undefined' ? theme : (document.body.dataset.theme ?? theme);
  const id = mode === 'day' || mode === 'night' ? choice[set][mode] : undefined;
  const photo = photoById(id);
  const solid = solidById(id);
  return {
    name: photo?.name ?? solid?.name ?? ORIGINAL,
    thumb: solid
      ? <span className="ph-now ph-plain" style={{ background: solid.colour }} aria-hidden="true" />
      : photo
      // eslint-disable-next-line @next/next/no-img-element
      // lazy: the row of the other screen set is hidden and must fetch nothing
      ? <img className="ph-now" src={photo.thumb} alt="" loading="lazy" />
      : <span className={`ph-now ph-plain is-${mode}`} aria-hidden="true" />,
  };
}

/** phone: a settings row that opens a sheet */
export function PhotoRow() {
  const [open, setOpen] = useState(false);
  const showing = useShowing('phone');
  return (
    <>
      <button type="button" className="grp-row" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        {showing.thumb}
        <span className="grp-text"><b>{TITLE}</b></span>
        <span className="grp-value">{showing.name}</span>
        <IconChevron className="grp-chev" />
      </button>
      {open ? (
        <BottomSheet title={TITLE} onClose={() => setOpen(false)} className="ph-sheet">
          <Panel set="phone" />
        </BottomSheet>
      ) : null}
    </>
  );
}

/** wide screens: the thumbnails open in place, inside the settings card */
export function PhotoField() {
  const [open, setOpen] = useState(false);
  const showing = useShowing('wide');
  const uid = useId();
  return (
    <div className="set-field">
      <div className="ph-head">
        {showing.thumb}
        <span className="set-label"><b>{TITLE}</b><i>خلفية لكل من النهار والليل</i></span>
      </div>
      <button type="button" className="set-toggle ph-open" aria-expanded={open} aria-controls={uid} onClick={() => setOpen((o) => !o)}>
        {open ? 'إخفاء الخلفيات' : `اختيار الخلفية · ${showing.name}`}
      </button>
      <div id={uid}>{open ? <Panel set="wide" /> : null}</div>
    </div>
  );
}
