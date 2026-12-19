// page playback that never cuts: every ayah file is decoded once and scheduled
// on the Web Audio clock at the exact instant the previous one ends, so the
// join between two ayahs has no gap at all. only page playback uses this; a
// single tapped ayah keeps the plain audio element.

type Opts = {
  surah: number;
  from: number;
  to: number;
  rate: number;
  urlOf: (ayah: number) => string;
};

type Handlers = {
  onAyah: (ayah: number) => void;
  onEnd: (last: number) => void;
};

const AHEAD = 3; // ayahs kept decoded in front of the one sounding
const LOOKAHEAD = 2.5; // seconds of the clock we keep scheduled

export class Gapless {
  private ctx: AudioContext | null = null;
  private buffers = new Map<number, AudioBuffer>();
  private inflight = new Map<number, Promise<AudioBuffer>>();
  private sources: AudioBufferSourceNode[] = [];
  private timers: number[] = [];
  private cursor: number;
  private nextStart = 0;
  private stopped = false;
  private ended = false;
  private rate: number;

  constructor(private o: Opts, private h: Handlers) {
    this.cursor = o.from;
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

  private buffer(ayah: number): Promise<AudioBuffer> {
    const hit = this.buffers.get(ayah);
    if (hit) return Promise.resolve(hit);
    const busy = this.inflight.get(ayah);
    if (busy) return busy;
    const ctx = this.ensure();
    const job = fetch(this.o.urlOf(ayah))
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .then((buf) => {
        this.buffers.set(ayah, buf);
        this.inflight.delete(ayah);
        return buf;
      })
      .catch((e) => {
        this.inflight.delete(ayah);
        throw e;
      });
    this.inflight.set(ayah, job);
    return job;
  }

  private prefetch() {
    for (let a = this.cursor; a <= Math.min(this.o.to, this.cursor + AHEAD); a += 1) {
      if (!this.buffers.has(a)) void this.buffer(a).catch(() => {});
    }
  }

  // keep memory flat on a long surah: only a small window stays decoded
  private evict(keepFrom: number) {
    for (const a of this.buffers.keys()) if (a < keepFrom - 1) this.buffers.delete(a);
  }

  async start() {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') await ctx.resume();
    this.nextStart = ctx.currentTime + 0.08;
    this.prefetch();
    await this.pump();
  }

  private async pump() {
    if (this.stopped || this.ended) return;
    const ctx = this.ensure();
    while (this.cursor <= this.o.to) {
      if (this.nextStart > ctx.currentTime + LOOKAHEAD) break;
      const ayah = this.cursor;
      let buf: AudioBuffer;
      try {
        buf = await this.buffer(ayah);
      } catch {
        this.cursor += 1; // a file that will not load is skipped, never frozen
        continue;
      }
      if (this.stopped) return;
      const at = Math.max(this.nextStart, ctx.currentTime + 0.06);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = this.rate;
      src.connect(ctx.destination);
      src.start(at);
      this.sources.push(src);
      const dur = buf.duration / this.rate;
      const delay = Math.max(0, (at - ctx.currentTime) * 1000);
      const a = ayah;
      this.timers.push(window.setTimeout(() => { if (!this.stopped) this.h.onAyah(a); }, delay));
      this.nextStart = at + dur;
      this.cursor += 1;
      this.evict(ayah);
      this.prefetch();
    }
    if (this.cursor > this.o.to) {
      this.ended = true;
      const ms = Math.max(0, (this.nextStart - ctx.currentTime) * 1000) + 40;
      this.timers.push(window.setTimeout(() => { if (!this.stopped) this.h.onEnd(this.o.to); }, ms));
      return;
    }
    this.timers.push(window.setTimeout(() => void this.pump(), 250));
  }

  async pause() {
    const ctx = this.ensure();
    if (ctx.state === 'running') await ctx.suspend();
  }

  async resume() {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') await ctx.resume();
  }

  // the new speed reaches the ayahs scheduled from here on; the one sounding
  // finishes at the speed it started with, so nothing jumps mid-verse
  setRate(rate: number) {
    this.rate = rate;
  }

  stop() {
    this.stopped = true;
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
    this.sources.forEach((s) => { try { s.stop(); } catch { /* already done */ } });
    this.sources = [];
    this.buffers.clear();
    this.inflight.clear();
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }
}
