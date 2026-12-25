// topics: named lists of chapters that already exist, by slug. nothing is copied:
// the text, the counts and the sound stay in data/adhkar-full.json and are read
// in the chapter's own reader. a topic is listed only where the chapters really
// cover it; the rest waits for a reviewer (docs/REVIEW_PACK_AR.md).
import { CHAPTER_LIST, type Chapter, type ChapterGroup } from './adhkarChapters';
import { matches } from './search';

export const TOPIC_GROUPS = [
  { id: 'salah', label: 'الصلاة' },
  { id: 'daily', label: 'اليوم والليلة' },
  { id: 'hard', label: 'الشدة والمرض' },
  { id: 'dhikr', label: 'الذكر' },
  { id: 'travel', label: 'السفر والحج' },
] as const;

export type Topic = {
  slug: string;
  title: string;
  group: (typeof TOPIC_GROUPS)[number]['id'];
  /** other words someone may type for it */
  words: string[];
  /** chapter slugs, in the order the page lists them */
  chapters: string[];
};

const inGroups = (...groups: ChapterGroup[]) => CHAPTER_LIST.filter((c) => groups.includes(c.group)).map((c) => c.slug);

export const TOPICS: Topic[] = [
  {
    slug: 'in-salah', title: 'أذكار الصلاة', group: 'salah', words: ['أدعية الصلاة', 'ركوع', 'سجود', 'استفتاح', 'تشهد'],
    chapters: ['opening-prayer', 'ruku', 'rising-from-ruku', 'sujud', 'between-sujud', 'sujud-tilawah', 'tashahhud', 'salawat-after-tashahhud', 'before-taslim', 'qunut', 'waswasa-in-salah'],
  },
  { slug: 'after-salah', title: 'أذكار بعد الصلاة', group: 'salah', words: ['ختام الصلاة', 'بعد السلام', 'الوتر'], chapters: ['after-salah', 'after-witr'] },
  { slug: 'sleep-waking', title: 'النوم والاستيقاظ', group: 'daily', words: ['أذكار النوم', 'أحلام', 'قلق', 'الصحيان'], chapters: ['sleep', 'turning-at-night', 'night-fear', 'dreams', 'waking'] },
  { slug: 'misc', title: 'أذكار متنوعة', group: 'daily', words: ['البيت', 'المسجد', 'الأكل', 'اللبس', 'الوضوء', 'آداب'], chapters: inGroups('wudu', 'home', 'food', 'people') },
  { slug: 'hardship', title: 'الهم والكرب وتيسير الأمور', group: 'hard', words: ['الحزن', 'الضيق', 'الدين', 'التيسير', 'الفرج'], chapters: ['worry', 'distress', 'difficulty', 'debt', 'when-overcome'] },
  { slug: 'sickness', title: 'أدعية المرض', group: 'hard', words: ['المريض', 'الشفاء', 'الوجع', 'عيادة'], chapters: ['visiting-sick', 'virtue-of-visiting-sick', 'sick-without-hope', 'body-pain'] },
  {
    slug: 'deceased', title: 'الميت والمصيبة', group: 'hard', words: ['أدعية المتوفى', 'الجنازة', 'العزاء', 'القبر', 'وفاة'],
    chapters: ['talqin', 'calamity', 'closing-eyes', 'funeral-prayer', 'funeral-prayer-child', 'condolence', 'lowering-into-grave', 'after-burial', 'visiting-graves'],
  },
  { slug: 'istighfar', title: 'الاستغفار والتوبة', group: 'dhikr', words: ['ذنب', 'المغفرة'], chapters: ['istighfar', 'after-sin'] },
  { slug: 'tasbih', title: 'التسبيح والتحميد', group: 'dhikr', words: ['تسابيح', 'الحمد', 'التهليل', 'التكبير', 'الثناء'], chapters: ['virtue-of-tasbih', 'how-the-prophet-counted'] },
  {
    slug: 'travel', title: 'أدعية السفر', group: 'travel', words: ['المسافر', 'الركوب', 'الطريق'],
    chapters: ['riding', 'travel', 'entering-town', 'mount-stumbles', 'traveller-for-resident', 'resident-for-traveller', 'travel-takbir', 'travel-at-dawn', 'stopping-on-the-way', 'returning-home'],
  },
  // the duas that are in the data, and nothing about how or when the rites are done
  { slug: 'hajj-umrah', title: 'أدعية الحج والعمرة', group: 'travel', words: ['التلبية', 'الطواف', 'السعي', 'عرفة', 'الإحرام'], chapters: inGroups('hajj') },
];

/** the two lists whose texts are not adhkar chapters, each with its own page */
export const TEXT_LISTS = [
  { href: '/quran-duas', title: 'أدعية من القرآن', words: ['ربنا', 'رب', 'آيات الدعاء'] },
  { href: '/hadith-duas', title: 'أدعية من الصحيحين', words: ['أدعية النبي', 'البخاري', 'مسلم', 'السنة'] },
];

export const topicHref = (slug: string) => `/topics/${slug}`;

export const topicBySlug = (slug: string) => TOPICS.find((t) => t.slug === slug);

export function chaptersOf(topic: Topic): Chapter[] {
  return topic.chapters.map((slug) => CHAPTER_LIST.find((c) => c.slug === slug)!);
}

export const findTopics = (q: string) => TOPICS.filter((t) => matches(q, t.title, ...t.words));
