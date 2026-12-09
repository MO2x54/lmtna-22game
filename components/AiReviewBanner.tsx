import { AlertCircle, Loader2, Sparkles, X } from 'lucide-react';
import { sound } from '../lib/sound';
import type { AiRoundEvaluation } from '../types/game';

interface AiReviewBannerProps {
  isHost: boolean;
  isEvaluating: boolean;
  hasEntries: boolean;
  review: AiRoundEvaluation | null | undefined;
  isReviewForCurrentRound: boolean;
  error: string | null;
  onDismissError?: () => void;
  onTriggerEvaluate: () => void;
  buttonLabel?: string;
}

export function AiReviewBanner({
  isHost,
  isEvaluating,
  hasEntries,
  review,
  isReviewForCurrentRound,
  error,
  onDismissError,
  onTriggerEvaluate,
  buttonLabel,
}: AiReviewBannerProps) {
  const showReviewCard = Boolean(review && isReviewForCurrentRound);
  const showHostAction = isHost && hasEntries;

  if (!showHostAction && !showReviewCard && !error && !isEvaluating) {
    return null;
  }

  const resolvedButtonLabel =
    buttonLabel ??
    (showReviewCard ? 'إعادة التقييم بالـ AI' : 'تقييم الإجابات بالذكاء الاصطناعي');

  return (
    <div className="space-y-2.5">
      {showHostAction && (
        <div className="rounded-2xl bg-[#0F1117] border border-violet-400/25 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-400/35 text-violet-300 flex items-center justify-center shrink-0">
              {isEvaluating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                التحكيم الذكي للإجابات المفتوحة
              </p>
              <p className="text-[11px] text-slate-400 leading-snug">
                {isEvaluating
                  ? 'جاري مراجعة الإجابات وإعطاء تقييم وتعليق لكل لاعب...'
                  : 'يقيّم الذكاء الاصطناعي الإجابات تلقائياً مع إبقاء التعديل اليدوي متاحاً لك'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isEvaluating}
            onClick={() => {
              sound.click();
              onTriggerEvaluate();
            }}
            className="min-h-[38px] px-4 rounded-xl bg-violet-600/25 hover:bg-violet-600/35 disabled:opacity-60 border border-violet-400/45 text-violet-100 font-display font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-wait"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>جاري التقييم...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>{resolvedButtonLabel}</span>
              </>
            )}
          </button>
        </div>
      )}

      {!isHost && isEvaluating && (
        <div className="rounded-2xl bg-[#0F1117] border border-violet-400/20 px-3.5 py-2.5 flex items-center gap-2 text-xs text-violet-200">
          <Loader2 className="w-4 h-4 animate-spin shrink-0 text-violet-300" />
          <span>المحكّم الذكي يراجع إجابات الجولة الآن...</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-amber-500/12 border border-amber-400/35 px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs text-amber-100"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="leading-snug">{error}</span>
          </div>
          {onDismissError && (
            <button
              type="button"
              onClick={() => {
                sound.click();
                onDismissError();
              }}
              aria-label="إغلاق رسالة الخطأ"
              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 text-amber-200 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {showReviewCard && review && (
        <div className="rounded-2xl bg-gradient-to-l from-violet-500/12 via-[#0F1117] to-[#0F1117] border border-violet-400/35 px-4 py-3 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-violet-200">
              <Sparkles className="w-3.5 h-3.5 text-violet-300" />
              <span>رأي المحكّم الذكي (AI)</span>
            </span>
            {review.appliedByHost && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                مُطبّق على التقييم
              </span>
            )}
          </div>
          {review.summaryComment && (
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {review.summaryComment}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
