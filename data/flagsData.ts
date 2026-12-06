import type {
  FlagsAnswerMode,
  FlagsCategoryId,
  FlagsQuestion,
  FlagsSettings,
} from '../types/game';

export interface FlagBankEntry {
  id: string;
  code: string;
  nameAr: string;
  acceptedAliases: string[];
  region: 'arab' | 'world';
  continent: string;
  capital: string;
  difficulty: 'easy' | 'medium' | 'hard';
  challenging?: boolean;
  fact: string;
}

export interface FlagsCategoryOption {
  id: FlagsCategoryId;
  label: string;
}

export interface FlagsAnswerModeOption {
  id: FlagsAnswerMode;
  label: string;
}

export const FLAGS_CATEGORIES: FlagsCategoryOption[] = [
  { id: 'all', label: 'متنوع / الكل' },
  { id: 'arab', label: 'أعلام عربية' },
  { id: 'world', label: 'أعلام عالمية' },
  { id: 'challenging', label: 'متشابهة وصعبة' },
];

export const FLAGS_ANSWER_MODES: FlagsAnswerModeOption[] = [
  { id: 'choices', label: 'اختيارات سريعة' },
  { id: 'typing', label: 'كتابة سريعة' },
  { id: 'mixed', label: 'متنوع (مختلط)' },
];

export const DEFAULT_FLAGS_SETTINGS: FlagsSettings = {
  totalRounds: 10,
  questionDurationSec: 20,
  category: 'all',
  answerMode: 'choices',
  speedBonus: true,
};

export function normalizeFlagsCategoryId(val: unknown): FlagsCategoryId {
  if (val === 'arab' || val === 'world' || val === 'challenging' || val === 'all') {
    return val;
  }
  return DEFAULT_FLAGS_SETTINGS.category;
}

export function normalizeFlagsAnswerMode(val: unknown): FlagsAnswerMode {
  if (val === 'choices' || val === 'typing' || val === 'mixed') {
    return val;
  }
  return DEFAULT_FLAGS_SETTINGS.answerMode;
}

export function getFlagsCategoryLabel(category: FlagsCategoryId): string {
  return FLAGS_CATEGORIES.find((c) => c.id === category)?.label ?? 'متنوع / الكل';
}

export function getFlagsAnswerModeLabel(mode: FlagsAnswerMode): string {
  return FLAGS_ANSWER_MODES.find((m) => m.id === mode)?.label ?? 'اختيارات سريعة';
}

