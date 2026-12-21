'use client';
import { useEffect } from 'react';
import { useThemeId, useThemeAuto } from '@/lib/prefs';
import { useNow } from '@/lib/useNow';
import { usePlace } from '@/lib/place';
import { getDay } from '@/lib/prayer';

// Puts the chosen skin on <body data-theme>. With "auto" on, the night skin
// takes over between maghrib and fajr using the same prayer numbers the rest
// of the app shows, so nothing is guessed from the clock alone.
export default function ThemeApplier() {
  const theme = useThemeId();
  const auto = useThemeAuto();
  const now = useNow();
  const place = usePlace();

  useEffect(() => {
    let id = theme;
    if (auto && now) {
      const day = getDay(now);
      if (day) {
        const m = now.getHours() * 60 + now.getMinutes();
        const night = m >= day.maghrib || m < day.fajr;
        id = night ? 'night' : 'classic';
      }
    }
    document.body.dataset.theme = id;
  }, [theme, auto, now, place.id]);

  return null;
}
