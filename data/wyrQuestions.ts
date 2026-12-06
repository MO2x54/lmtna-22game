import type {
  WyrCategoryId,
  WyrConcreteCategoryId,
  WyrDurationOption,
  WyrQuestion,
  WyrRoundsOption,
  WyrSettings,
} from '../types/game';

export const WYR_CATEGORIES: { id: WyrCategoryId; label: string }[] = [
  { id: 'mixed', label: 'متنوع / عشوائي' },
  { id: 'funny', label: 'مضحك' },
  { id: 'dilemma', label: 'محير' },
  { id: 'hangout', label: 'مواقف قعدة' },
];

export const WYR_ROUNDS_OPTIONS: WyrRoundsOption[] = [5, 8, 10];

export const WYR_DURATION_OPTIONS: WyrDurationOption[] = [15, 25, 35];

export const DEFAULT_WYR_SETTINGS: WyrSettings = {
  totalRounds: 10,
  votingDurationSec: 20,
  category: 'mixed',
  speedBonus: true,
};

export function getWyrCategoryLabel(
  category: WyrCategoryId | WyrConcreteCategoryId | 'custom',
): string {
  if (category === 'custom') return 'سؤال من اللاعبين';
  return WYR_CATEGORIES.find((c) => c.id === category)?.label ?? 'متنوع / عشوائي';
}

