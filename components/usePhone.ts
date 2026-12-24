'use client';
import { useEffect, useState } from 'react';

/** the one breakpoint of the phone layout, the same number the stylesheets use */
export const PHONE = '(max-width: 1024px)';

export function usePhone() {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(PHONE).matches);
  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return phone;
}
