'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import channelData from '@/data/channels.json';
import { IconPause, IconPlay } from './icons';
import { voiceById } from '@/lib/adhan';

export type Channel = { id: string; name: string; sub: string; kind: string; tile: string; stream: string; hls: boolean };
export type RadioStation = { id: number | string; name: string; category: string; stream: string; hls?: boolean };
// mode 'surah' = the whole surah in one file (or one ayah file at a time when the
// reciter has no full-surah source); mode 'ayah' = that single ayah, then silence
export type Recitation = { surah: number; surahName: string; ayah: number; total: number; mode?: 'surah' | 'ayah' };
// the reciters everyayah.com serves in the same NNNYYY.mp3 layout
export const RECITERS = [
  { id: 'Alafasy_128kbps', name: 'مشاري العفاسي' },
  { id: 'Abdul_Basit_Murattal_192kbps', name: 'عبد الباسط عبد الصمد' },
  { id: 'Abdul_Basit_Mujawwad_128kbps', name: 'عبد الباسط عبد الصمد (مجود)' },
  { id: 'Minshawy_Murattal_128kbps', name: 'محمد صديق المنشاوي' },
  { id: 'Minshawy_Mujawwad_192kbps', name: 'محمد صديق المنشاوي (مجود)' },
  { id: 'Husary_128kbps', name: 'محمود خليل الحصري' },
  { id: 'mahmoud_ali_al_banna_32kbps', name: 'محمود علي البنا' },
  { id: 'Mohammad_al_Tablaway_128kbps', name: 'محمد محمود الطبلاوي' },
  { id: 'ahmed_ibn_ali_al_ajamy_128kbps', name: 'أحمد بن علي العجمي' },
  { id: 'Abdurrahmaan_As-Sudais_192kbps', name: 'عبد الرحمن السديس' },
  { id: 'MaherAlMuaiqly128kbps', name: 'ماهر المعيقلي' },
  { id: 'Saood_ash-Shuraym_128kbps', name: 'سعود الشريم' },
  { id: 'Hudhaify_128kbps', name: 'علي الحذيفي' },
];
const RECITER_KEY = 'sohba.quran.reciter';
const pad3 = (n: number) => String(n).padStart(3, '0');
const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const ayahUrl = (surah: number, ayah: number, reciter: string) =>
  `https://everyayah.com/data/${reciter}/${pad3(surah)}${pad3(ayah)}.mp3`;
// mp3quran.net serves each surah as one file, so a surah plays with no join at
// all. every reciter in the list has one; the ayah queue stays as the fallback
// for anyone added later without a full-surah source
const FULL_SURAH: Record<string, string> = {
  'Alafasy_128kbps': 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
  'Abdul_Basit_Murattal_192kbps': 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/',
  'Abdul_Basit_Mujawwad_128kbps': 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/',
  'Minshawy_Murattal_128kbps': 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/',
  'Minshawy_Mujawwad_192kbps': 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r2/',
  'Husary_128kbps': 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/',
  'mahmoud_ali_al_banna_32kbps': 'https://cdn.mp3quran.net/audio/mahmoud-banna/r1/',
  'Mohammad_al_Tablaway_128kbps': 'https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/',
  'ahmed_ibn_ali_al_ajamy_128kbps': 'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/',
  'Abdurrahmaan_As-Sudais_192kbps': 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/',
  'MaherAlMuaiqly128kbps': 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',
  'Saood_ash-Shuraym_128kbps': 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/',
  'Hudhaify_128kbps': 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/',
};
const surahUrl = (surah: number, reciter: string) => {
  const base = FULL_SURAH[reciter];
  return base ? `${base}${pad3(surah)}.mp3` : null;
};
import { Gapless } from './gapless';

const reciterName = (id: string) => RECITERS.find((r) => r.id === id)?.name ?? RECITERS[0].name;
export const CHANNELS = channelData.channels as Channel[];

