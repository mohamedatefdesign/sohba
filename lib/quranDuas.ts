// duas from the Quran, by reference only: the verses come from the app's own text
// (public/quran), whole, never cut.
// the choice of places is not ours: it is the Quranic part of «الدعاء من الكتاب
// والسنة» by د. سعيد بن علي بن وهف القحطاني, in the book's order, with its own
// numbers (`k`). generated from the book, compared between two editions of it.
export const QURAN_DUAS_SOURCE = {
  book: 'الدعاء من الكتاب والسنة',
  author: 'د. سعيد بن علي بن وهف القحطاني',
  url: 'https://binwahaf.com/ar/audio-book-lesson/1638/',
};

export type AyahRange = { k: number; surah: number; from: number; to: number };

export const QURAN_DUAS: AyahRange[] = [
  { k: 1, surah: 1, from: 1, to: 7 },
  { k: 2, surah: 2, from: 127, to: 127 },
  { k: 3, surah: 2, from: 128, to: 128 },
  { k: 4, surah: 2, from: 201, to: 201 },
  { k: 5, surah: 2, from: 285, to: 285 },
  { k: 6, surah: 2, from: 286, to: 286 },
  { k: 7, surah: 3, from: 8, to: 8 },
  { k: 8, surah: 3, from: 16, to: 16 },
  { k: 9, surah: 3, from: 38, to: 38 },
  { k: 10, surah: 3, from: 53, to: 53 },
  { k: 11, surah: 3, from: 147, to: 147 },
  { k: 12, surah: 3, from: 191, to: 194 },
  { k: 13, surah: 5, from: 83, to: 83 },
  { k: 14, surah: 7, from: 23, to: 23 },
  { k: 15, surah: 7, from: 47, to: 47 },
  { k: 16, surah: 7, from: 155, to: 156 },
  { k: 17, surah: 9, from: 129, to: 129 },
  { k: 18, surah: 10, from: 85, to: 86 },
  { k: 19, surah: 11, from: 47, to: 47 },
  { k: 20, surah: 12, from: 101, to: 101 },
  { k: 21, surah: 14, from: 35, to: 35 },
  { k: 22, surah: 14, from: 40, to: 40 },
  { k: 23, surah: 14, from: 41, to: 41 },
  { k: 24, surah: 18, from: 10, to: 10 },
  { k: 25, surah: 20, from: 25, to: 28 },
  { k: 26, surah: 20, from: 114, to: 114 },
  { k: 27, surah: 21, from: 87, to: 87 },
  { k: 28, surah: 21, from: 89, to: 89 },
  { k: 29, surah: 23, from: 97, to: 98 },
  { k: 30, surah: 23, from: 109, to: 109 },
  { k: 31, surah: 23, from: 118, to: 118 },
  { k: 32, surah: 25, from: 65, to: 66 },
  { k: 33, surah: 25, from: 74, to: 74 },
  { k: 34, surah: 26, from: 83, to: 85 },
  { k: 35, surah: 26, from: 87, to: 89 },
  { k: 36, surah: 27, from: 19, to: 19 },
  { k: 37, surah: 28, from: 16, to: 16 },
  { k: 38, surah: 28, from: 21, to: 21 },
  { k: 39, surah: 28, from: 22, to: 22 },
  { k: 40, surah: 28, from: 24, to: 24 },
  { k: 41, surah: 29, from: 30, to: 30 },
  { k: 42, surah: 37, from: 100, to: 100 },
  { k: 43, surah: 46, from: 15, to: 15 },
  { k: 44, surah: 59, from: 10, to: 10 },
  { k: 45, surah: 60, from: 4, to: 4 },
  { k: 46, surah: 60, from: 5, to: 5 },
  { k: 47, surah: 66, from: 8, to: 8 },
  { k: 48, surah: 71, from: 28, to: 28 },
];
