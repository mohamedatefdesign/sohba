'use client';
import { APP } from '@/lib/config';
import AppShell from './AppShell';
import { placeLabel } from '@/lib/place';

export default function Stub({ active, title, note }: { active: string; title: string; note: string }) {
  const card = (
    <section className="stub">
      <h2>الشاشة دي لسه بتتبني</h2>
      <p>{note}</p>
    </section>
  );

  const desk = (
    <>
      <header className="desk-b-head">
        <div className="desk-b-head-text">
          <h1>{title}</h1>
          <p>{placeLabel()}</p>
        </div>
      </header>
      {card}
    </>
  );

  const mobile = (
    <>
      <header className="mock-head">
        <div className="mock-head-text">
          <p className="masthead"><span className="brand-name">{APP.name}</span><span className="brand-tag">{APP.tagline}</span></p>
          <h1 className="mock-greet">{title}</h1>
          <p className="mock-hijri">{placeLabel()}</p>
        </div>
      </header>
      {card}
    </>
  );

  return <AppShell active={active} desktop={desk} mobile={mobile} />;
}
