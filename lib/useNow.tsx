'use client';
import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext<Date | null>(null);

export function NowProvider({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return <Ctx.Provider value={now}>{children}</Ctx.Provider>;
}

export const useNow = () => useContext(Ctx);
