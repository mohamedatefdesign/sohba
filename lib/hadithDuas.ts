// duas from the two Sahihs, by reference only: the hadith is shown whole, as the
// app's own collection has it.
// the choice is not ours: the second part of «الدعاء من الكتاب والسنة» (رسالة
// الحرمين edition), which gives collection and number in its notes. only the
// entries the book takes from al-Bukhari or Muslim, not marked as adapted from a
// hadith, whose words stand whole in the app's text and whose number was matched
// on sunnah.com. `k` is the book's number, `n` the app's own, `ref` sunnah.com's.
export const HADITH_DUAS_SOURCE = {
  book: 'الدعاء من الكتاب والسنة',
  author: 'د. سعيد بن علي بن وهف القحطاني',
  url: 'https://risala.prh.gov.sa/ar/content/208',
};

export type HadithDua = { k: number; slug: 'bukhari' | 'muslim'; chapter: string; n: number; ref: string };

export const HADITH_DUAS: HadithDua[] = [
  { k: 56, slug: 'muslim', chapter: '48', n: 6873, ref: '2706a' },
  { k: 58, slug: 'muslim', chapter: '48', n: 6903, ref: '2720' },
  { k: 59, slug: 'muslim', chapter: '48', n: 6904, ref: '2721a' },
  { k: 60, slug: 'muslim', chapter: '48', n: 6906, ref: '2722' },
  { k: 62, slug: 'muslim', chapter: '49', n: 6944, ref: '2739' },
  { k: 63, slug: 'muslim', chapter: '48', n: 6895, ref: '2716a' },
  { k: 65, slug: 'muslim', chapter: '48', n: 6921, ref: '2730a' },
  { k: 69, slug: 'muslim', chapter: '46', n: 6751, ref: '2654' },
  { k: 128, slug: 'muslim', chapter: '48', n: 6850, ref: '2696' },
  { k: 140, slug: 'bukhari', chapter: '80', n: 6363, ref: '6363' },
  { k: 145, slug: 'muslim', chapter: '1', n: 518, ref: '214' },
];
