// every section of the app, once. the all-sections page, the home grid, the wide
// sidebar and search all read this list: a new section is one new entry here.
// a section that does not exist yet is not listed.
import {
  IconAdhkar, IconClock, IconFriday, IconHadith, IconHome, IconMore, IconPlay, IconQuran, IconRadio, IconRamadan, IconSabha, IconSettings, IconSources, IconWird,
} from '@/components/icons';

export type GroupId = 'worship' | 'media' | 'season' | 'app';

/** the groups of the all-sections page, in the order it shows them */
export const GROUPS: { id: GroupId; label: string }[] = [
  { id: 'worship', label: 'العبادة' },
  { id: 'media', label: 'قراءة واستماع' },
  { id: 'season', label: 'المواسم' },
  { id: 'app', label: 'التطبيق' },
];

export type Section = {
  id: string;
  /** the name on the all-sections page, the home grid and search */
  name: string;
  /** the sidebar's name, where it has always been a different one */
  side?: string;
  note: string;
  Icon: (p: { className?: string }) => React.ReactNode;
  href: string;
  group: GroupId;
  /** other words someone may type for it */
  words: string[];
  /** shown in the home grid: sections the tab bar does not already hold */
  quick?: true;
  /** a page reached from inside another section: search finds it, the lists do not show it */
  under?: string;
};

// the order is the sidebar's order
export const SECTIONS: Section[] = [
  { id: 'home', name: 'الرئيسية', note: 'الصلاة الجاية وورد النهاردة', Icon: IconHome, href: '/', group: 'app', words: ['البداية'] },
  { id: 'wird', name: 'الورد', note: 'القرآن والأذكار والتسبيح وتقدّم اليوم', Icon: IconWird, href: '/wird', group: 'worship', words: ['ختمة', 'ورد اليوم'], quick: true },
  { id: 'adhkar', name: 'الأذكار', note: '١٣٢ بابًا من حصن المسلم', Icon: IconAdhkar, href: '/adhkar', group: 'worship', words: ['حصن المسلم', 'أدعية', 'دعاء'], quick: true },
  { id: 'topics', name: 'أدعية وأذكار حسب الموضوع', side: 'حسب الموضوع', note: 'أبواب مجموعة حسب الموضوع، وأدعية من القرآن والصحيحين', Icon: IconAdhkar, href: '/topics', group: 'worship', words: ['مواضيع', 'أقسام الأذكار'] },
  { id: 'quran-duas', name: 'أدعية من القرآن', note: 'آيات من المصحف', Icon: IconQuran, href: '/quran-duas', group: 'worship', words: ['ربنا', 'دعاء'], under: '/topics' },
  { id: 'hadith-duas', name: 'أدعية من الصحيحين', note: 'أحاديث من البخاري ومسلم', Icon: IconHadith, href: '/hadith-duas', group: 'worship', words: ['أدعية النبي', 'دعاء'], under: '/topics' },
  { id: 'sabha', name: 'السبحة', note: 'عدّاد التسبيح لوحده', Icon: IconSabha, href: '/sabha', group: 'worship', words: ['تسبيح', 'مسبحة', 'عداد'], quick: true },
  { id: 'quran', name: 'القرآن', side: 'المصحف', note: 'المصحف كامل، ١١٤ سورة', Icon: IconQuran, href: '/quran', group: 'worship', words: ['مصحف', 'سورة', 'قراءة'] },
  { id: 'listen', name: 'استماع', note: 'تلاوة السور بصوت القارئ اللي تختاره', Icon: IconPlay, href: '/listen', group: 'media', words: ['تلاوة', 'قارئ', 'صوت', 'قرآن'] },
  { id: 'times', name: 'المواقيت', note: 'مواقيت الصلاة والأسبوع', Icon: IconClock, href: '/times', group: 'worship', words: ['صلاة', 'أذان', 'الفجر'] },
  { id: 'hadith', name: 'الحديث', note: '٩ مجموعات حديثية، وفيها بحث', Icon: IconHadith, href: '/hadith', group: 'media', words: ['السنة', 'البخاري', 'مسلم', 'أحاديث'], quick: true },
  { id: 'friday', name: 'يوم الجمعة', side: 'الجمعة', note: 'خطة اليوم واللي عليك فيه', Icon: IconFriday, href: '/friday', group: 'season', words: ['الكهف'], quick: true },
  { id: 'ramadan', name: 'رمضان', note: 'مواعيد الشهر يوم بيوم', Icon: IconRamadan, href: '/ramadan', group: 'season', words: ['صيام', 'إمساكية', 'الإفطار', 'السحور'], quick: true },
  { id: 'radio', name: 'البث الحي', note: 'قنوات مباشرة وإذاعات', Icon: IconRadio, href: '/radio', group: 'media', words: ['راديو', 'إذاعة', 'قنوات', 'مباشر'], quick: true },
  { id: 'sources', name: 'مصادر دينية', note: 'sunnah.com وويكي مصدر وquran.com والشاملة', Icon: IconSources, href: '/sources', group: 'app', words: ['مراجع', 'مواقع'], quick: true },
  { id: 'settings', name: 'الإعدادات', note: 'المدينة والأذان والخط والمظهر', Icon: IconSettings, href: '/settings', group: 'app', words: ['ضبط', 'ثيم', 'المظهر', 'المدينة', 'الخط'] },
];

/** the page that lists them all: it is the list, so it is not in it */
export const ALL_SECTIONS = { href: '/more', name: 'كل الأقسام', tab: 'الأقسام', Icon: IconMore };

/** what the all-sections page and the sidebar show */
export const LISTED = SECTIONS.filter((s) => !s.under);

export const sectionByHref = (href: string) => SECTIONS.find((s) => s.href === href);
