// the photo themes. this registry is the single source: the stylesheet, the boot
// script and the picker are all made from it. adding a photo is one entry here
// plus its two files (scripts/make-photo.mjs).
//
// a photo is a layer on the day or the night skin. it never touches the glass:
// contrast comes from the scrim over the photo and from the ink colours.
//
// beside the photos, two solid colours: no file, no scrim, no credit. the day or
// night skin as it is, over one flat colour, on either screen set.
//
// no hooks here: the root layout reads this on the server.
import p22 from '@/app/photos/22.webp';
import p22t from '@/app/photos/22-thumb.webp';
import p17 from '@/app/photos/17.webp';
import p17t from '@/app/photos/17-thumb.webp';
import p02 from '@/app/photos/02.webp';
import p02t from '@/app/photos/02-thumb.webp';
import p03 from '@/app/photos/03.webp';
import p03t from '@/app/photos/03-thumb.webp';
import p04 from '@/app/photos/04.webp';
import p04t from '@/app/photos/04-thumb.webp';
import p05 from '@/app/photos/05.webp';
import p05t from '@/app/photos/05-thumb.webp';
import p06 from '@/app/photos/06.webp';
import p06t from '@/app/photos/06-thumb.webp';
import p11 from '@/app/photos/11.webp';
import p11t from '@/app/photos/11-thumb.webp';
import p12 from '@/app/photos/12.webp';
import p12t from '@/app/photos/12-thumb.webp';
import p14 from '@/app/photos/14.webp';
import p14t from '@/app/photos/14-thumb.webp';
import p16 from '@/app/photos/16.webp';
import p16t from '@/app/photos/16-thumb.webp';
import p19 from '@/app/photos/19.webp';
import p19t from '@/app/photos/19-thumb.webp';
import p23 from '@/app/photos/23.webp';
import p23t from '@/app/photos/23-thumb.webp';
import p18 from '@/app/photos/18.webp';
import p18t from '@/app/photos/18-thumb.webp';
import p01 from '@/app/photos/01.webp';
import p01t from '@/app/photos/01-thumb.webp';
import p07 from '@/app/photos/07.webp';
import p07t from '@/app/photos/07-thumb.webp';
import p08 from '@/app/photos/08.webp';
import p08t from '@/app/photos/08-thumb.webp';
import p10 from '@/app/photos/10.webp';
import p10t from '@/app/photos/10-thumb.webp';
import p15 from '@/app/photos/15.webp';
import p15t from '@/app/photos/15-thumb.webp';
import p20 from '@/app/photos/20.webp';
import p20t from '@/app/photos/20-thumb.webp';
import p21 from '@/app/photos/21.webp';
import p21t from '@/app/photos/21-thumb.webp';
import p24 from '@/app/photos/24.webp';
import p24t from '@/app/photos/24-thumb.webp';

export type PhotoSet = 'phone' | 'wide';
export type PhotoMode = 'day' | 'night';

/** `r, g, b` */
type Rgb = string;

export type Photo = {
  id: string;
  name: string;
  set: PhotoSet;
  mode: PhotoMode;
  image: string;
  thumb: string;
  /** background-position: what stays in view when the screen crops the photo */
  focal: string;
  /** laid over the photo, under everything else */
  scrim: string;
  /** shown until the photo arrives */
  page: string;
  /** the browser's own bars */
  bar: string;
  /** the text colour of this photo */
  ink: Rgb;
  /** day only: the softer ink of small print */
  quiet?: Rgb;
  /** day only: the photo's own dark tone, behind the installed app's status bar */
  shade?: Rgb;
  accent: Rgb;
  button: { top: string; bottom: string; ink: string; line: string };
  /** the solid surface under long reading */
  reading: string;
  by: string;
  unsplash: string;
};

// next gives an image import as { src }, the test runner as a string
const url = (m: unknown): string => (typeof m === 'string' ? m : (m as { src: string }).src);

