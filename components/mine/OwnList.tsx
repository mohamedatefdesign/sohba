'use client';
// a list the user writes: order, edit, delete with undo, and count with the
// same counter as the adhkar. their words are only ever printed as text.
import { useId, useState } from 'react';
import AdhkarReader from '@/components/AdhkarReader';
import { arNum } from '@/components/Count';
import { restart } from '@/components/readerStore';
import { LIMITS, cleanText, insertAt, move, newId, type Item } from '@/lib/mine/schemas';
import type { Result } from '@/lib/mine/store';
import { Alert, Undo, failure } from './common';

type Words = { one: string; add: string; empty: string; field: string };

function Editor({ start, words, onSave, onCancel }: {
  start: Item | null;
  words: Words;
  onSave: (text: string, count: number | null) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [text, setText] = useState(start?.text ?? '');
  const [count, setCount] = useState(start?.count ? String(start.count) : '');
  const clean = cleanText(text);
  return (
    <form
      className="adhkar-card my-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!clean) return;
        const n = Math.floor(Number(count));
        onSave(clean, n >= 1 ? Math.min(n, LIMITS.count) : null);
      }}
    >
      <label htmlFor={`${id}-text`}>{words.field}</label>
      <textarea id={`${id}-text`} className="set-input my-area" dir="auto" rows={4} maxLength={LIMITS.text} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
      <label htmlFor={`${id}-count`}>عدد المرات (اختياري)</label>
      <input id={`${id}-count`} className="set-input my-num" type="number" inputMode="numeric" min={1} max={LIMITS.count} value={count} onChange={(e) => setCount(e.target.value)} />
      <div className="my-row">
        <button type="submit" className="rd-btn is-primary" disabled={!clean}>احفظ</button>
        <button type="button" className="rd-btn" onClick={onCancel}>إلغاء</button>
      </div>
    </form>
  );
}

export default function OwnList({ items, listKey, name, words, change }: {
  items: Item[];
  /** letters only: what the counter keys its place by */
  listKey: string;
  name: string;
  words: Words;
  change: (fn: (items: Item[]) => Item[]) => Result;
}) {
  const [view, setView] = useState<'list' | 'count'>('list');
  const [editing, setEditing] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ item: Item; at: number } | null>(null);
  const [error, setError] = useState('');
  const counting = view === 'count' && items.length > 0;

  const apply = (fn: (list: Item[]) => Item[]) => {
    const done = change(fn);
    setError(failure(done));
    // the counter's place is by position: a changed list starts again
    if (done.ok) restart(listKey, []);
    return done.ok;
  };

  return (
    <>
      {items.length ? (
        <div className="rd-seg" role="group" aria-label="طريقة العرض">
          <button type="button" aria-pressed={!counting} onClick={() => setView('list')}>القايمة</button>
          <button type="button" aria-pressed={counting} onClick={() => setView('count')}>العدّاد</button>
        </div>
      ) : null}
      <Alert text={error} />
      {counting ? (
        <div className="adhkar-wrap">
          <AdhkarReader slug={listKey} chapter={{ name, items: items.map(({ text, count }) => ({ text, count })) }} own={{ back: () => setView('list') }} />
        </div>
      ) : (
        <>
          {removed ? (
            <Undo
              label={`اتمسح ${words.one}.`}
              onUndo={() => { if (apply((list) => insertAt(list, removed.at, removed.item))) setRemoved(null); }}
            />
          ) : null}
          {items.length ? null : <p className="adhkar-card my-empty">{words.empty}</p>}
          {items.map((it, i) =>
            editing === it.id ? (
              <Editor
                key={it.id}
                start={it}
                words={words}
                onCancel={() => setEditing(null)}
                onSave={(text, count) => { if (apply((list) => list.map((x) => (x.id === it.id ? { id: x.id, text, count } : x)))) setEditing(null); }}
              />
            ) : (
              <article className="adhkar-card my-item" key={it.id}>
                <small className="my-own">من كلامي</small>
                <p className="adhkar-body my-text" dir="auto">{it.text}</p>
                {it.count ? <span className="adhkar-rep">× <bdi className="mock-num">{it.count}</bdi></span> : null}
                <div className="my-row">
                  <button type="button" className="rd-btn" disabled={i === 0} aria-label={`طلّع رقم ${arNum(i + 1)} لفوق`} onClick={() => apply((l) => move(l, l.findIndex((x) => x.id === it.id), -1))}>لفوق</button>
                  <button type="button" className="rd-btn" disabled={i === items.length - 1} aria-label={`نزّل رقم ${arNum(i + 1)} لتحت`} onClick={() => apply((l) => move(l, l.findIndex((x) => x.id === it.id), 1))}>لتحت</button>
                  <button type="button" className="rd-btn" aria-label={`عدّل رقم ${arNum(i + 1)}`} onClick={() => setEditing(it.id)}>عدّل</button>
                  <button type="button" className="rd-btn" aria-label={`امسح رقم ${arNum(i + 1)}`} onClick={() => { if (apply((l) => l.filter((x) => x.id !== it.id))) setRemoved({ item: it, at: i }); }}>امسح</button>
                </div>
              </article>
            ),
          )}
          {editing === 'new' ? (
            <Editor
              start={null}
              words={words}
              onCancel={() => setEditing(null)}
              onSave={(text, count) => { if (apply((list) => [...list, { id: newId(), text, count }])) setEditing(null); }}
            />
          ) : (
            <button type="button" className="rd-btn is-primary my-add" onClick={() => setEditing('new')}>{words.add}</button>
          )}
        </>
      )}
    </>
  );
}
