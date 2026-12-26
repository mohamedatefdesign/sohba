'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import channelData from '@/data/channels.json';
import { IconPause, IconPlay } from './icons';
import { voiceById } from '@/lib/adhan';

// `fallback` is a second address for the same station; `relay` marks an item playing it
export type Channel = { id: string; name: string; sub: string; kind: string; tile: string; stream: string; hls: boolean; fallback?: string; relay?: boolean };
export type RadioStation = { id: number | string; name: string; category: string; stream: string; hls?: boolean; fallback?: string };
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
  // mp3quran serves him as whole surahs only (31 of them, murattal). no ayah
  // files exist for him anywhere, so an ayah tap plays the surah file instead
  { id: 'Mohamed_Refat', name: 'محمد رفعت (مرتل)', ayah: false, surahs: [1, 10, 11, 12, 17, 18, 19, 20, 48, 54, 55, 56, 69, 72, 73, 75, 76, 77, 78, 79, 81, 82, 83, 85, 86, 87, 88, 89, 96, 98, 100] },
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
  'Mohamed_Refat': 'https://cdn.mp3quran.net/audio/muhammad-refaat/r1/',
};
const surahUrl = (surah: number, reciter: string) => {
  const base = FULL_SURAH[reciter];
  return base ? `${base}${pad3(surah)}.mp3` : null;
};
// some reciters exist only as whole-surah files, so anything that would ask for
// a single ayah has to hand over to the surah instead of fetching a 404
const hasAyahFiles = (reciter: string) => RECITERS.find((r) => r.id === reciter)?.ayah !== false;
// some reciters were only ever recorded on a handful of surahs. asking for one
// they never recorded is not a network failure, so it says so instead
const surahRecorded = (reciter: string, surah: number) => {
  const list = RECITERS.find((r) => r.id === reciter)?.surahs;
  return !list || list.includes(surah);
};
// the surah after this one that the chosen reciter actually recorded. the queue
// walks past the ones he never made and stops at the end of the mus'haf
const nextRecorded = (reciter: string, surah: number) => {
  for (let n = surah + 1; n <= 114; n += 1) {
    if (surahRecorded(reciter, n)) return SURAHS.find((s) => s.n === n) ?? null;
  }
  return null;
};
import { Gapless } from './gapless';
import { armFallbackTimeout, armLoadingTimeout, endedAction, failAction, refusedStatus, tapAction, toFallback, type Ayah, type Status } from '@/lib/playerState';
import { SURAHS } from '@/lib/surahs';

const reciterName = (id: string) => RECITERS.find((r) => r.id === id)?.name ?? RECITERS[0].name;
export const CHANNELS = channelData.channels as Channel[];

