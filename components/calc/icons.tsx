type P = { className?: string };
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const IconQibla = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><circle cx="12" cy="12" r="8.4" /><path d="M15.6 8.4 13.4 13.4 8.4 15.6 10.6 10.6z" /></svg>
);
export const IconNight = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M19 14.5A7.6 7.6 0 0 1 9.5 5a7.6 7.6 0 1 0 9.5 9.5z" /><path d="M15 5.5h3.5M16.75 3.75v3.5" /></svg>
);
export const IconFasting = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M3.5 17.5h17M6 20.5h12" /><path d="M7 17.5a5 5 0 0 1 10 0" /><path d="M12 6v3M5.5 10l1.8 1.8M18.5 10l-1.8 1.8" /></svg>
);
export const IconDates = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><rect x="4" y="5.5" width="16" height="14.5" rx="2.4" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></svg>
);