export const PHOTOS: readonly Photo[] = [
  {
    id: '22', name: 'رخام', set: 'phone', mode: 'day',
    image: url(p22), thumb: url(p22t),
    // portrait screens crop only the sides; on a phone turned sideways this keeps the whole line of calligraphy
    focal: 'center 20%',
    scrim: 'linear-gradient(180deg, rgba(234, 237, 238, 0.37) 0%, rgba(234, 237, 238, 0.31) 8%, rgba(234, 237, 238, 0.31) 16%, rgba(234, 237, 238, 0.31) 24%, rgba(234, 237, 238, 0.31) 32%, rgba(234, 237, 238, 0.31) 42%, rgba(234, 237, 238, 0.31) 52%, rgba(234, 237, 238, 0.31) 62%, rgba(234, 237, 238, 0.31) 72%, rgba(234, 237, 238, 0.40) 82%, rgba(234, 237, 238, 0.55) 90%, rgba(234, 237, 238, 0.37) 100%)',
    page: '#dde1e1', bar: '#dde1e1',
    ink: '12, 18, 23', quiet: '14, 21, 27', shade: '35, 36, 36', accent: '17, 66, 84',
    button: { top: '#a9cbd6', bottom: '#7faebd', ink: '#0d2630', line: '#2f6b80' },
    reading: '#fbfcfb',
    by: 'Wendy Prisila', unsplash: '-j9LDcGZq5U',
  },
  {
    id: '17', name: 'مئذنة ومظلات', set: 'phone', mode: 'day',
    image: url(p17), thumb: url(p17t),
    focal: 'center 50%',
    scrim: 'linear-gradient(180deg, rgba(232, 236, 237, 0.49) 0%, rgba(232, 236, 237, 0.43) 8%, rgba(232, 236, 237, 0.43) 16%, rgba(232, 236, 237, 0.43) 24%, rgba(232, 236, 237, 0.43) 32%, rgba(232, 236, 237, 0.43) 42%, rgba(232, 236, 237, 0.43) 52%, rgba(232, 236, 237, 0.43) 62%, rgba(232, 236, 237, 0.43) 72%, rgba(232, 236, 237, 0.43) 82%, rgba(232, 236, 237, 0.52) 90%, rgba(232, 236, 237, 0.34) 100%)',
    page: '#d3dbde', bar: '#d3dbde',
    ink: '12, 21, 23', quiet: '15, 23, 26', shade: '38, 35, 36', accent: '15, 68, 82',
    button: { top: '#a6d1dd', bottom: '#70b0c2', ink: '#0b262d', line: '#266273' },
    reading: '#f8fbfb',
    by: 'Said Alamri', unsplash: 'PMfcm8_7wLk',
  },
  {
    id: '02', name: 'سماء زرقاء', set: 'phone', mode: 'night',
    image: url(p02), thumb: url(p02t),
    focal: 'center 65%',
    scrim: 'linear-gradient(180deg, rgba(2, 14, 34, 0.14) 0%, rgba(2, 14, 34, 0.14) 8%, rgba(2, 14, 34, 0.14) 16%, rgba(2, 14, 34, 0.14) 24%, rgba(2, 14, 34, 0.14) 32%, rgba(2, 14, 34, 0.31) 42%, rgba(2, 14, 34, 0.30) 52%, rgba(2, 14, 34, 0.28) 62%, rgba(2, 14, 34, 0.42) 72%, rgba(2, 14, 34, 0.41) 82%, rgba(2, 14, 34, 0.27) 90%, rgba(2, 14, 34, 0.14) 100%)',
    page: '#04162f', bar: '#04162f',
    ink: '236, 245, 255', accent: '158, 212, 250',
    button: { top: '#cbe8ff', bottom: '#8cc8f5', ink: '#04162f', line: '#8cc8f5' },
    reading: '#081d3a',
    by: 'Alim', unsplash: '83XXV7-sAfQ',
  },
  {
    id: '03', name: 'ثريا وقبة', set: 'phone', mode: 'night',
    image: url(p03), thumb: url(p03t),
    focal: '70% center',
    scrim: 'linear-gradient(180deg, rgba(21, 14, 9, 0.25) 0%, rgba(21, 14, 9, 0.40) 8%, rgba(21, 14, 9, 0.32) 16%, rgba(21, 14, 9, 0.27) 24%, rgba(21, 14, 9, 0.27) 32%, rgba(21, 14, 9, 0.28) 42%, rgba(21, 14, 9, 0.27) 52%, rgba(21, 14, 9, 0.33) 62%, rgba(21, 14, 9, 0.20) 72%, rgba(21, 14, 9, 0.14) 82%, rgba(21, 14, 9, 0.17) 90%, rgba(21, 14, 9, 0.15) 100%)',
    page: '#24180f', bar: '#24180f',
    ink: '248, 243, 237', accent: '235, 202, 152',
    button: { top: '#f3debf', bottom: '#e7bd7e', ink: '#211708', line: '#e7bd7e' },
    reading: '#2e1f14',
    by: 'Ammar Sabaa', unsplash: 'GmHl7btaWOo',
  },
  {
    id: '04', name: 'ليل أزرق', set: 'phone', mode: 'night',
    image: url(p04), thumb: url(p04t),
    focal: '28% center',
    scrim: 'linear-gradient(180deg, rgba(6, 14, 25, 0.14) 0%, rgba(6, 14, 25, 0.14) 8%, rgba(6, 14, 25, 0.14) 16%, rgba(6, 14, 25, 0.14) 24%, rgba(6, 14, 25, 0.14) 32%, rgba(6, 14, 25, 0.14) 42%, rgba(6, 14, 25, 0.14) 52%, rgba(6, 14, 25, 0.14) 62%, rgba(6, 14, 25, 0.25) 72%, rgba(6, 14, 25, 0.33) 82%, rgba(6, 14, 25, 0.31) 90%, rgba(6, 14, 25, 0.17) 100%)',
    page: '#0a1729', bar: '#0a1729',
    ink: '237, 245, 248', accent: '144, 219, 244',
    button: { top: '#b9e8f8', bottom: '#74d2f1', ink: '#081b21', line: '#74d2f1' },
    reading: '#0d1e36',
    by: 'Aranprime', unsplash: 'uQUu1MWMJQg',
  },
  {
    id: '05', name: 'نور الباب', set: 'phone', mode: 'night',
    image: url(p05), thumb: url(p05t),
    focal: '3% center',
    scrim: 'linear-gradient(180deg, rgba(9, 12, 21, 0.14) 0%, rgba(9, 12, 21, 0.14) 8%, rgba(9, 12, 21, 0.14) 16%, rgba(9, 12, 21, 0.19) 24%, rgba(9, 12, 21, 0.34) 32%, rgba(9, 12, 21, 0.52) 42%, rgba(9, 12, 21, 0.45) 52%, rgba(9, 12, 21, 0.27) 62%, rgba(9, 12, 21, 0.27) 72%, rgba(9, 12, 21, 0.26) 82%, rgba(9, 12, 21, 0.14) 90%, rgba(9, 12, 21, 0.14) 100%)',
    page: '#0f1324', bar: '#0f1324',
    ink: '237, 241, 248', accent: '171, 202, 246',
    button: { top: '#bcd5f5', bottom: '#79abec', ink: '#081321', line: '#79abec' },
    reading: '#14192e',
    by: 'Burak Donertas', unsplash: '-KdmwLtfIBw',
  },
  {
    id: '06', name: 'كسوة الكعبة', set: 'phone', mode: 'night',
    image: url(p06), thumb: url(p06t),
    focal: '10% center',
    scrim: 'linear-gradient(180deg, rgba(17, 16, 13, 0.22) 0%, rgba(17, 16, 13, 0.37) 8%, rgba(17, 16, 13, 0.32) 16%, rgba(17, 16, 13, 0.31) 24%, rgba(17, 16, 13, 0.38) 32%, rgba(17, 16, 13, 0.39) 42%, rgba(17, 16, 13, 0.38) 52%, rgba(17, 16, 13, 0.43) 62%, rgba(17, 16, 13, 0.34) 72%, rgba(17, 16, 13, 0.35) 82%, rgba(17, 16, 13, 0.31) 90%, rgba(17, 16, 13, 0.15) 100%)',
    page: '#1d1b16', bar: '#1d1b16',
    ink: '248, 245, 237', accent: '235, 216, 152',
    button: { top: '#f3e7bf', bottom: '#e7ce7e', ink: '#211b08', line: '#e7ce7e' },
    reading: '#26231d',
    by: 'Elif', unsplash: 'P47Txtdk0iA',
  },
  {
    id: '11', name: 'خط ذهبي', set: 'phone', mode: 'night',
    image: url(p11), thumb: url(p11t),
    focal: 'center center',
    scrim: 'linear-gradient(180deg, rgba(9, 22, 15, 0.33) 0%, rgba(9, 22, 15, 0.32) 8%, rgba(9, 22, 15, 0.27) 16%, rgba(9, 22, 15, 0.27) 24%, rgba(9, 22, 15, 0.37) 32%, rgba(9, 22, 15, 0.37) 42%, rgba(9, 22, 15, 0.34) 52%, rgba(9, 22, 15, 0.44) 62%, rgba(9, 22, 15, 0.30) 72%, rgba(9, 22, 15, 0.15) 82%, rgba(9, 22, 15, 0.14) 90%, rgba(9, 22, 15, 0.14) 100%)',
    page: '#0f241a', bar: '#0f241a',
    ink: '248, 246, 237', accent: '227, 216, 160',
    button: { top: '#eee7c4', bottom: '#ddcf88', ink: '#201c09', line: '#ddcf88' },
    reading: '#132f21',
    by: 'Mohamed Jamil Latrach', unsplash: '16tahUhwOFA',
  },
  {
    id: '12', name: 'رواق دافئ', set: 'phone', mode: 'night',
    image: url(p12), thumb: url(p12t),
    focal: 'center center',
    scrim: 'linear-gradient(180deg, rgba(22, 12, 9, 0.16) 0%, rgba(22, 12, 9, 0.30) 8%, rgba(22, 12, 9, 0.26) 16%, rgba(22, 12, 9, 0.29) 24%, rgba(22, 12, 9, 0.43) 32%, rgba(22, 12, 9, 0.43) 42%, rgba(22, 12, 9, 0.34) 52%, rgba(22, 12, 9, 0.27) 62%, rgba(22, 12, 9, 0.32) 72%, rgba(22, 12, 9, 0.32) 82%, rgba(22, 12, 9, 0.18) 90%, rgba(22, 12, 9, 0.14) 100%)',
    page: '#24140f', bar: '#24140f',
    ink: '248, 242, 237', accent: '235, 194, 152',
    button: { top: '#f3d9bf', bottom: '#e7b37e', ink: '#211408', line: '#e7b37e' },
    reading: '#2f1a13',
    by: 'Muhammad Hussam Ud Din', unsplash: 'G5bRQMpfLfE',
  },
  {
    id: '14', name: 'قبة فاتحة', set: 'phone', mode: 'night',
    image: url(p14), thumb: url(p14t),
    focal: 'center center',
    scrim: 'linear-gradient(180deg, rgba(10, 18, 21, 0.14) 0%, rgba(10, 18, 21, 0.14) 8%, rgba(10, 18, 21, 0.24) 16%, rgba(10, 18, 21, 0.29) 24%, rgba(10, 18, 21, 0.43) 32%, rgba(10, 18, 21, 0.44) 42%, rgba(10, 18, 21, 0.41) 52%, rgba(10, 18, 21, 0.23) 62%, rgba(10, 18, 21, 0.28) 72%, rgba(10, 18, 21, 0.20) 82%, rgba(10, 18, 21, 0.16) 90%, rgba(10, 18, 21, 0.14) 100%)',
    page: '#111e22', bar: '#111e22',
    ink: '238, 247, 247', accent: '172, 214, 216',
    button: { top: '#cbe6e7', bottom: '#97ccce', ink: '#0d1b1c', line: '#97ccce' },
    reading: '#16262c',
    by: 'Nasser Alhamdan', unsplash: 'IYjU9VbOS9k',
  },
  {
    id: '16', name: 'باب وميدالية', set: 'phone', mode: 'night',
    image: url(p16), thumb: url(p16t),
    focal: 'center center',
    scrim: 'linear-gradient(180deg, rgba(20, 13, 11, 0.27) 0%, rgba(20, 13, 11, 0.26) 8%, rgba(20, 13, 11, 0.29) 16%, rgba(20, 13, 11, 0.23) 24%, rgba(20, 13, 11, 0.23) 32%, rgba(20, 13, 11, 0.27) 42%, rgba(20, 13, 11, 0.35) 52%, rgba(20, 13, 11, 0.46) 62%, rgba(20, 13, 11, 0.28) 72%, rgba(20, 13, 11, 0.21) 82%, rgba(20, 13, 11, 0.14) 90%, rgba(20, 13, 11, 0.14) 100%)',
    page: '#211612', bar: '#211612',
    ink: '248, 241, 237', accent: '234, 193, 169',
    button: { top: '#f0d3c2', bottom: '#e0a685', ink: '#211108', line: '#e0a685' },
    reading: '#2b1d17',
    by: 'Saad Ahmed', unsplash: '-UcbYapNQ9M',
  },
  {
    id: '19', name: 'أقواس بيضا', set: 'phone', mode: 'night',
    image: url(p19), thumb: url(p19t),
    focal: '48% center',
    scrim: 'linear-gradient(180deg, rgba(10, 12, 21, 0.14) 0%, rgba(10, 12, 21, 0.14) 8%, rgba(10, 12, 21, 0.17) 16%, rgba(10, 12, 21, 0.31) 24%, rgba(10, 12, 21, 0.46) 32%, rgba(10, 12, 21, 0.48) 42%, rgba(10, 12, 21, 0.54) 52%, rgba(10, 12, 21, 0.36) 62%, rgba(10, 12, 21, 0.26) 72%, rgba(10, 12, 21, 0.14) 82%, rgba(10, 12, 21, 0.14) 90%, rgba(10, 12, 21, 0.14) 100%)',
    page: '#111422', bar: '#111422',
    ink: '237, 239, 248', accent: '189, 199, 242',
    button: { top: '#c1cbf0', bottom: '#8396e2', ink: '#080d21', line: '#8396e2' },
    reading: '#161a2c',
    by: 'Srozan Nadzmi', unsplash: 'ZGYo0cjbNSc',
  },
  {
    id: '23', name: 'صحن النهار', set: 'wide', mode: 'day',
    image: url(p23), thumb: url(p23t),
    focal: 'center 35%',
    scrim: 'linear-gradient(180deg, rgba(240, 234, 234, 0.43) 0%, rgba(240, 234, 234, 0.57) 8%, rgba(240, 234, 234, 0.44) 16%, rgba(240, 234, 234, 0.44) 24%, rgba(240, 234, 234, 0.43) 32%, rgba(240, 234, 234, 0.49) 42%, rgba(240, 234, 234, 0.31) 52%, rgba(240, 234, 234, 0.21) 62%, rgba(240, 234, 234, 0.21) 72%, rgba(240, 234, 234, 0.21) 82%, rgba(240, 234, 234, 0.27) 90%, rgba(240, 234, 234, 0.22) 100%)',
    page: '#d8d0d2', bar: '#d8d0d2',
    ink: '22, 14, 17', quiet: '26, 17, 20', shade: '37, 36, 35', accent: '104, 42, 30',
    button: { top: '#e9c3ae', bottom: '#d29a81', ink: '#33140c', line: '#8f4633' },
    reading: '#fcf8f6',
    by: 'Yasmine Arfaoui', unsplash: 'qbvAboqHkBg',
  },
  {
    id: '18', name: 'رواق المغرب', set: 'wide', mode: 'night',
    image: url(p18), thumb: url(p18t),
    focal: 'center 45%',
    scrim: 'linear-gradient(180deg, rgba(6, 18, 24, 0.14) 0%, rgba(6, 18, 24, 0.15) 8%, rgba(6, 18, 24, 0.25) 16%, rgba(6, 18, 24, 0.39) 24%, rgba(6, 18, 24, 0.53) 32%, rgba(6, 18, 24, 0.58) 42%, rgba(6, 18, 24, 0.50) 52%, rgba(6, 18, 24, 0.56) 62%, rgba(6, 18, 24, 0.40) 72%, rgba(6, 18, 24, 0.22) 82%, rgba(6, 18, 24, 0.26) 90%, rgba(6, 18, 24, 0.14) 100%)',
    page: '#10242a', bar: '#10242a',
    ink: '250, 243, 232', accent: '244, 196, 126',
    button: { top: '#ffdca6', bottom: '#e9ae63', ink: '#211304', line: '#e9ae63' },
    reading: '#13262c',
    by: 'Saksham Vikram', unsplash: 'IQC7zTkJPJw',
  },
  {
    id: '01', name: 'غروب ومآذن', set: 'wide', mode: 'night',
    image: url(p01), thumb: url(p01t),
    focal: 'center 70%',
    scrim: 'linear-gradient(180deg, rgba(22, 11, 8, 0.15) 0%, rgba(22, 11, 8, 0.24) 8%, rgba(22, 11, 8, 0.38) 16%, rgba(22, 11, 8, 0.52) 24%, rgba(22, 11, 8, 0.67) 32%, rgba(22, 11, 8, 0.50) 42%, rgba(22, 11, 8, 0.50) 52%, rgba(22, 11, 8, 0.37) 62%, rgba(22, 11, 8, 0.41) 72%, rgba(22, 11, 8, 0.25) 82%, rgba(22, 11, 8, 0.14) 90%, rgba(22, 11, 8, 0.14) 100%)',
    page: '#25130e', bar: '#25130e',
    ink: '248, 241, 237', accent: '248, 189, 151',
    button: { top: '#f9d2b8', bottom: '#f4a571', ink: '#211208', line: '#f4a571' },
    reading: '#301812',
    by: 'Ali Arif Soydas', unsplash: 'uwzPks8CE3k',
  },
  {
    id: '07', name: 'قبة ذهبية', set: 'wide', mode: 'night',
    image: url(p07), thumb: url(p07t),
    focal: 'center 50%',
    scrim: 'linear-gradient(180deg, rgba(22, 16, 8, 0.14) 0%, rgba(22, 16, 8, 0.14) 8%, rgba(22, 16, 8, 0.14) 16%, rgba(22, 16, 8, 0.28) 24%, rgba(22, 16, 8, 0.43) 32%, rgba(22, 16, 8, 0.32) 42%, rgba(22, 16, 8, 0.14) 52%, rgba(22, 16, 8, 0.14) 62%, rgba(22, 16, 8, 0.14) 72%, rgba(22, 16, 8, 0.14) 82%, rgba(22, 16, 8, 0.14) 90%, rgba(22, 16, 8, 0.14) 100%)',
    page: '#251a0e', bar: '#251a0e',
    ink: '248, 244, 237', accent: '243, 212, 145',
    button: { top: '#f7e4ba', bottom: '#f0c975', ink: '#211908', line: '#f0c975' },
    reading: '#302212',
    by: 'Husien Bisky', unsplash: '7BJLevWXr5c',
  },
  {
    id: '08', name: 'قباب بيضا', set: 'wide', mode: 'night',
    image: url(p08), thumb: url(p08t),
    focal: 'center 55%',
    scrim: 'linear-gradient(180deg, rgba(8, 12, 22, 0.14) 0%, rgba(8, 12, 22, 0.14) 8%, rgba(8, 12, 22, 0.18) 16%, rgba(8, 12, 22, 0.32) 24%, rgba(8, 12, 22, 0.47) 32%, rgba(8, 12, 22, 0.33) 42%, rgba(8, 12, 22, 0.33) 52%, rgba(8, 12, 22, 0.35) 62%, rgba(8, 12, 22, 0.32) 72%, rgba(8, 12, 22, 0.32) 82%, rgba(8, 12, 22, 0.32) 90%, rgba(8, 12, 22, 0.38) 100%)',
    page: '#0e1525', bar: '#0e1525',
    ink: '248, 244, 237', accent: '242, 210, 146',
    button: { top: '#f7e3bb', bottom: '#eec677', ink: '#211808', line: '#eec677' },
    reading: '#121b30',
    by: 'Kevin Olson', unsplash: 'WPwA0PiMZoI',
  },
  {
    id: '10', name: 'بلاط منقوش', set: 'wide', mode: 'night',
    image: url(p10), thumb: url(p10t),
    focal: '45% 45%',
    scrim: 'linear-gradient(180deg, rgba(9, 21, 21, 0.14) 0%, rgba(9, 21, 21, 0.23) 8%, rgba(9, 21, 21, 0.37) 16%, rgba(9, 21, 21, 0.52) 24%, rgba(9, 21, 21, 0.55) 32%, rgba(9, 21, 21, 0.38) 42%, rgba(9, 21, 21, 0.20) 52%, rgba(9, 21, 21, 0.14) 62%, rgba(9, 21, 21, 0.14) 72%, rgba(9, 21, 21, 0.14) 82%, rgba(9, 21, 21, 0.14) 90%, rgba(9, 21, 21, 0.14) 100%)',
    page: '#0f2423', bar: '#0f2423',
    ink: '248, 245, 237', accent: '226, 209, 162',
    button: { top: '#ede2c5', bottom: '#dac58b', ink: '#1f190a', line: '#dac58b' },
    reading: '#142e2e',
    by: 'Le Mucky', unsplash: 'mlrvFH9VNZk',
  },
  {
    id: '15', name: 'أبيض وأسود', set: 'wide', mode: 'night',
    image: url(p15), thumb: url(p15t),
    focal: 'center 55%',
    scrim: 'linear-gradient(180deg, rgba(14, 15, 16, 0.14) 0%, rgba(14, 15, 16, 0.14) 8%, rgba(14, 15, 16, 0.14) 16%, rgba(14, 15, 16, 0.18) 24%, rgba(14, 15, 16, 0.24) 32%, rgba(14, 15, 16, 0.18) 42%, rgba(14, 15, 16, 0.26) 52%, rgba(14, 15, 16, 0.44) 62%, rgba(14, 15, 16, 0.38) 72%, rgba(14, 15, 16, 0.23) 82%, rgba(14, 15, 16, 0.14) 90%, rgba(14, 15, 16, 0.14) 100%)',
    page: '#18191b', bar: '#18191b',
    ink: '241, 242, 244', accent: '196, 199, 206',
    button: { top: '#d5d7dd', bottom: '#abb0ba', ink: '#121416', line: '#abb0ba' },
    reading: '#1f2023',
    by: 'Ronan Furuta', unsplash: '3wLOZ2Wbr8A',
  },
  {
    id: '20', name: 'انعكاس بنفسجي', set: 'wide', mode: 'night',
    image: url(p20), thumb: url(p20t),
    focal: 'center 45%',
    scrim: 'linear-gradient(180deg, rgba(9, 8, 23, 0.14) 0%, rgba(9, 8, 23, 0.14) 8%, rgba(9, 8, 23, 0.14) 16%, rgba(9, 8, 23, 0.14) 24%, rgba(9, 8, 23, 0.15) 32%, rgba(9, 8, 23, 0.29) 42%, rgba(9, 8, 23, 0.37) 52%, rgba(9, 8, 23, 0.19) 62%, rgba(9, 8, 23, 0.14) 72%, rgba(9, 8, 23, 0.14) 82%, rgba(9, 8, 23, 0.14) 90%, rgba(9, 8, 23, 0.14) 100%)',
    page: '#0f0d26', bar: '#0f0d26',
    ink: '239, 237, 248', accent: '203, 193, 255',
    button: { top: '#c6baf7', bottom: '#8e75f0', ink: '#0d0821', line: '#8e75f0' },
    reading: '#141132',
    by: 'Tobias Fischer', unsplash: 'R7phuj5LMxo',
  },
  {
    id: '21', name: 'قباب الغروب', set: 'wide', mode: 'night',
    image: url(p21), thumb: url(p21t),
    focal: 'center 35%',
    scrim: 'linear-gradient(180deg, rgba(17, 11, 19, 0.15) 0%, rgba(17, 11, 19, 0.29) 8%, rgba(17, 11, 19, 0.43) 16%, rgba(17, 11, 19, 0.58) 24%, rgba(17, 11, 19, 0.72) 32%, rgba(17, 11, 19, 0.54) 42%, rgba(17, 11, 19, 0.36) 52%, rgba(17, 11, 19, 0.18) 62%, rgba(17, 11, 19, 0.14) 72%, rgba(17, 11, 19, 0.14) 82%, rgba(17, 11, 19, 0.14) 90%, rgba(17, 11, 19, 0.14) 100%)',
    page: '#1c1320', bar: '#1c1320',
    ink: '248, 240, 237', accent: '253, 184, 156',
    button: { top: '#fbcbb6', bottom: '#f7976e', ink: '#211008', line: '#f7976e' },
    reading: '#24192a',
    by: 'Usama Sher Khan', unsplash: 'fF8ZCHdYogg',
  },
  {
    id: '24', name: 'أعمدة حجر', set: 'wide', mode: 'night',
    image: url(p24), thumb: url(p24t),
    focal: 'center 55%',
    scrim: 'linear-gradient(180deg, rgba(10, 15, 21, 0.15) 0%, rgba(10, 15, 21, 0.29) 8%, rgba(10, 15, 21, 0.43) 16%, rgba(10, 15, 21, 0.58) 24%, rgba(10, 15, 21, 0.70) 32%, rgba(10, 15, 21, 0.52) 42%, rgba(10, 15, 21, 0.38) 52%, rgba(10, 15, 21, 0.36) 62%, rgba(10, 15, 21, 0.24) 72%, rgba(10, 15, 21, 0.21) 82%, rgba(10, 15, 21, 0.27) 90%, rgba(10, 15, 21, 0.14) 100%)',
    page: '#101923', bar: '#101923',
    ink: '248, 240, 237', accent: '238, 189, 164',
    button: { top: '#f3d0bf', bottom: '#e7a17e', ink: '#211008', line: '#e7a17e' },
    reading: '#15202d',
    by: 'Zoe', unsplash: 'ikCCb-OQxsA',
  },
];