type LiveApi = {
  channels: Channel[];
  now: Channel | null;
  channel: Channel;
  channelId: string;
  playing: boolean;
  status: Status;
  recit: Recitation | null;
  reciter: string;
  setReciter: (id: string) => void;
  /** how far the current recitation has got, and how long it is */
  elapsed: number;
  total: number;
  rate: number;
  rateUp: () => void;
  rateDown: () => void;
  playAyah: (r: Recitation) => void;
  playPage: (ayahs: Ayah[]) => void;
  setEndGate: (fn: ((r: Recitation) => boolean) | null) => void;
  pageStop: Recitation | null;
  clearPageStop: () => void;
  playSurah: (s: { surah: number; surahName: string; total: number }) => void;
  play: (id?: string) => void;
  playRadio: (r: RadioStation) => void;
  toggle: (id?: string) => void;
  togglePlay: () => void;
  pause: () => void;
  stop: () => void;
  /** a whole surah that reached its end, waiting for the countdown on the dashboard */
  surahEnd: Recitation | null;
  clearSurahEnd: () => void;
  /** while this is on, a surah that ends hands over to the next one by itself */
  setAutoNext: (v: boolean) => void;
  /** a dhikr's own sound: it reports into the same bar as everything else */
  playDhikr: (d: { key: string; label: string; sub: string; src: string }) => void;
  /** the picture window for a live channel, opened from the bar */
  videoWin: boolean;
  setVideoWin: (v: boolean) => void;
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
  // the listen screen asks the queue to walk on by itself; a screen that does
  // not ask (the reader, one tapped ayah) keeps stopping where it stops
  const autoNext = useRef(false);
  const setAutoNext = useCallback((v: boolean) => { autoNext.current = v; }, []);
  const tries = useRef(0);
  const nowRef = useRef<Channel | null>(null);
  const [channelId, setChannelId] = useState(CHANNELS[0].id);
  // what is actually playing: a channel, or a station from the radios list.
  // it lives up here in the shell so a page change never stops the sound
  const [now, setNow] = useState<Channel | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [surahEnd, setSurahEnd] = useState<Recitation | null>(null);
  const [videoWin, setVideoWin] = useState(false);
  // a surah read aloud is a queue of ayah files: the label follows the ayah
  // that is sounding, and the speed stays where he set it
  const [recit, setRecit] = useState<Recitation | null>(null);
  const [rate, setRate] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [total, setTotal] = useState(0);
  // the listen screen shows how far the recitation has got
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setElapsed(a.currentTime);
    const onLen = () => setTotal(Number.isFinite(a.duration) ? a.duration : 0);
    const onEnd = () => { setElapsed(0); setTotal(0); };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onLen);
    a.addEventListener('durationchange', onLen);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onLen);
      a.removeEventListener('durationchange', onLen);
      a.removeEventListener('ended', onEnd);
    };
  }, []);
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

  // the stream that has actually sounded, and the item already given up on
  const heard = useRef<string | null>(null);
  const given = useRef<Channel | null>(null);
  // hls.js reports on its own channel: the listener is made before the handler
  const failRef = useRef<() => void>(() => {});

  const switchOver = useCallback((item: Channel) => {
    const next = toFallback(item);
    if (!next || given.current === item || nowRef.current !== item) return;
    given.current = item;
    tries.current = 0;
    setStatus('loading');
    // the second address is sound only: the picture window goes with the first
    setVideoWin(false);
    setNow(next);
  }, []);

  // put the stream on the right element: the picture player for hls, the audio
  // element for mp3 radios. only one of them is ever loaded
  const attach = useCallback(async (item: Channel) => {
    hlsRef.current?.destroy();
    hlsRef.current = null;
    const v = videoRef.current;
    const a = audioRef.current;
    if (!v || !a) return;
    // a page read aloud has no single file: its ayahs are scheduled on the Web
    // Audio clock, so there is nothing to attach here
    if (!item.stream) return;
    if (item.hls) {
      if (!a.paused) a.pause();
      a.removeAttribute('src');
      a.load();
      const nativeHls = v.canPlayType('application/vnd.apple.mpegurl') !== '';
      if (!nativeHls) {
        if (!hlsLib.current) hlsLib.current = (await import('hls.js')).default;
        // something else was picked while the library was on its way
        if (nowRef.current !== item) return;
        const Hls = hlsLib.current as {
          isSupported: () => boolean;
          Events: { ERROR: string };
          new (cfg?: object): { loadSource: (u: string) => void; attachMedia: (m: HTMLMediaElement) => void; destroy: () => void; on: (e: string, fn: (e: string, d: { fatal: boolean }) => void) => void };
        };
        if (Hls?.isSupported?.()) {
          const hls = new Hls({ enableWorker: true, backBufferLength: 30 });
          // a dead source never reaches the video element: hls.js says it here
          hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal && hlsRef.current === hls) failRef.current(); });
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
    const item = nowRef.current;
    const el = elFor(item);
    if (!item || !el) return;
    setStatus('loading');
    try {
      await el.play();
      if (nowRef.current === item) setStatus('playing');
    } catch (e) {
      // the station has moved to its second address since: not this one's news
      if (nowRef.current !== item) return;
      // a pause or a new source cuts a pending play(): that is not a failure
      const name = (e as { name?: string })?.name;
      if (item.fallback && name !== 'AbortError' && name !== 'NotAllowedError') return failRef.current();
      const next = refusedStatus(name, Boolean(item.relay));
      if (next) setStatus(next);
    }
  }, []);

  const gaplessRef = useRef<Gapless | null>(null);
  // the page being read aloud: whole, or what is left from a failed ayah
  const pageRef = useRef<Ayah[] | null>(null);
  const [failedAyah, setFailedAyah] = useState<number | null>(null);
  // every other source starts here: one sound at a time, and no context left open
  const dropPage = useCallback(() => {
    gaplessRef.current?.stop();
    gaplessRef.current = null;
    pageRef.current = null;
    setFailedAyah(null);
  }, []);

  const pause = useCallback(() => {
    wantPlay.current = false;
    elFor(nowRef.current)?.pause();
    void gaplessRef.current?.pause();
    setStatus('idle');
  }, []);

  const stop = useCallback(() => {
    wantPlay.current = false;
    dropPage();
    videoRef.current?.pause();
    audioRef.current?.pause();
    setStatus('idle');
    setNow(null);
    // a stopped recitation is over: its ayah control goes with it
    setRecit(null);
  }, [dropPage]);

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
    dropPage();
    wantPlay.current = true;
    tries.current = 0;
    setStatus('loading');
    setRecit(null);
    setChannelId(target.id);
    setNow(target);
  }, [channelId, stopAdhan, dropPage]);

  // a channel that leaves the list must not leave a dead window behind:
  // if what is playing is a TV channel no longer in the list, it stops and closes
  useEffect(() => {
    if (!now || now.kind !== 'قناة') return;
    if (!CHANNELS.some((c) => c.id === now.id)) stop();
  }, [now, stop]);

  const playRadio = useCallback((r: RadioStation) => {
    stopAdhan();
    dropPage();
    const item: Channel = {
      id: String(r.id),
      name: r.name,
      sub: `إذاعة · ${r.category}`,
      kind: 'إذاعة',
      tile: r.category,
      stream: r.stream,
      hls: Boolean(r.hls),
      fallback: r.fallback,
    };
    wantPlay.current = true;
    tries.current = 0;
    setStatus('loading');
    setRecit(null);
    setNow(item);
  }, [stopAdhan, dropPage]);

  // a dhikr plays on the same element as the radios: one sound at a time,
  // one bar controlling it, whichever screen it was started from
  const playDhikr = useCallback((d: { key: string; label: string; sub: string; src: string }) => {
    stopAdhan();
    dropPage();
    setPageStop(null);
    setRecit(null);
    wantPlay.current = true;
    tries.current = 0;
    setStatus('loading');
    setNow({ id: `dhikr-${d.key}`, name: d.label, sub: d.sub, kind: 'ذكر', tile: 'ذكر', stream: d.src, hls: false });
  }, [stopAdhan, dropPage]);

  // nothing may sit on «جاري التحميل» forever: a stall becomes a failure
  useEffect(() => armLoadingTimeout(status, setStatus), [status]);
  useEffect(() => armFallbackTimeout(status, Boolean(now?.fallback), () => now && switchOver(now)), [status, now, switchOver]);

  const gateRef = useRef<((r: Recitation) => boolean) | null>(null);
  const rateRef = useRef(1);
  const [pageStop, setPageStop] = useState<Recitation | null>(null);
  const setEndGate = useCallback((fn: ((r: Recitation) => boolean) | null) => { gateRef.current = fn; }, []);
  const clearPageStop = useCallback(() => setPageStop(null), []);

  // a reciter who exists only as whole-surah files: everything that would ask
  // for one ayah hands over to the surah file instead of fetching a 404
  const startSurahFile = useCallback((surah: number, surahName: string, total: number, sub: string) => {
    dropPage();
    if (!surahRecorded(reciterRef.current, surah)) {
      wantPlay.current = false;
      setStatus('error');
      setNow({
        id: 'unavailable',
        name: `سورة ${surahName}`,
        sub: `${reciterName(reciterRef.current)} مسجّل ${arabicDigits(RECITERS.find((r) => r.id === reciterRef.current)?.surahs?.length ?? 0)} سورة، والسورة دي مش منهم`,
        kind: 'تلاوة',
        tile: 'تلاوة',
        stream: '',
        hls: false,
      });
      return true;
    }
    const full = surahUrl(surah, reciterRef.current);
    if (!full) return false;
    wantPlay.current = true;
    tries.current = 0;
    setStatus('loading');
    setRecit({ surah, surahName, ayah: 0, total, mode: 'surah' });
    setNow({
      id: `recite-${surah}`,
      name: `سورة ${surahName}`,
      sub,
      kind: 'تلاوة',
      tile: 'تلاوة',
      stream: full,
      hls: false,
    });
    return true;
  }, [dropPage]);

  // a whole page read aloud: the ayahs are scheduled back to back on the Web
  // Audio clock, so there is no gap between them at all
  const playPage = useCallback((ayahs: Ayah[]) => {
    const first = ayahs[0];
    if (!first) return;
    stopAdhan();
    setPageStop(null);
    audioRef.current?.pause();
    videoRef.current?.pause();
    dropPage();
    const info = (n: number) => SURAHS.find((x) => x.n === n);
    // a page can run from one surah into the next: the label follows the ayah
    const recitOf = (x: Ayah): Recitation => ({ surah: x.s, surahName: info(x.s)?.name ?? '', ayah: x.a, total: info(x.s)?.verses ?? 0, mode: 'surah' });
    if (!hasAyahFiles(reciterRef.current)) {
      const r = recitOf(first);
      startSurahFile(r.surah, r.surahName, r.total, `تلاوة كاملة · ${reciterName(reciterRef.current)}`);
      return;
    }
    const show = (x: Ayah) => {
      const r = recitOf(x);
      setRecit(r);
      setNow((cur) => (cur?.id === `recite-${x.s}` && !cur.stream ? cur : {
        id: `recite-${x.s}`,
        name: `سورة ${r.surahName}`,
        sub: `تلاوة الصفحة · ${reciterName(reciterRef.current)}`,
        kind: 'تلاوة',
        tile: 'تلاوة',
        stream: '',
        hls: false,
      }));
    };
    wantPlay.current = false;
    setStatus('loading');
    show(first);
    const g = new Gapless(
      { ayahs, rate: rateRef.current, urlOf: (x) => ayahUrl(x.s, x.a, reciterRef.current) },
      {
        onAyah: (x) => {
          show(x);
          // the first ayah sounding is the moment the wait is over
          setStatus('playing');
        },
        onEnd: (last) => {
          gaplessRef.current = null;
          setStatus('idle');
          setPageStop(recitOf(last));
        },
        onFail: (x, i) => {
          gaplessRef.current = null;
          pageRef.current = ayahs.slice(i);
          show(x);
          setFailedAyah(x.a);
          setStatus('error');
        },
      }
    );
    gaplessRef.current = g;
    pageRef.current = ayahs;
    void g.start().catch(() => setStatus('error'));
  }, [stopAdhan, startSurahFile, dropPage]);

  const playAyah = useCallback((r: Recitation) => {
    stopAdhan();
    dropPage();
    setPageStop(null);
    if (!hasAyahFiles(reciterRef.current) && r.mode !== 'surah') {
      if (startSurahFile(r.surah, r.surahName, r.total, `تلاوة كاملة · ${reciterName(reciterRef.current)}`)) return;
    }
    setRecit({ ...r, mode: r.mode ?? 'ayah' });
    wantPlay.current = true;
    tries.current = 0;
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
  }, [stopAdhan, startSurahFile, dropPage]);

  // the play button beside the surah name: the whole surah as one file, so the
  // sound runs from first ayah to last with no cut between them
  const playSurah = useCallback((s: { surah: number; surahName: string; total: number }) => {
    stopAdhan();
    dropPage();
    setPageStop(null);
    const rec = reciterRef.current;
    if (!surahRecorded(rec, s.surah) && startSurahFile(s.surah, s.surahName, s.total, '')) return;
    const full = surahUrl(s.surah, rec);
    wantPlay.current = true;
    tries.current = 0;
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
  }, [stopAdhan, startSurahFile, dropPage]);

  // the end of a surah has to reach playSurah from inside an event listener
  const playSurahRef = useRef<(s: { surah: number; surahName: string; total: number }) => void>(() => {});
  useEffect(() => { playSurahRef.current = playSurah; }, [playSurah]);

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
    const item = nowRef.current;
    const tap = tapAction({ status, pageLive: Boolean(g?.active()), pageKept: Boolean(pageRef.current), hasStream: Boolean(item?.stream) });
    if (tap === 'pause-page') {
      void g?.pause();
      setStatus('idle');
    } else if (tap === 'resume-page') {
      void g?.resume();
      setStatus('playing');
    } else if (tap === 'replay-page') {
      // from the start of what is kept: the failed ayah, never the one after it
      playPage(pageRef.current!);
    } else if (tap === 'pause') {
      pause();
    } else if (tap === 'reload' && item) {
      // an element that errored never fetches again by itself
      wantPlay.current = true;
      tries.current = 0;
      setStatus('loading');
      void attach(item).then(() => start());
    } else if (tap === 'start') {
      wantPlay.current = true;
      void start();
    }
  }, [attach, pause, playPage, start, status]);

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
      const nxt = r ? nextRecorded(reciterRef.current, r.surah) : null;
      const gate = gateRef.current;
      const act = endedAction({
        kind: nowRef.current?.kind,
        recit: r,
        wantPlay: wantPlay.current,
        gated: Boolean(r && r.mode === 'surah' && gate && gate(r)),
        // on the listen screen the next surah starts by itself, the way a
        // playlist runs; the reciter's own list decides what "next" means
        autoNext: autoNext.current,
        hasNextSurah: Boolean(nxt),
      });
      if (act === 'ignore') return;
      if (act === 'next-surah' && nxt) {
        playSurahRef.current({ surah: nxt.n, surahName: nxt.name, total: nxt.verses });
        return;
      }
      if (act === 'next-ayah' && r) {
        playAyah({ ...r, ayah: r.ayah + 1, mode: 'surah' });
        return;
      }
      wantPlay.current = false;
      setStatus('idle');
      // the last ayah of the open page: stop and let the reader offer the next page
      if (act === 'page-gate') setPageStop(r);
      // a dhikr is one short sound: it ends, and the bar leaves with it
      if (act === 'dhikr-done') setNow(null);
      // a whole surah played as one file: it ends there, and the dashboard
      // offers the next surah on a countdown instead of starting it unasked
      if (act === 'surah-done') {
        setNow(null);
        setRecit(null);
        setSurahEnd(r);
      }
    };
    el.addEventListener('ended', onEnded);
    return () => el.removeEventListener('ended', onEnded);
  }, [playAyah]);

  // a new item: attach its stream, then play as soon as the element is ready
  useEffect(() => {
    if (!now) return;
    heard.current = null;
    given.current = null;
    void attach(now);
    if (!wantPlay.current) return;
    const t = window.setTimeout(() => void start(), 80);
    return () => window.clearTimeout(t);
  }, [now, attach, start]);

  useEffect(() => {
    const els = [videoRef.current, audioRef.current].filter(Boolean) as HTMLMediaElement[];
    const onPlaying = () => {
      heard.current = nowRef.current?.stream ?? null;
      setStatus('playing');
    };
    // buffering after the sound has started is not "loading": the button stays
    // on pause, and the spinner only belongs to a stream that never began
    const onWaiting = () => setStatus((s) => (s === 'loading' ? 'loading' : s));
    // a live stream can drop for a moment: rebuild it once before saying it
    // failed. a station with a second address moves to it instead
    const onError = () => {
      const failed = nowRef.current;
      const act = wantPlay.current
        ? failAction({ hasFallback: Boolean(failed?.fallback), heard: heard.current === failed?.stream, tries: tries.current })
        : 'error';
      if (act === 'fallback' && failed) return switchOver(failed);
      if (act === 'retry') {
        tries.current += 1;
        setStatus('loading');
        window.setTimeout(() => {
          const item = nowRef.current;
          if (!item || !wantPlay.current) return;
          void attach(item).then(() => start());
        }, 1200);
        return;
      }
      setStatus('error');
    };
    failRef.current = onError;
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
  }, [attach, start, switchOver]);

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

  // and the moment the media reports its first frame of sound, the spinner goes
  useEffect(() => {
    const els = [audioRef.current, videoRef.current].filter(Boolean) as HTMLMediaElement[];
    const started = () => setStatus((s) => (s === 'loading' ? 'playing' : s));
    els.forEach((el) => {
      el.addEventListener('playing', started);
      el.addEventListener('timeupdate', started);
    });
    return () => els.forEach((el) => {
      el.removeEventListener('playing', started);
      el.removeEventListener('timeupdate', started);
    });
  }, []);

  // a TV channel shows its picture in a window that floats over the page; the
  // bar underneath carries the controls for every kind of sound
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
  // the picture starts closed: the bar's maximise button opens it, and closing
  // it again leaves the sound running
  useEffect(() => { setVideoWin(false); }, [now?.id]);

  // an audio stream keeps the bar at the top of the page; a video channel floats,
  // so the page keeps its full height and stays usable underneath
  // the bar is fixed over the page, so the page keeps room for it at the foot
  useEffect(() => {
    document.body.classList.toggle('has-bar', Boolean(now));
    return () => document.body.classList.remove('has-bar');
  }, [now]);

  return (
    <Ctx.Provider
      value={{ surahEnd, clearSurahEnd: () => setSurahEnd(null), setAutoNext, playDhikr, videoWin, setVideoWin, channels: CHANNELS, now, channel, channelId, playing, status, recit, reciter, setReciter, elapsed, total, rate, rateUp: () => stepRate(1), rateDown: () => stepRate(-1), playAyah, playPage, setEndGate, pageStop, clearPageStop, playSurah, play, playRadio, toggle, togglePlay, pause, stop, adhanOn, adhanName, adhanLoading, playAdhan, stopAdhan, unlockAdhan }}
    >
      {/* the video element stays mounted even while its window is closed: a
          stream must not be lost because the picture was put away */}
      <div
        ref={boxRef}
        className={`video-win${isVideo && videoWin ? '' : ' is-off'}${pos ? ' is-moved' : ''}`}
        dir="rtl"
        style={pos ? { top: pos.y, left: pos.x, right: 'auto', bottom: 'auto' } : undefined}
        aria-hidden={!isVideo || !videoWin}
      >
          <div className="video-win-top" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} style={{ cursor: 'grab', touchAction: 'none' }}>
            <span className="live-badge"><i className="live-dot" aria-hidden="true" />بث مباشر</span>
            <div className="live-overlay-acts">
              <button className="live-overlay-btn" type="button" onClick={() => setVideoWin(false)} aria-label="صغّر النافذة">▾</button>
              <button className="live-overlay-btn" type="button" onClick={stop} aria-label="إغلاق البث">✕</button>
            </div>
          </div>
          <div className="video-win-stage">
            <video ref={videoRef} className="live-video" playsInline preload="auto" controls={false} />
            {status === 'loading' && (
              <div className="live-overlay-wait"><span className="live-spin" aria-hidden="true" />جاري التحميل…</div>
            )}
            {status === 'error' && (
              <div className="live-overlay-wait">مش قادر أشغّل البث دلوقتي · جرّب تاني</div>
            )}
        </div>
      </div>

      {now && (
        <div className="player-bar" dir="rtl">
          <button
            className={`pb-play${playing ? ' is-playing' : ''}${status === 'loading' ? ' is-loading' : ''}`}
            type="button"
            aria-pressed={playing}
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            onClick={togglePlay}
          >
            <IconPlay className="i-play" /><IconPause className="i-pause" /><span className="live-spin pb-spin" aria-hidden="true" />
          </button>
          <span className="pb-text">
            <b>{now.name}</b>
            {status === 'error' && failedAyah !== null ? (
              <i className="pb-fail" role="alert">وقفنا عند الآية {arabicDigits(failedAyah)} · دوس تشغيل تكمّل منها</i>
            ) : (
              <i>{status === 'error' && now.id !== 'unavailable' ? 'تعذّر التشغيل، جرّب تاني' : status === 'loading' ? 'جاري التحميل…' : now.sub}</i>
            )}
          </span>
          {recit && (
            <span className="live-rate pb-rate" role="group" aria-label="سرعة التلاوة">
              <button type="button" onClick={() => stepRate(-1)} aria-label="أبطأ">−</button>
              <b>{rate}×</b>
              <button type="button" onClick={() => stepRate(1)} aria-label="أسرع">+</button>
            </span>
          )}
          {isVideo && (
            <button
              className="pb-btn"
              type="button"
              aria-pressed={videoWin}
              aria-label={videoWin ? 'صغّر الصورة' : 'كبّر الصورة'}
              onClick={() => setVideoWin(!videoWin)}
            >
              {videoWin ? '▾' : '⤢'}
            </button>
          )}
          <button className="pb-btn pb-x" type="button" onClick={stop} aria-label="إغلاق المشغّل">✕</button>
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
