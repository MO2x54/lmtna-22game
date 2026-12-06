import type {
  SharedQuizConcreteCategoryId,
  WhoAmICategoryId,
  WhoAmICharacter,
  WhoAmIConcreteCategoryId,
  WhoAmIDurationOption,
  WhoAmIRoundsOption,
  WhoAmISettings,
} from '../types/game';
import {
  getSharedQuizCategoryLabel,
  SHARED_CONCRETE_CATEGORIES,
} from './quizCategories';

export const DEFAULT_WHO_AM_I_SETTINGS: WhoAmISettings = {
  roundsPerPlayer: 1,
  turnDurationSec: 60,
  category: 'all',
  speedBonus: true,
};

export const WHO_AM_I_ROUNDS_OPTIONS: {
  value: WhoAmIRoundsOption;
  label: string;
}[] = [
  { value: 1, label: 'جولة واحدة' },
  { value: 2, label: 'جولتان' },
  { value: 3, label: '٣ جولات' },
];

export const WHO_AM_I_DURATION_OPTIONS: {
  value: WhoAmIDurationOption;
  label: string;
}[] = [
  { value: 45, label: '٤٥ ثانية' },
  { value: 60, label: '٦٠ ثانية' },
  { value: 90, label: '٩٠ ثانية' },
];

export const WHO_AM_I_CATEGORIES: {
  id: WhoAmICategoryId;
  label: string;
}[] = [
  { id: 'all', label: 'متنوع / عشوائي' },
  ...SHARED_CONCRETE_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
];

const LEGACY_WHO_AM_I_MAP: Record<string, WhoAmICategoryId> = {
  all: 'all',
  mixed: 'all',
  random: 'all',
  historical: 'history-science',
  celebrities: 'sports',
  fictional: 'games-characters',
  objects: 'geography-places',
  animals: 'nature-animals',
};

export function normalizeWhoAmICategoryId(
  raw: string | null | undefined,
): WhoAmICategoryId {
  if (!raw) return 'all';
  if (raw === 'all') return 'all';
  if (SHARED_CONCRETE_CATEGORIES.some((c) => c.id === raw)) {
    return raw as WhoAmICategoryId;
  }
  return LEGACY_WHO_AM_I_MAP[raw] ?? 'all';
}

export function normalizeWhoAmIConcreteCategoryId(
  raw: string | null | undefined,
): WhoAmIConcreteCategoryId {
  const norm = normalizeWhoAmICategoryId(raw);
  return norm === 'all' ? 'history-science' : (norm as SharedQuizConcreteCategoryId);
}

export function getWhoAmICategoryLabel(category: string | null | undefined): string {
  const norm = normalizeWhoAmICategoryId(category);
  if (norm === 'all') return 'متنوع / عشوائي';
  return getSharedQuizCategoryLabel(norm);
}

export function getWhoAmIConcreteCategoryLabel(
  category: string | null | undefined,
): string {
  const norm = normalizeWhoAmIConcreteCategoryId(category);
  return getSharedQuizCategoryLabel(norm);
}

export const WHO_AM_I_QUICK_QUESTIONS: string[] = [
  'هل أنا إنسان؟',
  'هل أنا شخصية حقيقية؟',
  'هل أنا على قيد الحياة؟',
  'هل أنا عربي؟',
  'هل أنا شخصية خيالية أو ألعاب؟',
  'هل أنا رياضي أو فنان؟',
];

