'use client';
/* «شارك» on a dhikr or a hadith. The pictures are drawn first, then shared by a
   second tap: Safari only opens its share sheet from inside a tap. */
import { useEffect, useRef, useState } from 'react';
import { APP } from '@/lib/config';
import { sharedText } from '@/lib/shareImage';
import BottomSheet from './BottomSheet';
import { arNum } from './Count';
import { drawShare, lookOf, type Look } from './drawShare';

type Ready = { files: File[]; urls: string[] };
type State = 'drawing' | 'long' | 'failed' | Ready;

const cancelled = (e: unknown) => (e as { name?: string })?.name === 'AbortError';

type Words = { text: string; source: string; count?: number | null };

function Sheet({ text, source, count, look, onClose }: Words & { look: Look; onClose: () => void }) {
  const [state, setState] = useState<State>('drawing');
  const [said, setSaid] = useState('');
  const all = sharedText(text, source, APP.name, count);

  useEffect(() => {
    let live = true;
    let urls: string[] = [];
    drawShare(text, source, look, count).then(
      (blobs) => {
        if (!live) return;
        if (!blobs) return setState('long');
        const files = blobs.map((b, i) => new File([b], `sohba-${i + 1}.png`, { type: 'image/png' }));
        urls = blobs.map((b) => URL.createObjectURL(b));
        setState({ files, urls });
      },
      () => { if (live) setState('failed'); },
    );
    return () => {
      live = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [text, source, count]);

  const ready = typeof state === 'object' ? state : null;
  const canFiles = !!ready && typeof navigator.canShare === 'function' && navigator.canShare({ files: ready.files });
  const canText = typeof navigator.share === 'function';

  const share = (data: ShareData) => {
    setSaid('');
    // no await before this call: Safari needs it inside the tap
    navigator.share(data).catch((e) => { if (!cancelled(e)) setSaid('المشاركة ما نفعتش. جرّب التنزيل أو نسخ النص.'); });
  };
  const download = () => {
    for (const [i, url] of ready!.urls.entries()) {
      const a = document.createElement('a');
      a.href = url;
      a.download = ready!.files[i].name;
      a.click();
    }
  };
  const copy = () => {
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(all))
      .then(() => setSaid('اتنسخ النص.'), () => setSaid('النسخ ما نفعش على المتصفح ده.'));
  };

  return (
    <BottomSheet title="مشاركة" onClose={onClose} className="share-sheet">
      <div className="share-body">
        {state === 'drawing' ? <p className="share-note" role="status">بنجهّز الصورة…</p> : null}
        {state === 'failed' ? <p className="share-note" role="status">ما قدرناش نعمل الصورة. تقدر تشارك النص.</p> : null}
        {state === 'long' ? <p className="share-note" role="status">النص أطول من ٤ صور. شاركه كنص.</p> : null}
        {ready ? (
          <div className="share-shots">
            {ready.urls.map((url, i) => (
              <a key={url} href={url} download={ready.files[i].name}>
                <img src={url} alt={ready.urls.length > 1 ? `صورة ${arNum(i + 1)} من ${arNum(ready.urls.length)}` : 'صورة المشاركة'} />
              </a>
            ))}
          </div>
        ) : null}
        <div className="share-acts">
          {canFiles ? (
            <button type="button" className="rd-btn is-primary" onClick={() => share({ files: ready!.files })}>
              {ready!.files.length > 1 ? `شارك الصور (${arNum(ready!.files.length)})` : 'شارك الصورة'}
            </button>
          ) : null}
          {ready ? (
            <button type="button" className={`rd-btn${canFiles ? '' : ' is-primary'}`} onClick={download}>
              {ready.files.length > 1 ? 'نزّل الصور' : 'نزّل الصورة'}
            </button>
          ) : null}
          {canText ? <button type="button" className="rd-btn" onClick={() => share({ text: all })}>شارك كنص</button> : null}
          <button type="button" className="rd-btn" onClick={copy}>انسخ النص</button>
        </div>
        <p className="share-note" role="status">{said}</p>
      </div>
    </BottomSheet>
  );
}

// a sheet is drawn outside the card, but React still hands its touches up to it:
// without this a swipe over the sheet turns the dhikr behind it
const hold = (e: React.SyntheticEvent) => e.stopPropagation();

export default function ShareButton({ text, source, count }: Words) {
  const button = useRef<HTMLButtonElement>(null);
  const [look, setLook] = useState<Look | null>(null);
  return (
    <span className="share" onTouchStart={hold} onTouchEnd={hold}>
      <button ref={button} type="button" className="share-btn" aria-haspopup="dialog" onClick={() => setLook(lookOf(button.current!.closest('article')))}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1" />
        </svg>
        شارك
      </button>
      {look ? <Sheet text={text} source={source} count={count} look={look} onClose={() => setLook(null)} /> : null}
    </span>
  );
}
