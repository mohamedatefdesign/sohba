// the colour of the mushaf's page sheet. a page colour, not a theme: it stays
// the same in day and night. read by the boot script, the prefs and the backup:
// no hooks here. the colours themselves are in app/pagecolour.css
export const PAGE_COLOUR_KEY = 'sohba.mushaf.page';

export type PageColourId = 'original' | 'cream' | 'old' | 'grey' | 'white';

export const PAGE_COLOURS: { id: PageColourId; label: string }[] = [
  { id: 'original', label: 'الأصلي' },
  { id: 'cream', label: 'ورقي كريمي' },
  { id: 'old', label: 'ورقي قديم' },
  { id: 'grey', label: 'حبري رمادي' },
  { id: 'white', label: 'حبري أبيض' },
];

/** anything odd in storage is the default */
export const parsePageColour = (raw: string | null): PageColourId =>
  PAGE_COLOURS.find((o) => o.id === raw)?.id ?? 'original';