export const WHO_AM_I_CHARACTERS: WhoAmICharacter[] = [
  // =========================================================================
  // 1. التاريخ والعلوم (history-science) — 11 شخصية
  // =========================================================================
  {
    id: 'wai-ibn-sina',
    name: 'ابن سينا',
    aliases: ['الشيخ الرئيس', 'ابو علي الحسين', 'avicenna'],
    category: 'history-science',
    hints: [
      'عالم وطبيب مسلم عاش في العصر الذهبي للحضارة الإسلامية.',
      'لُقّب بـ «الشيخ الرئيس» وأمير الأطباء.',
      'ولد في قرية أفشنة بالقرب من بخارى في القرن الرابع الهجري.',
      'ألّف موسوعة طبية شهيرة درّست في جامعات أوروبا لقرون.',
      'صاحب كتاب «القانون في الطب» وكتاب «الشفاء».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isScientist: true },
  },
  {
    id: 'wai-einstein',
    name: 'ألبرت أينشتاين',
    aliases: ['اينشتاين', 'البرت اينشتاين', 'einstein'],
    category: 'history-science',
    hints: [
      'عالم فيزياء نظري شهير من أصل ألماني.',
      'يُعرف بشعره الأشعث وشخصيته المرحة وصورته الشهيرة.',
      'فاز بجائزة نوبل في الفيزياء عن تفسير الظاهرة الكهروضوئية.',
      'ارتبط اسمه بمعادلة الطاقة الشهيرة E=mc².',
      'صاحب النظرية النسبية العامة والخاصة.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: true, isScientist: true },
  },
  {
    id: 'wai-khwarizmi',
    name: 'الخوارزمي',
    aliases: ['محمد بن موسى الخوارزمي', 'ابو جعفر الخوارزمي'],
    category: 'history-science',
    hints: [
      'عالم مسلم برع في الرياضيات والفلك والجغرافيا.',
      'عمل في بيت الحكمة في بغداد في عهد الخليفة المأمون.',
      'ساهم في نشر الأرقام الهندية والعربية وتطوير نظام الحساب.',
      'اشتُق من اسمه مصطلح شهير في علوم الحاسوب والبرمجة (Algorithm).',
      'مؤسس علم الجبر وصاحب كتاب «الجبر والمقابلة».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isScientist: true },
  },
  {
    id: 'wai-saladin',
    name: 'صلاح الدين الأيوبي',
    aliases: ['صلاح الدين', 'الناصر صلاح الدين', 'يوسف بن ايوب'],
    category: 'history-science',
    hints: [
      'قائد عسكري ومؤسس دولة إسلامية كبرى في القرن السادس الهجري.',
      'عُرف بشهامته وعدله حتى بين خصومه.',
      'وحّد مصر والشام تحت راية واحدة.',
      'انتصر في معركة حطين الفاصلة عام ٥٨٣ هـ.',
      'القائد الذي حرر القدس واستعادها من الصليبيين.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true },
  },
  {
    id: 'wai-cleopatra',
    name: 'كليوباترا',
    aliases: ['الملكة كليوباترا', 'كليوباترا السابعة', 'cleopatra'],
    category: 'history-science',
    hints: [
      'ملكة تاريخية شهيرة حكمت بلداً عربياً قديماً.',
      'عُرفت بذكائها وإتقانها عدة لغات منها المصرية واليونانية.',
      'كانت آخر حكام سلالة البطالمة في مصر القديمة.',
      'ارتبطت قصتها بيوليوس قيصر ومارك أنطونيو.',
      'الملكة المصرية الأسطورية التي عُرفت بجمالها ونهايتها مع الأفعى.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: false },
  },
  {
    id: 'wai-newton',
    name: 'إسحاق نيوتن',
    aliases: ['نيوتن', 'اسحق نيوتن', 'newton'],
    category: 'history-science',
    hints: [
      'عالم إنجليزي وضع أسس الفيزياء الكلاسيكية.',
      'تروي الحكاية الشهيرة أنه تأمل في الطبيعة وهو جالس تحت شجرة.',
      'طوّر حساب التفاضل والتكامل ودرس انكسار الضوء بالمنشور.',
      'وضع القوانين الثلاثة للحركة التي تحمل اسمه.',
      'مكتشف قانون الجاذبية بعد سقوط التفاحة الشهير.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: true, isScientist: true },
  },
  {
    id: 'wai-ibn-battuta',
    name: 'ابن بطوطة',
    aliases: ['شمس الدين ابن بطوطة', 'امير الرحالة'],
    category: 'history-science',
    hints: [
      'رحالة ومؤرخ مسلم ولد في مدينة طنجة المغربية.',
      'خرج في رحلته الأولى شاباً لأداء فريضة الحج.',
      'جاب قارات العالم القديم لما يقارب ثلاثين عاماً.',
      'وصل في أسفاره إلى الهند والصين والأندلس وتمبكتو.',
      'لُقّب بـ «أمير الرحالة المسلمين» ودوّن أسفاره في كتاب «الرحلة».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isScientist: true },
  },
  {
    id: 'wai-edison',
    name: 'توماس إديسون',
    aliases: ['اديسون', 'توماس اديسون', 'edison'],
    category: 'history-science',
    hints: [
      'مخترع ورجل أعمال أمريكي سجّل أكثر من ألف براءة اختراع.',
      'لم يكمل تعليمه المدرسي التقليدي وعلّمته والدته في البيت.',
      'ابتكر الفونوغراف لتسجيل الصوت وآلات العرض السينمائي الأولى.',
      'اشتهر بمقولته: العبقرية ١٪ إلهام و٩٩٪ جهد.',
      'مخترع المصباح الكهربائي العملي.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: true, isScientist: true },
  },
  {
    id: 'wai-zewail',
    name: 'أحمد زويل',
    aliases: ['زويل', 'احمد زويل', 'الدكتور زويل'],
    category: 'history-science',
    hints: [
      'عالم مصري-أمريكي شهير في مجال الكيمياء والفيزياء.',
      'حصل على الدكتوراه وعمل أستاذاً في معهد كالتك بكاليفورنيا.',
      'ابتكر تقنية تصوير فائقة السرعة لمراقبة التفاعلات الكيميائية.',
      'فاز بجائزة نوبل في الكيمياء عام ١٩٩٩.',
      'مكتشف «الفيمتو ثانية» ومؤسس مدينة زويل للعلوم.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isScientist: true },
  },
  {
    id: 'wai-ibn-alhaytham',
    name: 'ابن الهيثم',
    aliases: ['الحسن بن الهيثم', 'الحسن ابن الهيثم'],
    category: 'history-science',
    hints: [
      'عالم مسلم موسوعي ولد في البصرة وعاش طويلاً في القاهرة.',
      'أرسى قواعد المنهج العلمي التجريبي القائم على الملاحظة والبرهان.',
      'صحّح نظريات الإغريق حول كيفية حدوث الإبصار.',
      'مهّدت تجاربه في الغرفة المظلمة لابتكار الكاميرا لاحقاً.',
      'مؤسس علم البصريات الحديث وصاحب كتاب «المناظر».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isScientist: true },
  },
  {
    id: 'wai-marie-curie',
    name: 'ماري كوري',
    aliases: ['مدام كوري', 'marie curie'],
    category: 'history-science',
    hints: [
      'عالمة فيزياء وكيمياء من أصل بولندي عاشت وعملت في فرنسا.',
      'كرّست حياتها لدراسة ظاهرة النشاط الإشعاعي.',
      'اكتشفت عنصري البولونيوم والراديوم.',
      'تُعد أول امرأة تفوز بجائزة نوبل.',
      'الشخصية الوحيدة التي فازت بجائزتي نوبل في مجالين علميين مختلفين (الفيزياء والكيمياء).',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: false, isScientist: true },
  },

  // =========================================================================
  // 2. الجغرافيا والأماكن (geography-places) — 11 معلماً ومكاناً
  // =========================================================================
  {
    id: 'wai-burj-khalifa',
    name: 'برج خليفة',
    aliases: ['برج دبي', 'خليفة', 'burj khalifa'],
    category: 'geography-places',
    hints: [
      'معلم معماري حديث يقع في قلب مدينة عربية ساحلية.',
      'افتُتح رسمياً في مطلع عام ٢٠١٠.',
      'يضم فندقاً ومكاتب وشققاً ومنصة مشاهدة شهيرة في القمة.',
      'يصل ارتفاعه إلى ٨٢٨ متراً متفوقاً على كل ناطحات السحاب.',
      'أطول مبنى في العالم يقع في إمارة دبي.',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isObjectOrPlace: true },
  },
  {
    id: 'wai-pyramids',
    name: 'الأهرامات',
    aliases: ['الاهرامات', 'اهرامات الجيزة', 'الهرم الاكبر', 'pyramids'],
    category: 'geography-places',
    hints: [
      'معلم أثري عربي قديم صمد لآلاف السنين.',
      'بُني من ملايين الكتل الحجرية الضخمة بدقة هندسية مذهلة.',
      'يحرسه تمثال أبو الهول في هضبة الجيزة.',
      'تتكون المجموعة الأشهر من ثلاثة صروح: خوفو وخفرع ومنكاورع.',
      'الأثر الوحيد الباقي من عجائب الدنيا السبع القديمة في مصر.',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isObjectOrPlace: true },
  },
  {
    id: 'wai-kaaba',
    name: 'الكعبة المشرفة',
    aliases: ['الكعبة', 'البيت الحرام', 'kaaba'],
    category: 'geography-places',
    hints: [
      'بناء مقدس عظيم يقع في قلب مدينة مكة المكرمة.',
      'يتوسط المسجد الحرام ويزوره ملايين المسلمين طوال العام.',
      'يُكسى سنوياً بستار أسود مطرز بآيات قرآنية من خيوط الذهب.',
      'يحتوي أحد أركانها على الحجر الأسود.',
      'قبلة المسلمين في صلاتهم التي يطوفون حولها سبعة أشواط.',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isObjectOrPlace: true },
  },
  {
    id: 'wai-eiffel-tower',
    name: 'برج إيفل',
    aliases: ['برج ايفل', 'ايفل', 'eiffel tower'],
    category: 'geography-places',
    hints: [
      'معلم معدني شهير يقف في قلب عاصمة أوروبية ساحرة.',
      'صُمم ليكون بوابة مؤقتة لمعرض عالمي عام ١٨٨٩ ثم أصبح رمزاً دائماً.',
      'يتمدد ارتفاعه قليلاً في حر الصيف بسبب هيكله الحديدي.',
      'يتلألأ بأضوائه كل ساعة في سماء الليل على ضفاف نهر السين.',
      'البرج الحديدي الأشهر في العالم بمدينة باريس.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-petra',
    name: 'البتراء',
    aliases: ['مدينة البتراء', 'المدينة الوردية', 'petra'],
    category: 'geography-places',
    hints: [
      'مدينة أثرية تاريخية تقع في جنوب المملكة الأردنية الهاشمية.',
      'أسسها الأنباط العرب قبل أكثر من ألفي عام.',
      'نُحتت مبانيها ومعابدها مباشرة في الصخور الجبلية.',
      'يُعد معلم «الخزنة» بعد ممر السيق الضيق أشهر واجهاتها.',
      'إحدى عجائب الدنيا السبع الجديدة وتُلقب بـ «المدينة الوردية».',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isObjectOrPlace: true },
  },
  {
    id: 'wai-great-wall',
    name: 'سور الصين العظيم',
    aliases: ['سور الصين', 'great wall'],
    category: 'geography-places',
    hints: [
      'أطول بناء دفاعي صنعه الإنسان عبر التاريخ.',
      'يمتد آلاف الكيلومترات عبر الجبال والوديان في شرق آسيا.',
      'شُيّد على مراحل عبر قرون لحماية الإمبراطوريات من الغزوات الشمالية.',
      'يزوره ملايين السياح سنوياً ويظهر في قائمة عجائب الدنيا الجديدة.',
      'السور التاريخي العملاق الذي يلتف عبر تلال الصين.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-nile',
    name: 'نهر النيل',
    aliases: ['النيل', 'نهر النيل العظيم', 'nile'],
    category: 'geography-places',
    hints: [
      'شريان مائي حيوي قامت على ضفافه حضارات عريقة منذ آلاف السنين.',
      'يمر عبر ١١ دولة أفريقية في مساره الطويل نحو الشمال.',
      'يتفرع في نهايته إلى دلتا خصبة عند رشيد ودمياط.',
      'يصب في البحر الأبيض المتوسط وتغنى به الشعراء والمطربون.',
      'أطول أنهار أفريقيا وأشهر نهر يجري عبر السودان ومصر.',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isObjectOrPlace: true },
  },
  {
    id: 'wai-taj-mahal',
    name: 'تاج محل',
    aliases: ['Taj Mahal', 'تاج محل الهند'],
    category: 'geography-places',
    hints: [
      'تحفة معمارية من الرخام الأبيض الناصع في جنوب آسيا.',
      'بناه الإمبراطور المغولي شاه جهان في القرن السابع عشر.',
      'يقع على ضفاف نهر يمنا في مدينة أغرا الهندية.',
      'تحيط بقبته الكبيرة أربع مآذن وحدائق متناظرة وبركة عاكسة.',
      'أشهر ضريح رخامي أبيض وأحد عجائب الدنيا السبع الجديدة.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-everest',
    name: 'جبل إيفرست',
    aliases: ['ايفرست', 'قمة ايفرست', 'everest'],
    category: 'geography-places',
    hints: [
      'معلم طبيعي شاهق يكسوه الجليد والثلوج طوال العام.',
      'يقع ضمن سلسلة جبال الهمالايا على الحدود بين نيبال والصين.',
      'يحلم متسلقو الجبال من كل العالم بالوصول إلى قمته.',
      'يتجاوز ارتفاعه ٨٨٠٠ متر فوق سطح البحر.',
      'أعلى قمة جبلية على وجه كوكب الأرض.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-alula',
    name: 'العُلا',
    aliases: ['العلا', 'مدائن صالح', 'الحجر', 'alula'],
    category: 'geography-places',
    hints: [
      'واحة ومدينة تاريخية ساحرة في شمال غرب المملكة العربية السعودية.',
      'تحتضن واجهات صخرية منحوتة بدقة في منطقة الحِجر (مدائن صالح).',
      'تشتهر بجبل الفيل الصخري الطبيعي ومرايا العلا العاكسة.',
      'تُعد أول موقع سعودي يُدرج في قائمة التراث العالمي لليونسكو.',
      'الوجهة الأثرية والسياحية الشهيرة في صحراء المملكة.',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isObjectOrPlace: true },
  },
  {
    id: 'wai-colosseum',
    name: 'الكولوسيوم',
    aliases: ['الكولسيوم', 'المدرج الروماني', 'colosseum'],
    category: 'geography-places',
    hints: [
      'صرح دائري أثري ضخم يعود لعصور الإمبراطورية الرومانية.',
      'يقع في قلب العاصمة الإيطالية روما.',
      'كان يتسع لأكثر من خمسين ألف متفرج لمتابعة العروض والبطولات.',
      'يُعد أحد أبرز رموز العمارة الرومانية القديمة وعجائب الدنيا الجديدة.',
      'المدرج الحجري الأشهر في وسط مدينة روما.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },

  // =========================================================================
  // 3. الرياضة (sports) — 11 نجماً رياضياً
  // =========================================================================
  {
    id: 'wai-mo-salah',
    name: 'محمد صلاح',
    aliases: ['صلاح', 'مو صلاح', 'ابو مكة', 'mohamed salah'],
    category: 'sports',
    hints: [
      'رياضي عربي عالمي يحظى بشعبية واسعة في الملاعب الأوروبية.',
      'بدأ مسيرته الاحترافية في الدوري المصري قبل الانتقال إلى سويسرا.',
      'لعب لأندية بازل وتشيلسي وفيورنتينا وروما.',
      'حاز جائزة هداف الدوري الإنجليزي الممتاز عدة مرات.',
      'نجم نادي ليفربول والمنتخب المصري الملقب بـ «الملك المصري».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-ronaldo',
    name: 'كريستيانو رونالدو',
    aliases: ['رونالدو', 'الدون', 'كريستيانو', 'cr7', 'ronaldo'],
    category: 'sports',
    hints: [
      'أسطورة كرة قدم أوروبية بدأ مسيرته في نادي سبورتينغ لشبونة.',
      'يرتدي القميص رقم ٧ واشتهر باحتفاله القفزي «Siuuu».',
      'فاز بدوري أبطال أوروبا خمس مرات ومعظمها مع ريال مدريد.',
      'حصل على جائزة الكرة الذهبية خمس مرات.',
      'قائد منتخب البرتغال ونجم نادي النصر السعودي الملقب بـ «الدون».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: false, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-messi',
    name: 'ليونيل ميسي',
    aliases: ['ميسي', 'ليو ميسي', 'البرغوث', 'messi'],
    category: 'sports',
    hints: [
      'لاعب كرة قدم من أمريكا الجنوبية يُعد من أعظم اللاعبين في التاريخ.',
      'قضى معظم مسيرته بقميص رقم ١٠ في نادي برشلونة الإسباني.',
      'لُقّب بـ «البرغوث» لمهارته الفائقة ومراوغاته السريعة.',
      'تُوّج بالكرة الذهبية ثماني مرات كرقم قياسي.',
      'قائد منتخب الأرجنتين المتوّج بكأس العالم ٢٠٢٢.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: false, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-majed-abdullah',
    name: 'ماجد عبد الله',
    aliases: ['ماجد عبدالله', 'السهم الملتهب', 'ماجد'],
    category: 'sports',
    hints: [
      'مهاجم كرة قدم خليجي أسطوري من الجيل الذهبي.',
      'حمل القميص رقم ٩ وقضى مسيرته كلها في نادٍ واحد بالرياض.',
      'قاد منتخب بلاده لتحقيق كأس آسيا مرتين.',
      'لُقّب بـ «بيليه الصحراء» و«السهم الملتهب».',
      'الهدّاف التاريخي لنادي النصر والمنتخب السعودي.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-mahrez',
    name: 'رياض محرز',
    aliases: ['محرز', 'mahrez'],
    category: 'sports',
    hints: [
      'نجم كرة قدم عربي بارع في المراوغة والقدم اليسرى.',
      'صنع معجزة تاريخية بفوزه بالدوري الإنجليزي مع ليستر سيتي.',
      'انتقل بعدها إلى مانشستر سيتي وحصد معه الثلاثية ودوري الأبطال.',
      'قاد منتخب بلاده للفوز بكأس أمم أفريقيا ٢٠١٩ في القاهرة.',
      'قائد منتخب الجزائر ونجم النادي الأهلي السعودي.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-hakimi',
    name: 'أشرف حكيمي',
    aliases: ['حكيمي', 'اشرف حكيمي', 'hakimi'],
    category: 'sports',
    hints: [
      'ظهير أيمن سريع يُعد من الأفضل عالمياً في مركزه.',
      'تدرّج في أكاديمية ريال مدريد ولعب لدورتموند وإنتر ميلان.',
      'يُعرف بانطلاقاته السريعة وتسديداته القوية واحتفاله بـ «البطريق».',
      'ساهم بشكل بارز في إنجاز الوصول التاريخي لنصف نهائي مونديال ٢٠٢٢.',
      'نجم منتخب المغرب وفريق باريس سان جيرمان.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-muhammad-ali',
    name: 'محمد علي كلاي',
    aliases: ['محمد علي', 'كلاي', 'muhammad ali'],
    category: 'sports',
    hints: [
      'رياضي أسطوري غيّر تاريخ رياضته القتالية بأسلوبه وسرعة حركته.',
      'اشتهر بمقولته: «حوم كالفراشة والسع كالنحلة».',
      'فاز بذهبية أولمبياد روما ثم ببطولة العالم للوزن الثقيل ثلاث مرات.',
      'خاض نزالات تاريخية مثل «نزال الأدغال» ضد جورج فورمان.',
      'أعظم ملاكم في التاريخ الملقب بـ «الأعظم».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-zidane',
    name: 'زين الدين زيدان',
    aliases: ['زيدان', 'زيزو', 'zidane'],
    category: 'sports',
    hints: [
      'أسطورة كرة قدم فرنسية من أصل جزائري برع في خط الوسط.',
      'ارتدى القميص رقم ٥ مع ريال مدريد ورقم ١٠ مع منتخب بلاده.',
      'سجّل هدفين بالرأس في نهائي كأس العالم ١٩٩٨ ليقود فرنسا للقب.',
      'أصبح لاحقاً مدرباً حقق دوري أبطال أوروبا ٣ مرات متتالية.',
      'اللاعب والمدرب الشهير الملقب بـ «زيزو».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-bolt',
    name: 'يوسين بولت',
    aliases: ['بولت', 'اوسين بولت', 'usain bolt'],
    category: 'sports',
    hints: [
      'بطل أولمبي عالمي من دولة جامايكا الكاريبية.',
      'اشتهر بوقفة «البرق» الشهيرة بعد كل انتصار على المضمار.',
      'حصد ٨ ميداليات ذهبية أولمبية في سباقات السرعة.',
      'حقق رقماً قياسياً عالمياً بلغ ٩.٥٨ ثانية في سباق ١٠٠ متر.',
      'أسرع إنسان في تاريخ سباقات الجري.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: false, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-jordan',
    name: 'مايكل جوردان',
    aliases: ['جوردان', 'michael jordan'],
    category: 'sports',
    hints: [
      'أسطورة رياضية أمريكية في كرة السلة حملت الرقم ٢٣.',
      'لُقّب بـ «إير (Air)» بفضل قفزاته الطويلة نحو السلة.',
      'قاد فريق شيكاغو بولز للفوز بست بطولات دوري أمريكي للمحترفين.',
      'تحوّل شعار قفزته إلى علامة تجارية رياضية شهيرة عالمياً.',
      'اللاعب الذي يُعد على نطاق واسع أعظم نجم في تاريخ كرة السلة.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: false, isMale: true, isAthlete: true },
  },
  {
    id: 'wai-el-khatib',
    name: 'محمود الخطيب',
    aliases: ['الخطيب', 'بيبو', 'كابتن بيبو'],
    category: 'sports',
    hints: [
      'أيقونة كرة قدم مصرية وعربية جمع بين المهارة والأخلاق الرفيعة.',
      'ارتدى القميص رقم ١٠ ولعب طوال مسيرته للنادي الأهلي المصري.',
      'تُوّج بجائزة أفضل لاعب في أفريقيا (الكرة الذهبية الأفريقية) عام ١٩٨٣.',
      'سجّل أكثر من ١٠٠ هدف في الدوري المصري وبطولات أفريقيا.',
      'أسطورة القلعة الحمراء ورئيس النادي الأهلي الملقب بـ «بيبو».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isAthlete: true },
  },

  // =========================================================================
  // 4. الفن والسينما والأدب (arts-media) — 11 شخصية فنية وأدبية
  // =========================================================================
  {
    id: 'wai-fairouz',
    name: 'فيروز',
    aliases: ['السيدة فيروز', 'نهاد حداد', 'جارة القمر'],
    category: 'arts-media',
    hints: [
      'أيقونة غنائية عربية ارتبط صوتها بصباحات الملايين.',
      'بدأت رحلتها الفنية مع الأخوين رحباني في الخمسينيات.',
      'قدّمت مئات الأغاني والمسرحيات الغنائية الشهيرة.',
      'لُقّبت بـ «جارة القمر» و«سفيرة العرب إلى النجوم».',
      'المطربة اللبنانية صاحبة «نسم علينا الهوى» و«سألوني الناس».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: false, isArtist: true },
  },
  {
    id: 'wai-umm-kulthum',
    name: 'أم كلثوم',
    aliases: ['كوكب الشرق', 'الست', 'ام كلثوم'],
    category: 'arts-media',
    hints: [
      'مطربة عربية خالدة امتدت مسيرتها لأكثر من نصف قرن.',
      'كانت حفلاتها تُقام في الخميس الأول من كل شهر.',
      'تعاونت مع عمالقة التلحين والشعر مثل القصبجي والسنباطي ورامي.',
      'لُقّبت بـ «سيدة الغناء العربي» و«كوكب الشرق».',
      'صاحبة «الأطلال» و«أنت عمري» بنظارتها السوداء ومنديلها الشهير.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: false, isArtist: true },
  },
  {
    id: 'wai-naguib-mahfouz',
    name: 'نجيب محفوظ',
    aliases: ['اديب نوبل', 'نجيب محفوظ'],
    category: 'arts-media',
    hints: [
      'أديب وروائي عربي بارز تحوّلت معظم رواياته إلى أفلام خالدة.',
      'عبّر في أعماله عن تفاصيل الحارة المصرية والحياة الشعبية.',
      'كتب الثلاثية الشهيرة: بين القصرين، قصر الشوق، السكرية.',
      'من رواياته أيضاً «أولاد حارتنا» و«الحرافيش».',
      'أول أديب عربي يفوز بجائزة نوبل في الأدب.',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isArtist: true },
  },
  {
    id: 'wai-davinci',
    name: 'ليوناردو دافنشي',
    aliases: ['دافنشي', 'ليوناردو دا فينشي', 'da vinci'],
    category: 'arts-media',
    hints: [
      'فنان ومخترع ومهندس إيطالي من عصر النهضة.',
      'رسم تصاميم مبكرة لآلات طيران وغواصات قبل عصرها بقرون.',
      'جمع بين الرسم والتشريح والهندسة والرياضيات.',
      'تُعرض أشهر لوحاته في متحف اللوفر بباريس.',
      'رسام لوحة «الموناليزا» ولوحة «العشاء الأخير».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: true, isArtist: true, isScientist: true },
  },
  {
    id: 'wai-adel-imam',
    name: 'عادل إمام',
    aliases: ['الزعيم', 'عادل امام'],
    category: 'arts-media',
    hints: [
      'نجم سينمائي ومسرحي عربي تربع على قمة الكوميديا لعقود طويلة.',
      'اشتهر بمسرحيات خالدة مثل «مدرسة المشاغبين» و«شاهد ما شافش حاجة».',
      'قدّم أفلاماً شهيرة مثل «طيور الظلام» و«الإرهاب والكباب» و«عمارة يعقوبيان».',
      'حاز ألقاباً جماهيرية وتكريمات عربية ودولية في الفن.',
      'الفنان المصري الأشهر الملقب بـ «الزعيم».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isArtist: true },
  },
  {
    id: 'wai-abdel-halim',
    name: 'عبد الحليم حافظ',
    aliases: ['العندليب', 'العندليب الاسمر', 'عبدالحليم حافظ', 'حليم'],
    category: 'arts-media',
    hints: [
      'مطرب وممثل مصري رومانسي رحل في أوج عطائه عام ١٩٧٧.',
      'شكّل مع بليغ حمدي والموجي وعبد الوهاب ثنائيات خالدة.',
      'من أشهر أغانيه «أهواك» و«قارئة الفنجان» و«رسالة من تحت الماء».',
      'شارك في بطولة أفلام شهيرة مثل «أبي فوق الشجرة» و«الوسادة الخالية».',
      'المطرب الملقب بـ «العندليب الأسمر».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isArtist: true },
  },
  {
    id: 'wai-mutanabbi',
    name: 'المتنبي',
    aliases: ['ابو الطيب المتنبي', 'احمد بن الحسين'],
    category: 'arts-media',
    hints: [
      'أشهر شعراء العربية في العصر العباسي ومالئ الدنيا وشاغل الناس.',
      'ارتبط شعره بالحكمة والفخر والشجاعة ولا سيما في بلاط سيف الدولة.',
      'من أشهر أبياته: «الخيل والليل والبيداء تعرفني».',
      'قال أيضاً: «على قدر أهل العزم تأتي العزائم».',
      'الشاعر العربي الكبير «أبو الطيب المتنبي».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isArtist: true },
  },
  {
    id: 'wai-shakespeare',
    name: 'ويليام شكسبير',
    aliases: ['شكسبير', 'shakespeare'],
    category: 'arts-media',
    hints: [
      'كاتب وشاعر مسرحي إنجليزي عاش في القرنين السادس عشر والسابع عشر.',
      'يُلقب بـ «شاعر الأفون» نسبةً إلى مسقط رأسه ستراتفورد أبون أفون.',
      'تُترجم مسرحياته وتُعرض على خشبات المسارح حول العالم حتى اليوم.',
      'صاحب عبارة «أكون أو لا أكون» الشهيرة في مسرحية هاملت.',
      'مؤلف مسرحيات «روميو وجولييت» و«ماكبث» و«عطيل».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: true, isArtist: true },
  },
  {
    id: 'wai-van-gogh',
    name: 'فان غوخ',
    aliases: ['فينسنت فان جوخ', 'فان جوخ', 'van gogh'],
    category: 'arts-media',
    hints: [
      'رسام هولندي شهير من رواد المدرسة ما بعد الانطباعية.',
      'عُرف بضربات فرشاته الجريئة وألوانه الصفراء والزرقاء الزاهية.',
      'لم تنل لوحاته الشهرة العالمية الواسعة إلا بعد وفاته.',
      'تُعد لوحتا «عباد الشمس» و«المقهى الليلي» من أشهر أعماله.',
      'صاحب اللوحة الساحرة «ليلة النجوم» (Starry Night).',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: false, isMale: true, isArtist: true },
  },
  {
    id: 'wai-taha-hussein',
    name: 'طه حسين',
    aliases: ['عميد الادب العربي', 'الدكتور طه حسين'],
    category: 'arts-media',
    hints: [
      'أديب ومفكر مصري بارز فقد بصره في طفولته وتحدى كل الصعاب.',
      'سافر في بعثة دراسية إلى فرنسا ونال الدكتوراه من السوربون.',
      'نصح بأن يكون التعليم كالماء والهواء حقاً لكل مواطن.',
      'سرد سيرته الذاتية في كتابه الشهير «الأيام».',
      'الناقد والأديب الذي لُقّب بـ «عميد الأدب العربي».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: false, isArab: true, isMale: true, isArtist: true },
  },
  {
    id: 'wai-abdu-mohammed',
    name: 'محمد عبده',
    aliases: ['فنان العرب', 'ابو نورة'],
    category: 'arts-media',
    hints: [
      'أحد أعمدة الغناء العربي والخليجي بصوته وألحانه الأصيلة.',
      'قدّم مسيرة تمتد لأكثر من ستة عقود على أكبر المسارح العربية والعالمية.',
      'من أشهر أغانيه «الأماكن» و«فوق هام السحب» و«لنا الله».',
      'يُلقب في أوساط محبيه بـ «أبو نورة».',
      'المطرب السعودي الشهير الملقب بـ «فنان العرب».',
    ],
    traits: { isHuman: true, isReal: true, isLiving: true, isArab: true, isMale: true, isArtist: true },
  },

  // =========================================================================
  // 5. الثقافة العامة والغرائب (culture-oddities) — 11 شيئاً ومفهوماً
  // =========================================================================
  {
    id: 'wai-compass',
    name: 'البوصلة',
    aliases: ['بوصلة', 'compass'],
    category: 'culture-oddities',
    hints: [
      'أداة ملاحية قديمة غيّرت تاريخ السفر والاستكشاف البحري.',
      'تعمل بفضل المجال المغناطيسي للأرض دون الحاجة لكهرباء.',
      'تحتوي على إبرة ممغنطة تدور بحرية داخل قرص دائري.',
      'تظهر عليها الحروف N وS وE وW.',
      'أداة تحديد الاتجاهات الأربعة وتشير إبرتها دائماً نحو الشمال.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-moon',
    name: 'القمر',
    aliases: ['قمر', 'البدر', 'الهلال', 'moon'],
    category: 'culture-oddities',
    hints: [
      'جرم سماوي نراه بوضوح في السماء غالباً ليلاً.',
      'يتغير شكله خلال الشهر من هلال إلى بدر ثم محاق.',
      'يتحكم بشكل رئيسي في ظاهرتي المد والجزر في البحار.',
      'نعتمد عليه في تحديد بداية الأشهر الهجرية.',
      'التابع الطبيعي لكوكب الأرض الذي هبط عليه نيل أرمسترونغ.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-internet',
    name: 'الإنترنت',
    aliases: ['الانترنت', 'النت', 'الشبكة العنكبوتية', 'internet'],
    category: 'culture-oddities',
    hints: [
      'اختراع تقني غير مرئي يربط مليارات الأجهزة حول العالم.',
      'بدأت نواته الأولى كمشروع شبكي بحثي في نهاية الستينيات.',
      'نستخدمه يومياً للتواصل والدراسة والعمل والألعاب الأونلاين.',
      'تنتقل عبره البيانات بالكابلات البحرية والأقمار الصناعية والواي فاي.',
      'الشبكة العالمية للمعلومات التي نتصفح بها المواقع والتطبيقات.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-coffee',
    name: 'القهوة',
    aliases: ['قهوة', 'القهوة العربية', 'بن', 'coffee'],
    category: 'culture-oddities',
    hints: [
      'مشروب عالمي شهير يُحضر من بذور محمصة مطحونة.',
      'ارتبطت تاريخياً بالضيافة العربية واليمن والحبشة.',
      'تمنح الجسم نشاطاً بفضل احتوائها على مادة الكافيين.',
      'لها أنواع كثيرة مثل العربية والتركية والإسبريسو واللاتيه.',
      'المشروب الصباحي الساخن الأشهر في الجلسات والمقاهي.',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isObjectOrPlace: true },
  },
  {
    id: 'wai-airplane',
    name: 'الطائرة',
    aliases: ['طائرة', 'طيارة', 'الطيارة', 'airplane', 'plane'],
    category: 'culture-oddities',
    hints: [
      'وسيلة نقل حديثة اختصرت مسافات القارات من شهور إلى ساعات.',
      'طوّر الأخوان رايت أول نموذج ناجح يعمل بمحرك منها.',
      'تنطلق وتهبط على مدرجات طويلة في المطارات.',
      'تمتلك جناحين كبيرين ومحركات نفاثة أو مروحية.',
      'المركبة التي تحلق بالركاب في السماء.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-mirror',
    name: 'المرآة',
    aliases: ['المراة', 'مراية', 'المرايا', 'mirror'],
    category: 'culture-oddities',
    hints: [
      'غرض يومي موجود في كل بيت وحمام وغرفة تقريباً.',
      'تصنع عادةً من لوح زجاجي مطلي من الخلف بطبقة عاكسة.',
      'تُظهر الأشياء معكوسة بين اليمين واليسار ولا تصدر صوتاً.',
      'نستخدمها في السيارات لرؤية الطريق خلفنا وفي المنازل للتزين.',
      'السطح العاكس الذي ترى فيه صورتك كل صباح.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-pizza',
    name: 'البيتزا',
    aliases: ['بيتزا', 'pizza'],
    category: 'culture-oddities',
    hints: [
      'طبق عالمي شهير تعود جذوره الحديثة إلى مدينة نابولي الإيطالية.',
      'يتكون أساسها من عجينة مخبوزة وصلصة طماطم وجبن ذائب.',
      'تُقدم عادةً داخل علب كرتون مربعة وتُقطع إلى مثلثات!',
      'من أشهر أنواعها المارغريتا والبيبروني والفصول الأربعة.',
      'الفطيرة المستديرة المحبوبة التي نطلبها في معظم السهرات.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-clock',
    name: 'الساعة',
    aliases: ['ساعة', 'ساعة اليد', 'clock', 'watch'],
    category: 'culture-oddities',
    hints: [
      'أداة قديمة وحديثة تنظّم مواعيد البشر وحياتهم اليومية.',
      'تطوّرت من المزاول الشمسية والرملية إلى الميكانيكية والذكية.',
      'تحتوي في نسختها الكلاسيكية على أرقام من ١ إلى ١٢ وعقارب متحركة.',
      'تُعلّق على الحائط أو تُلبس في المعصم أو تظهر على الهاتف.',
      'الأداة التي تخبرنا بالوقت والمنبه وتقيس الثواني والدقائق.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-passport',
    name: 'جواز السفر',
    aliases: ['الجواز', 'الباسبور', 'باسبور', 'passport'],
    category: 'culture-oddities',
    hints: [
      'وثيقة رسمية صغيرة الحجم لا غنى عنها عند عبور الحدود الدولية.',
      'تختلف ألوان غلافه بين الدول (أزرق، أخضر، أحمر، أسود).',
      'يحتوي على صورتك وبياناتك الشخصية وصفحات تُوضع عليها الأختام والتأشيرات.',
      'يُبرز أمام ضباط الجوازات في المطارات والموانئ.',
      'الكتيب الرسمي الذي يسمح لك بالسفر إلى خارج بلدك.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-umbrella',
    name: 'المظلة (الشمسية)',
    aliases: ['شمسية', 'مظلة', 'الشمسية', 'umbrella'],
    category: 'culture-oddities',
    hints: [
      'أداة محمولة قابلة للفتح والطي تُحمل باليد في الأجواء المتقلبة.',
      'استُخدمت قديماً في الحضارات الشرقية للوقاية من أشعة الشمس الحارقة.',
      'تتكوّن من مقبض وأذرع معدنية رفيعة وقماش مقاوم للماء.',
      'تنسى كثيراً في المقاهي والسيارات عند توقف المطر.',
      'الأداة التي تفتحها فوق رأسك لتحميك من المطر أو الشمس.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },
  {
    id: 'wai-camera',
    name: 'الكاميرا',
    aliases: ['كاميرا', 'الة التصوير', 'camera'],
    category: 'culture-oddities',
    hints: [
      'جهاز بصري استلهم فكرته الأساسية من «الغرفة المظلمة» لابن الهيثم.',
      'تعتمد على عدسة وفتحة ضوئية لتسجيل اللحظات والمشاهد.',
      'أصبحت اليوم مدمجة في كل هاتف ذكي نحمله في جيبنا.',
      'نبتسم أمامها في المناسبات ونسمع فيها كلمة «تشيز!».',
      'الجهاز المخصص لالتقاط الصور الفوتوغرافية وتسجيل الفيديو.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isObjectOrPlace: true },
  },

  // =========================================================================
  // 6. الألعاب والشخصيات (games-characters) — 11 شخصية بطولية وألعاب
  // =========================================================================
  {
    id: 'wai-spiderman',
    name: 'سبايدرمان',
    aliases: ['الرجل العنكبوت', 'بيتر باركر', 'spiderman', 'spider-man'],
    category: 'games-characters',
    hints: [
      'بطل خارق من عالم الكوميكس يعيش في مدينة نيويورك.',
      'حصل على قدراته الخارقة بعد حادثة مع كائن صغير في مختبر.',
      'شعاره الشهير: «مع القوة العظيمة تأتي مسؤولية عظيمة».',
      'يتسلق الجدران ويتنقل بين ناطحات السحاب بالخيوط.',
      'اسمه الحقيقي بيتر باركر ويُعرف بـ «الرجل العنكبوت».',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isFictional: true },
  },
  {
    id: 'wai-batman',
    name: 'باتمان',
    aliases: ['الرجل الوطواط', 'بروس واين', 'batman'],
    category: 'games-characters',
    hints: [
      'بطل خارق غامض يحمي مدينة جوثام المظلمة ليلاً.',
      'لا يمتلك قوى خارقة سحرية بل يعتمد على ذكائه وتقنياته المتطورة.',
      'ملياردير في النهار يدعى بروس واين ويساعده خادمه ألفريد.',
      'يرتدي بدلة سوداء ويقود سيارة شهيرة عند ظهور إشارة في السماء.',
      'لُقّب بـ «فارس الظلام» و«الرجل الوطواط».',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isFictional: true },
  },
  {
    id: 'wai-sindbad',
    name: 'سندباد',
    aliases: ['السندباد', 'السندباد البحري', 'sindbad'],
    category: 'games-characters',
    hints: [
      'شخصية مغامرة عربية شهيرة ارتبطت بحكايات ألف ليلة وليلة.',
      'عاش في بغداد وعشق الإبحار واستكشاف الجزر الغامضة.',
      'رافقه في مسلسل الكرتون العربي طائر ناطق يدعى ياسمينة وعلي بابا وعلاء الدين.',
      'خاض سبع رحلات بحرية مليئة بالعجائب والوحوش الأسطورية.',
      'البحار العربي الشهير صاحب «الرحلات السبع».',
    ],
    traits: { isHuman: true, isReal: false, isArab: true, isMale: true, isFictional: true },
  },
  {
    id: 'wai-captain-majid',
    name: 'كابتن ماجد',
    aliases: ['الكابتن ماجد', 'ماجد كامل', 'تسوباسا', 'captain tsubasa'],
    category: 'games-characters',
    hints: [
      'شخصية أنمي شهيرة أحبها جيل التسعينيات في العالم العربي.',
      'تُعد الكرة صديقته الأولى منذ طفولته في الطريق والملعب.',
      'لعب إلى جانب ياسين وبسام وحارس المرمى وليد.',
      'اشتهر بتسديداته الصاروخية التي تكاد تمزق الشباك وتستغرق حلقات!',
      'بطل أنمي كرة القدم العربي «كابتن ماجد».',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isAthlete: true, isFictional: true },
  },
  {
    id: 'wai-conan',
    name: 'المحقق كونان',
    aliases: ['كونان', 'سينشي كودو', 'ادوجاوا كونان', 'conan'],
    category: 'games-characters',
    hints: [
      'شخصية أنمي بوليسية ذكية مستمرة منذ أكثر من عشرين عاماً.',
      'كان في الأصل طالباً ثانوياً عبقرياً قبل أن يتقلص جسده.',
      'يساعد المحقق توغو موري عبر إبرة تخدير وربطة عنق مبدّلة للأصوات.',
      'يرتدي نظارة مستديرة ويبحث عن أفراد العصابة السوداء.',
      'مقولته الشهيرة: «الحقيقة دائماً واحدة!».',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isFictional: true },
  },
  {
    id: 'wai-harry-potter',
    name: 'هاري بوتر',
    aliases: ['بوتر', 'harry potter'],
    category: 'games-characters',
    hints: [
      'فتى يتيم اكتشف في سن الحادية عشرة أنه ينتمي لعالم السحرة.',
      'تعلّم في مدرسة هوجوارتس للسحر برفقة رون وهيرميون.',
      'يلعب رياضة «الكويدتش» على مكنسة طائرة.',
      'يحمل ندبة على شكل صاعقة في جبينه من عدوه اللدود فولدمورت.',
      'الساحر الأشهر الذي يرتدي نظارة مستديرة في سلسلة جي كي رولينغ.',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isFictional: true },
  },
  {
    id: 'wai-spongebob',
    name: 'سبونج بوب',
    aliases: ['سبونجبوب', 'سبونج بوب سكوير بانتس', 'spongebob'],
    category: 'games-characters',
    hints: [
      'شخصية كرتونية مرحة تسكن في أعماق المحيط داخل مدينة قاع الهامور.',
      'صديقه المقرب نجم بحر وردي اللون يدعى بسيط.',
      'جاره الدائم أخطبوط متذمر يدعى شفيق ولديه حلزون أليف.',
      'يعمل طباخاً في مطعم مستر سلطع لصنع سلطع برغر.',
      'الإسفنجة الصفراء ذات البنطال المربع التي تسكن في حبة أناناس!',
    ],
    traits: { isHuman: false, isReal: false, isArab: false, isMale: true, isFictional: true },
  },
  {
    id: 'wai-mickey',
    name: 'ميكي ماوس',
    aliases: ['ميكي', 'mickey', 'mickey mouse'],
    category: 'games-characters',
    hints: [
      'أشهر شخصية كرتونية كلاسيكية في التاريخ منذ عام ١٩٢٨.',
      'صديقته المقربة ميني وصديقاه المقربان بطوط وبندق.',
      'يمتاز بأذنيه الدائريتين الكبيرتين وقفازيه الأبيضين.',
      'يرتدي سروالاً أحمر بزرّين أبيضين وحذاءً أصفر كبيراً.',
      'الفأر الشهير الذي يمثل الرمز الرئيسي لشركة ديزني.',
    ],
    traits: { isHuman: false, isReal: false, isArab: false, isMale: true, isFictional: true, isAnimal: true },
  },
  {
    id: 'wai-naruto',
    name: 'ناروتو',
    aliases: ['ناروتو اوزوماكي', 'naruto'],
    category: 'games-characters',
    hints: [
      'شخصية أنمي يابانية عنيدة تحلم بتحقيق أعلى رتبة في قريتها.',
      'نشأ وحيداً في قرية الورق المخفية وبداخله قوة الثعلب ذي التسعة ذيول.',
      'يرتدي زياً برتقالياً وعصابة رأس عليها رمز القرية.',
      'صديقه ومنافسه الأبرز ساسكي وأستاذه كاكاشي.',
      'النينجا الذي يحلم بأن يصبح «الهوكاجي» ويحب حساء الرامن.',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isFictional: true },
  },
  {
    id: 'wai-super-mario',
    name: 'سوبر ماريو',
    aliases: ['ماريو', 'mario', 'super mario'],
    category: 'games-characters',
    hints: [
      'شخصية ألعاب فيديو أيقونية ظهرت أول مرة عام ١٩٨١.',
      'يعمل سباكاً ويرتدي قبعة حمراء وشارباً كثيفاً وقفازات بيضاء.',
      'يعيش في مملكة الفطر برفقة شقيقه الأخضر لويجي.',
      'يقفز فوق السلاحف ويجمع العملات الذهبية لإنقاذ الأميرة بيتش.',
      'أشهر شخصية في تاريخ ألعاب شركة نينتندو.',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isFictional: true },
  },
  {
    id: 'wai-sherlock',
    name: 'شارلوك هولمز',
    aliases: ['شيرلوك هولمز', 'هولمز', 'sherlock holmes'],
    category: 'games-characters',
    hints: [
      'شخصية أدبية بوليسية ابتكرها الكاتب الأسكتلندي آرثر كونان دويل.',
      'يقطن في العنوان الشهير ٢٢١ ب شارع بيكر في لندن.',
      'يرافقه دائماً صديقه الطبيب جون واطسون لتوثيق قضاياه.',
      'يعتمد على الملاحظة الدقيقة والتحليل المنطقي والعدسة المكبرة.',
      'أشهر محقق خاص خيالي في تاريخ الأدب والسينما.',
    ],
    traits: { isHuman: true, isReal: false, isArab: false, isMale: true, isFictional: true },
  },

  // =========================================================================
  // 7. الطبيعة والحيوانات (nature-animals) — 11 كائناً طبيعياً
  // =========================================================================
  {
    id: 'wai-lion',
    name: 'الأسد',
    aliases: ['اسد', 'الاسد', 'ملك الغابة', 'السبع', 'lion'],
    category: 'nature-animals',
    hints: [
      'كائن بري مفترس يعيش غالباً في مجموعات تُسمى «زمرة».',
      'صوته القوي يُسمى «الزئير» ويمكن سماعه من مسافات بعيدة.',
      'تتولى إناثه معظم مهام الصيد في سهول السافانا.',
      'يتميز ذكره بشعر كثيف يحيط برأسه وعنقه يسمى اللبدة.',
      'الحيوان الملقب بـ «ملك الغابة».',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-dolphin',
    name: 'الدولفين',
    aliases: ['دولفين', 'الدلفين', 'دلفين', 'dolphin'],
    category: 'nature-animals',
    hints: [
      'كائن بحري ذكي واجتماعي جداً يعيش في مجموعات.',
      'رغم حياته في الماء، ليس سمكة بل من الثدييات ويتنفس الهواء.',
      'يستخدم الموجات الصوتية (الصدى) لتحديد المواقع والتواصل.',
      'يشتهر بقفزاته الاستعراضية فوق أمواج البحر وودّه مع البشر.',
      'الحيوان البحري المبتسم الماهر في السيرك المائي.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-camel',
    name: 'الجمل',
    aliases: ['جمل', 'الناقة', 'الابل', 'سفينة الصحراء', 'camel'],
    category: 'nature-animals',
    hints: [
      'حيوان ارتبط اسمه بتراث العرب وصحاريهم منذ القدم.',
      'يمتلك رموشاً طويلة وأذنين مبطنتين لتحميه من العواصف الرملية.',
      'يستطيع السير لأيام طويلة دون شرب الماء.',
      'يخزن الدهون في جزء بارز فوق ظهره يُسمى السنام.',
      'الحيوان الملقب بـ «سفينة الصحراء».',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isAnimal: true },
  },
  {
    id: 'wai-bee',
    name: 'النحلة',
    aliases: ['نحلة', 'النحل', 'نحل', 'bee'],
    category: 'nature-animals',
    hints: [
      'كائن صغير منظم يعيش في مستعمرات دقيقة النظام.',
      'تقوم بدور حيوي في تلقيح الأزهار والنباتات.',
      'تتواصل مع رفيقاتها عبر حركات راقصة لتحديد مكان الرحيق.',
      'تبني بيوتها من خلايا سداسية الشكل متقنة الصنع.',
      'الحشرة التي تنتج العسل وشمع الخلية ولها سورة باسمها في القرآن.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-octopus',
    name: 'الأخطبوط',
    aliases: ['اخطبوط', 'الاخطبوط', 'octopus'],
    category: 'nature-animals',
    hints: [
      'كائن بحري شديد الذكاء يجيد التمويه وتغيير لونه.',
      'يستطيع فتح الأغطية الزجاجية والهروب من أضيق الفتحات.',
      'يمتلك ثلاثة قلوب ودماً أزرق اللون!',
      'يطلق سحابة من الحبر الأسود عند الشعور بالخطر.',
      'الكائن البحري الشهير بأذرعه الثماني الملتفة.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-falcon',
    name: 'الصقر',
    aliases: ['صقر', 'الشاهين', 'الحر', 'falcon'],
    category: 'nature-animals',
    hints: [
      'طائر جارح يتمتع بحدة بصر تفوق بصر الإنسان بأضعاف.',
      'يُعد أسرع كائن حي على وجه الأرض أثناء الانقضاض من السماء.',
      'يمثل رمزاً للفخر والشجاعة في التراث الخليجي والعربي.',
      'يُدرّب على الصيد ويوضع على يده قفاز جلدي خاص.',
      'الطائر الجارح الذي يتربع على شعار عدة دول عربية.',
    ],
    traits: { isHuman: false, isReal: true, isArab: true, isAnimal: true },
  },
  {
    id: 'wai-penguin',
    name: 'البطريق',
    aliases: ['بطريق', 'penguin'],
    category: 'nature-animals',
    hints: [
      'كائن من فصيلة الطيور لكنه لا يستطيع الطيران في الهواء.',
      'يقضي معظم حياته في المياه الجليدية في نصف الكرة الجنوبي.',
      'يسبح بمهارة عالية مستخدماً جناحيه كزعانف.',
      'يمشي متمايلاً على الثلج في مجموعات متلاصقة للتدفئة.',
      'الطائر القطبي الذي يبدو كأنه يرتدي بدلة رسمية سوداء وبيضاء.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-panda',
    name: 'الباندا',
    aliases: ['باندا', 'دب الباندا', 'panda'],
    category: 'nature-animals',
    hints: [
      'حيوان ثديي ضخم ومحبوب يعيش في الغابات الجبلية بالصين.',
      'يُعد رمزاً عالمياً لحماية البيئة والحياة البرية.',
      'يقضي أكثر من نصف يومه مستيقظاً في الأكل فقط!',
      'يتغذى بشكل أساسي على سيقان نبات الخيزران (البامبو).',
      'الدب الهادئ ذو الفرو الأبيض والأسود وحلقات العين السوداء.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-giraffe',
    name: 'الزرافة',
    aliases: ['زرافة', 'giraffe'],
    category: 'nature-animals',
    hints: [
      'حيوان عشبي مسالم يعيش في سهول السافانا الأفريقية.',
      'يمتاز بلسان طويل داكن اللون يتجاوز طوله ٤٠ سنتيمتراً.',
      'تساعده قامته المرتفعة على رصد المفترسين من مسافات شاسعة.',
      'يغطي جلده بقع بنية هندسية متفرقة ولا توجد زرافتان بنفس النقش.',
      'أطول حيوان بري على وجه الأرض برقبته الطويلة.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-cheetah',
    name: 'الفهد الصيّاد',
    aliases: ['الفهد', 'فهد', 'الشيتا', 'cheetah'],
    category: 'nature-animals',
    hints: [
      'قط بري رشيق ينشط في الصيد نهاراً على عكس كثير من السنوريات.',
      'توجد على وجهه خطوط سوداء تشبه الدموع أسفل عينيه لتقليل وهج الشمس.',
      'يتسارع من السكون إلى ١٠٠ كيلومتر في الساعة في ثلاث ثوانٍ تقريباً.',
      'يصل في عدوه الخاطف إلى نحو ١٢٠ كيلومتراً في الساعة.',
      'أسرع حيوان بري على الإطلاق.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
  {
    id: 'wai-owl',
    name: 'البومة',
    aliases: ['بومة', 'البوم', 'owl'],
    category: 'nature-animals',
    hints: [
      'طائر ليلي يشتهر بطيرانه الصامت تماماً أثناء الصيد.',
      'يرمز في بعض الثقافات إلى الحكمة والهدوء.',
      'تقع عيناه في مقدمة وجهه بشكل ثابت ولا تتحركان في محجرهما.',
      'يعوّض ثبات عينيه بقدرته المذهلة على تدوير رأسه حتى ٢٧٠ درجة.',
      'الطائر الليلي ذو العينين الواسعتين وصوت «الهوهو» في الغابة.',
    ],
    traits: { isHuman: false, isReal: true, isArab: false, isAnimal: true },
  },
];