export const WYR_QUESTIONS: WyrQuestion[] = [
  // ---------- مضحك (funny) ----------
  {
    id: 'wyr_f1',
    category: 'funny',
    optionA: 'كل ما تضحك يطلع منك صوت بطة حقيقي',
    optionB: 'كل ما تعطس يطلع من جيبك كيس فشار سخن',
  },
  {
    id: 'wyr_f2',
    category: 'funny',
    optionA: 'تلبس بدلة رسمية كاملة على الشط طول الصيف',
    optionB: 'تروح كل الشغل والمشاوير ببيجامة عليها بطوط',
  },
  {
    id: 'wyr_f3',
    category: 'funny',
    optionA: 'تتكلم طول حياتك بصوت همس كأنك بتقول سر',
    optionB: 'تتكلم طول حياتك بصوت عالي كأنك بتنادي حد في آخر الشارع',
  },
  {
    id: 'wyr_f4',
    category: 'funny',
    optionA: 'تعيش أسبوع كامل وإنت بتمشي بضهرك بس',
    optionB: 'تعيش أسبوع كامل وإنت بتغني كل جملة بتقولها',
  },
  {
    id: 'wyr_f5',
    category: 'funny',
    optionA: 'كل ما تفتح التلاجة تلاقي قطة بتبصلك بنظرة لوم',
    optionB: 'كل ما تفتح موبايلك يشتغل صوت منبه الفجر لمدة ٣ ثواني',
  },
  {
    id: 'wyr_f6',
    category: 'funny',
    optionA: 'تاكل الكشري بالشوكة والسكينة في مطعم فاخر',
    optionB: 'تاكل الآيس كريم بشوكة في نص الشارع',
  },
  {
    id: 'wyr_f7',
    category: 'funny',
    optionA: 'تفهم كلام كل القطط والكلاب بس هما يتنمروا عليك طول الوقت',
    optionB: 'تقدر تطير بس على ارتفاع متر واحد وبسرعة المشي العادي',
  },
  {
    id: 'wyr_f8',
    category: 'funny',
    optionA: 'ينساك صاحبك في المطعم ويمشي من غير ما يدفع الحساب',
    optionB: 'تبعت فويس نوت ٣ دقايق بالغلط على جروب العيلة وإنت بتشتكي منهم',
  },
  {
    id: 'wyr_f9',
    category: 'funny',
    optionA: 'يكون عندك شعر لونه نيون أخضر مينفعش تصبغه لمدة سنة',
    optionB: 'تمشي بشرابين مختلفين فوق الجزمة طول السنة',
  },
  {
    id: 'wyr_f10',
    category: 'funny',
    optionA: 'كل ما تقعد على كرسي يطلع صوت صفارة حكم',
    optionB: 'كل ما تدخل أوضة الناس تصفقلك فجأة من غير سبب',
  },
  {
    id: 'wyr_f11',
    category: 'funny',
    optionA: 'تطبخ الغدا لأصحابك وإنت مغمّي عينيك',
    optionB: 'تخلي أصغر واحد في القعدة يقصلك شعرك',
  },
  {
    id: 'wyr_f12',
    category: 'funny',
    optionA: 'تتشال كلمة "يعني" و"بص" من قاموسك للأبد',
    optionB: 'تضطر تنهي كل جملة بتقولها بكلمة "والله أعلم"',
  },
  {
    id: 'wyr_f13',
    category: 'funny',
    optionA: 'تنسى اسمك كل ما تتعرف على حد جديد',
    optionB: 'تضحك ضحكة شريرة في كل المواقف الجادة',
  },
  {
    id: 'wyr_f14',
    category: 'funny',
    optionA: 'تشرب شاي بملح بدل السكر لمدة شهر',
    optionB: 'تاكل بيتزا من غير جبنة لمدة سنة كاملة',
  },

  // ---------- محير (dilemma) ----------
  {
    id: 'wyr_d1',
    category: 'dilemma',
    optionA: 'ترجع بالزمن ١٠ سنين للخلف بكل ذكرياتك الحالية',
    optionB: 'تاخد ١٠ مليون جنيه دلوقتي وتكمل حياتك زي ما هي',
  },
  {
    id: 'wyr_d2',
    category: 'dilemma',
    optionA: 'تقدر تقرأ أفكار الناس بس متقدرش توقف القدرة دي',
    optionB: 'تقدر تختفي وقت ما تحب بس لمدة ٥ دقايق في اليوم فقط',
  },
  {
    id: 'wyr_d3',
    category: 'dilemma',
    optionA: 'متنامش أبداً ومتحسش بالتعب وتستغل الـ ٢٤ ساعة كلهم',
    optionB: 'تنام ٤ ساعات بس وتصحى كل يوم بنشاط وطاقة كاملة',
  },
  {
    id: 'wyr_d4',
    category: 'dilemma',
    optionA: 'تعيش في بيت فخم جداً بس من غير إنترنت تماماً',
    optionB: 'تعيش في أوضة صغيرة متواضعة بس مع أسرع إنترنت وأحدث أجهزة',
  },
  {
    id: 'wyr_d5',
    category: 'dilemma',
    optionA: 'تسافر كل دول العالم مجاناً بس لوحدك دايماً',
    optionB: 'تسافر مكان واحد بس كل سنة بس مع أكتر صحاب بتحبهم',
  },
  {
    id: 'wyr_d6',
    category: 'dilemma',
    optionA: 'تكون أشطر واحد في العالم في مهارة واحدة بس',
    optionB: 'تكون ممتاز ومحبوب في ١٠ مهارات مختلفة',
  },
  {
    id: 'wyr_d7',
    category: 'dilemma',
    optionA: 'تعرف كل أسرار المستقبل بتاعك من دلوقتي',
    optionB: 'تمسح أسوأ ٣ ذكريات في حياتك وتنساهم للأبد',
  },
  {
    id: 'wyr_d8',
    category: 'dilemma',
    optionA: 'تعيش طول حياتك في جو شتا ومطر لطيف',
    optionB: 'تعيش طول حياتك في جو صيف وشمس وبحر',
  },
  {
    id: 'wyr_d9',
    category: 'dilemma',
    optionA: 'تشتغل شغل بتحبه جداً بمرتب متوسط يكفيك بالعافية',
    optionB: 'تشتغل شغل ممل جداً بس بمرتب ضخم يخليك تسافر كل شهر',
  },
  {
    id: 'wyr_d10',
    category: 'dilemma',
    optionA: 'تتكلم كل لغات العالم بطلاقة فورية',
    optionB: 'تعزف كل الآلات الموسيقية باحترافية عالمية',
  },
  {
    id: 'wyr_d11',
    category: 'dilemma',
    optionA: 'تتوقف عن استخدام السوشيال ميديا سنة كاملة مقابل مليون جنيه',
    optionB: 'تتوقف عن أكل الحلويات والقهوة سنة كاملة مقابل نفس المبلغ',
  },
  {
    id: 'wyr_d12',
    category: 'dilemma',
    optionA: 'تكتشف الحقيقة الكاملة لكل لغز غامض في التاريخ',
    optionB: 'تكون أول إنسان يزور كوكب جديد صالح للحياة',
  },
  {
    id: 'wyr_d13',
    category: 'dilemma',
    optionA: 'يكون عندك زر "تراجع" يرجّعك دقيقتين لورا مرة واحدة يومياً',
    optionB: 'يكون عندك زر "إيقاف الوقت" لمدة ١٠ دقايق مرة واحدة أسبوعياً',
  },
  {
    id: 'wyr_d14',
    category: 'dilemma',
    optionA: 'تعيش من غير موسيقى وأغاني نهائياً',
    optionB: 'تعيش من غير أفلام ومسلسلات نهائياً',
  },

  // ---------- مواقف قعدة (hangout) ----------
  {
    id: 'wyr_h1',
    category: 'hangout',
    optionA: 'تسيب موبايلك مفتوح مع أصحابك في القعدة لمدة ١٠ دقايق',
    optionB: 'تدفع حساب الخروجة كلها للغرفة من جيبك النهاردة',
  },
  {
    id: 'wyr_h2',
    category: 'hangout',
    optionA: 'تسافر رحلة طريق ٨ ساعات مع أكتر صاحب بيرغي من غير توقف',
    optionB: 'تسافر نفس الرحلة مع صاحب ساكت تماماً ومفيش راديو في العربية',
  },
  {
    id: 'wyr_h3',
    category: 'hangout',
    optionA: 'تكون إنت دايماً اللي بيختار المطعم ولو طلع وحش الكل يلومك',
    optionB: 'متختارش أبداً وتاكل اللي أصحابك يطلبوه غصب عنك',
  },
  {
    id: 'wyr_h4',
    category: 'hangout',
    optionA: 'تصوّر ستوري مضحكة وإنت بتغني بصوتك الحقيقي وتنزلها عام',
    optionB: 'تقرأ آخر ٥ رسائل بعتّها على واتساب بصوت عالي للقعدة',
  },
  {
    id: 'wyr_h5',
    category: 'hangout',
    optionA: 'خروجة سهرة في البلكونة بشاي وضحك وألعاب جماعية',
    optionB: 'خروجة صاخبة في مطعم وكافيه ولف بالعربية لحد الفجر',
  },
  {
    id: 'wyr_h6',
    category: 'hangout',
    optionA: 'تتأخر على كل خروجاتك ساعة كاملة وصحابك يفضلوا يتريقوا عليك',
    optionB: 'تروح دايماً بدري نص ساعة وتقعد تستنى لوحدك كل مرة',
  },
  {
    id: 'wyr_h7',
    category: 'hangout',
    optionA: 'تتفرج على فيلم رعب في الضلمة لوحدك الساعة ٣ الفجر',
    optionB: 'تتفرج على فيلم ممل ٣ ساعات مع صحابك من غير ما تمسك الموبايل',
  },
  {
    id: 'wyr_h8',
    category: 'hangout',
    optionA: 'تعزم صحابك على أكل من طبخ إيديك ويكونوا صريحين جداً في التقييم',
    optionB: 'تاكل طبق غريب يختارهولك صحابك من المنيو من غير ما تعرف إيه هو',
  },
  {
    id: 'wyr_h9',
    category: 'hangout',
    optionA: 'تطلع رحلة تخييم في الصحرا من غير شبكة موبايل لمدة ٣ أيام',
    optionB: 'تقضي الـ ٣ أيام محبوس في بيت واحد مع شلتك من غير ما تخرجوا',
  },
  {
    id: 'wyr_h10',
    category: 'hangout',
    optionA: 'يكون عندك صاحب واحد بس بس دايماً فاضي لأي خروجة فجائية',
    optionB: 'يكون عندك ١٠ صحاب بس لازم تحجز الخروجة قبلها بشهرين',
  },
  {
    id: 'wyr_h11',
    category: 'hangout',
    optionA: 'تغني في ميكروفون قدام مطعم مليان ناس',
    optionB: 'تقول نكتة بايخة قدام القعدة كلها وتضطر تشرحها بجدية',
  },
  {
    id: 'wyr_h12',
    category: 'hangout',
    optionA: 'تشارك باسورد الواي فاي بس مع شلتك',
    optionB: 'تشارك آخر سندوتش جعان فيه مع أعز صاحب ليك',
  },
  {
    id: 'wyr_h13',
    category: 'hangout',
    optionA: 'تخسر في كل الألعاب الليلة بس إنت اللي بتضحك الناس طول القعدة',
    optionB: 'تكسب المركز الأول في كل لعبة بس الكل يتفق عليك في اللعبة الجاية',
  },
  {
    id: 'wyr_h14',
    category: 'hangout',
    optionA: 'أصحابك يختارولك صورة البروفايل لمدة أسبوع كامل',
    optionB: 'أصحابك يختارولك اللبس اللي هتخرج بيه في الخروجة الجاية',
  },
  {
    id: 'wyr_f15',
    category: 'funny',
    optionA: 'يشتغل صوت تصفيق حماسي كل ما تدخل أي غرفة',
    optionB: 'يشتغل لحن دراما حزينة كل ما تنسى مفاتيحك أو جوالك',
  },
  {
    id: 'wyr_d15',
    category: 'dilemma',
    optionA: 'تسافر مجاناً لأي دولة في العالم بس بدون أي صور أو إنترنت',
    optionB: 'يكون معاك إنترنت صاروخي وأحلى كاميرا بس تسافر مرتين فقط في حياتك',
  },
  {
    id: 'wyr_h15',
    category: 'hangout',
    optionA: 'تقود سيارة السفر والكل نايم ومحدش يرد عليك',
    optionB: 'تجلس في الكرسي الخلفي وتتحمّل اختيار أغاني السائق المكررة ٥ ساعات',
  },
];

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickWyrQuestionDeck(
  category: WyrCategoryId,
  count: number,
  usedIds: string[] = [],
  customQuestions: WyrQuestion[] = [],
): WyrQuestion[] {
  const usedSet = new Set(usedIds);

  // Prioritize unused player-submitted custom questions first!
  const freshCustom = customQuestions.filter((q) => !usedSet.has(q.id));
  const usedCustom = customQuestions.filter((q) => usedSet.has(q.id));

  const categoryPool =
    category === 'mixed'
      ? WYR_QUESTIONS
      : WYR_QUESTIONS.filter((q) => q.category === category);

  const freshBank = shuffle(categoryPool.filter((q) => !usedSet.has(q.id)));
  const recycledBank = shuffle(categoryPool.filter((q) => usedSet.has(q.id)));

  const combined = [...freshCustom, ...freshBank, ...recycledBank, ...usedCustom];
  if (combined.length < count) {
    const existingIds = new Set(combined.map((q) => q.id));
    const extras = shuffle(WYR_QUESTIONS.filter((q) => !existingIds.has(q.id)));
    combined.push(...extras);
  }
  return combined.slice(0, Math.max(1, Math.min(count, combined.length)));
}
