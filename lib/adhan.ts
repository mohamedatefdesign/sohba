import data from '@/data/adhan.json';
import { BASE_PATH } from '@/lib/config';

export type AdhanVoice = { id: string; name: string; note: string; url: string; sec: number };
export const ADHAN_VOICES = data.voices as AdhanVoice[];

export type AdhanPrefs = {
  /** the adhan fires at prayer time */
  on: boolean;
  /** which muezzin */
  voice: string;
  /** minutes before the adhan for the reminder; 0 = no reminder */
  offset: number;
};

/** there is no push server: say so wherever the adhan is set up */
export const ADHAN_LIMIT = 'الأذان بيشتغل بس والتطبيق مفتوح — مفيش سيرفر يبعتلك تنبيه وهو مقفول.';

const KEY = 'sohba.adhan';
const FIRED = 'sohba.adhan.fired';
export const DEFAULT_PREFS: AdhanPrefs = { on: false, voice: ADHAN_VOICES[0].id, offset: 10 };

export function getAdhanPrefs(): AdhanPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    const p = JSON.parse(raw) as Partial<AdhanPrefs>;
    return {
      on: Boolean(p.on),
      voice: ADHAN_VOICES.some((v) => v.id === p.voice) ? String(p.voice) : DEFAULT_PREFS.voice,
      offset: [0, 5, 10, 15].includes(Number(p.offset)) ? Number(p.offset) : DEFAULT_PREFS.offset,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function setAdhanPrefs(patch: Partial<AdhanPrefs>) {
  const next = { ...getAdhanPrefs(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* the setting still holds for this visit */
  }
  window.dispatchEvent(new CustomEvent('sohba-adhan'));
  return next;
}

export const voiceById = (id: string) => ADHAN_VOICES.find((v) => v.id === id) ?? ADHAN_VOICES[0];

/** one fire per prayer per day, so a reload does not sound the adhan again */
export function alreadyFired(dayKey: string, what: string) {
  try {
    const raw = window.localStorage.getItem(FIRED);
    const all = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    return (all[dayKey] ?? []).includes(what);
  } catch {
    return false;
  }
}

export function markFired(dayKey: string, what: string) {
  try {
    const raw = window.localStorage.getItem(FIRED);
    const all = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    const list = new Set(all[dayKey] ?? []);
    list.add(what);
    all[dayKey] = [...list];
    window.localStorage.setItem(FIRED, JSON.stringify(all));
  } catch {
    /* nothing to do */
  }
}

/* ---- a short chime for the pre-adhan reminder ---------------------------- */
let chimeCtx: AudioContext | null = null;

/** called from the enable tap, so the browser lets a chime sound later */
export function primeChime() {
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    chimeCtx = chimeCtx ?? new C();
    void chimeCtx.resume();
  } catch {
    /* no chime, the banner still shows */
  }
}

export function chime() {
  const ctx = chimeCtx;
  if (!ctx) return;
  const t = ctx.currentTime;
  [0, 0.45].forEach((d, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = i ? 880 : 660;
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.22, t + d + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.35);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t + d);
    o.stop(t + d + 0.4);
  });
}

export async function notify(title: string, body: string): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  const options = { body, icon: `${BASE_PATH}/icons/icon-192.png`, tag: 'sohba-adhan', lang: 'ar', dir: 'rtl' as const };
  // Android Chrome throws on `new Notification`: only the worker may show one.
  // getRegistration, not `ready`: `ready` never settles when there is no worker
  try {
    const reg = await navigator.serviceWorker?.getRegistration(`${BASE_PATH}/`);
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
  } catch {
    /* fall through to the constructor */
  }
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