export type Solid = {
  id: string;
  name: string;
  mode: PhotoMode;
  /** the page, the browser's bars and the thumbnail */
  colour: string;
};

export const SOLIDS: readonly Solid[] = [
  { id: 'cream', name: 'كريمي سادة', mode: 'day', colour: '#e9ecdd' },
  { id: 'navy', name: 'كحلي سادة', mode: 'night', colour: '#0b1226' },
];

export const PHOTOS_KEY = 'sohba.photos';

/** what the person keeps: one day and one night background per set. none = the original look */
export type PhotoChoice = Record<PhotoSet, Partial<Record<PhotoMode, string>>>;

export const NO_PHOTOS: PhotoChoice = { phone: {}, wide: {} };

export const photoById = (id: string | undefined) => PHOTOS.find((p) => p.id === id);
export const solidById = (id: string | undefined) => SOLIDS.find((s) => s.id === id);

/** the stored value, whatever it holds: only ids that exist and fit their place survive */
export function parsePhotoChoice(raw: string | null): PhotoChoice {
  const out: PhotoChoice = { phone: {}, wide: {} };
  let v: unknown;
  try {
    v = JSON.parse(raw ?? '');
  } catch {
    return out;
  }
  for (const set of ['phone', 'wide'] as const) {
    for (const mode of ['day', 'night'] as const) {
      const id = (v as Partial<Record<PhotoSet, Partial<Record<PhotoMode, unknown>>>> | null)?.[set]?.[mode];
      if (typeof id !== 'string') continue;
      const p = photoById(id);
      // a solid colour has no set of its own: it fits both
      if ((p && p.set === set && p.mode === mode) || solidById(id)?.mode === mode) out[set][mode] = id;
    }
  }
  return out;
}

