import type {
  MeenCategoryId,
  MeenConcreteCategoryId,
  MeenQuestion,
  MeenRoundsOption,
  MeenSettings,
} from '../types/game';

export interface MeenCategoryMeta {
  id: MeenCategoryId;
  label: string;
  shortDesc: string;
}

export const MEEN_CATEGORIES: MeenCategoryMeta[] = [
  { id: 'mixed', label: 'متنوع / عشوائي', shortDesc: 'مزيج من كل الفئات' },
  { id: 'funny', label: 'مضحكة', shortDesc: 'مواقف كوميدية وخفيفة' },
  { id: 'bold', label: 'جريئة', shortDesc: 'صراحة ومواجهة بدون مجاملة' },
  { id: 'friends', label: 'مواقف صحاب', shortDesc: 'حكايات الشلة والخروجات' },
];

export const MEEN_ROUNDS_OPTIONS: MeenRoundsOption[] = [5, 8, 10];

export const DEFAULT_MEEN_SETTINGS: MeenSettings = {
  totalRounds: 8,
  category: 'mixed',
};

export const MEEN_VOTING_SECONDS = 25;

export const MEEN_QUESTIONS: MeenQuestion[] = [
  // ---------- مضحكة (15 سؤال) ----------
  {
    id: 'f1',
    category: 'funny',
    text: 'مين فينا ممكن ينسى تليفونه جوه الثلاجة وهو بيجيب مية؟',
  },
  {
    id: 'f2',
    category: 'funny',
    text: 'مين فينا بيضحك في أكتر المواقف الجد اللي المفروض محدش يضحك فيها؟',
  },
  {
    id: 'f3',
    category: 'funny',
    text: 'مين فينا ممكن يضيع في مول صغير ويسأل الأمن على البوابة؟',
  },
  {
    id: 'f4',
    category: 'funny',
    text: 'مين فينا بيظبط ٧ منبهات الصبح وبرضو بيصحى متأخر؟',
  },
  {
    id: 'f5',
    category: 'funny',
    text: 'مين فينا ممكن يكلم نفسه بصوت عالي وهو فاكر إنه بيفكر في سره؟',
  },
  {
    id: 'f6',
    category: 'funny',
    text: 'مين فينا لو دخل يطبخ بيض ممكن يولّع في المطبخ؟',
  },
  {
    id: 'f7',
    category: 'funny',
    text: 'مين فينا بيقعد ساعة يختار فيلم وفي الآخر ينام في أول ١٠ دقائق؟',
  },
  {
    id: 'f8',
    category: 'funny',
    text: 'مين فينا ممكن يبعت رسالة غلط في الجروب الغلط ويقعد يبرر نص ساعة؟',
  },
  {
    id: 'f9',
    category: 'funny',
    text: 'مين فينا بيقول «أنا في السكة» وهو لسه ملبسش هدومه أصلاً؟',
  },
  {
    id: 'f10',
    category: 'funny',
    text: 'مين فينا بيشتري حاجات أونلاين ملهاش أي لازمة بس عشان عليها خصم؟',
  },
  {
    id: 'f11',
    category: 'funny',
    text: 'مين فينا لو شاف صرصار ممكن يسيب الشقة ويمشي؟',
  },
  {
    id: 'f12',
    category: 'funny',
    text: 'مين فينا بيحلف إنه هيبدأ دايت يوم السبت وبيطلب أكل بالليل؟',
  },
  {
    id: 'f13',
    category: 'funny',
    text: 'مين فينا ممكن يسلم على حد بحماس وبعدين يكتشف إنه مش عارفه؟',
  },
  {
    id: 'f14',
    category: 'funny',
    text: 'مين فينا لو اتصور صورة جماعية لازم يطلب نعيدها ٥ مرات عشان زاويته؟',
  },
  {
    id: 'f15',
    category: 'funny',
    text: 'مين فينا بيحكي نكتة ويضحك عليها لوحده قبل ما يوصل لآخرها؟',
  },

  // ---------- جريئة (15 سؤال) ----------
  {
    id: 'b1',
    category: 'bold',
    text: 'مين فينا صعب جداً يعترف إنه غلطان حتى لو الدليل قدام عينه؟',
  },
  {
    id: 'b2',
    category: 'bold',
    text: 'مين فينا لو سمع سر خطير مستحيل يقدر يمسك لسانه أكتر من يوم؟',
  },
  {
    id: 'b3',
    category: 'bold',
    text: 'مين فينا أكتر واحد بيعمل نفسه مش مهتم وهو بيموت من الفضول؟',
  },
  {
    id: 'b4',
    category: 'bold',
    text: 'مين فينا ممكن يختفي فجأة يومين من غير ما يرد على أي رسالة؟',
  },
  {
    id: 'b5',
    category: 'bold',
    text: 'مين فينا أكتر واحد بيبالغ في تفاصيل القصة عشان تبقى درامية؟',
  },
  {
    id: 'b6',
    category: 'bold',
    text: 'مين فينا لو كسب مليون جنيه هيصرف نصها في أول أسبوع؟',
  },
  {
    id: 'b7',
    category: 'bold',
    text: 'مين فينا بيفتح رسائل الناس من الإشعارات عشان ميبانش إنه قرأها؟',
  },
  {
    id: 'b8',
    category: 'bold',
    text: 'مين فينا أكتر واحد بيعطي نصايح عاطفية عظيمة وهو مش بيطبقها على نفسه؟',
  },
  {
    id: 'b9',
    category: 'bold',
    text: 'مين فينا ممكن يدخل خناقة طويلة في التعليقات مع ناس ميعرفهمش؟',
  },
  {
    id: 'b10',
    category: 'bold',
    text: 'مين فينا أكتر واحد بيتقمص بسرعة بس بيرضى بكوباية قهوة أو أكلة حلوة؟',
  },
  {
    id: 'b11',
    category: 'bold',
    text: 'مين فينا لو اتقفل عليه أسانسير هيعمل أكبر دراما في التاريخ؟',
  },
  {
    id: 'b12',
    category: 'bold',
    text: 'مين فينا أكتر واحد بيغيّر رأيه في ثانية لو لقى الكفة التانية بتكسب؟',
  },
  {
    id: 'b13',
    category: 'bold',
    text: 'مين فينا مستعد يصحى الفجر عشان سفرية بس مستحيل يصحى بدري للشغل؟',
  },
  {
    id: 'b14',
    category: 'bold',
    text: 'مين فينا بيحب يكسب في الألعاب لدرجة إنه ممكن يشكك في القوانين لو خسر؟',
  },
  {
    id: 'b15',
    category: 'bold',
    text: 'مين فينا ممكن يحكم على شخص من أول ٣ ثواني ويطلع حكمه صح فعلاً؟',
  },

  // ---------- مواقف صحاب (15 سؤال) ----------
  {
    id: 'p1',
    category: 'friends',
    text: 'مين فينا دايماً بيكنسل الخروجة قبلها بساعة بحجة «معلش ظروفي»؟',
  },
  {
    id: 'p2',
    category: 'friends',
    text: 'مين فينا أول واحد بتكلمه الساعة ٣ الفجر لو حصلتلك مشكلة؟',
  },
  {
    id: 'p3',
    category: 'friends',
    text: 'مين فينا هو منظم الخروجات الرسمي واللي من غيره الشلة مبتتقابلش؟',
  },
  {
    id: 'p4',
    category: 'friends',
    text: 'مين فينا دايماً بياخد أول قطمة من أكل صحابه بحجة «بدوق بس»؟',
  },
  {
    id: 'p5',
    category: 'friends',
    text: 'مين فينا بطارية تليفونه دايماً ٥٪ وبيدور على شاحن في كل قعدة؟',
  },
  {
    id: 'p6',
    category: 'friends',
    text: 'مين فينا بيعمل نفسه نايم أو مشغول أول ما تيجي لحظة تقسيم الحساب؟',
  },
  {
    id: 'p7',
    category: 'friends',
    text: 'مين فينا اللي بيصور كل لحظة في الخروجة وعنده أرشيف فضايح للشلة كلها؟',
  },
  {
    id: 'p8',
    category: 'friends',
    text: 'مين فينا دايماً بيقترح مطعم جديد وفي الآخر نروح نفس المكان القديم؟',
  },
  {
    id: 'p9',
    category: 'friends',
    text: 'مين فينا اللي بيتحمس يسوق العربية طول الطريق ويمسك هو الـ DJ؟',
  },
  {
    id: 'p10',
    category: 'friends',
    text: 'مين فينا دايماً متأخر على المعاد وبيحلف إن الطريق كان واقف؟',
  },
  {
    id: 'p11',
    category: 'friends',
    text: 'مين فينا بيعمل أجمل جو في القعدة ومستحيل تمل وأنت قاعد معاه؟',
  },
  {
    id: 'p12',
    category: 'friends',
    text: 'مين فينا بيبعت فويس نوت مدته ٦ دقايق عشان يقول حاجة تتقال في كلمتين؟',
  },
  {
    id: 'p13',
    category: 'friends',
    text: 'مين فينا أكتر واحد كريم وممكن يعزم الشلة كلها في لحظة حماس؟',
  },
  {
    id: 'p14',
    category: 'friends',
    text: 'مين فينا اللي دايماً عنده «واحد صاحبي» بيعرف يخلص أي مصلحة؟',
  },
  {
    id: 'p15',
    category: 'friends',
    text: 'مين فينا لو سافرنا مع بعض هينسى الباسبور أو شاحن الموبايل في البيت؟',
  },
  {
    id: 'f16',
    category: 'funny',
    text: 'مين فينا بيفضل يدور على نظارته أو موبايله وهو ماسكه في إيده أصلاً؟',
  },
  {
    id: 'f17',
    category: 'funny',
    text: 'مين فينا بيفتح المطبخ بالليل يآكل بسكويتة يلاقي نفسه طبخ وليمة؟',
  },
  {
    id: 'b16',
    category: 'bold',
    text: 'مين فينا أكتر واحد صريح وما يعرفش يجامل حتى لو الموقف محرج؟',
  },
  {
    id: 'b17',
    category: 'bold',
    text: 'مين فينا لو خسر تحدي صعب مستحيل يكمّل اليوم بدون ما يطلب إعادة؟',
  },
  {
    id: 'p16',
    category: 'friends',
    text: 'مين فينا دايماً هو منسق الرحلات والخروجات اللي لولاه الشلة ما تجتمعش؟',
  },
  {
    id: 'p17',
    category: 'friends',
    text: 'مين فينا أكتر واحد بيتأخر عن المعاد وبعدها يدخل القعدة وكأنه جه بدري؟',
  },
];