export const FLAGS_BANK: FlagBankEntry[] = [
  // ---------- Arab Countries (22) ----------
  {
    id: 'flag_sa',
    code: 'sa',
    nameAr: 'السعودية',
    acceptedAliases: ['المملكة العربية السعودية', 'السعوديه', 'سعودية'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'الرياض',
    difficulty: 'easy',
    fact: 'يحمل العلم السعودي شهادة التوحيد والسيف على خلفية خضراء داكنة، ولا يُنكّس أبداً.',
  },
  {
    id: 'flag_eg',
    code: 'eg',
    nameAr: 'مصر',
    acceptedAliases: ['جمهورية مصر العربية', 'مصر العربية'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'القاهرة',
    difficulty: 'easy',
    fact: 'يتوسط العلم المصري نسر صلاح الدين الذهبي بين الأحمر والأبيض والأسود.',
  },
  {
    id: 'flag_ae',
    code: 'ae',
    nameAr: 'الإمارات',
    acceptedAliases: ['الامارات', 'الإمارات العربية المتحدة', 'الامارات العربيه المتحده'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'أبوظبي',
    difficulty: 'easy',
    challenging: true,
    fact: 'يتكون من ألوان الوحدة العربية الأربعة مع شريط أحمر عمودي عند السارية.',
  },
  {
    id: 'flag_kw',
    code: 'kw',
    nameAr: 'الكويت',
    acceptedAliases: ['دولة الكويت', 'كويت'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'مدينة الكويت',
    difficulty: 'easy',
    challenging: true,
    fact: 'يتميز بشبه منحرف أسود عند السارية وثلاثة أشرطة أفقية أخضر وأبيض وأحمر.',
  },
  {
    id: 'flag_qa',
    code: 'qa',
    nameAr: 'قطر',
    acceptedAliases: ['دولة قطر'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'الدوحة',
    difficulty: 'easy',
    challenging: true,
    fact: 'يحتوي على ٩ رؤوس مثلثة بيضاء تفصل بين الأبيض والعنابي وهو الأطول نسبةً للعرض.',
  },
  {
    id: 'flag_bh',
    code: 'bh',
    nameAr: 'البحرين',
    acceptedAliases: ['مملكة البحرين', 'بحرين'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'المنامة',
    difficulty: 'medium',
    challenging: true,
    fact: 'يفصل اللون الأبيض عن الأحمر ٥ مثلثات تمثل أركان الإسلام الخمسة.',
  },
  {
    id: 'flag_om',
    code: 'om',
    nameAr: 'عُمان',
    acceptedAliases: ['عمان', 'سلطنة عمان', 'سلطنة عُمان'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'مسقط',
    difficulty: 'medium',
    fact: 'يحمل شعار السلطنة (الخنجر والسيفان) في الزاوية العليا الحمراء.',
  },
  {
    id: 'flag_jo',
    code: 'jo',
    nameAr: 'الأردن',
    acceptedAliases: ['الاردن', 'المملكة الأردنية الهاشمية', 'اردن'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'عمّان',
    difficulty: 'easy',
    challenging: true,
    fact: 'يتوسط المثلث الأحمر نجمة سباعية بيضاء ترمز إلى السبع المثاني.',
  },
  {
    id: 'flag_ps',
    code: 'ps',
    nameAr: 'فلسطين',
    acceptedAliases: ['دولة فلسطين'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'القدس',
    difficulty: 'easy',
    challenging: true,
    fact: 'يتألف من ثلاثة أشرطة أفقية أسود وأبيض وأخضر يتقدمها مثلث أحمر عند السارية.',
  },
  {
    id: 'flag_lb',
    code: 'lb',
    nameAr: 'لبنان',
    acceptedAliases: ['الجمهورية اللبنانية'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'بيروت',
    difficulty: 'easy',
    fact: 'تتوسط الشريط الأبيض شجرة الأرز الخضراء رمز الخلود والصمود.',
  },
  {
    id: 'flag_sy',
    code: 'sy',
    nameAr: 'سوريا',
    acceptedAliases: ['سورية', 'الجمهورية العربية السورية'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'دمشق',
    difficulty: 'easy',
    challenging: true,
    fact: 'يتوسط الشريط الأبيض نجمتان خضراوان خماسيتان.',
  },
  {
    id: 'flag_iq',
    code: 'iq',
    nameAr: 'العراق',
    acceptedAliases: ['جمهورية العراق', 'عراق'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'بغداد',
    difficulty: 'easy',
    challenging: true,
    fact: 'يتوسطه عبارة «الله أكبر» بالخط الكوفي الأخضر بين الأحمر والأسود.',
  },
  {
    id: 'flag_ye',
    code: 'ye',
    nameAr: 'اليمن',
    acceptedAliases: ['الجمهورية اليمنية', 'يمن'],
    region: 'arab',
    continent: 'آسيا',
    capital: 'صنعاء',
    difficulty: 'easy',
    challenging: true,
    fact: 'ثلاثة أشرطة أفقية (أحمر وأبيض وأسود) بدون أي رموز في الوسط.',
  },
  {
    id: 'flag_sd',
    code: 'sd',
    nameAr: 'السودان',
    acceptedAliases: ['جمهورية السودان', 'سودان'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'الخرطوم',
    difficulty: 'medium',
    challenging: true,
    fact: 'أشرطة أحمر وأبيض وأسود مع مثلث أخضر عند السارية.',
  },
  {
    id: 'flag_ma',
    code: 'ma',
    nameAr: 'المغرب',
    acceptedAliases: ['المملكة المغربية', 'مغرب'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'الرباط',
    difficulty: 'easy',
    fact: 'خلفية حمراء تتوسطها نجمة خماسية خضراء متشابكة.',
  },
  {
    id: 'flag_dz',
    code: 'dz',
    nameAr: 'الجزائر',
    acceptedAliases: ['الجمهورية الجزائرية', 'جزائر'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'الجزائر',
    difficulty: 'easy',
    fact: 'نصفان أخضر وأبيض يتوسطهما هلال ونجمة خماسية باللون الأحمر.',
  },
  {
    id: 'flag_tn',
    code: 'tn',
    nameAr: 'تونس',
    acceptedAliases: ['الجمهورية التونسية'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'تونس',
    difficulty: 'easy',
    challenging: true,
    fact: 'أحمر تتوسطه دائرة بيضاء بداخلها هلال ونجمة حمراوان.',
  },
  {
    id: 'flag_ly',
    code: 'ly',
    nameAr: 'ليبيا',
    acceptedAliases: ['دولة ليبيا'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'طرابلس',
    difficulty: 'medium',
    fact: 'ثلاثة أشرطة أحمر وأسود عريض وأخضر يتوسطها هلال ونجمة بيضاوان.',
  },
  {
    id: 'flag_mr',
    code: 'mr',
    nameAr: 'موريتانيا',
    acceptedAliases: ['الجمهورية الإسلامية الموريتانية', 'موريتانية'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'نواكشوط',
    difficulty: 'hard',
    fact: 'خلفية خضراء بشريطين أحمرين في الأعلى والأسفل وهلال ونجمة ذهبية.',
  },
  {
    id: 'flag_so',
    code: 'so',
    nameAr: 'الصومال',
    acceptedAliases: ['صومال', 'جمهورية الصومال'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'مقديشو',
    difficulty: 'medium',
    fact: 'أزرق سماوي تتوسطه نجمة بيضاء خماسية في المنتصف.',
  },
  {
    id: 'flag_dj',
    code: 'dj',
    nameAr: 'جيبوتي',
    acceptedAliases: ['جمهورية جيبوتي'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'جيبوتي',
    difficulty: 'hard',
    fact: 'أزرق وأخضر أفقيان ومثلث أبيض عند السارية بداخله نجمة حمراء.',
  },
  {
    id: 'flag_km',
    code: 'km',
    nameAr: 'جزر القمر',
    acceptedAliases: ['القمر', 'جمهورية القمر'],
    region: 'arab',
    continent: 'أفريقيا',
    capital: 'موروني',
    difficulty: 'hard',
    fact: 'أربعة أشرطة أفقية (أصفر، أبيض، أحمر، أزرق) ومثلث أخضر بهلال وأربع نجوم.',
  },

  // ---------- World Countries (42) ----------
  {
    id: 'flag_jp',
    code: 'jp',
    nameAr: 'اليابان',
    acceptedAliases: ['يابان'],
    region: 'world',
    continent: 'آسيا',
    capital: 'طوكيو',
    difficulty: 'easy',
    fact: 'يعرف باسم «هينومارو» أي قرص الشمس على خلفية بيضاء نقية.',
  },
  {
    id: 'flag_kr',
    code: 'kr',
    nameAr: 'كوريا الجنوبية',
    acceptedAliases: ['كوريا', 'كوريا الجنوبيه'],
    region: 'world',
    continent: 'آسيا',
    capital: 'سيول',
    difficulty: 'easy',
    fact: 'يضم رمز تايغوك الأحمر والأزرق وأربعة أشكال ثلاثية الخطوط في الزوايا.',
  },
  {
    id: 'flag_cn',
    code: 'cn',
    nameAr: 'الصين',
    acceptedAliases: ['صين', 'جمهورية الصين'],
    region: 'world',
    continent: 'آسيا',
    capital: 'بكين',
    difficulty: 'easy',
    fact: 'أحمر بخمس نجوم ذهبية في الزاوية العليا اليسرى.',
  },
  {
    id: 'flag_in',
    code: 'in',
    nameAr: 'الهند',
    acceptedAliases: ['هند'],
    region: 'world',
    continent: 'آسيا',
    capital: 'نيودلهي',
    difficulty: 'easy',
    fact: 'يتوسط الشريط الأبيض عجلة أشوكا الزرقاء ذات ٢٤ شعاعاً.',
  },
  {
    id: 'flag_pk',
    code: 'pk',
    nameAr: 'باكستان',
    acceptedAliases: ['الباكستان'],
    region: 'world',
    continent: 'آسيا',
    capital: 'إسلام آباد',
    difficulty: 'easy',
    fact: 'أخضر داكن بهلال ونجمة بيضاء وشريط أبيض عمودي عند السارية.',
  },
  {
    id: 'flag_tr',
    code: 'tr',
    nameAr: 'تركيا',
    acceptedAliases: ['الجمهورية التركية'],
    region: 'world',
    continent: 'آسيا / أوروبا',
    capital: 'أنقرة',
    difficulty: 'easy',
    challenging: true,
    fact: 'خلفية حمراء يتوسطها هلال ونجمة خماسية باللون الأبيض.',
  },
  {
    id: 'flag_id',
    code: 'id',
    nameAr: 'إندونيسيا',
    acceptedAliases: ['اندونيسيا'],
    region: 'world',
    continent: 'آسيا',
    capital: 'جاكرتا',
    difficulty: 'medium',
    challenging: true,
    fact: 'شريطان أفقيان أحمر في الأعلى وأبيض في الأسفل (عكس بولندا ويشبه موناكو).',
  },
  {
    id: 'flag_my',
    code: 'my',
    nameAr: 'ماليزيا',
    acceptedAliases: ['اتحاد ماليزيا'],
    region: 'world',
    continent: 'آسيا',
    capital: 'كوالالمبور',
    difficulty: 'medium',
    fact: '١٤ خطاً أحمر وأبيض ومربع أزرق يحوي هلالاً وشمساً ذات ١٤ شعاعاً.',
  },
  {
    id: 'flag_th',
    code: 'th',
    nameAr: 'تايلاند',
    acceptedAliases: ['تايلند'],
    region: 'world',
    continent: 'آسيا',
    capital: 'بانكوك',
    difficulty: 'medium',
    fact: 'خمسة أشرطة أفقية: أحمر وأبيض وأزرق عريض في المنتصف وأبيض وأحمر.',
  },
  {
    id: 'flag_vn',
    code: 'vn',
    nameAr: 'فيتنام',
    acceptedAliases: ['الفيتنام'],
    region: 'world',
    continent: 'آسيا',
    capital: 'هانوي',
    difficulty: 'medium',
    fact: 'خلفية حمراء تتوسطها نجمة ذهبية خماسية كبيرة.',
  },
  {
    id: 'flag_bd',
    code: 'bd',
    nameAr: 'بنغلاديش',
    acceptedAliases: ['بنجلاديش', 'بنغلادش'],
    region: 'world',
    continent: 'آسيا',
    capital: 'دكا',
    difficulty: 'hard',
    challenging: true,
    fact: 'دائرة حمراء مائلة قليلاً نحو السارية على خلفية خضراء داكنة.',
  },
  {
    id: 'flag_gb',
    code: 'gb',
    nameAr: 'بريطانيا',
    acceptedAliases: ['المملكة المتحدة', 'إنجلترا', 'انجلترا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'لندن',
    difficulty: 'easy',
    fact: 'يُعرف بعلم الاتحاد (Union Jack) ويجمع صلبان إنجلترا وإسكتلندا وإيرلندا.',
  },
  {
    id: 'flag_fr',
    code: 'fr',
    nameAr: 'فرنسا',
    acceptedAliases: ['الجمهورية الفرنسية'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'باريس',
    difficulty: 'easy',
    fact: 'ثلاثة أعمدة رأسية أزرق وأبيض وأحمر منذ الثورة الفرنسية.',
  },
  {
    id: 'flag_de',
    code: 'de',
    nameAr: 'ألمانيا',
    acceptedAliases: ['المانيا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'برلين',
    difficulty: 'easy',
    fact: 'ثلاثة أشرطة أفقية أسود وأحمر وذهبي.',
  },
  {
    id: 'flag_it',
    code: 'it',
    nameAr: 'إيطاليا',
    acceptedAliases: ['ايطاليا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'روما',
    difficulty: 'easy',
    challenging: true,
    fact: 'أخضر وأبيض وأحمر عمودياً؛ مشابه لأيرلندا لكن الأحمر بدلاً من البرتقالي.',
  },
  {
    id: 'flag_es',
    code: 'es',
    nameAr: 'إسبانيا',
    acceptedAliases: ['اسبانيا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'مدريد',
    difficulty: 'easy',
    fact: 'أحمر وأصفر عريض وأحمر مع شعار النبالة الملكي.',
  },
  {
    id: 'flag_pt',
    code: 'pt',
    nameAr: 'البرتغال',
    acceptedAliases: ['برتغال'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'لشبونة',
    difficulty: 'easy',
    fact: 'قسم أخضر وآخر أحمر أوسع يفصل بينهما شعار الكرة الذهبية والدرع.',
  },
  {
    id: 'flag_nl',
    code: 'nl',
    nameAr: 'هولندا',
    acceptedAliases: ['الأراضي المنخفضة'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'أمستردام',
    difficulty: 'medium',
    challenging: true,
    fact: 'أحمر وأبيض وأزرق داكن أفقياً — يشبه لوكسمبورغ ذات الأزرق الفاتح.',
  },
  {
    id: 'flag_be',
    code: 'be',
    nameAr: 'بلجيكا',
    acceptedAliases: ['مملكة بلجيكا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'بروكسل',
    difficulty: 'medium',
    challenging: true,
    fact: 'ثلاثة أعمدة أسود وأصفر وأحمر بنسبة أقرب للمربع.',
  },
  {
    id: 'flag_ch',
    code: 'ch',
    nameAr: 'سويسرا',
    acceptedAliases: ['الاتحاد السويسري'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'برن',
    difficulty: 'easy',
    fact: 'أحد العلمين المربعين الوحيدين في العالم (مع الفاتيكان) بصليب أبيض متساوي الأضلاع.',
  },
  {
    id: 'flag_se',
    code: 'se',
    nameAr: 'السويد',
    acceptedAliases: ['سويد'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'ستوكهولم',
    difficulty: 'easy',
    fact: 'صليب إسكندنافي أصفر على خلفية زرقاء.',
  },
  {
    id: 'flag_no',
    code: 'no',
    nameAr: 'النرويج',
    acceptedAliases: ['نرويج'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'أوسلو',
    difficulty: 'medium',
    challenging: true,
    fact: 'صليب أزرق محاط بإطار أبيض على خلفية حمراء (عكس ألوان آيسلندا).',
  },
  {
    id: 'flag_is',
    code: 'is',
    nameAr: 'آيسلندا',
    acceptedAliases: ['ايسلندا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'ريكيافيك',
    difficulty: 'hard',
    challenging: true,
    fact: 'صليب أحمر بإطار أبيض على خلفية زرقاء ملكية.',
  },
  {
    id: 'flag_fi',
    code: 'fi',
    nameAr: 'فنلندا',
    acceptedAliases: ['جمهوريه فنلندا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'هلسنكي',
    difficulty: 'medium',
    fact: 'صليب أزرق إسكندنافي على خلفية بيضاء يرمز للثلوج والبحيرات.',
  },
  {
    id: 'flag_dk',
    code: 'dk',
    nameAr: 'الدنمارك',
    acceptedAliases: ['دنمارك'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'كوبنهاغن',
    difficulty: 'medium',
    fact: 'يُعد أقدم علم وطني مستمر الاستخدام في العالم (دانيبروغ).',
  },
  {
    id: 'flag_pl',
    code: 'pl',
    nameAr: 'بولندا',
    acceptedAliases: ['بولونيا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'وارسو',
    difficulty: 'medium',
    challenging: true,
    fact: 'الأبيض في الأعلى والأحمر في الأسفل (عكس إندونيسيا وموناكو).',
  },
  {
    id: 'flag_mc',
    code: 'mc',
    nameAr: 'موناكو',
    acceptedAliases: ['إمارة موناكو'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'موناكو',
    difficulty: 'hard',
    challenging: true,
    fact: 'أحمر فوق أبيض بأبعاد أكثر تربعاً من علم إندونيسيا.',
  },
  {
    id: 'flag_ie',
    code: 'ie',
    nameAr: 'أيرلندا',
    acceptedAliases: ['ايرلندا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'دبلن',
    difficulty: 'medium',
    challenging: true,
    fact: 'أخضر عند السارية وأبيض في الوسط وبرتقالي في الطرف (عكس ساحل العاج).',
  },
  {
    id: 'flag_ci',
    code: 'ci',
    nameAr: 'ساحل العاج',
    acceptedAliases: ['كوت ديفوار'],
    region: 'world',
    continent: 'أفريقيا',
    capital: 'ياموسوكرو',
    difficulty: 'hard',
    challenging: true,
    fact: 'برتقالي عند السارية ثم أبيض ثم أخضر في الطرف — عكس علم أيرلندا تماماً.',
  },
  {
    id: 'flag_ro',
    code: 'ro',
    nameAr: 'رومانيا',
    acceptedAliases: ['رومانيه'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'بوخارست',
    difficulty: 'hard',
    challenging: true,
    fact: 'أزرق وأصفر وأحمر عمودياً؛ ألوانه أفتح قليلاً من علم تشاد.',
  },
  {
    id: 'flag_td',
    code: 'td',
    nameAr: 'تشاد',
    acceptedAliases: ['جمهورية تشاد'],
    region: 'world',
    continent: 'أفريقيا',
    capital: 'نجامينا',
    difficulty: 'hard',
    challenging: true,
    fact: 'أزرق نيلي داكن وأصفر وأحمر؛ يكاد يتطابق بصرياً مع علم رومانيا!',
  },
  {
    id: 'flag_ru',
    code: 'ru',
    nameAr: 'روسيا',
    acceptedAliases: ['روسيا الاتحادية'],
    region: 'world',
    continent: 'أوروبا / آسيا',
    capital: 'موسكو',
    difficulty: 'easy',
    challenging: true,
    fact: 'أبيض وأزرق وأحمر أفقياً دون شعار.',
  },
  {
    id: 'flag_ua',
    code: 'ua',
    nameAr: 'أوكرانيا',
    acceptedAliases: ['اوكرانيا'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'كييف',
    difficulty: 'easy',
    fact: 'الأزرق يرمز للسماء الصافية والأصفر لحقول القمح الذهبية.',
  },
  {
    id: 'flag_gr',
    code: 'gr',
    nameAr: 'اليونان',
    acceptedAliases: ['يونان'],
    region: 'world',
    continent: 'أوروبا',
    capital: 'أثينا',
    difficulty: 'easy',
    fact: '٩ خطوط زرقاء وبيضاء أفقية مع صليب أبيض في الركن العلوي.',
  },
  {
    id: 'flag_us',
    code: 'us',
    nameAr: 'أمريكا',
    acceptedAliases: ['الولايات المتحدة', 'الولايات المتحدة الأمريكية', 'امريكا'],
    region: 'world',
    continent: 'أمريكا الشمالية',
    capital: 'واشنطن',
    difficulty: 'easy',
    fact: '١٣ خطاً تمثل المستعمرات الأولى و٥٠ نجمة بعدد الولايات.',
  },
  {
    id: 'flag_ca',
    code: 'ca',
    nameAr: 'كندا',
    acceptedAliases: ['الكندا'],
    region: 'world',
    continent: 'أمريكا الشمالية',
    capital: 'أوتاوا',
    difficulty: 'easy',
    fact: 'تتوسط المربع الأبيض ورقة القيقب الحمراء ذات ١١ رأساً.',
  },
  {
    id: 'flag_mx',
    code: 'mx',
    nameAr: 'المكسيك',
    acceptedAliases: ['مكسيك'],
    region: 'world',
    continent: 'أمريكا الشمالية',
    capital: 'مكسيكو سيتي',
    difficulty: 'medium',
    fact: 'يشبه إيطاليا في ألوانه مع شعار النسر الذهبي فوق الصبار في الوسط.',
  },
  {
    id: 'flag_br',
    code: 'br',
    nameAr: 'البرازيل',
    acceptedAliases: ['برازيل'],
    region: 'world',
    continent: 'أمريكا الجنوبية',
    capital: 'برازيليا',
    difficulty: 'easy',
    fact: 'معين أصفر على خلفية خضراء بداخله كرة زرقاء مرصعة بالنجوم.',
  },
  {
    id: 'flag_ar',
    code: 'ar',
    nameAr: 'الأرجنتين',
    acceptedAliases: ['الارجنتين', 'ارجنتين'],
    region: 'world',
    continent: 'أمريكا الجنوبية',
    capital: 'بوينس آيرس',
    difficulty: 'easy',
    fact: 'أزرق سماوي وأبيض يتوسطه شمس مايو الذهبية.',
  },
  {
    id: 'flag_co',
    code: 'co',
    nameAr: 'كولومبيا',
    acceptedAliases: ['جمهورية كولومبيا'],
    region: 'world',
    continent: 'أمريكا الجنوبية',
    capital: 'بوغوتا',
    difficulty: 'medium',
    challenging: true,
    fact: 'الأصفر يحتل النصف العلوي كاملاً، يليه شريط أزرق ثم أحمر.',
  },
  {
    id: 'flag_au',
    code: 'au',
    nameAr: 'أستراليا',
    acceptedAliases: ['استراليا'],
    region: 'world',
    continent: 'أوقيانوسيا',
    capital: 'كانبرا',
    difficulty: 'easy',
    challenging: true,
    fact: 'علم الاتحاد في الركن العلوي مع نجمة الكومنولث السداسية ونجوم الصليب الجنوبي البيضاء.',
  },
  {
    id: 'flag_nz',
    code: 'nz',
    nameAr: 'نيوزيلندا',
    acceptedAliases: ['نيوزيلاندا'],
    region: 'world',
    continent: 'أوقيانوسيا',
    capital: 'ويلينغتون',
    difficulty: 'hard',
    challenging: true,
    fact: 'يتميز عن علم أستراليا بأربع نجوم حمراء ذات إطار أبيض دون نجمة الكومنولث الكبيرة.',
  },
  {
    id: 'flag_za',
    code: 'za',
    nameAr: 'جنوب أفريقيا',
    acceptedAliases: ['جنوب افريقيا'],
    region: 'world',
    continent: 'أفريقيا',
    capital: 'بريتوريا',
    difficulty: 'medium',
    fact: 'يجمع ٦ ألوان في تصميم حرف Y الأخضر الشهير.',
  },
  {
    id: 'flag_ng',
    code: 'ng',
    nameAr: 'نيجيريا',
    acceptedAliases: ['نيجيريه'],
    region: 'world',
    continent: 'أفريقيا',
    capital: 'أبوجا',
    difficulty: 'medium',
    fact: 'ثلاثة أعمدة رأسية أخضر وأبيض وأخضر.',
  },
  {
    id: 'flag_sn',
    code: 'sn',
    nameAr: 'السنغال',
    acceptedAliases: ['سنغال'],
    region: 'world',
    continent: 'أفريقيا',
    capital: 'داكار',
    difficulty: 'hard',
    challenging: true,
    fact: 'أخضر وأصفر وأحمر مع نجمة خضراء في المنتصف (مشابه لغينيا ومالي).',
  },
  {
    id: 'flag_ke',
    code: 'ke',
    nameAr: 'كينيا',
    acceptedAliases: ['كينية'],
    region: 'world',
    continent: 'أفريقيا',
    capital: 'نيروبي',
    difficulty: 'medium',
    fact: 'أسود وأحمر وأخضر تفصلها خطوط بيضاء مع درع الماساي والرمحين في المنتصف.',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildOptionsForFlag(
  entry: FlagBankEntry,
  pool: FlagBankEntry[],
): { options: [string, string, string, string]; correctIndex: number } {
  // Prefer same region or challenging peers as clever distractors
  const preferredDistractors = shuffleArray(
    pool.filter(
      (candidate) =>
        candidate.id !== entry.id &&
        (candidate.region === entry.region ||
          (entry.challenging && candidate.challenging)),
    ),
  );
  const fallbackDistractors = shuffleArray(
    FLAGS_BANK.filter((candidate) => candidate.id !== entry.id),
  );

  const chosenNames: string[] = [];
  for (const cand of [...preferredDistractors, ...fallbackDistractors]) {
    if (cand.nameAr !== entry.nameAr && !chosenNames.includes(cand.nameAr)) {
      chosenNames.push(cand.nameAr);
      if (chosenNames.length === 3) break;
    }
  }

  const combined = shuffleArray([entry.nameAr, ...chosenNames.slice(0, 3)]);
  const correctIndex = combined.indexOf(entry.nameAr);
  return {
    options: [
      combined[0] ?? entry.nameAr,
      combined[1] ?? '',
      combined[2] ?? '',
      combined[3] ?? '',
    ],
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
  };
}

export function pickFlagsQuestionDeck(
  category: FlagsCategoryId,
  count: number,
  answerMode: FlagsAnswerMode,
  usedIds: string[] = [],
): { deck: FlagsQuestion[]; nextUsedIds: string[] } {
  const filteredPool = FLAGS_BANK.filter((item) => {
    if (category === 'arab') return item.region === 'arab';
    if (category === 'world') return item.region === 'world';
    if (category === 'challenging') return Boolean(item.challenging);
    return true;
  });

  const basePool = filteredPool.length >= 4 ? filteredPool : FLAGS_BANK;
  const usedSet = new Set(usedIds);
  const unused = shuffleArray(basePool.filter((q) => !usedSet.has(q.id)));
  const recycled = shuffleArray(basePool.filter((q) => usedSet.has(q.id)));
  const ordered = [...unused, ...recycled];

  const desiredCount = Math.max(1, Math.min(count, 50));
  const selected: FlagBankEntry[] = [];
  for (let i = 0; i < desiredCount; i++) {
    selected.push(ordered[i % ordered.length]);
  }

  const nextUsedSet = new Set(unused.length >= desiredCount ? usedIds : []);
  const deck: FlagsQuestion[] = selected.map((entry, idx) => {
    nextUsedSet.add(entry.id);
    const { options, correctIndex } = buildOptionsForFlag(entry, basePool);
    const roundMode: 'choices' | 'typing' =
      answerMode === 'choices'
        ? 'choices'
        : answerMode === 'typing'
          ? 'typing'
          : idx % 3 === 1
            ? 'typing'
            : 'choices';

    return {
      id: `${entry.id}_${idx}`,
      code: entry.code,
      nameAr: entry.nameAr,
      acceptedAliases: entry.acceptedAliases,
      region: entry.region,
      continent: entry.continent,
      capital: entry.capital,
      difficulty: entry.difficulty,
      roundMode,
      options,
      correctIndex,
      fact: entry.fact,
    };
  });

  return {
    deck,
    nextUsedIds: Array.from(nextUsedSet),
  };
}
