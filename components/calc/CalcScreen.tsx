'use client';
import Screen from '../Screen';
import NavBar from '../NavBar';

/** The head each of these screens has, wide or phone, over one body. */
export default function CalcScreen({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <Screen
      desktop={
        <>
          <header className="desk-b-head">
            <div className="desk-b-head-text">
              <h1>{title}</h1>
              <p>{sub}</p>
            </div>
          </header>
          <div className="calc-col">{children}</div>
        </>
      }
      mobile={
        <>
          <NavBar back title={title} sub={sub} />
          <div className="calc-col">{children}</div>
        </>
      }
    />
  );
}
