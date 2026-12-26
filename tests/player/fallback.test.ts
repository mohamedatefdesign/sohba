import { afterEach, describe, expect, it, vi } from 'vitest';
import channelData from '@/data/channels.json';
import { FALLBACK_AFTER_MS, armFallbackTimeout, failAction, refusedStatus, toFallback } from '@/lib/playerState';

// a station's second address, used when its own one does not answer

const RELAY = 'https://stream.zeno.fm/tv0x28xvyc9uv';
const egypt = [...channelData.channels, ...channelData.radios].filter((x) => x.id === 'egypt') as { stream: string; fallback?: string; hls?: boolean; source?: string; name: string }[];

afterEach(() => vi.useRealTimers());

describe('the Cairo station', () => {
  it('keeps the official stream first, in both lists, and names the relay as one', () => {
    expect(egypt).toHaveLength(2);
    for (const s of egypt) {
      expect(s.stream).toContain('service.webvideocore.net');
      expect(s.fallback).toBe(RELAY);
      expect(s.source).toContain('zeno.fm');
      expect(s.source).toContain('relay');
    }
  });

  it('is the only station given one', () => {
    expect([...channelData.channels, ...channelData.radios].filter((x) => 'fallback' in x)).toHaveLength(2);
  });
});

describe('switching', () => {
  const main = { id: 'egypt', name: 'القرآن الكريم من القاهرة', stream: 'https://official/a.m3u8', hls: true, fallback: RELAY };

  it('keeps the name, plays the second address as plain audio, and has no third', () => {
    const relay = toFallback(main)!;
    expect(relay).toMatchObject({ id: 'egypt', name: main.name, stream: RELAY, hls: false, relay: true });
    expect(relay.fallback).toBeUndefined();
    expect(toFallback(relay)).toBeNull();
    // the listed station is untouched: the next tap starts with the official one again
    expect(main.stream).toBe('https://official/a.m3u8');
  });

  it('main never heard: straight to the fallback', () => {
    expect(failAction({ hasFallback: true, heard: false, tries: 0 })).toBe('fallback');
  });

  it('main that was sounding and dropped: rebuilt once, then the fallback', () => {
    expect(failAction({ hasFallback: true, heard: true, tries: 0 })).toBe('retry');
    expect(failAction({ hasFallback: true, heard: true, tries: 1 })).toBe('fallback');
  });

  it('both fail: one rebuild of the fallback, then the error', () => {
    expect(failAction({ hasFallback: false, heard: false, tries: 0 })).toBe('retry');
    expect(failAction({ hasFallback: false, heard: false, tries: 1 })).toBe('error');
  });

  it('waits about six seconds for the main one, and not at all once it sounds', () => {
    expect(FALLBACK_AFTER_MS).toBeLessThanOrEqual(6000);
    vi.useFakeTimers();
    const go = vi.fn();
    armFallbackTimeout('loading', true, go);
    vi.advanceTimersByTime(FALLBACK_AFTER_MS - 1);
    expect(go).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(go).toHaveBeenCalledTimes(1);
    expect(armFallbackTimeout('playing', true, go)).toBeUndefined();
    expect(armFallbackTimeout('loading', false, go)).toBeUndefined();
    const cancel = armFallbackTimeout('loading', true, go)!;
    cancel();
    vi.advanceTimersByTime(FALLBACK_AFTER_MS);
    expect(go).toHaveBeenCalledTimes(1);
  });
});

describe('a refused play()', () => {
  it('leaves the play button for the relay, ready for one more tap', () => {
    expect(refusedStatus('NotAllowedError', true)).toBe('idle');
  });

  it('is what it always was for everything else', () => {
    expect(refusedStatus('AbortError', false)).toBeNull();
    expect(refusedStatus('AbortError', true)).toBeNull();
    expect(refusedStatus('NotAllowedError', false)).toBe('error');
    expect(refusedStatus('NotSupportedError', true)).toBe('error');
    expect(refusedStatus(undefined, false)).toBe('error');
  });
});
