'use client';
import { useEffect } from 'react';
import { useThemeId, useThemeAuto, useTypeId, usePrefsLoaded, usePhotoChoice } from '@/lib/prefs';
import { photoById, solidById } from '@/lib/photos';
import { usePhone } from './usePhone';
import { useNow } from '@/lib/useNow';
import { usePlace } from '@/lib/place';
import { autoWindow } from '@/lib/autoTheme';
import { BAR, RESOLVED_KEY } from '@/lib/themeBoot';

// Keeps <body data-theme> on the chosen skin after the boot script has set it.
// With "auto" on, the night skin takes over between maghrib and fajr using the
// same prayer numbers the rest of the app shows. Nothing is written until the
// stored choice, and with auto the time, are known.
export default function ThemeApplier() {
  const theme = useThemeId();
  const auto = useThemeAuto();
  const now = useNow();
  const place = usePlace();
  const type = useTypeId();
  const ready = usePrefsLoaded();
  const photos = usePhotoChoice();
  // a rotated or resized screen changes which set is showing
  const phone = usePhone();

  useEffect(() => {
    if (!ready) return;
    let id = theme;
    if (auto) {
      if (!now) return;
      const resolved = autoWindow(now);
      if (resolved) {
        id = resolved.id;
        try {
          const next = JSON.stringify(resolved);
          if (localStorage.getItem(RESOLVED_KEY) !== next) localStorage.setItem(RESOLVED_KEY, next);
        } catch {
          /* the next load guesses instead */
        }
      }
    }
    if (document.body.dataset.theme !== id) document.body.dataset.theme = id;
    // the photo goes with the skin, in the same pass: never one without the other
    let shown: string = BAR[id];
    for (const set of ['phone', 'wide'] as const) {
      const chosen = id === 'classic' ? undefined : photos[set][id];
      const photo = photoById(chosen);
      const solid = solidById(chosen);
      const part = set === 'phone' ? 'Phone' : 'Wide';
      for (const [key, value] of [[`photo${part}`, photo?.id], [`solid${part}`, solid?.id]] as const) {
        if (!value) delete document.body.dataset[key];
        else if (document.body.dataset[key] !== value) document.body.dataset[key] = value;
      }
      const bar = photo?.bar ?? solid?.colour;
      if (bar && (set === 'phone') === phone) shown = bar;
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && meta.getAttribute('content') !== shown) meta.setAttribute('content', shown);
  }, [ready, theme, auto, now, place.id, photos, phone]);

  // the type size is a multiplier on the app's own scale, applied the same way
  useEffect(() => {
    if (ready && document.body.dataset.type !== type) document.body.dataset.type = type;
  }, [ready, type]);

  return null;
}
