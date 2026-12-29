import type { GameDefinition, GameId } from '../types/game';

const GAME_SEARCH_KEYWORDS: Record<GameId, string> = {
  'bara-elsalfa': 'سباي سباى الجاسوس جاسوس مخفي كلام حفلة spy برا السالفة السالفه',
  'meen-feena': 'مين فينا تصويت ضحك صراحة اصحاب حفلة',
  codenames: 'كود نيمز كودنيمز شفرات فرق كلمات codenames',
  'draw-guess': 'رسم وتخمين رسم سبورة ابداع skribbl gartic draw',
  telephone: 'تليفون قديم هاتف رسم جمل كوميديا gartic phone telephone',
  'would-you-rather': 'لو خيرت خيارات اختيارات نقاش محير wyr',
  'letter-challenge': 'اتوبيس كومبليت حروف انسان حيوان نبات جماد بلاد سرعة',
  domino: 'دومينو احجار طاولة لوح domino',
  shayeb: 'الشايب شايب كوتشينة ورق اوراق بطاقات',
  spades: 'سبيدس كوتشينة ورق اوراق بستوني spades',
  ikhdaahom: 'اخدعهم خداع كذب تأليف معلومات fibbage',
  mafia: 'مافيا غموض ليل نهار محقق طبيب تصويت mafia',
  'meen-elaqrab': 'مين الاقرب ارقام تخمين تقدير معلومات',
  'who-am-i': 'من انا شخصيات تلميحات تخمين غموض',
  mazad: 'مزاد مزايدة سرعة فئات تحدي',
  trivia: 'معلومات عامة ثقافة اسئلة مسابقة اختبار quiz trivia',
  buzzer: 'الجرس جرس سرعة رد فعل مسابقة اسئلة buzzer',
  flags: 'اعلام علم دول عواصم جغرافيا خرائط flags',
  proverbs: 'اكمل المثل امثال شعبية حكم اقوال تراث شعر proverbs',
  'royal-rumble': 'الرويال رامبل رويال رامبل royal rumble تصنيفات اجابات فريدة جيمرز كورة تحدي',
  'word-rush': 'لعبة الكلمات كلمات حرف حروف سرعة كتابة سباق عربي word rush',
  'reversed-words': 'الكلمات المعكوسة كلمات معكوسة مقلوبة عكس حروف سرعة بديهة تحدي reversed words',
  billiards: 'بلياردو سنوكر بليارد 8 ball 9 ball speed pool عصا طاولة تصويب كرات لوح',
  uno: 'اونو أونو uno ورق اوراق بطاقات كروت +2 +4 الوان بطاقة',
  connect4: 'كونكت 4 كونكت ٤ connect 4 connect4 اربعة صف اقراص ذكاء لوح',
  xo: 'إكس أو اكس او xo tic tac toe تيك تاك تو شبكة ذكاء سريع',
  chess: 'شطرنج الشطرنج chess ملك وزير رخ فيل حصان جندي كش مات لوحة ذكاء استراتيجية',
  'with-or-against': 'مع ام ضد مع أم ضد مواقف اسئلة جريئة تصويت نقاش صراحة with or against',
  minigolf: 'ميني جولف ميني غولف جولف غولف حفرة حفر كرة مضمار تصويب رياح plato mini golf minigolf',
  skru: 'سكرو سكوور سكارو skru screw ورق اوراق بطاقات كروت حرامي عين زايغة هات وخد خد بس ذاكرة',
};

export function normalizeArabicSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterGamesByQuery(
  games: GameDefinition[],
  rawQuery: string,
): GameDefinition[] {
  const normalizedQuery = normalizeArabicSearch(rawQuery);
  if (!normalizedQuery) return games;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  return games.filter((game) => {
    const haystack = normalizeArabicSearch(
      `${game.title} ${game.tagline} ${game.description} ${game.categoryLabel} ${GAME_SEARCH_KEYWORDS[game.id] ?? ''}`,
    );
    return tokens.every((token) => haystack.includes(token));
  });
}
