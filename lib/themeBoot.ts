// the skin, the face and the type size before the first paint. the stored values
// are applied by a small script at the head of <body>, long before React runs.
//
// this file is read by the root layout on the server: no hooks, no prayer maths.
// auto day/night needs prayer times, which the script cannot compute. so the app
// stores what it resolved, with the instant that stops being true:
//   still valid  -> used as it is
//   expired      -> the stored fajr and maghrib, read on the place's clock
//   never stored -> night from 18:00 to 05:00 on the chosen place's clock (Cairo
//                   until one is chosen), the device clock if that fails
// the app then resolves the real value and corrects the guess if it was wrong.
import { BASE_PATH } from '@/lib/config';
import { PHOTOS, PHOTOS_KEY, SOLIDS } from '@/lib/photos';
import { PAGE_COLOURS, PAGE_COLOUR_KEY } from '@/lib/pageColour';

// the app's default place (lib/place.ts, which is a client module)
const CAIRO_TZ = 'Africa/Cairo';

/** what the browser paints its own bars with, per skin */
export const BAR = { classic: '#0b0e08', night: '#070a16', day: '#e6eadc' } as const;

export const RESOLVED_KEY = 'sohba.theme.resolved';

export type Resolved = {
  id: 'day' | 'night';
  /** epoch ms of the next fajr or maghrib */
  until: number;
  /** minutes after midnight on the place's clock */
  fajr: number;
  maghrib: number;
  tz: string;
};

// id -> [set, mode, bar colour], all the script needs to know about a background.
// no set: a solid colour, which fits both
const PHOTO_TABLE = JSON.stringify(Object.fromEntries([
  ...PHOTOS.map((p) => [p.id, [p.set, p.mode, p.bar]]),
  ...SOLIDS.map((s) => [s.id, ['', s.mode, s.colour]]),
]));

const ROUTES = ['/', '/quran', '/listen', '/times', '/more', '/wird', '/adhkar', '/topics', '/sabha', '/hadith', '/friday', '/ramadan', '/radio', '/sources', '/settings', '/qibla', '/night', '/fasting', '/dates', '/favorites', '/my-adhkar', '/my-duas', '/tracking', '/booklet'];

// plain ES5 with its own try around every read: storage may throw or hold junk
export const BOOT_SCRIPT = `(function () {
  var d = document, b = d.body;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  var theme = get('sohba.theme');
  if (theme !== 'day' && theme !== 'night') theme = 'classic';
  if (get('sohba.theme.auto') === '1') {
    var now = Date.now(), r = null;
    try { r = JSON.parse(get('${RESOLVED_KEY}')); } catch (e) {}
    if (r && (r.id === 'day' || r.id === 'night') && now < r.until && r.until - now < 129600000) {
      theme = r.id;
    } else {
      var fajr = 300, maghrib = 1080, min = null, tz = null;
      if (r && typeof r.fajr === 'number' && typeof r.maghrib === 'number') {
        fajr = r.fajr; maghrib = r.maghrib; tz = r.tz;
      } else {
        try { tz = JSON.parse(get('sohba.place.v1')).tz; } catch (e) {}
      }
      try {
        var at = new Intl.DateTimeFormat('en-GB', { timeZone: typeof tz === 'string' && tz ? tz : '${CAIRO_TZ}', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(now)).split(':');
        min = at[0] * 60 + 1 * at[1];
      } catch (e) {}
      if (min === null || min !== min) { var h = new Date(now); min = h.getHours() * 60 + h.getMinutes(); }
      theme = min >= maghrib || min < fajr ? 'night' : 'day';
    }
  }
  b.setAttribute('data-theme', theme);

  var bar = theme === 'night' ? '${BAR.night}' : theme === 'day' ? '${BAR.day}' : '${BAR.classic}';
  // the photo of this skin, one per screen set; anything odd in storage is ignored
  var photos = ${PHOTO_TABLE}, chosen = null, phone = true;
  try { chosen = JSON.parse(get('${PHOTOS_KEY}')); } catch (e) {}
  try { phone = window.matchMedia('(max-width: 1024px)').matches; } catch (e) {}
  ['phone', 'wide'].forEach(function (set) {
    var id = chosen && chosen[set] && chosen[set][theme];
    if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(photos, id)) return;
    var p = photos[id];
    if ((p[0] && p[0] !== set) || p[1] !== theme) return;
    b.setAttribute((p[0] ? 'data-photo-' : 'data-solid-') + set, id);
    if ((set === 'phone') === phone) bar = p[2];
  });

  var meta = d.createElement('meta');
  meta.name = 'theme-color';
  meta.content = bar;
  d.head.appendChild(meta);

  var font = get('sohba.font');
  if (font !== 'amiri' && font !== 'cairo') font = 'plex';
  b.setAttribute('data-font', font);
  if (font === 'amiri') b.classList.add('font-amiri');

  // the mushaf's page colour: the default leaves no mark on the body
  var paper = get('${PAGE_COLOUR_KEY}');
  if (${JSON.stringify(PAGE_COLOURS.slice(1).map((o) => o.id))}.indexOf(paper) > -1) b.setAttribute('data-mushaf', paper);

  var type = get('sohba.type');
  b.setAttribute('data-type', type === 'sm' || type === 'lg' || type === 'xl' ? type : 'md');

  var path = location.pathname.slice(${BASE_PATH.length}).replace(/\\/+$/, '') || '/';
  if (path.indexOf('/adhkar/') === 0) path = '/adhkar';
  if (path.indexOf('/topics/') === 0 || path === '/quran-duas' || path === '/hadith-duas') path = '/topics';
  if (${JSON.stringify(ROUTES)}.indexOf(path) > -1) b.setAttribute('data-route', path);
})();`;
