type P = { className?: string };
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const IconHeart = ({ filled, ...p }: P & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" {...s} fill={filled ? 'currentColor' : 'none'} aria-hidden="true" {...p}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.500 15.4 12 20 12 20z" /></svg>
);
export const IconMyAdhkar = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M5 19.5l1-4L15.8 5.7a2 2 0 0 1 2.8 2.8L8.8 18.3z" /><path d="M13.8 7.7l2.8 2.8M12 20h7" /></svg>
);
export const IconDua = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M11 20v-4.2L6.4 11V5.6a1.3 1.3 0 0 1 2.6 0V10l2 2.4zM13 20v-4.2L17.6 11V5.6a1.3 1.3 0 0 0-2.6 0V10l-2 2.4z" /></svg>
);
export const IconTracking = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M8 3.5v4M16 3.5v4M8.5 13.5l2.4 2.4 4.6-4.6" /></svg>
);
