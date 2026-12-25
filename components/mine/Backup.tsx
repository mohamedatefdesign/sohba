'use client';
// export, import and the quiet line about the last backup
import { useEffect, useState } from 'react';
import { arNum } from '@/components/Count';
import { MAX_BYTES, TOO_BIG, applyBackup, buildBackup, hasData, parseBackup, somethingToKeep, summary, type Backup, type Mode } from '@/lib/mine/backup';
import { BACKUP, remindBackup } from '@/lib/mine/schemas';
import { update } from '@/lib/mine/store';
import { useCollection } from '@/lib/mine/use';
import { usePlace } from '@/lib/place';
import { placeNow } from '@/lib/time';
import { Alert } from './common';

const IMPORTED = 'sohba.mine.imported';

/** the share sheet where it takes files, otherwise a download */
async function deliver(text: string, name: string): Promise<'done' | 'cancelled'> {
  const file = new File([text], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'done';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'done';
}

async function exportNow(tz: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const now = new Date();
  const built = buildBackup(now);
  if (!built.ok) return built;
  try {
    if ((await deliver(built.text, `sohba-backup-${placeNow(now, tz).dateKey}.json`)) === 'cancelled') return { ok: false, error: '' };
  } catch {
    return { ok: false, error: 'التصدير ما تمّش.' };
  }
  update(BACKUP, (n) => ({ ...n, last: now.getTime() }));
  return { ok: true };
}

const useDay = () => {
  const { tz } = usePlace();
  return (at: number | string) => {
    try {
      return new Intl.DateTimeFormat('ar-EG', { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(at));
    } catch {
      return '';
    }
  };
};

export function BackupReminder() {
  const note = useCollection(BACKUP);
  const { tz } = usePlace();
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => setShow(!!note && remindBackup(note, hasData(), Date.now())), [note]);
  if (!show) return null;
  return (
    <div className="set-card my-glass my-reminder" role="status">
      <p>بقالك فترة ما عملتش نسخة احتياطية من بياناتك.</p>
      <div className="my-row">
        <button type="button" className="rd-btn is-primary" onClick={() => void exportNow(tz).then((r) => setError(r.ok ? '' : r.error))}>صدّر دلوقتي</button>
        <button type="button" className="rd-btn" onClick={() => update(BACKUP, (n) => ({ ...n, dismissed: Date.now() }))}>مش دلوقتي</button>
      </div>
      <Alert text={error} />
    </div>
  );
}

function Counts({ backup }: { backup: Backup }) {
  const c = summary(backup);
  const rows: [string, number][] = [
    ['المفضلة', c.favorites], ['أذكاري', c.adhkar], ['أقسام الأدعية', c.sections], ['الأحباب', c.people], ['الأدعية', c.duas],
    ['أيام المتابعة', c.days], ['أيام الورد', c.wirdDays], ['أيام للقضا', c.owed], ['إعدادات ومواضع محفوظة', c.settings],
  ];
  return (
    <dl className="my-counts">
      {rows.map(([label, n]) => (
        <div key={label}><dt>{label}</dt><dd>{arNum(n)}</dd></div>
      ))}
    </dl>
  );
}

export default function BackupPanel() {
  const note = useCollection(BACKUP);
  const { tz } = usePlace();
  const day = useDay();
  const [file, setFile] = useState<Backup | null>(null);
  const [error, setError] = useState('');
  const [said, setSaid] = useState('');

  useEffect(() => {
    try {
      if (sessionStorage.getItem(IMPORTED)) {
        setSaid('الاستيراد تمّ.');
        // both copies of the screen say it
        const t = setTimeout(() => sessionStorage.removeItem(IMPORTED), 1000);
        return () => clearTimeout(t);
      }
    } catch {
      /* no session storage: nothing to say */
    }
    return undefined;
  }, []);

  const read = async (input: HTMLInputElement) => {
    const picked = input.files?.[0];
    input.value = '';
    if (!picked) return;
    setFile(null);
    setSaid('');
    if (picked.size > MAX_BYTES) return setError(TOO_BIG);
    try {
      const got = parseBackup(await picked.text());
      setError(got.ok ? '' : got.error);
      if (got.ok) setFile(got.backup);
    } catch {
      setError('ما قدرناش نقرا الملف.');
    }
  };

  const take = async (mode: Mode) => {
    if (!file) return;
    // replacing keeps a copy of what was here first; closing the share sheet stops it
    if (mode === 'replace' && somethingToKeep()) {
      const kept = await exportNow(tz);
      if (!kept.ok) return setError(kept.error);
    }
    const done = applyBackup(file, mode, Date.now());
    if (!done.ok) return setError(done.error);
    try {
      sessionStorage.setItem(IMPORTED, '1');
    } catch {
      /* the screen reloads without the line */
    }
    // every store reads its own key again
    window.location.reload();
  };

  return (
    <div className="my-backup">
      <section className="set-card my-glass">
        <h2>النسخة الاحتياطية</h2>
        <p className="my-last">{note?.last ? `آخر نسخة: ${day(note.last)}` : 'لسه ما اتعملتش نسخة.'}</p>
        <div className="my-row">
          <button type="button" className="rd-btn is-primary" onClick={() => void exportNow(tz).then((r) => { setError(r.ok ? '' : r.error); setSaid(r.ok ? 'النسخة اتعملت. اتأكد إن الملف اتحفظ.' : ''); })}>صدّر نسخة</button>
          <label className="rd-btn my-file">
            استورد من ملف
            <input type="file" accept=".json,application/json" onChange={(e) => void read(e.target)} />
          </label>
        </div>
        {error ? <p role="alert" className="my-error">{error}</p> : null}
        {said ? <p role="status">{said}</p> : null}
      </section>
      {file ? (
        <div className="adhkar-card my-preview">
          <p>الملف ده اتعمل يوم {day(file.date)} وفيه:</p>
          <Counts backup={file} />
          <p>«ضيف» بيزوّد اللي في الملف على اللي عندك، ولو حاجة متغيّرة في الاتنين (اسم، ملاحظة، إعداد، أيام القضا) اللي على الجهاز هو اللي بيفضل. «بدّل» بيصدّر نسخة من اللي عندك الأول، وبعدين يحط اللي في الملف مكانه.</p>
          <div className="my-row">
            <button type="button" className="rd-btn is-primary" onClick={() => void take('merge')}>ضيف على اللي عندي</button>
            <button type="button" className="rd-btn" onClick={() => void take('replace')}>بدّل اللي عندي</button>
            <button type="button" className="rd-btn" onClick={() => { setFile(null); setError(''); }}>إلغاء</button>
          </div>
        </div>
      ) : null}
      {/* long to read: solid, under the glass panel */}
      <p className="adhkar-card">بياناتك محفوظة في المتصفح ده بس. على الآيفون، Safari ممكن يمسح بيانات الموقع لو ما فتحتوش ٧ أيام، فصدّر نسخة كل فترة.</p>
    </div>
  );
}