type Status = 'idle' | 'loading' | 'playing' | 'error';
type LiveApi = {
  channels: Channel[];
  now: Channel | null;
  channel: Channel;
  channelId: string;
  playing: boolean;
  status: Status;
  collapsed: boolean;
  recit: Recitation | null;
  reciter: string;
  setReciter: (id: string) => void;
  rate: number;
  rateUp: () => void;
  rateDown: () => void;
  playAyah: (r: Recitation) => void;
  playPage: (p: { surah: number; surahName: string; from: number; to: number; total: number }) => void;
  setEndGate: (fn: ((r: Recitation) => boolean) | null) => void;
  pageStop: Recitation | null;
  clearPageStop: () => void;
  playSurah: (s: { surah: number; surahName: string; total: number }) => void;
  play: (id?: string) => void;
  playRadio: (r: RadioStation) => void;
  toggle: (id?: string) => void;
  togglePlay: () => void;
  pause: () => void;
  collapse: () => void;
  expand: () => void;
  stop: () => void;
  /** a whole surah that reached its end, waiting for the countdown on the dashboard */
  surahEnd: Recitation | null;
  clearSurahEnd: () => void;
  /** the home dashboard shows the player inside its own card, so no floating one */
  inlinePlayer: boolean;
  setInlinePlayer: (v: boolean) => void;
  adhanOn: boolean;
  adhanName: string;
  adhanLoading: boolean;
  playAdhan: (voiceId: string) => void;
  stopAdhan: () => void;
  unlockAdhan: () => void;
};

