'use client';
import channelData from '@/data/channels.json';
import AppShell from './AppShell';
import { IconPause, IconPlay } from './icons';
import { useLive, type RadioStation } from './live';
import { Count } from './Count';
import { pressKey } from './pressKey';

const STATIONS = { one: 'إذاعة واحدة', two: 'إذاعتين', few: 'إذاعات', many: 'إذاعة' };

const RADIOS = channelData.radios as RadioStation[];

function RadioDesk() {
  const { channels, now, channel, channelId, playing, status, play, playRadio, pause } = useLive();
  const channelOn = now?.id === channel.id && playing;
  const isOn = (r: RadioStation) => now?.id === String(r.id) && playing;
  const pick = (r: RadioStation) => (isOn(r) ? pause() : playRadio(r));

  return (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>البث الحي</h1>
          <p>بث مباشر · بدون تسجيل</p>
        </div>
      </header>
      <div className="radio-desk">
        <section className="radio-hero">
          <div className="radio-hero-top">
            <span className="live-badge"><i className="live-dot" aria-hidden="true" />بث مباشر</span>
            <span className="live-kind">{channel.kind}</span>
          </div>
          <div className="radio-hero-main">
            <span className="radio-tile" aria-hidden="true">{channel.tile}</span>
            <div className="radio-hero-text"><h2>{channel.name}</h2><p>{channel.sub}</p></div>
            <button className={`live-play radio-play${channelOn ? ' is-playing' : ''}${status === 'loading' && now?.id === channel.id ? ' is-loading' : ''}`} type="button" aria-pressed={channelOn} aria-label={channelOn ? 'إيقاف البث' : 'تشغيل البث'} onClick={() => (channelOn ? pause() : play(channel.id))}>
              <IconPlay className="i-play" /><IconPause className="i-pause" /><span className="live-spin live-play-spin" aria-hidden="true" />
            </button>
          </div>
          <div className="live-switch">
            {channels.map((c) => (
              <button key={c.id} className={`live-chip${c.id === channelId ? ' is-on' : ''}`} type="button" aria-pressed={c.id === channelId} onClick={() => play(c.id)}>{c.tile}</button>
            ))}
          </div>
        </section>

        <section className="desk-card">
          <div className="desk-card-head"><h2>قنوات مباشرة</h2></div>
          <div className="mob-rows">
            {channels.map((c) => (
              <div className={`mob-row${now?.id === c.id ? ' is-next' : ''}`} key={c.id} onClick={() => play(c.id)} role="button" tabIndex={0} onKeyDown={pressKey}>
                <div><div className="mob-row-name">{c.name}</div><div className="mob-row-note">{c.sub}</div></div>
                <div className="mob-row-time">{now?.id === c.id && status === 'loading' ? 'جاري التحميل…' : now?.id === c.id && status === 'error' ? 'تعذّر' : now?.id === c.id && playing ? 'شغّال' : 'شغّل'}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="desk-card">
          <div className="desk-card-head"><h2>إذاعات</h2><span className="mock-more"><Count n={RADIOS.length} forms={STATIONS} /></span></div>
          <div className="mob-rows">
            {RADIOS.map((r) => (
              <div className={`mob-row${isOn(r) ? ' is-next' : ''}`} key={r.id} onClick={() => pick(r)} role="button" tabIndex={0} onKeyDown={pressKey}>
                <div><div className="mob-row-name">{r.name}</div><div className="mob-row-note">{r.category}</div></div>
                <div className="mob-row-time">{isOn(r) ? 'إيقاف' : now?.id === String(r.id) && status === 'loading' ? 'جاري التحميل…' : now?.id === String(r.id) && status === 'error' ? 'تعذّر' : 'شغّل'}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function RadioMob() {
  const { channels, now, channel, channelId, playing, status, play, playRadio, pause } = useLive();
  const channelOn = now?.id === channel.id && playing;
  const isOn = (r: RadioStation) => now?.id === String(r.id) && playing;
  const pick = (r: RadioStation) => (isOn(r) ? pause() : playRadio(r));

  return (
    <>
      <header className="mock-head">
        <div className="mock-head-text">
          <h1 className="mock-greet">البث الحي</h1>
          <p className="mock-hijri">بث مباشر · بدون تسجيل</p>
        </div>
      </header>

      <section className="radio-hero mock-radio-hero">
        <div className="radio-hero-top">
          <span className="live-badge"><i className="live-dot" aria-hidden="true" />بث مباشر</span>
          <span className="live-kind">{channel.kind}</span>
        </div>
        <div className="radio-hero-main">
          <span className="radio-tile" aria-hidden="true">{channel.tile}</span>
          <div className="radio-hero-text"><h2>{channel.name}</h2><p>{channel.sub}</p></div>
          <button className={`live-play radio-play${channelOn ? ' is-playing' : ''}${status === 'loading' && now?.id === channel.id ? ' is-loading' : ''}`} type="button" aria-pressed={channelOn} aria-label={channelOn ? 'إيقاف البث' : 'تشغيل البث'} onClick={() => (channelOn ? pause() : play(channel.id))}>
            <IconPlay className="i-play" /><IconPause className="i-pause" /><span className="live-spin live-play-spin" aria-hidden="true" />
          </button>
        </div>
        <div className="live-switch">
          {channels.map((c) => (
            <button key={c.id} className={`live-chip${c.id === channelId ? ' is-on' : ''}`} type="button" aria-pressed={c.id === channelId} onClick={() => play(c.id)}>{c.tile}</button>
          ))}
        </div>
      </section>

      <div className="mob-sect"><h2>قنوات مباشرة</h2></div>
      <div className="radio-mob-list">
        {channels.map((c) => (
          <div className={`radio-row${now?.id === c.id ? ' is-next' : ''}`} key={c.id} onClick={() => play(c.id)}>
            <span className="radio-row-tile" aria-hidden="true">{c.tile}</span>
            <span className="radio-row-text"><b>{c.name}</b><span>{now?.id === c.id && status === 'loading' ? 'جاري التحميل…' : now?.id === c.id && status === 'error' ? 'تعذّر تشغيل البث، جرّب تاني' : c.sub}</span></span>
            <button className="radio-row-play" type="button" aria-pressed={now?.id === c.id && playing} aria-label={`تشغيل ${c.name}`}>{now?.id === c.id && playing ? <IconPause /> : <IconPlay />}</button>
          </div>
        ))}
      </div>

      <div className="mob-sect"><h2>إذاعات مختارة</h2><span><Count n={RADIOS.length} forms={STATIONS} /></span></div>
      <div className="radio-mob-list">
        {RADIOS.map((r) => (
          <div className={`radio-row${isOn(r) ? ' is-next' : ''}`} key={r.id} onClick={() => pick(r)}>
            <span className="radio-row-tile" aria-hidden="true">{r.category.slice(0, 6)}</span>
            <span className="radio-row-text"><b>{r.name}</b><span>{now?.id === String(r.id) && status === 'loading' ? 'جاري التحميل…' : now?.id === String(r.id) && status === 'error' ? 'تعذّر التشغيل، جرّب تاني' : `إذاعة · ${r.category}`}</span></span>
            <button className="radio-row-play" type="button" aria-label={`${isOn(r) ? 'إيقاف' : 'تشغيل'} ${r.name}`}>{isOn(r) ? <IconPause /> : <IconPlay />}</button>
          </div>
        ))}
      </div>
    </>
  );
}

export default function RadioClient() {
  return <AppShell active="/radio" desktop={<RadioDesk />} mobile={<RadioMob />} />;
}
