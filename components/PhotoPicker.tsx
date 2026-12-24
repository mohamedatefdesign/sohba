'use client';
import { useId, useState } from 'react';
import { PHOTOS, photoById, type PhotoMode, type PhotoSet } from '@/lib/photos';
import { getThemeAuto, getThemeId, setPhoto, setThemeId, usePhotoChoice, useThemeId } from '@/lib/prefs';
import BottomSheet from './BottomSheet';
import { IconCheck, IconChevron } from './icons';

const TITLE = 'صورة الخلفية';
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
  const name = photoById(id ?? undefined)?.name;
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

  return (
    <div className={`ph-panel ph-${set}`}>
      <p className="ph-said" role="status">{said}</p>
      {GROUPS.map((g) => {
        const chosen = choice[set][g.mode];
        const tile = (id: string | null, name: string, credit: string | null, art: React.ReactNode) => (
          <button
            key={id ?? 'original'}
            type="button"
            className="ph-tile"
            aria-pressed={(chosen ?? null) === id}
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
              {PHOTOS.filter((p) => p.set === set && p.mode === g.mode).map((p) =>
                // eslint-disable-next-line @next/next/no-img-element
                tile(p.id, p.name, p.by, <img src={p.thumb} alt="" width={set === 'phone' ? 200 : 300} height={set === 'phone' ? 300 : 200} />),
              )}
            </div>
          </section>
        );
      })}
      <p className="ph-note">الصور من Unsplash. «الأصلية» هي شكل التطبيق من غير صورة جديدة.</p>
    </div>
  );
}

/** the photo showing now, for the row that opens the picker */
function useShowing(set: PhotoSet) {
  const theme = useThemeId();
  const choice = usePhotoChoice();
  const mode = typeof document === 'undefined' ? theme : (document.body.dataset.theme ?? theme);
  const id = mode === 'day' || mode === 'night' ? choice[set][mode] : undefined;
  return photoById(id)?.name ?? ORIGINAL;
}

/** phone: a settings row that opens a sheet */
export function PhotoRow() {
  const [open, setOpen] = useState(false);
  const showing = useShowing('phone');
  return (
    <>
      <button type="button" className="grp-row" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <span className="grp-text"><b>{TITLE}</b></span>
        <span className="grp-value">{showing}</span>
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
      <span className="set-label"><b>{TITLE}</b><i>صورة لكل من النهار والليل</i></span>
      <button type="button" className="set-toggle ph-open" aria-expanded={open} aria-controls={uid} onClick={() => setOpen((o) => !o)}>
        {open ? 'إخفاء الصور' : `اختيار الصورة · ${showing}`}
      </button>
      <div id={uid}>{open ? <Panel set="wide" /> : null}</div>
    </div>
  );
}
