'use client';
import { createContext, useContext } from 'react';

// the shell has two places a screen goes, the wide one and the phone one. it
// renders the page in both, and each place takes only its own content
export const Slot = createContext<'desk' | 'mobile'>('desk');

export default function Screen({ desktop, mobile }: { desktop: React.ReactNode; mobile: React.ReactNode }) {
  return useContext(Slot) === 'desk' ? desktop : mobile;
}
