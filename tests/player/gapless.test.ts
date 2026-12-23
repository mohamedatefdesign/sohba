import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Gapless } from '@/components/gapless';

// an audio clock that follows the fake timers and stops while suspended
class Ctx {
  static all: Ctx[] = [];
  state = 'running';
  destination = {};
  private t = 0;
  private since = Date.now();
  constructor() { Ctx.all.push(this); }
  get currentTime() { return this.t + (this.state === 'running' ? (Date.now() - this.since) / 1000 : 0); }
  async suspend() { this.t = this.currentTime; this.state = 'suspended'; }
  async resume() { this.since = Date.now(); this.state = 'running'; }
  async close() { this.state = 'closed'; }
  async decodeAudioData() { return { duration: 1 }; }
  createBufferSource() { return { playbackRate: { value: 1 }, connect() {}, start() {}, stop() {} }; }
}

const ayahs = [1, 2, 3, 4].map((a) => ({ s: 1, a }));
let log: string[];
let calls: Record<string, number>;
let broken: (url: string, n: number) => boolean;

beforeEach(() => {
  vi.useFakeTimers();
  Ctx.all = [];
  log = [];
  calls = {};
  broken = () => false;
  vi.stubGlobal('window', { AudioContext: Ctx });
  vi.stubGlobal('fetch', async (url: string) => {
    calls[url] = (calls[url] ?? 0) + 1;
    const bad = broken(url, calls[url]);
    return { ok: !bad, status: bad ? 404 : 200, arrayBuffer: async () => new ArrayBuffer(1) };
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const make = () =>
  new Gapless(
    { ayahs, rate: 1, urlOf: (x) => `u${x.a}` },
    {
      onAyah: (x) => log.push(`a${x.a}`),
      onEnd: (x) => log.push(`end${x.a}`),
      onFail: (x, i) => log.push(`fail${x.a}@${i}`),
    },
  );

describe('page playback', () => {
  it('plays every ayah, ends once and closes its context', async () => {
    const g = make();
    void g.start();
    await vi.advanceTimersByTimeAsync(8000);
    expect(log).toEqual(['a1', 'a2', 'a3', 'a4', 'end4']);
    expect(g.active()).toBe(false);
    expect(Ctx.all.map((c) => c.state)).toEqual(['closed']);
  });

  it('retries a file that failed once and loses nothing', async () => {
    broken = (u, n) => u === 'u2' && n === 1;
    void make().start();
    await vi.advanceTimersByTimeAsync(10000);
    expect(log).toEqual(['a1', 'a2', 'a3', 'a4', 'end4']);
  });

  it('stops at an ayah that will not load and never jumps over it', async () => {
    broken = (u) => u === 'u2';
    const g = make();
    void g.start();
    await vi.advanceTimersByTimeAsync(20000);
    expect(log).toEqual(['a1', 'fail2@1']);
    expect(calls.u2).toBeGreaterThanOrEqual(3);
    expect(g.active()).toBe(false);
    expect(Ctx.all[0].state).toBe('closed');
  });

  it('says nothing while paused', async () => {
    const g = make();
    void g.start();
    await vi.advanceTimersByTimeAsync(500);
    await g.pause();
    await vi.advanceTimersByTimeAsync(10000);
    expect(log).toEqual(['a1']);
    await g.resume();
    await vi.advanceTimersByTimeAsync(8000);
    expect(log).toEqual(['a1', 'a2', 'a3', 'a4', 'end4']);
  });

  it('stop closes the context and silences the callbacks', async () => {
    const g = make();
    void g.start();
    await vi.advanceTimersByTimeAsync(300);
    g.stop();
    await vi.advanceTimersByTimeAsync(10000);
    expect(log).toEqual(['a1']);
    expect(Ctx.all.map((c) => c.state)).toEqual(['closed']);
  });
});
