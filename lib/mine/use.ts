'use client';
// the collections as react reads them, and the one way they are written
import { useSyncExternalStore } from 'react';
import { BACKUP } from './schemas';
import { askToPersist, read, subscribe, update, type Result, type Schema } from './store';

/** null on the server and while hydrating */
export const useCollection = <T>(schema: Schema<T>): T | null =>
  useSyncExternalStore(subscribe, () => read(schema), () => null);

export function save<T>(schema: Schema<T>, change: (data: T) => T): Result {
  const done = update(schema, change);
  if (done.ok) {
    if (read(BACKUP).since === null) update(BACKUP, (n) => ({ ...n, since: Date.now() }));
    askToPersist();
  }
  return done;
}
