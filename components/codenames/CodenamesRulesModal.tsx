import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  Infinity as InfinityIcon,
  Scale,
  Shield,
  Skull,
  Sparkles,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface CodenamesRulesModalProps {
  open: boolean;
  onClose: () => void;
}

interface CardTypeShowcaseItem {
  id: 'blue' | 'red' | 'neutral' | 'assassin';
  sampleWord: string;
  title: string;
  countText: string;
  description: string;
  outerClass: string;
  topPanelClass: string;
  wordBarClass: string;
  wordTextClass: string;
}

const CARD_TYPES_SHOWCASE: CardTypeShowcaseItem[] = [
  {
    id: 'blue',
    sampleWord: 'كلب',
    title: 'بطاقات الفريق الأزرق',
    countText: '٨ أو ٩ بطاقات',
    description: 'يجب على الفريق الأزرق كشفها جميعاً للفوز.',
    outerClass: 'bg-[#3A9BCE] border-[#7DC4E6]',
    topPanelClass: 'bg-[#227DB2] border-[#166694]/40',
    wordBarClass: 'bg-[#124B6E] border-[#78BCE0]/30',
    wordTextClass: 'text-[#F2F8FC]',
  },
  {
    id: 'red',
    sampleWord: 'نار',
    title: 'بطاقات الفريق الأحمر',
    countText: '٨ أو ٩ بطاقات',
    description: 'يجب على الفريق الأحمر كشفها جميعاً للفوز.',
    outerClass: 'bg-[#D66855] border-[#E9A195]',
    topPanelClass: 'bg-[#BE4A3A] border-[#9A3224]/40',
    wordBarClass: 'bg-[#78271D] border-[#E59E94]/30',
    wordTextClass: 'text-[#FDF5F4]',
  },
  {
    id: 'neutral',
    sampleWord: 'ماء',
    title: 'المارة الأبرياء (محايدة)',
    countText: '٧ بطاقات',
    description: 'آمنة لا تمنح نقطة للخصم، لكنها تُنهي دورك فوراً.',
    outerClass: 'bg-[#E8CEB0] border-[#F2DEC6]',
    topPanelClass: 'bg-[#DFC09C] border-[#B88F66]/35',
    wordBarClass: 'bg-[#7A5E45] border-[#EFE0CC]/30',
    wordTextClass: 'text-[#FAF7F2]',
  },
  {
    id: 'assassin',
    sampleWord: 'صخرة',
    title: 'بطاقة القاتل السوداء',
    countText: 'بطاقة واحدة',
    description: 'إذا كشفها فريقك يخسر المباراة فوراً ويفوز المنافس!',
    outerClass: 'bg-[#70757F] border-[#B4BAC6]',
    topPanelClass: 'bg-[#434750] border-[#1F2228]/55',
    wordBarClass: 'bg-[#1F2228] border-white/20',
    wordTextClass: 'text-[#ECEEF2]',
  },
];

export function CodenamesCardTypeBadge({ item }: { item: CardTypeShowcaseItem }) {
  return (
    <div className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-3 flex flex-col items-center text-center gap-2.5">
      {/* Two-tone tabletop card miniature */}
      <div
        className={`w-full max-w-[144px] aspect-[1.45/1] rounded-xl p-1 border-2 shadow-md flex flex-col gap-1 ${item.outerClass}`}
      >
        <div
          className={`flex-1 rounded-t-md border flex items-center justify-end px-1.5 ${item.topPanelClass}`}
        >
          {item.id === 'assassin' ? (
            <Skull className="w-3.5 h-3.5 text-zinc-200/90" />
          ) : item.id === 'neutral' ? (
            <UserRound className="w-3.5 h-3.5 text-[#5E432C]/80" />
          ) : (
            <Shield className="w-3.5 h-3.5 text-white/80" />
          )}
        </div>
        <div
          className={`h-[48%] rounded-b-md border flex items-center justify-center px-2 ${item.wordBarClass}`}
        >
          <span
            className={`font-display font-extrabold text-sm sm:text-base tracking-wide leading-none ${item.wordTextClass}`}
          >
            {item.sampleWord}
          </span>
        </div>
      </div>

      <div className="space-y-0.5">
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          <h4 className="font-display font-extrabold text-xs sm:text-sm text-white">
            {item.title}
          </h4>
          <span className="text-[10px] font-semibold text-slate-400">
            ({item.countText})
          </span>
        </div>
        <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
          {item.description}
        </p>
      </div>
    </div>
  );
}

export { CARD_TYPES_SHOWCASE };