const rgb = (c: Rgb) => `rgb(${c})`;
const rgba = (c: Rgb, a: number) => `rgba(${c}, ${a})`;

/** toward white, for the lighter steps of a night accent */
const lift = (c: Rgb, t: number) => c.split(',').map((n) => Math.round(Number(n) + (255 - Number(n)) * t)).join(', ');

// the selection ring of a glass control keeps the skin's own accent, so the
// glass of a photo theme stays the skin's glass to the last value
const RING: Record<PhotoMode, string> = { day: '#6f5410', night: '#f0cf9a' };

function tokens(p: Photo): Record<string, string> {
  const shared = {
    '--th-page': p.page,
    '--read-surface': p.reading,
    '--th-ink': rgb(p.ink),
    '--th-accent': rgb(p.accent),
    '--ring': RING[p.mode],
    '--focus': rgb(p.accent),
    '--accent-btn-top': p.button.top,
    '--accent-btn-bottom': p.button.bottom,
    '--accent-btn-ink': p.button.ink,
    '--accent-btn-line': p.button.line,
    // the app's gold fills (selected chips, the avatar) take the photo's accent
    '--fill-top': p.button.top,
    '--fill-bottom': p.button.bottom,
  };
  if (p.mode === 'day') {
    return {
      ...shared,
      '--th-ink-2': rgba(p.ink, 0.8),
      '--day-rgb': p.ink,
      '--quiet-rgb': p.quiet ?? p.ink,
      '--deep-accent': rgb(p.accent),
      '--field-ink': rgb(p.ink),
      ...(p.shade ? { '--top-shade': p.shade } : {}),
    };
  }
  const soft = lift(p.accent, 0.5);
  const bright = lift(p.accent, 0.68);
  const onFill = p.button.ink.replace(/^#(..)(..)(..)$/, (_, r, g, b) => [r, g, b].map((h) => parseInt(h, 16)).join(', '));
  return {
    ...shared,
    // small grey text over a photo needs nearly the full ink: each place keeps
    // one alpha, a touch under solid, instead of its own faded one
    '--flat': '0.94',
    '--t-inverse': onFill,
    '--t-on-gold': onFill,
    '--th-ink-2': rgba(p.ink, 0.76),
    '--ink': rgb(p.ink),
    '--ink-2': rgba(p.ink, 0.84),
    '--t-ink': p.ink,
    '--t-read': p.ink,
    '--t-title': p.ink,
    '--t-sky': p.ink,
    '--t-accent': p.accent,
    '--t-gold': p.accent,
    '--t-num': p.accent,
    '--t-soft': soft,
    '--t-turn': soft,
    '--t-bright': bright,
    '--t-hover': bright,
    '--t-lit': bright,
  };
}

const MEDIA: Record<PhotoSet, string> = { phone: '(max-width: 1024px)', wide: 'not all and (max-width: 1024px)' };

// one flat colour in place of everything the skin lays behind the page: its
// photo, its scrim, the grain and the installed app's shade at the top. the
// skin's own ink, accent and glass are left alone
function solidCss(s: Solid, set: PhotoSet): string {
  const on = `body[data-theme="${s.mode}"][data-solid-${set}="${s.id}"]`;
  return [
    `@media ${MEDIA[set]}{`,
    // night: the framework's 404 page writes black on <body>. the app's own ink,
    // as app.css has it, so no other screen changes
    `${on}{--th-page:${s.colour};background:${s.colour}${s.mode === 'night' ? ';color:rgba(var(--t-ink),var(--flat,1))' : ''}}`,
    `${on}[data-route="/quran"]{background:${s.colour}}`,
    `${on} .app-atmo{background:${s.colour}}`,
    `${on} .app-grain{display:none}`,
    // only the day skin shades the top; the stuck bar reads the same token
    s.mode === 'day' && set === 'phone' ? `${on} .app-mobile .mock-body{--top-fade:none}` : '',
    `}`,
  ].join('');
}

/** one block per photo, behind its breakpoint. a browser fetches the image of the rule that matches and no other */
export function photoCss(photos: readonly Photo[] = PHOTOS): string {
  const solids = SOLIDS.flatMap((s) => (['phone', 'wide'] as const).map((set) => solidCss(s, set)));
  const blocks = photos
    .map((p) => {
      const on = `body[data-theme="${p.mode}"][data-photo-${p.set}="${p.id}"]`;
      const vars = Object.entries(tokens(p)).map(([k, v]) => `${k}:${v}`).join(';');
      return [
        `@media ${MEDIA[p.set]}{`,
        `${on}{${vars};background:${p.page}}`,
        `${on}[data-route="/quran"]{background:${p.page}}`,
        `${on} .app-atmo{background-color:${p.page};background-image:${p.scrim},url("${p.image}");background-size:cover,cover;background-position:center,${p.focal};background-repeat:no-repeat,no-repeat}`,
        // glass is for cards: long reading sits on a solid surface
        `${on}[data-route="/adhkar"] .adhkar-card{background:${p.reading};-webkit-backdrop-filter:none;backdrop-filter:none}`,
        // the day card's sun arc runs behind the small prayer times: lighter over a photo
        p.mode === 'day' ? `${on} .hero-sky .sky-arc path{stroke-opacity:.5}` : '',
        // «جمعة» in the accent reads under 4.5 over some photos: the softer step
        p.mode === 'night' ? `${on} .desk-wtag.is-soft{color:rgb(var(--t-soft))}` : '',
        // the chosen face's small print sits on a tinted fill: the ink whole
        p.mode === 'night' ? `${on} .set-font.is-on{--flat:1}` : '',
        `}`,
      ].join('');
    });
  return [...blocks, ...solids].join('\n');
}
