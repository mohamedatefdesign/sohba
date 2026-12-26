type P = { className?: string };
const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const IconHome = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M4 10.6 12 4l8 6.6V19a1.4 1.4 0 0 1-1.4 1.4h-3.3v-5.6H8.7v5.6H5.4A1.4 1.4 0 0 1 4 19z" /></svg>
);
export const IconQuran = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M12 6.5C10.2 5.2 7.6 4.6 4 4.8v13c3.6-.2 6.2.4 8 1.7 1.8-1.3 4.4-1.9 8-1.7v-13c-3.6-.2-6.2.4-8 1.7z" /><path d="M12 6.5v13" /></svg>
);
export const IconWird = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><circle cx="12" cy="12" r="8.4" strokeOpacity="0.32" /><path d="M12 3.6a8.4 8.4 0 0 1 7.6 12.7" /><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" /></svg>
);
export const IconWirdTab = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><circle cx="12" cy="12" r="8" strokeOpacity="0.4" /><path d="M12 4a8 8 0 0 1 8 8" /></svg>
);
export const IconAdhkar = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}>
    <circle cx="12" cy="4.6" r="1.5" /><circle cx="17.2" cy="6.8" r="1.5" /><circle cx="19.4" cy="12" r="1.5" />
    <circle cx="17.2" cy="17.2" r="1.5" /><circle cx="12" cy="19.4" r="1.5" /><circle cx="6.8" cy="17.2" r="1.5" />
    <circle cx="4.6" cy="12" r="1.5" /><circle cx="6.8" cy="6.8" r="1.5" /><circle cx="12" cy="12" r="1.6" />
  </svg>
);
export const IconClock = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><circle cx="12" cy="12" r="8.4" /><path d="M12 7.6V12l3 1.8" /></svg>
);
export const IconRadio = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><circle cx="12" cy="12" r="2" /><path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 15.8a5.4 5.4 0 0 0 0-7.6" /><path d="M5.4 5.4a9.4 9.4 0 0 0 0 13.2M18.6 18.6a9.4 9.4 0 0 0 0-13.2" /></svg>
);
export const IconSettings = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="3.2" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
);
export const IconMore = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}><circle cx="6" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="18" cy="12" r="1.6" /></svg>
);
// two sliders: the mushaf's tools
export const IconTune = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} aria-hidden="true" {...p}><path d="M4 8h8M17 8h3M4 16h3M12 16h8" /><circle cx="14.5" cy="8" r="2.5" /><circle cx="9.5" cy="16" r="2.5" /></svg>
);
export const IconCheck = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M5.5 12.6 9.8 17 18.5 7.6" /></svg>
);
export const IconChevron = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} strokeWidth={1.8} {...p}><path d="M14 6.5 8.5 12 14 17.5" /></svg>
);
export const IconExpand = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} strokeWidth={1.8} {...p}><path d="M14.5 4.5h5v5M19.5 4.5 14 10M9.5 19.5h-5v-5M4.5 19.5 10 14" /></svg>
);
export const IconShrink = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} strokeWidth={1.8} {...p}><path d="M19 10h-5V5M14 10l5.5-5.5M5 14h5v5M10 14l-5.5 5.5" /></svg>
);
export const IconVoice = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} strokeWidth={1.8} {...p}><path d="M5 14v-2a7 7 0 0 1 14 0v2" /><rect x="4" y="13.5" width="4" height="6" rx="1.6" /><rect x="16" y="13.5" width="4" height="6" rx="1.6" /></svg>
);
export const IconPlay = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M8 5.2v13.6L19 12z" /></svg>
);
export const IconPause = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}><rect x="7" y="5.4" width="3.6" height="13.2" rx="1.4" /><rect x="13.4" y="5.4" width="3.6" height="13.2" rx="1.4" /></svg>
);
export const IconMoon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z" /></svg>
);
export const IconSparkle = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...p}><path d="M12 3.4l1.8 5.4 5.4 1.8-5.4 1.8L12 17.8l-1.8-5.4L4.8 10.6l5.4-1.8z" /></svg>
);
export const IconFriday = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M4 20h16M6 20v-6.4a6 6 0 0 1 12 0V20" /><path d="M12 4v3.2M10.6 5.6h2.8" /></svg>
);
export const IconSabha = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><circle cx="12" cy="9.5" r="6" strokeDasharray="0.1 3.6" strokeWidth={2.8} /><path d="M12 15.5v3M10.4 20.5 12 18.5l1.6 2" /></svg>
);
export const IconHadith = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v12.5H7.5A2.5 2.5 0 0 1 5 17z" /><path d="M9 9h6M9 12.5h4" /></svg>
);
export const IconRamadan = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><path d="M15.6 4.6a7.6 7.6 0 1 0 4.2 12.9 8.4 8.4 0 0 1-4.2-12.9z" /><path d="M18.6 5.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="currentColor" stroke="none" /></svg>
);
// three spines on a shelf: sources you go back to, not a book you read here
export const IconSources = (p: P) => (
  <svg viewBox="0 0 24 24" {...s} {...p}><rect x="4" y="6" width="4.2" height="13" rx="1" /><rect x="9.9" y="4" width="4.2" height="15" rx="1" /><path d="M16.6 7.2l3.6 1-2.6 10.4-3.6-1z" /></svg>
);
