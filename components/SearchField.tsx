'use client';
import { useState } from 'react';

// what was typed is kept for as long as the app is open, so coming back to a
// list finds it as it was left
const kept = new Map<string, string>();

export function useKeptQuery(key: string) {
  const [q, set] = useState(() => kept.get(key) ?? '');
  return [q, (v: string) => { kept.set(key, v); set(v); }] as const;
}

/** the field stays under the bar while the list scrolls under it */
export default function SearchField({ value, onChange, label, onEnter }: { value: string; onChange: (v: string) => void; label: string; onEnter?: () => void }) {
  return (
    <div className="find">
      <input
        type="search"
        className="set-input find-input"
        value={value}
        placeholder={label}
        aria-label={label}
        enterKeyHint="search"
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onEnter?.();
          if (e.key === 'Escape' && value) { e.preventDefault(); onChange(''); }
        }}
      />
    </div>
  );
}
