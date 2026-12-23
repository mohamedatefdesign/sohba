// page playback that never cuts: every ayah file is decoded once and scheduled
// on the Web Audio clock at the exact instant the previous one ends, so the
// join between two ayahs has no gap at all. only page playback uses this; a
// single tapped ayah keeps the plain audio element.
//
// an ayah is never jumped over: a file that will not load is retried, and then
// playback stops in front of it and says which one it was.
import type { Ayah } from '../lib/playerState';

type Opts = {
  ayahs: Ayah[];
  rate: number;
  urlOf: (ayah: Ayah) => string;
};

type Handlers = {
  onAyah: (ayah: Ayah) => void;
  onEnd: (last: Ayah) => void;
  /** ayahs[index] would not load; everything before it has been heard */
  onFail: (ayah: Ayah, index: number) => void;
};

const AHEAD = 3; // ayahs kept decoded in front of the one sounding
const LOOKAHEAD = 2.5; // seconds of the clock we keep scheduled
const TRIES = 3;
const FETCH_MS = 10000;

export class Gapless {
  private ctx: AudioContext | null = null;
  private buffers = new Map<number, AudioBuffer>();
  private inflight = new Map<number, Promise<AudioBuffer>>();
  private sources: AudioBufferSourceNode[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private clock: ReturnType<typeof setInterval> | undefined;
  // things to say when the audio clock reaches them. wall-clock timers would
  // keep talking while the sound is paused
  private marks: { at: number; run: () => void }[] = [];
  private cursor = 0;
  private nextStart = 0;
  private stopped = false;
  private ended = false;
  private rate: number;

  constructor(private o: Opts, private h: Handlers) {
    this.rate = o.rate;
  }

  active() {
    return !this.stopped;
  }

  private ensure() {
    if (!this.ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new C();
    }
    return this.ctx;
  }

  private async load(i: number): Promise<AudioBuffer> {
    let last: unknown;
    for (let n = 0; n < TRIES; n += 1) {
      if (n) await new Promise((ok) => setTimeout(ok, n * 700));
      if (this.stopped) break;
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), FETCH_MS);
      try {
        const r = await fetch(this.o.urlOf(this.o.ayahs[i]), { signal: ac.signal });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return await this.ensure().decodeAudioData(await r.arrayBuffer());
      } catch (e) {
        last = e;
      } finally {
        clearTimeout(t);
      }
    }
    throw last ?? new Error('stopped');
  }

  private buffer(i: number): Promise<AudioBuffer> {
    const hit = this.buffers.get(i);
    if (hit) return Promise.resolve(hit);
    let job = this.inflight.get(i);
    if (!job) {
      job = this.load(i)
        .then((buf) => {
          this.buffers.set(i, buf);
          return buf;
        })
        .finally(() => this.inflight.delete(i));
      this.inflight.set(i, job);
    }
    return job;
  }

  private prefetch() {
    for (let i = this.cursor; i < Math.min(this.o.ayahs.length, this.cursor + AHEAD + 1); i += 1) {
      if (!this.buffers.has(i)) void this.buffer(i).catch(() => {});
    }
  }

  // keep memory flat on a long surah: only a small window stays decoded
  private evict(keepFrom: number) {
    for (const i of this.buffers.keys()) if (i < keepFrom - 1) this.buffers.delete(i);
  }

  async start() {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') await ctx.resume();
    if (this.stopped) return;
    this.nextStart = ctx.currentTime + 0.08;
    this.clock = setInterval(() => this.tick(), 100);
    this.prefetch();
    await this.pump();
  }

  private tick() {
    while (!this.stopped && this.ctx && this.marks.length && this.marks[0].at <= this.ctx.currentTime) {
      this.marks.shift()!.run();
    }
  }

  private async pump() {
    if (this.stopped || this.ended) return;
    const ctx = this.ensure();
    const { ayahs } = this.o;
    while (this.cursor < ayahs.length) {
      if (this.nextStart > ctx.currentTime + LOOKAHEAD) break;
      const i = this.cursor;
      let buf: AudioBuffer;
      try {
        buf = await this.buffer(i);
      } catch {
        if (this.stopped) return;
        this.ended = true;
        this.marks.push({ at: this.nextStart, run: () => { this.stop(); this.h.onFail(ayahs[i], i); } });
        return;
      }
      if (this.stopped) return;
      const at = Math.max(this.nextStart, ctx.currentTime + 0.06);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = this.rate;
      src.connect(ctx.destination);
      src.start(at);
      this.sources.push(src);
      this.marks.push({ at, run: () => this.h.onAyah(ayahs[i]) });
      this.nextStart = at + buf.duration / this.rate;
      this.cursor += 1;
      this.evict(i);
      this.prefetch();
    }
    if (this.cursor >= ayahs.length) {
      this.ended = true;
      this.marks.push({ at: this.nextStart + 0.04, run: () => { this.stop(); this.h.onEnd(ayahs[ayahs.length - 1]); } });
      return;
    }
    this.timer = setTimeout(() => void this.pump(), 250);
  }

  async pause() {
    if (this.ctx && this.ctx.state === 'running') await this.ctx.suspend();
  }

  async resume() {
    if (this.ctx && this.ctx.state === 'suspended') await this.ctx.resume();
  }

  // the new speed reaches the ayahs scheduled from here on; the one sounding
  // finishes at the speed it started with, so nothing jumps mid-verse
  setRate(rate: number) {
    this.rate = rate;
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
    clearInterval(this.clock);
    this.marks = [];
    this.sources.forEach((s) => { try { s.stop(); } catch { /* already done */ } });
    this.sources = [];
    this.buffers.clear();
    this.inflight.clear();
    // a browser allows only a few contexts: a finished one is closed, not parked
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close().catch(() => {});
    this.ctx = null;
  }
}
