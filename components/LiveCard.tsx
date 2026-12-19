'use client';
import Link from 'next/link';
import { IconPause, IconPlay } from './icons';
import { useLive } from './live';

export default function LiveCard({ variant }: { variant?: 'mobile' }) {
  const { channels, now, channel, channelId, playing, status, play, toggle } = useLive();
  const channelOn = now?.id === channel.id && playing;

  return (
    <article className={`live-card${variant === 'mobile' ? ' mock-live' : ''}`}>
      <Link className="live-hit" href="/radio" aria-label="افتح الراديو والقنوات" />
      <div className="live-head">
        <span className="live-badge"><i className="live-dot" aria-hidden="true" />بث مباشر</span>
        <span className="live-kind">{channel.kind}</span>
      </div>
      <div className="live-main">
        <span className="live-tile" aria-hidden="true">{channel.tile}</span>
        <span className="live-text">
          <b className="live-name">{channel.name}</b>
          <span className="live-sub">{status === 'error' ? 'تعذّر تشغيل البث، جرّب تاني' : channel.sub}</span>
        </span>
        <button
          className={`live-play${channelOn ? ' is-playing' : ''}`}
          type="button"
          aria-pressed={channelOn}
          aria-label={channelOn ? 'إيقاف البث' : 'تشغيل البث'}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle();
          }}
        >
          <IconPlay className="i-play" />
          <IconPause className="i-pause" />
        </button>
      </div>
      <div className="live-switch" role="group" aria-label="القنوات">
        {channels.map((c) => (
          <button
            key={c.id}
            className={`live-chip${c.id === channelId ? ' is-on' : ''}`}
            type="button"
            aria-pressed={c.id === channelId}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              play(c.id);
            }}
          >
            {c.tile}
          </button>
        ))}
      </div>
    </article>
  );
}
