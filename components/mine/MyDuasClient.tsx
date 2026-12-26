'use client';
// duas in sections the user names, and a list of loved ones with their own.
// names stay on the device: they are in no address, title or log.
import { useId, useState } from 'react';
import { Count } from '@/components/Count';
import { DUAS, LIMITS, cleanLine, cleanText, insertAt, newId, type DuaList, type ListKind } from '@/lib/mine/schemas';
import { save, useCollection } from '@/lib/mine/use';
import BackupPanel, { BackupReminder } from './Backup';
import { Alert, MyScreen, Undo, failure } from './common';
import { closeLevel, openLevel, useLevel } from './hashLevel';
import OwnList from './OwnList';

const DUA = { one: 'دعاء واحد', two: 'دعاءان', few: 'أدعية', many: 'دعاءً' };
const WORDS = { one: 'الدعاء', add: 'ضيف دعاء', field: 'الدعاء بكلامك', empty: 'لسه مفيش أدعية هنا.' };
const KINDS: Record<ListKind, { label: string; add: string; name: string; empty: string }> = {
  section: { label: 'أقسامي', add: 'ضيف قسم', name: 'اسم القسم', empty: 'اعمل قسم باسم من عندك وحط فيه أدعيتك.' },
  person: { label: 'أحبابي', add: 'ضيف حد بتحبه', name: 'الاسم', empty: 'ضيف اللي بتدعيلهم، ولكل واحد أدعيته. الأسماء بتفضل على جهازك.' },
};

function ListForm({ kind, start, onSave, onCancel }: { kind: ListKind; start: DuaList | null; onSave: (name: string, note: string) => void; onCancel: () => void }) {
  const id = useId();
  const [name, setName] = useState(start?.name ?? '');
  const [note, setNote] = useState(start?.note ?? '');
  return (
    <form className="adhkar-card my-form" onSubmit={(e) => { e.preventDefault(); if (cleanLine(name)) onSave(cleanLine(name), cleanText(note)); }}>
      <label htmlFor={`${id}-name`}>{KINDS[kind].name}</label>
      <input id={`${id}-name`} className="set-input" dir="auto" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" autoFocus />
      {kind === 'person' ? (
        <>
          <label htmlFor={`${id}-note`}>ملاحظة (اختياري)</label>
          <textarea id={`${id}-note`} className="set-input my-area" dir="auto" rows={2} maxLength={LIMITS.note} value={note} onChange={(e) => setNote(e.target.value)} />
        </>
      ) : null}
      <div className="my-row">
        <button type="submit" className="rd-btn is-primary" disabled={!cleanLine(name)}>احفظ</button>
        <button type="button" className="rd-btn" onClick={onCancel}>إلغاء</button>
      </div>
    </form>
  );
}

export default function MyDuasClient() {
  const duas = useCollection(DUAS);
  const level = useLevel();
  const lists = duas?.lists ?? [];
  const open = lists.find((l) => l.id === level) ?? null;
  const [adding, setAdding] = useState<ListKind | null>(null);
  const [editing, setEditing] = useState(false);
  const [removed, setRemoved] = useState<{ list: DuaList; at: number } | null>(null);
  const [error, setError] = useState('');

  const change = (fn: (lists: DuaList[]) => DuaList[]) => {
    const done = save(DUAS, (d) => ({ lists: fn(d.lists) }));
    setError(failure(done));
    return done;
  };
  const patch = (id: string, fn: (l: DuaList) => DuaList) => change((all) => all.map((l) => (l.id === id ? fn(l) : l)));

  const detail = open ? (
    <>
      <Alert text={error} />
      {editing ? (
        <ListForm key={`edit-${open.id}`} kind={open.kind} start={open} onCancel={() => setEditing(false)} onSave={(name, note) => { if (patch(open.id, (l) => ({ ...l, name, note })).ok) setEditing(false); }} />
      ) : (
        <div className="my-item">
          {open.note ? <div className="adhkar-card my-read"><p className="adhkar-body my-text" dir="auto">{open.note}</p></div> : null}
          <div className="set-card my-glass my-foot">
            <button type="button" className="rd-btn" onClick={() => setEditing(true)}>{open.kind === 'person' ? 'عدّل الاسم والملاحظة' : 'عدّل اسم القسم'}</button>
            <button
              type="button"
              className="rd-btn"
              onClick={() => {
                const at = lists.indexOf(open);
                if (change((all) => all.filter((l) => l.id !== open.id)).ok) {
                  setRemoved({ list: open, at });
                  closeLevel();
                }
              }}
            >
              {open.kind === 'person' ? 'امسحه من القايمة' : 'امسح القسم'}
            </button>
          </div>
        </div>
      )}
      <OwnList
        key={open.id}
        items={open.items}
        listKey={open.id}
        name={open.name}
        words={WORDS}
        change={(fn) => patch(open.id, (l) => ({ ...l, items: fn(l.items) }))}
      />
    </>
  ) : null;

  const index = (
    <>
      <BackupReminder />
      <p className="set-card my-glass my-note">الأدعية هنا بكلامك إنت، مش من نصوص التطبيق ومش متراجعة.</p>
      <Alert text={error} />
      {removed ? (
        <Undo
          label={removed.list.kind === 'person' ? 'اتمسح من القايمة.' : 'اتمسح القسم.'}
          onUndo={() => { if (change((all) => insertAt(all, removed.at, removed.list)).ok) setRemoved(null); }}
        />
      ) : null}
      {(['section', 'person'] as const).map((kind) => {
        const rows = lists.filter((l) => l.kind === kind);
        return (
          <section className="my-group" key={kind} aria-label={KINDS[kind].label}>
            <h2 className="my-head">{KINDS[kind].label}</h2>
            {rows.length ? null : <p className="set-card my-glass my-empty">{KINDS[kind].empty}</p>}
            {rows.map((l) => (
              <button type="button" className="set-card my-glass my-open" key={l.id} onClick={() => { setError(''); setEditing(false); openLevel(l.id); }}>
                <b><bdi>{l.name}</bdi></b>
                <span><Count n={l.items.length} forms={DUA} /></span>
              </button>
            ))}
            {adding === kind ? (
              <ListForm
                kind={kind}
                start={null}
                onCancel={() => setAdding(null)}
                onSave={(name, note) => { if (change((all) => [...all, { id: newId(), kind, name, note, items: [] }]).ok) setAdding(null); }}
              />
            ) : (
              <button type="button" className="rd-btn my-add" disabled={!duas} onClick={() => setAdding(kind)}>{KINDS[kind].add}</button>
            )}
          </section>
        );
      })}
      <BackupPanel />
    </>
  );

  return (
    <MyScreen
      title={open ? open.name : 'أدعيتي'}
      sub={open ? (open.kind === 'person' ? 'أدعيتك ليه · على جهازك' : 'قسم من أقسامك · على جهازك') : 'أقسامك وأحبابك · على جهازك'}
      up={open ? { label: 'أدعيتي', onUp: closeLevel } : null}
    >
      {open ? detail : index}
    </MyScreen>
  );
}