const Ctx = createContext<LiveApi | null>(null);

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const adhanRef = useRef<HTMLAudioElement | null>(null);
  // the next ayah of a fallback queue is fetched while the current one sounds
  const nextRef = useRef<HTMLAudioElement | null>(null);
  const [adhanOn, setAdhanOn] = useState(false);
  const [adhanName, setAdhanName] = useState('');
  const [adhanLoading, setAdhanLoading] = useState(false);
  const hlsRef = useRef<{ destroy: () => void } | null>(null);
  const hlsLib = useRef<unknown>(null);
  const wantPlay = useRef(false);
  const tries = useRef(0);
  const nowRef = useRef<Channel | null>(null);
  const [channelId, setChannelId] = useState(CHANNELS[0].id);
  // what is actually playing: a channel, or a station from the radios list.
  // it lives up here in the shell so a page change never stops the sound
  const [now, setNow] = useState<Channel | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [collapsed, setCollapsed] = useState(false);
  const [inlinePlayer, setInlinePlayer] = useState(false);
  const [surahEnd, setSurahEnd] = useState<Recitation | null>(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1025px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // a surah read aloud is a queue of ayah files: the label follows the ayah
  // that is sounding, and the speed stays where he set it
  const [recit, setRecit] = useState<Recitation | null>(null);
  const [rate, setRate] = useState(1);
  const [reciter, setReciterState] = useState(RECITERS[0].id);
  const reciterRef = useRef(RECITERS[0].id);
  const recitRef = useRef<Recitation | null>(null);
  recitRef.current = recit;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECITER_KEY);
      if (saved && RECITERS.some((r) => r.id === saved)) {
        setReciterState(saved);
        reciterRef.current = saved;
      }
    } catch {
      /* storage can be off */
    }
  }, []);

  // a change takes effect on the next ayah, never by cutting the one sounding now
  const setReciter = useCallback((id: string) => {
    reciterRef.current = id;
    setReciterState(id);
    try {
      localStorage.setItem(RECITER_KEY, id);
    } catch {
      /* storage can be off */
    }
  }, []);

  const channel = CHANNELS.find((c) => c.id === channelId) ?? CHANNELS[0];
  const playing = status === 'playing';
  nowRef.current = now;

  const elFor = (item: Channel | null): HTMLMediaElement | null =>
    !item ? null : item.hls ? videoRef.current : audioRef.current;

  // put the stream on the right element: the picture player for hls, the audio
  // element for mp3 radios. only one of them is ever loaded
  const attach = useCallback(async (item: Channel) => {
    hlsRef.current?.destroy();
    hlsRef.current = null;
    const v = videoRef.current;
    const a = audioRef.current;
    if (!v || !a) return;
    if (item.hls) {
      if (!a.paused) a.pause();
      a.removeAttribute('src');
      a.load();
      const nativeHls = v.canPlayType('application/vnd.apple.mpegurl') !== '';
      if (!nativeHls) {
        if (!hlsLib.current) hlsLib.current = (await import('hls.js')).default;
        const Hls = hlsLib.current as {
          isSupported: () => boolean;
          new (cfg?: object): { loadSource: (u: string) => void; attachMedia: (m: HTMLMediaElement) => void; destroy: () => void };
        };
        if (Hls?.isSupported?.()) {
          const hls = new Hls({ enableWorker: true, backBufferLength: 30 });
          hls.loadSource(item.stream);
          hls.attachMedia(v);
          hlsRef.current = hls;
          return;
        }
      }
      v.src = item.stream;
    } else {
      if (!v.paused) v.pause();
      v.removeAttribute('src');
      v.load();
      a.src = item.stream;
      a.load();
    }
  }, []);

  const start = useCallback(async () => {
    const el = elFor(nowRef.current);
    if (!el) return;
    setStatus('loading');
    try {
      await el.play();
      setStatus('playing');
    } catch {
      setStatus('error');
    }
  }, []);

  const pause = useCallback(() => {
    wantPlay.current = false;
    elFor(nowRef.current)?.pause();
    void gaplessRef.current?.pause();
    setStatus('idle');
  }, []);

  const stop = useCallback(() => {
    wantPlay.current = false;
    gaplessRef.current?.stop();
    gaplessRef.current = null;
    videoRef.current?.pause();
    audioRef.current?.pause();
    setStatus('idle');
    setNow(null);
    // a stopped recitation is over: its ayah control goes with it
    setRecit(null);
    setCollapsed(false);
  }, []);

  const stopAdhan = useCallback(() => {
    const a = adhanRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    setAdhanOn(false);
    setAdhanLoading(false);
  }, []);

  // the adhan takes over from anything else that is sounding
  const playAdhan = useCallback((voiceId: string) => {
    const v = voiceById(voiceId);
    const a = adhanRef.current;
    if (!a) return;
    stop();
    setAdhanName(v.name);
    a.pause();
    a.src = v.url;
    setAdhanOn(true);
    setAdhanLoading(true);
    const p = a.play();
    if (p) void p.catch(() => { setAdhanOn(false); setAdhanLoading(false); });
  }, [stop]);

  // the browser only lets sound start after a tap: this marks the element as
  // allowed, silently, so a prayer time can sound later without a gesture
  const unlockAdhan = useCallback(() => {
    const a = adhanRef.current;
    if (!a) return;
    const was = a.src;
    a.src = voiceById('afasy').url;
    a.volume = 0;
    const done = () => {
      a.pause();
      a.currentTime = 0;
      a.volume = 1;
      if (was) a.src = was;
      setAdhanLoading(false);
    };
    void a.play().then(() => setTimeout(done, 250)).catch(done);
  }, []);

  const play = useCallback((id?: string) => {
    const target = CHANNELS.find((c) => c.id === (id ?? channelId)) ?? CHANNELS[0];
    stopAdhan();
    wantPlay.current = true;
    tries.current = 0;
    setCollapsed(false);
    setStatus('loading');
    setRecit(null);
    setChannelId(target.id);
    setNow(target);
  }, [channelId, stopAdhan]);

  // a channel that leaves the list must not leave a dead window behind:
  // if what is playing is a TV channel no longer in the list, it stops and closes
  useEffect(() => {
    if (!now || now.kind !== 'قناة') return;
    if (!CHANNELS.some((c) => c.id === now.id)) stop();
  }, [now, stop]);

  const playRadio = useCallback((r: RadioStation) => {
    stopAdhan();
    const item: Channel = {
      id: String(r.id),
      name: r.name,
      sub: `إذاعة · ${r.category}`,
      kind: 'إذاعة',
      tile: r.category,
      stream: r.stream,
      hls: Boolean(r.hls),
    };
    wantPlay.current = true;
    tries.current = 0;
    setCollapsed(false);
    setStatus('loading');
    setRecit(null);
    setNow(item);
  }, [stopAdhan]);

  const gateRef = useRef<((r: Recitation) => boolean) | null>(null);
  const gaplessRef = useRef<Gapless | null>(null);
  const rateRef = useRef(1);
  const [pageStop, setPageStop] = useState<Recitation | null>(null);
  const setEndGate = useCallback((fn: ((r: Recitation) => boolean) | null) => { gateRef.current = fn; }, []);
  const clearPageStop = useCallback(() => setPageStop(null), []);

  // a whole page read aloud: the ayahs are scheduled back to back on the Web
  // Audio clock, so there is no gap between them at all
  const playPage = useCallback((p: { surah: number; surahName: string; from: number; to: number; total: number }) => {
    stopAdhan();
    setPageStop(null);
    wantPlay.current = false;
    audioRef.current?.pause();
    videoRef.current?.pause();
    gaplessRef.current?.stop();
    setCollapsed(false);
    setStatus('playing');
    setRecit({ surah: p.surah, surahName: p.surahName, ayah: p.from, total: p.total, mode: 'surah' });
    setNow({
      id: `recite-${p.surah}`,
      name: `سورة ${p.surahName}`,
      sub: `تلاوة الصفحة · ${reciterName(reciterRef.current)}`,
      kind: 'تلاوة',
      tile: 'تلاوة',
      stream: '',
      hls: false,
    });
    const g = new Gapless(
      { surah: p.surah, from: p.from, to: p.to, rate: rateRef.current, urlOf: (a) => ayahUrl(p.surah, a, reciterRef.current) },
      {
        onAyah: (a) => setRecit((r) => (r ? { ...r, ayah: a } : r)),
        onEnd: (last) => {
          setStatus('idle');
          setPageStop({ surah: p.surah, surahName: p.surahName, ayah: last, total: p.total, mode: 'surah' });
        },
      }
    );
    gaplessRef.current = g;
    void g.start();
  }, [stopAdhan]);

  const playAyah = useCallback((r: Recitation) => {
    stopAdhan();
    setPageStop(null);
    setRecit({ ...r, mode: r.mode ?? 'ayah' });
    wantPlay.current = true;
    tries.current = 0;
    setCollapsed(false);
    setStatus('loading');
    setNow({
      id: `recite-${r.surah}`,
      name: `سورة ${r.surahName}`,
      sub: `آية ${arabicDigits(r.ayah)} · ${reciterName(reciterRef.current)}`,
      kind: 'تلاوة',
      tile: 'تلاوة',
      stream: ayahUrl(r.surah, r.ayah, reciterRef.current),
      hls: false,
    });
  }, [stopAdhan]);

  // the play button beside the surah name: the whole surah as one file, so the
  // sound runs from first ayah to last with no cut between them
  const playSurah = useCallback((s: { surah: number; surahName: string; total: number }) => {
    stopAdhan();
    setPageStop(null);
    const rec = reciterRef.current;
    const full = surahUrl(s.surah, rec);
    wantPlay.current = true;
    tries.current = 0;
    setCollapsed(false);
    setStatus('loading');
    if (full) {
      setRecit({ surah: s.surah, surahName: s.surahName, ayah: 0, total: s.total, mode: 'surah' });
      setNow({
        id: `recite-${s.surah}`,
        name: `سورة ${s.surahName}`,
        sub: `تلاوة كاملة · ${reciterName(rec)}`,
        kind: 'تلاوة',
        tile: 'تلاوة',
        stream: full,
        hls: false,
      });
      return;
    }
    // no full-surah file for this reciter: ayah by ayah, next one preloaded
    setRecit({ surah: s.surah, surahName: s.surahName, ayah: 1, total: s.total, mode: 'surah' });
    setNow({
      id: `recite-${s.surah}`,
      name: `سورة ${s.surahName}`,
      sub: `آية ${arabicDigits(1)} · ${reciterName(rec)}`,
      kind: 'تلاوة',
      tile: 'تلاوة',
      stream: ayahUrl(s.surah, 1, rec),
      hls: false,
    });
  }, [stopAdhan]);

  const stepRate = useCallback((dir: number) => {
    const steps = [0.75, 1, 1.25, 1.5, 2];
    setRate((cur) => {
      const i = Math.max(0, steps.indexOf(cur));
      const next = steps[Math.min(steps.length - 1, Math.max(0, i + dir))];
      const el = audioRef.current;
      if (el) el.playbackRate = next;
      rateRef.current = next;
      gaplessRef.current?.setRate(next);
      return next;
    });
  }, []);

  const togglePlay = useCallback(() => {
    const g = gaplessRef.current;
    if (g && g.active()) {
      if (playing) {
        void g.pause();
        setStatus('idle');
      } else {
        void g.resume();
        setStatus('playing');
      }
      return;
    }
    if (playing) {
      pause();
      return;
    }
    wantPlay.current = true;
    void start();
  }, [pause, playing, start]);

  const toggle = useCallback(
    (id?: string) => {
      const target = id ?? channelId;
      if (now && playing && now.id === target) pause();
      else play(target);
    },
    [channelId, now, pause, play, playing]
  );

  // in the ayah-by-ayah fallback the following ayah is fetched while this one
  // sounds, so the gap between them is as short as the network allows
  useEffect(() => {
    const el = nextRef.current;
    if (!el) return;
    const r = recit;
    if (!r || r.mode !== 'surah' || r.ayah <= 0 || r.ayah >= r.total) {
      el.removeAttribute('src');
      return;
    }
    el.src = ayahUrl(r.surah, r.ayah + 1, reciterRef.current);
  }, [recit]);

  // keep the speed applied when a new ayah file is loaded
  useEffect(() => {
    const el = audioRef.current;
    if (el) el.playbackRate = rate;
  }, [rate, now]);

  // the end of an ayah in a read-aloud surah moves to the one after it
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onEnded = () => {
      const r = recitRef.current;
      if (!r || !wantPlay.current) return;
      // the last ayah of the open page: stop and let the reader offer the next page
      const gate = gateRef.current;
      if (r.mode === 'surah' && gate && gate(r)) {
        wantPlay.current = false;
        setStatus('idle');
        setPageStop(r);
        return;
      }
      // a whole surah played as one file: it ends there, and the dashboard
      // offers the next surah on a countdown instead of starting it unasked
      if (r.mode === 'surah' && r.ayah === 0) {
        wantPlay.current = false;
        setStatus('idle');
        setNow(null);
        setRecit(null);
        setSurahEnd(r);
        return;
      }
      // a single tapped ayah ends there: it does not walk on by itself
      if (r.mode !== 'surah' || r.ayah >= r.total) {
        wantPlay.current = false;
        setStatus('idle');
        return;
      }
      playAyah({ ...r, ayah: r.ayah + 1, mode: 'surah' });
    };
    el.addEventListener('ended', onEnded);
    return () => el.removeEventListener('ended', onEnded);
  }, [playAyah]);

  const collapse = useCallback(() => setCollapsed(true), []);
  const expand = useCallback(() => setCollapsed(false), []);

  // a new item: attach its stream, then play as soon as the element is ready
  useEffect(() => {
    if (!now) return;
    void attach(now);
    if (!wantPlay.current) return;
    const t = window.setTimeout(() => void start(), 80);
    return () => window.clearTimeout(t);
  }, [now, attach, start]);

  useEffect(() => {
    const els = [videoRef.current, audioRef.current].filter(Boolean) as HTMLMediaElement[];
    const onPlaying = () => setStatus('playing');
    const onWaiting = () => setStatus((s) => (s === 'playing' ? 'loading' : s));
    // a live stream can drop for a moment: rebuild it once before saying it failed
    const onError = () => {
      if (wantPlay.current && tries.current < 1) {
        tries.current += 1;
        setStatus('loading');
        window.setTimeout(() => {
          const item = nowRef.current;
          if (!item) return;
          void attach(item).then(() => start());
        }, 1200);
        return;
      }
      setStatus('error');
    };
    els.forEach((el) => {
      el.addEventListener('playing', onPlaying);
      el.addEventListener('waiting', onWaiting);
      el.addEventListener('error', onError);
    });
    return () =>
      els.forEach((el) => {
        el.removeEventListener('playing', onPlaying);
        el.removeEventListener('waiting', onWaiting);
        el.removeEventListener('error', onError);
      });
  }, [attach, start]);

  // a phone can pause the stream when the tab goes to the background. when he
  // comes back it resumes the same station instead of sitting there silent
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !wantPlay.current) return;
      const item = nowRef.current;
      const el = elFor(item);
      if (!item || !el || !el.paused) return;
      void el.play().catch(() => {
        void attach(item).then(() => el.play().catch(() => setStatus('error')));
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [attach]);

  useEffect(() => {
    const a = adhanRef.current;
    if (!a) return;
    const playing = () => setAdhanLoading(false);
    const waiting = () => setAdhanLoading(true);
    const failed = () => { setAdhanLoading(false); setAdhanOn(false); };
    a.addEventListener('playing', playing);
    a.addEventListener('canplay', playing);
    a.addEventListener('waiting', waiting);
    a.addEventListener('error', failed);
    a.addEventListener('ended', failed);
    return () => {
      a.removeEventListener('playing', playing);
      a.removeEventListener('canplay', playing);
      a.removeEventListener('waiting', waiting);
      a.removeEventListener('error', failed);
      a.removeEventListener('ended', failed);
    };
  }, []);

  useEffect(() => () => hlsRef.current?.destroy(), []);

  const inline = inlinePlayer && wide;
  const expanded = Boolean(now) && !collapsed && !inline;
  // a TV channel floats over the page instead of taking a block at the top:
  // he asked for the video to sit as an overlay, not push the site down
  const isVideo = Boolean(now?.hls);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  // the floating window can be dragged by its top bar, and never leaves the screen
  const dragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    dragRef.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const dragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const r = boxRef.current?.getBoundingClientRect();
    if (!d || !r) return;
    const x = Math.min(Math.max(8, e.clientX - d.dx), Math.max(8, window.innerWidth - r.width - 8));
    const y = Math.min(Math.max(8, e.clientY - d.dy), Math.max(8, window.innerHeight - r.height - 8));
    setPos({ x, y });
  };
  const dragEnd = () => { dragRef.current = null; };
  useEffect(() => { if (!isVideo) setPos(null); }, [isVideo, channelId]);

  // an audio stream keeps the bar at the top of the page; a video channel floats,
  // so the page keeps its full height and stays usable underneath
  useEffect(() => {
    document.body.classList.toggle('has-player', expanded && !isVideo);
    document.body.classList.toggle('has-mini', Boolean(now && collapsed));
    return () => {
      document.body.classList.remove('has-player');
      document.body.classList.remove('has-mini');
    };
  }, [expanded, now, collapsed, isVideo]);

  return (
    <Ctx.Provider
      value={{ surahEnd, clearSurahEnd: () => setSurahEnd(null), inlinePlayer, setInlinePlayer, channels: CHANNELS, now, channel, channelId, playing, status, collapsed, recit, reciter, setReciter, rate, rateUp: () => stepRate(1), rateDown: () => stepRate(-1), playAyah, playPage, setEndGate, pageStop, clearPageStop, playSurah, play, playRadio, toggle, togglePlay, pause, collapse, expand, stop, adhanOn, adhanName, adhanLoading, playAdhan, stopAdhan, unlockAdhan }}
    >
      {inline ? null : <div
        ref={boxRef}
        className={`live-overlay${expanded ? ' is-open' : ''}${isVideo ? ' is-float' : ''}${now && !isVideo ? ' is-sound' : ''}${recit ? ' is-recit' : ''}`}
        dir="rtl"
        aria-hidden={!expanded}
        style={isVideo && pos ? { top: pos.y, left: pos.x, right: 'auto', bottom: 'auto' } : undefined}
      >
        {now && (
          <>
            {isVideo && (
              <div className="live-overlay-top" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} style={{ cursor: 'grab', touchAction: 'none' }}>
                <span className="live-badge"><i className="live-dot" aria-hidden="true" />بث مباشر</span>
                <div className="live-overlay-acts">
                  <button className="live-overlay-btn" type="button" onClick={collapse} aria-label="صغّر المشغّل">▾</button>
                  <button className="live-overlay-btn" type="button" onClick={stop} aria-label="إغلاق البث">✕</button>
                </div>
              </div>
            )}
            <div className={`live-overlay-stage${now.hls ? '' : ' is-audio'}`}>
              <video ref={videoRef} className="live-video" playsInline preload="auto" controls={false} />
              {now.hls && status === 'loading' && (
                <div className="live-overlay-wait"><span className="live-spin" aria-hidden="true" />بيبدأ البث…</div>
              )}
              {now.hls && status === 'error' && (
                <div className="live-overlay-wait">مش قادر أشغّل البث دلوقتي · جرّب تاني</div>
              )}
            </div>
            <div className="live-overlay-foot">
              <div className="live-overlay-name">
                <b>{now.name}</b>
                <span>{!now.hls && status === 'loading' ? 'بيبدأ…' : !now.hls && status === 'error' ? 'مش قادر أشغّل دلوقتي · جرّب تاني' : now.sub}</span>
              </div>
              <button
                className={`live-play live-overlay-play${playing ? ' is-playing' : ''}${status === 'loading' ? ' is-loading' : ''}`}
                type="button"
                aria-pressed={playing}
                aria-label={playing ? 'إيقاف البث' : 'تشغيل البث'}
                onClick={togglePlay}
              >
                <IconPlay className="i-play" /><IconPause className="i-pause" /><span className="live-spin live-play-spin" aria-hidden="true" />
              </button>
              {recit && (
                <div className="live-rate" role="group" aria-label="سرعة التلاوة">
                  <button type="button" onClick={() => stepRate(-1)} aria-label="أبطأ">−</button>
                  <b>{rate}×</b>
                  <button type="button" onClick={() => stepRate(1)} aria-label="أسرع">+</button>
                </div>
              )}
              <div className="live-overlay-switch">
                {CHANNELS.map((c) => (
                  <button key={c.id} className={`live-chip${now.id === c.id ? ' is-on' : ''}`} type="button" onClick={() => play(c.id)}>{c.tile}</button>
                ))}
              </div>
              {!isVideo && (
                <div className="live-overlay-acts">
                  <button className="live-overlay-btn" type="button" onClick={collapse} aria-label="صغّر المشغّل">▾</button>
                  <button className="live-overlay-btn" type="button" onClick={stop} aria-label="إغلاق البث">✕</button>
                </div>
              )}
            </div>
          </>
        )}
      </div>}

      {!inline && now && collapsed && (
        <div className={`mini-player${recit ? ' is-recit' : ''}`} dir="rtl">
          <button
            className={`mini-play${playing ? ' is-playing' : ''}${status === 'loading' ? ' is-loading' : ''}`}
            type="button"
            aria-label={playing ? 'إيقاف البث' : 'تشغيل البث'}
            onClick={togglePlay}
          >
            <IconPlay className="i-play" /><IconPause className="i-pause" /><span className="live-spin mini-spin" aria-hidden="true" />
          </button>
          <button className="mini-text" type="button" onClick={expand} aria-label="كبّر المشغّل">
            <b>{now.name}</b>
            <span>{status === 'error' ? 'تعذّر التشغيل' : now.sub}</span>
          </button>
          <button className="mini-btn" type="button" onClick={expand} aria-label="كبّر المشغّل">▴</button>
          <button className="mini-btn" type="button" onClick={stop} aria-label="إغلاق البث">✕</button>
        </div>
      )}

      <audio ref={audioRef} preload="auto" />
      <audio ref={nextRef} preload="auto" />
      <audio ref={adhanRef} preload="auto" onEnded={() => setAdhanOn(false)} onError={() => setAdhanOn(false)} />
      <div className="player-page">{children}</div>
    </Ctx.Provider>
  );
}

export function useLive() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLive outside LiveProvider');
  return v;
}
