'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import channelData from '@/data/channels.json';

export type Channel = { id: string; name: string; sub: string; kind: string; tile: string; stream: string; hls: boolean };
export const CHANNELS = channelData.channels as Channel[];

type Status = 'idle' | 'loading' | 'playing' | 'error';
type LiveApi = {
  channels: Channel[];
  channel: Channel;
  channelId: string;
  playing: boolean;
  status: Status;
  play: (id?: string) => void;
  stop: () => void;
  toggle: (id?: string) => void;
};

const Ctx = createContext<LiveApi | null>(null);

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<{ destroy: () => void } | null>(null);
  const [channelId, setChannelId] = useState(CHANNELS[0].id);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<Status>('idle');

  const channel = CHANNELS.find((c) => c.id === channelId) ?? CHANNELS[0];

  const destroyHls = useCallback(() => {
    hlsRef.current?.destroy();
    hlsRef.current = null;
  }, []);

  const stop = useCallback(() => {
    const el = audioRef.current;
    if (el) el.pause();
    setPlaying(false);
    setStatus('idle');
  }, []);

  const play = useCallback(
    async (id?: string) => {
      const target = CHANNELS.find((c) => c.id === (id ?? channelId)) ?? CHANNELS[0];
      setChannelId(target.id);
      const el = audioRef.current;
      if (!el) return;
      setStatus('loading');
      try {
        destroyHls();
        const nativeHls = el.canPlayType('application/vnd.apple.mpegurl') !== '';
        if (target.hls && !nativeHls) {
          const Hls = (await import('hls.js')).default;
          if (Hls.isSupported()) {
            const hls = new Hls({ enableWorker: true });
            hls.loadSource(target.stream);
            hls.attachMedia(el);
            hlsRef.current = hls;
          } else {
            el.src = target.stream;
          }
        } else {
          el.src = target.stream;
        }
        await el.play();
        setPlaying(true);
        setStatus('playing');
      } catch {
        setPlaying(false);
        setStatus('error');
      }
    },
    [channelId, destroyHls]
  );

  const toggle = useCallback(
    (id?: string) => {
      const target = id ?? channelId;
      if (playing && target === channelId) stop();
      else void play(target);
    },
    [channelId, play, playing, stop]
  );

  useEffect(() => () => destroyHls(), [destroyHls]);

  return (
    <Ctx.Provider value={{ channels: CHANNELS, channel, channelId, playing, status, play, stop, toggle }}>
      <audio ref={audioRef} preload="none" />
      {children}
    </Ctx.Provider>
  );
}

export function useLive() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLive outside LiveProvider');
  return v;
}