export function getMeenCategoryLabel(categoryId: MeenCategoryId): string {
  return MEEN_CATEGORIES.find((c) => c.id === categoryId)?.label ?? 'متنوع / عشوائي';
}

export function getMeenConcreteCategoryLabel(categoryId: MeenConcreteCategoryId): string {
  return getMeenCategoryLabel(categoryId);
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildMeenQuestionDeck(
  category: MeenCategoryId,
  totalRounds: MeenRoundsOption,
  usedQuestionIds: string[] = [],
): MeenQuestion[] {
  const categoryPool =
    category === 'mixed'
      ? MEEN_QUESTIONS
      : MEEN_QUESTIONS.filter((q) => q.category === category);

  const usedSet = new Set(usedQuestionIds);
  const freshPool = shuffleArray(categoryPool.filter((q) => !usedSet.has(q.id)));

  if (freshPool.length >= totalRounds) {
    return freshPool.slice(0, totalRounds);
  }

  // Top up from shuffled previously used questions if needed
  const remainingNeeded = totalRounds - freshPool.length;
  const recycledPool = shuffleArray(
    categoryPool.filter((q) => usedSet.has(q.id)),
  ).slice(0, remainingNeeded);

  return [...freshPool, ...recycledPool];
}

export function getMostVotedTitle(category: MeenCategoryId): string {
  switch (category) {
    case 'funny':
      return 'نجم المواقف الكوميدية في اللمّة';
    case 'bold':
      return 'صاحب أجرأ بصمة في السهرة';
    case 'friends':
      return 'أشهر شخصية في حكايات الشلّة';
    default:
      return 'نجم اللمّة وأكتر واحد عليه العين';
  }
}
