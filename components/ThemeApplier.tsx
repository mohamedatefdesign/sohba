'use client';
import { useEffect } from 'react';
import { useThemeId, useThemeAuto, useTypeId } from '@/lib/prefs';
import { useNow } from '@/lib/useNow';
import { usePlace } from '@/lib/place';
import { isNight, placeDay } from '@/lib/prayer';

// what the browser paints its own bars with, per skin
const BAR: Record<string, string> = { classic: '#0b0e08', night: '#070a16', day: '#e6eadc' };

// Puts the chosen skin on <body data-theme>. With "auto" on, the night skin
// takes over between maghrib and fajr using the same prayer numbers the rest
// of the app shows, so nothing is guessed from the clock alone.
export default function ThemeApplier() {
  const theme = useThemeId();
  const auto = useThemeAuto();
  const now = useNow();
  const place = usePlace();
  const type = useTypeId();

  useEffect(() => {
    let id = theme;
    if (auto && now) {
      const day = placeDay(now);
      if (day) id = isNight(now, day) ? 'night' : 'day';
    }
    document.body.dataset.theme = id;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[id] ?? BAR.classic);
  }, [theme, auto, now, place.id]);

  // the type size is a multiplier on the app's own scale, applied the same way
  useEffect(() => {
    document.body.dataset.type = type;
  }, [type]);

  return null;
}