export function CodenamesRulesModal({ open, onClose }: CodenamesRulesModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="قوانين لعبة كود نيمز"
            className="w-full max-w-2xl max-h-[88dvh] rounded-3xl bg-[#1B1E26] border border-white/[0.1] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/[0.08] bg-[#222630]/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4.5 h-4.5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display font-extrabold text-base sm:text-lg text-white leading-tight">
                    قوانين لعبة كود نيمز
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-400">
                    أنواع البطاقات الأربع، التلميحات، الأرقام الخاصة، والتحكيم
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق القوانين"
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5">
              {/* 1. Card Types */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-extrabold text-sm sm:text-base text-white">
                    ١. أنواع البطاقات (٢٥ بطاقة على شبكة 5×5)
                  </h3>
                  <span className="text-[11px] font-semibold text-amber-300">
                    الفريق البادئ لديه ٩ بطاقات
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  كل كلمة على اللوحة مرتبطة سراً بأحد الأنواع الأربعة التالية؛ يرى{' '}
                  <strong className="text-white">قائد الشفرة</strong> فقط هويات البطاقات، بينما
                  يحاول <strong className="text-white">المخمّنون</strong> اكتشافها من تلميحاته:
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {CARD_TYPES_SHOWCASE.map((item) => (
                    <CodenamesCardTypeBadge key={item.id} item={item} />
                  ))}
                </div>
              </section>

              {/* 2. Clues & Special Numbers */}
              <section className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-4 space-y-3">
                <h3 className="font-display font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>٢. إعطاء التلميحات والأرقام الخاصة (0 و ∞)</span>
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 w-5 h-5 rounded-md bg-white/[0.08] text-amber-300 font-mono font-extrabold text-xs flex items-center justify-center shrink-0">
                      ١–٩
                    </span>
                    <span>
                      <strong className="text-white">الأرقام العادية:</strong> يعطي قائد الشفرة
                      كلمة واحدة ورقماً يشير لعدد البطاقات المرتبطة بها. يحق للفريق التخمين حتى{' '}
                      <strong className="text-amber-300">الرقم + ١</strong> (تخمين إضافي للحاق
                      بكلمات من تلميحات سابقة).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 w-5 h-5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 font-mono font-extrabold text-xs flex items-center justify-center shrink-0">
                      0
                    </span>
                    <span>
                      <strong className="text-white">الرقم 0 (صفر — استبعاد):</strong> يعني أن{' '}
                      <strong className="text-amber-200">لا توجد أي بطاقة</strong> من بطاقات فريقك
                      مرتبطة بهذه الكلمة (مفيد للتحذير من القاتل أو الخصم)، ويمنح الفريق{' '}
                      <strong className="text-white">تخمينات مفتوحة</strong> حتى الخطأ أو إنهاء
                      الدور.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 w-5 h-5 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 font-mono font-extrabold text-xs flex items-center justify-center shrink-0">
                      <InfinityIcon className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      <strong className="text-white">الرمز ∞ (لانهائي):</strong> يمنح الفريق{' '}
                      <strong className="text-sky-200">عدداً غير محدود من التخمينات</strong> في
                      هذا الدور (مفيد عندما يتبقى عدة كلمات من تلميحات سابقة) دون التقيد بحد معين.
                    </span>
                  </li>
                </ul>
              </section>

              {/* 3. Allowed vs Forbidden Clues + Referee */}
              <section className="space-y-3">
                <h3 className="font-display font-extrabold text-sm sm:text-base text-white">
                  ٣. شروط التلميح الصحيح والممنوع
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-emerald-950/25 border border-emerald-500/30 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-emerald-300 font-display font-bold text-xs sm:text-sm">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>مسموح</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed list-disc list-inside">
                      <li>كلمة عربية واحدة واضحة تربط معنى عدة بطاقات.</li>
                      <li>استخدام 0 للاستبعاد أو ∞ للتخمين المفتوح.</li>
                      <li>التزام الهدوء التام بعد إرسال التلميح.</li>
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-rose-950/25 border border-rose-500/30 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-rose-300 font-display font-bold text-xs sm:text-sm">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>ممنوع</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed list-disc list-inside">
                      <li>كتابة أكثر من كلمة أو استخدام مسافات في التلميح.</li>
                      <li>استخدام كلمة موجودة على اللوحة أو مشتقة مباشرة منها.</li>
                      <li>الإشارة باليد أو التلميح بالكلام أو تعابير الوجه.</li>
                    </ul>
                  </div>
                </div>

                {/* Rival Spymaster Referee */}
                <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-3.5 flex items-start gap-2.5">
                  <Scale className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm text-amber-100 leading-relaxed">
                    <strong className="font-display font-extrabold text-amber-200">
                      المرجع عند الخلاف:
                    </strong>{' '}
                    إذا حدث جدال حول قانونية أي تلميح، فإن{' '}
                    <strong className="text-white underline decoration-amber-400/60 underline-offset-4">
                      قائد الشفرة المنافس هو المرجع الحاسم
                    </strong>{' '}
                    لقبول التلميح أو رفضه.
                  </div>
                </div>
              </section>

              {/* 4. Suggest & Confirm + Win / Loss */}
              <section className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-4 space-y-2.5">
                <h3 className="font-display font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>٤. التخمين، الاقتراح والتأكيد، ونهاية الدور</span>
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed list-disc list-inside">
                  <li>
                    <strong className="text-white">اقترح ثم أكّد:</strong> اضغط على البطاقة
                    لاقتراحها أمام زملائك، ثم اضغط زر{' '}
                    <strong className="text-emerald-300">«تأكيد التخمين»</strong> لكشفها ومنع
                    اللمس بالخطأ.
                  </li>
                  <li>
                    <strong className="text-white">بطاقة لفريقك:</strong> يمكنك متابعة التخمين أو
                    الضغط على <strong className="text-white">«إنهاء الدور»</strong> بأمان.
                  </li>
                  <li>
                    <strong className="text-white">مارة أبرياء أو بطاقة الخصم:</strong> ينتهي
                    دورك فوراً وينتقل للفريق المنافس.
                  </li>
                  <li className="text-rose-200">
                    <AlertTriangle className="w-3.5 h-3.5 inline ml-1 text-rose-400" />
                    <strong className="text-white">بطاقة القاتل السوداء:</strong> خسارة فورية
                    لفريقك وفوز مباشر للفريق المنافس!
                  </li>
                </ul>
              </section>
            </div>

            {/* Footer */}
            <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-white/[0.08] bg-[#222630]/60 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-6 rounded-xl bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37] text-white font-display font-extrabold text-sm transition-colors cursor-pointer"
              >
                فهمت القوانين
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
