import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Flag,
  RotateCcw,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getBotDifficultyLabel } from '../../lib/botEngine';
import {
  computeAllRoundPoints,
  doesAnswerMatchLetter,
  evaluateCategoryAnswers,
  haveAllActiveLetterPlayersSubmitted,
  LETTER_DUPLICATE_POINTS,
  LETTER_UNIQUE_POINTS,
  type LetterAnswerStatus,
} from '../../lib/letterEngine';
import { sound } from '../../lib/sound';
import type { Player, RoomState } from '../../types/game';

interface LetterChallengeGameProps {
  room: RoomState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onSubmitAnswers: (answers: Record<string, string>, lockFinal: boolean) => Promise<void> | void;
  onEndWriting: () => Promise<void> | void;
  onSetReviewCategory: (categoryIndex: number) => Promise<void> | void;
  onToggleRejection: (categoryId: string, targetPlayerId: string) => Promise<void> | void;
  onToggleObjection: (categoryId: string, targetPlayerId: string) => Promise<void> | void;
  onFinishReview: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => Promise<void> | void;
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function getStatusMeta(status: LetterAnswerStatus): {
  label: string;
  textClass: string;
  bgClass: string;
} {
  switch (status) {
    case 'unique':
      return {
        label: `فريدة +${LETTER_UNIQUE_POINTS}`,
        textClass: 'text-emerald-300',
        bgClass: 'bg-emerald-500/15 border-emerald-400/35',
      };
    case 'duplicate':
      return {
        label: `مكررة +${LETTER_DUPLICATE_POINTS}`,
        textClass: 'text-amber-300',
        bgClass: 'bg-amber-400/15 border-amber-400/35',
      };
    case 'wrong-letter':
      return {
        label: 'حرف خاطئ · 0',
        textClass: 'text-rose-300',
        bgClass: 'bg-rose-500/15 border-rose-400/35',
      };
    case 'rejected':
      return {
        label: 'مرفوضة · 0',
        textClass: 'text-rose-300',
        bgClass: 'bg-rose-500/15 border-rose-400/35',
      };
    case 'empty':
    default:
      return {
        label: 'بدون إجابة · 0',
        textClass: 'text-slate-400',
        bgClass: 'bg-white/[0.04] border-white/[0.08]',
      };
  }
}

export function LetterChallengeGame({
  room,
  players,
  currentPlayerId,
  isHost,
  onSubmitAnswers,
  onEndWriting,
  onSetReviewCategory: _onSetReviewCategory,
  onToggleRejection,
  onToggleObjection,
  onFinishReview,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: LetterChallengeGameProps) {
  const game = room.letterGame;
  const [now, setNow] = useState(() => Date.now());
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localReviewIndex, setLocalReviewIndex] = useState(0);

  const draftsRef = useRef<Record<string, string>>({});
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const autoSavedRoundRef = useRef<string | null>(null);
  const hostAutoEndedRoundRef = useRef<string | null>(null);
  const playedVictoryRef = useRef<boolean>(false);

  draftsRef.current = drafts;

  const roundKey = game ? `${game.roundNumber}:${game.currentLetter}` : '';

  // Reset local drafts whenever a new round starts
  useEffect(() => {
    if (!game) return;
    const saved = game.submissions[currentPlayerId] ?? {};
    const initial: Record<string, string> = {};
    for (const cat of game.categories) {
      initial[cat.id] = saved[cat.id] ?? '';
    }
    setDrafts(initial);
    draftsRef.current = initial;
    setIsSubmitting(false);
    autoSavedRoundRef.current = null;
    hostAutoEndedRoundRef.current = null;
    // Focus first category input on round start (desktop friendly)
    window.setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 120);
  }, [roundKey, currentPlayerId]);

  // Reset local review tab to the first category when entering review phase
  useEffect(() => {
    if (game?.phase === 'review') {
      setLocalReviewIndex(0);
    }
  }, [game?.phase, roundKey]);

  // Live 250ms clock tick during writing phase
  useEffect(() => {
    if (!game || game.phase !== 'writing' || !game.writingEndsAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [game?.phase, game?.writingEndsAt]);

  // Victory fanfare on final results
  useEffect(() => {
    if (game?.phase === 'final-results') {
      if (!playedVictoryRef.current) {
        playedVictoryRef.current = true;
        sound.victory();
      }
    } else {
      playedVictoryRef.current = false;
    }
  }, [game?.phase]);

  const remainingMs =
    game?.phase === 'writing' && game.writingEndsAt ? game.writingEndsAt - now : 0;

  const hasSubmitted = Boolean(game?.submittedPlayerIds?.[currentPlayerId]);

  // Auto-save player draft right at timer expiration so nothing typed is lost
  useEffect(() => {
    if (!game || game.phase !== 'writing' || !game.writingEndsAt) return;
    if (hasSubmitted) return;
    if (remainingMs <= 1000 && autoSavedRoundRef.current !== roundKey) {
      autoSavedRoundRef.current = roundKey;
      void onSubmitAnswers(draftsRef.current, false);
    }
  }, [game, hasSubmitted, remainingMs, roundKey, onSubmitAnswers]);

  // Host: auto-advance to review ~950ms after timer expires (grace window for drafts),
  // OR immediately if a player disconnected and all remaining active players have submitted.
  useEffect(() => {
    if (!isHost || !game || game.phase !== 'writing') return;

    const allRemainingDone = haveAllActiveLetterPlayersSubmitted(
      room.players,
      game.submittedPlayerIds,
    );
    const timerExpiredWithGrace =
      game.writingEndsAt !== null && remainingMs <= -950;

    if (
      (allRemainingDone || timerExpiredWithGrace) &&
      hostAutoEndedRoundRef.current !== roundKey
    ) {
      hostAutoEndedRoundRef.current = roundKey;
      void onEndWriting();
    }
  }, [
    isHost,
    game,
    room.players,
    remainingMs,
    roundKey,
    onEndWriting,
  ]);

  const activePlayerIds = useMemo(() => players.map((p) => p.id), [players]);

  const projectedRoundPoints = useMemo(() => {
    if (!game) return {};
    return computeAllRoundPoints(room.players, game);
  }, [room.players, game]);

  const rankedPlayers = useMemo(() => {
    if (!game) return [];
    return [...players].sort((a, b) => {
      const scoreDiff = (game.matchScores[b.id] ?? 0) - (game.matchScores[a.id] ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (game.roundPoints[b.id] ?? 0) - (game.roundPoints[a.id] ?? 0);
    });
  }, [players, game]);

  if (!game) return null;

  const totalDurationMs = game.durationSec * 1000;
  const progressPct =
    totalDurationMs > 0
      ? Math.max(0, Math.min(100, (remainingMs / totalDurationMs) * 100))
      : 0;
  const isLowTime = game.phase === 'writing' && remainingMs <= 10_000;

  const filledValidCount = game.categories.filter((cat) =>
    doesAnswerMatchLetter(drafts[cat.id] ?? '', game.currentLetter),
  ).length;
  const filledAnyCount = game.categories.filter(
    (cat) => (drafts[cat.id] ?? '').trim().length > 0,
  ).length;

  const submittedCount = players.filter((p) => Boolean(game.submittedPlayerIds[p.id])).length;

  const handleLockSubmit = async () => {
    if (isSubmitting || hasSubmitted) return;
    setIsSubmitting(true);
    try {
      await onSubmitAnswers(drafts, true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeReviewIdx = Math.max(
    0,
    Math.min(game.categories.length - 1, localReviewIndex),
  );
  const activeReviewCategory = game.categories[activeReviewIdx] ?? game.categories[0];

  const activeCategoryEvals = activeReviewCategory
    ? evaluateCategoryAnswers(
        activePlayerIds,
        game.currentLetter,
        activeReviewCategory.id,
        game.submissions,
        game.rejectedAnswers,
        game.objections ?? {},
        room.players,
      )
    : {};

  const handleSelectReviewCategory = (idx: number) => {
    const clamped = Math.max(0, Math.min(game.categories.length - 1, idx));
    setLocalReviewIndex(clamped);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      {/* Top Stage Header */}
      <header className="rounded-3xl bg-[#161F33] border border-white/[0.08] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="font-display font-extrabold text-lg sm:text-xl text-white">
            أتوبيس كومبليت
          </h1>
          <span className="text-xs sm:text-sm text-slate-400 tabular-nums">
            غرفة{' '}
            <span dir="ltr" className="font-mono font-bold text-amber-300">
              {room.code}
            </span>
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-xs sm:text-sm text-slate-300 font-semibold tabular-nums">
            الجولة {game.roundNumber} من {game.totalRounds}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-xs sm:text-sm text-amber-300 font-bold">
            حرف «{game.currentLetter}»
          </span>
        </div>

        {isHost && (
          <button
            type="button"
            onClick={() => void onReturnToLobby()}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#0E1525] border border-white/10 hover:border-white/25 text-slate-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع للوبي</span>
          </button>
        )}
      </header>

      <AnimatePresence mode="wait">
        {/* ======================== PHASE 1: WRITING ======================== */}
        {game.phase === 'writing' && (
          <motion.section
            key={`writing-${roundKey}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {/* Letter Hero + Live Countdown */}
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <motion.div
                    initial={{ scale: 0.85, rotate: -4 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-amber-400/15 border-2 border-amber-400 text-amber-300 font-display font-black text-5xl sm:text-6xl flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/10 select-none"
                    aria-label={`حرف الجولة ${game.currentLetter}`}
                  >
                    {game.currentLetter}
                  </motion.div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-amber-300/90">
                      سباق السرعة — أتوبيس كومبليت
                    </p>
                    <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                      اكتب كلمات تبدأ بحرف «{game.currentLetter}»
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400">
                      إجابة فريدة = {LETTER_UNIQUE_POINTS} نقاط · إجابة مكررة ={' '}
                      {LETTER_DUPLICATE_POINTS} نقاط · يتم حفظ إجاباتك تلقائياً عند انتهاء الوقت
                    </p>
                  </div>
                </div>

                <div
                  className={`rounded-2xl px-4 py-3 border flex items-center justify-center gap-2.5 shrink-0 tabular-nums transition-colors ${
                    isLowTime
                      ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                      : 'bg-[#0E1525] border-white/10 text-amber-300'
                  }`}
                >
                  <Clock className={`w-5 h-5 ${isLowTime ? 'animate-pulse text-rose-300' : ''}`} />
                  <span dir="ltr" className="font-mono font-extrabold text-2xl sm:text-3xl">
                    {formatTimer(remainingMs)}
                  </span>
                </div>
              </div>

              {/* Timer Progress Bar */}
              <div className="h-2 rounded-full bg-[#0E1525] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isLowTime ? 'bg-rose-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Active Player Input Sheet vs Submitted Waiting View */}
            {!hasSubmitted ? (
              <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {game.categories.map((cat, idx) => {
                    const value = drafts[cat.id] ?? '';
                    const trimmed = value.trim();
                    const isValid =
                      trimmed.length > 0 &&
                      doesAnswerMatchLetter(trimmed, game.currentLetter);
                    const isWrongLetter = trimmed.length > 0 && !isValid;

                    return (
                      <div
                        key={cat.id}
                        className={`rounded-2xl bg-[#0E1525] border p-3.5 space-y-2 transition-colors ${
                          isValid
                            ? 'border-emerald-400/45'
                            : isWrongLetter
                              ? 'border-rose-400/45'
                              : 'border-white/[0.08] focus-within:border-amber-400/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`letter-cat-${cat.id}`}
                            className="font-display font-bold text-sm text-white"
                          >
                            {cat.label}
                          </label>
                          {isValid && (
                            <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              مطابق
                            </span>
                          )}
                          {isWrongLetter && (
                            <span className="text-xs font-semibold text-rose-300 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              لا يبدأ بحرف «{game.currentLetter}»
                            </span>
                          )}
                        </div>

                        <input
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          id={`letter-cat-${cat.id}`}
                          type="text"
                          value={value}
                          maxLength={42}
                          autoComplete="off"
                          placeholder={`كلمة لـ ${cat.label} بحرف «${game.currentLetter}»...`}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setDrafts((prev) => ({ ...prev, [cat.id]: nextVal }));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const nextInput = inputRefs.current[idx + 1];
                              if (nextInput) {
                                nextInput.focus();
                              } else {
                                void handleLockSubmit();
                              }
                            }
                          }}
                          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#161F33] border border-white/[0.08] text-white placeholder:text-slate-500 text-base font-medium focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Submit Bar */}
                <div className="pt-3 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm text-slate-300 tabular-nums flex items-center gap-2 flex-wrap">
                    <span>
                      تمت تعبئة{' '}
                      <strong className="text-white">
                        {filledAnyCount} / {game.categories.length}
                      </strong>{' '}
                      فئات
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="text-emerald-300 font-semibold">
                      {filledValidCount} مطابقة للحرف
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="text-slate-400">
                      أنهى {submittedCount} من {players.length} لاعبين
                    </span>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    disabled={isSubmitting}
                    onClick={() => void handleLockSubmit()}
                    className="min-h-[50px] px-7 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-[#0D1321] font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? 'جاري الإرسال...' : 'إرسال إجاباتي الآن'}</span>
                  </motion.button>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-[#161F33] border border-emerald-400/25 p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-lg text-white">
                        تم إرسال إجاباتك!
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-400">
                        بانتظار باقي اللاعبين أو انتهاء العداد للانتقال إلى فرز الإجابات...
                      </p>
                    </div>
                  </div>

                </div>

                {/* Compact preview of my locked answers */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {game.categories.map((cat) => {
                    const ans = (game.submissions[currentPlayerId]?.[cat.id] ?? '').trim();
                    return (
                      <div
                        key={cat.id}
                        className="rounded-2xl bg-[#0E1525] border border-white/[0.06] px-3.5 py-2.5"
                      >
                        <p className="text-[11px] text-slate-400">{cat.label}</p>
                        <p className="text-sm font-bold text-white truncate mt-0.5">
                          {ans || '—'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live Players Progress Strip */}
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                <span className="font-semibold text-slate-300">حالة اللاعبين في هذه الجولة</span>
                <span>
                  أنهى {submittedCount} / {players.length}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {players.map((p) => {
                  const avatar = getAvatarById(p.avatarId);
                  const done = Boolean(game.submittedPlayerIds[p.id]);
                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl px-3 py-2.5 border flex items-center gap-2.5 transition-colors ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-400/30'
                          : 'bg-[#0E1525] border-white/[0.06]'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0`}
                        aria-hidden="true"
                      >
                        {avatar.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold text-white truncate">{p.name}</span>
                          {p.isBot && <Bot className="w-3 h-3 text-amber-300 shrink-0" />}
                        </div>
                        <span
                          className={`text-[11px] font-semibold ${
                            done ? 'text-emerald-300' : 'text-slate-400'
                          }`}
                        >
                          {done ? 'أنهى ✓' : 'يكتب الآن...'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.section>
        )}

        {/* ======================== PHASE 2: REVIEW & SCORING ======================== */}
        {game.phase === 'review' && activeReviewCategory && (
          <motion.section
            key={`review-${roundKey}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {/* Review Banner + Legend */}
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                    فرز الإجابات — حرف «{game.currentLetter}»
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    راجع كل فئة — يمكن لصاحب الغرفة قبول أو رفض الكلمات، كما تُرفض الإجابة تلقائياً عند اعتراض الأغلبية.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold tabular-nums flex-wrap shrink-0">
                  <span className="text-emerald-300">فريدة +{LETTER_UNIQUE_POINTS}</span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-amber-300">مكررة +{LETTER_DUPLICATE_POINTS}</span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-rose-300">خطأ / مرفوضة 0</span>
                </div>
              </div>

              {/* Category Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {game.categories.map((cat, idx) => {
                  const isActive = idx === activeReviewIdx;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectReviewCategory(idx)}
                      className={`min-h-[42px] px-4 rounded-2xl text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-amber-400 text-[#0D1321]'
                          : 'bg-[#0E1525] border border-white/[0.08] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Answers List for Selected Category */}
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 font-display font-black text-lg flex items-center justify-center">
                    {game.currentLetter}
                  </span>
                  <div>
                    <h3 className="font-display font-extrabold text-lg text-white">
                      فئة: {activeReviewCategory.label}
                    </h3>
                    <p className="text-xs text-slate-400 tabular-nums">
                      الفئة {activeReviewIdx + 1} من {game.categories.length}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeReviewIdx <= 0}
                    onClick={() => handleSelectReviewCategory(activeReviewIdx - 1)}
                    aria-label="الفئة السابقة"
                    className="min-h-[40px] px-3 rounded-xl bg-[#0E1525] border border-white/10 hover:border-white/25 disabled:opacity-40 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span className="hidden sm:inline">السابقة</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeReviewIdx >= game.categories.length - 1}
                    onClick={() => handleSelectReviewCategory(activeReviewIdx + 1)}
                    aria-label="الفئة التالية"
                    className="min-h-[40px] px-3 rounded-xl bg-[#0E1525] border border-white/10 hover:border-white/25 disabled:opacity-40 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span className="hidden sm:inline">التالية</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-white/[0.06]">
                {players.map((player) => {
                  const avatar = getAvatarById(player.avatarId);
                  const evalItem = activeCategoryEvals[player.id] ?? {
                    playerId: player.id,
                    answer: '',
                    status: 'empty' as LetterAnswerStatus,
                    points: 0,
                  };
                  const meta = getStatusMeta(evalItem.status);
                  const key = `${activeReviewCategory.id}:${player.id}`;
                  const objectionMap = game.objections[key] ?? {};
                  const objectionCount = Object.keys(objectionMap).length;
                  const iObjected = Boolean(objectionMap[currentPlayerId]);
                  const hasText = evalItem.answer.trim().length > 0;
                  const matchesLetter =
                    hasText &&
                    doesAnswerMatchLetter(evalItem.answer, game.currentLetter);
                  const hostDecision = game.rejectedAnswers?.[key];
                  const isRejected = evalItem.status === 'rejected';
                  const statusLabel =
                    isRejected && hostDecision === true
                      ? 'مرفوضة من الهوست · 0'
                      : meta.label;

                  return (
                    <div
                      key={player.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl ${avatar.bgClass} border border-white/10 flex items-center justify-center text-lg shrink-0`}
                          aria-hidden="true"
                        >
                          {avatar.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs text-slate-400">
                            <span className="font-semibold text-slate-300 truncate">
                              {player.name}
                            </span>
                            {player.id === currentPlayerId && <span>(أنت)</span>}
                            {player.isBot && (
                              <span className="inline-flex items-center gap-0.5 text-amber-300/90">
                                <Bot className="w-3 h-3" />
                                {getBotDifficultyLabel(player.botDifficulty)}
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-base sm:text-lg font-display font-bold mt-0.5 break-words ${
                              hasText
                                ? evalItem.status === 'rejected' ||
                                  evalItem.status === 'wrong-letter'
                                  ? 'text-slate-400 line-through'
                                  : 'text-white'
                                : 'text-slate-500 text-sm font-normal'
                            }`}
                          >
                            {hasText ? evalItem.answer : '— بدون إجابة —'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap sm:justify-end shrink-0">
                        {/* Auto Score Badge */}
                        <span
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold tabular-nums whitespace-nowrap ${meta.bgClass} ${meta.textClass}`}
                        >
                          {statusLabel}
                        </span>

                        {!isRejected && hostDecision === false && (
                          <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-semibold whitespace-nowrap">
                            مقبولة بقرار الهوست
                          </span>
                        )}

                        {/* Host Accept / Reject Control (all players including bots) */}
                        {isHost && hasText && matchesLetter && (
                          <button
                            type="button"
                            onClick={() =>
                              void onToggleRejection(activeReviewCategory.id, player.id)
                            }
                            aria-label={
                              isRejected
                                ? `قبول كلمة ${player.name}`
                                : `رفض كلمة ${player.name}`
                            }
                            className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              isRejected
                                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/25'
                                : 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                            }`}
                          >
                            {isRejected ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>قبول</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" />
                                <span>رفض</span>
                              </>
                            )}
                          </button>
                        )}

                        {/* Peer Objection Button */}
                        {hasText && matchesLetter && player.id !== currentPlayerId && (
                          <button
                            type="button"
                            onClick={() =>
                              void onToggleObjection(activeReviewCategory.id, player.id)
                            }
                            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              iObjected
                                ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                                : 'bg-[#0E1525] border-white/10 text-slate-300 hover:border-amber-400/40'
                            }`}
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>
                              اعتراض{objectionCount > 0 ? ` (${objectionCount})` : ''}
                            </span>
                          </button>
                        )}

                        {/* Show objection count badge to owner when others objected */}
                        {objectionCount > 0 && player.id === currentPlayerId && (
                          <span className="px-2.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-200 text-xs font-semibold inline-flex items-center gap-1 tabular-nums">
                            <Flag className="w-3.5 h-3.5" />
                            {objectionCount} اعتراض
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Projected Round Points + Host Finalize CTA */}
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <p className="text-xs font-semibold text-slate-400">
                  نقاط هذه الجولة المتوقعة (تتحدث لحظياً مع الفرز)
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  {players.map((p) => (
                    <span
                      key={p.id}
                      className="px-3 py-1.5 rounded-xl bg-[#0E1525] border border-white/[0.08] text-xs font-semibold text-slate-200 tabular-nums"
                    >
                      {p.name}:{' '}
                      <strong className="text-amber-300">
                        +{projectedRoundPoints[p.id] ?? 0}
                      </strong>
                    </span>
                  ))}
                </div>
              </div>

              {isHost ? (
                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  {activeReviewIdx < game.categories.length - 1 && (
                    <button
                      type="button"
                      onClick={() => handleSelectReviewCategory(activeReviewIdx + 1)}
                      className="min-h-[48px] px-5 rounded-2xl bg-[#0E1525] border border-white/15 hover:border-amber-400/50 text-white font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>الفئة التالية</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => void onFinishReview()}
                    className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 whitespace-nowrap cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                    <span>اعتماد النقاط وعرض ترتيب الجولة</span>
                  </motion.button>
                </div>
              ) : (
                <p className="text-xs text-slate-400 shrink-0">
                  بانتظار صاحب الغرفة لاعتماد نتائج الفرز...
                </p>
              )}
            </div>
          </motion.section>
        )}

        {/* ======================== PHASE 3: ROUND RESULTS ======================== */}
        {game.phase === 'round-results' && (
          <motion.section
            key={`round-results-${roundKey}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 sm:p-7 space-y-6">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Sparkles className="w-4 h-4" />
                  <span>
                    انتهت الجولة {game.roundNumber} من {game.totalRounds} · حرف «{game.currentLetter}»
                  </span>
                </span>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  ترتيب النقاط بعد الجولة
                </h2>
              </div>

              <div className="space-y-2.5 max-w-2xl mx-auto">
                {rankedPlayers.map((player, index) => {
                  const avatar = getAvatarById(player.avatarId);
                  const gained = game.roundPoints[player.id] ?? 0;
                  const total = game.matchScores[player.id] ?? 0;
                  const isLeader = index === 0 && total > 0;

                  return (
                    <motion.div
                      key={player.id}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`rounded-2xl p-3.5 sm:p-4 border flex items-center justify-between gap-3 ${
                        isLeader
                          ? 'bg-amber-400/10 border-amber-400/40'
                          : 'bg-[#0E1525] border-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                            isLeader
                              ? 'bg-amber-400 text-[#0D1321]'
                              : 'bg-white/[0.06] text-slate-300'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <div
                          className={`w-11 h-11 rounded-2xl ${avatar.bgClass} flex items-center justify-center text-xl shrink-0`}
                          aria-hidden="true"
                        >
                          {avatar.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-bold text-base text-white truncate">
                              {player.name}
                            </span>
                            {isLeader && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
                            {player.isBot && <Bot className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </div>
                          <span className="text-xs font-semibold text-emerald-300 tabular-nums">
                            +{gained} نقطة في هذه الجولة
                          </span>
                        </div>
                      </div>

                      <div className="text-left shrink-0 tabular-nums">
                        <span className="font-display font-extrabold text-xl text-amber-300">
                          {total}
                        </span>
                        <span className="text-xs text-slate-400 block">إجمالي</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                {isHost ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => void onNextRound()}
                    className="min-h-[52px] px-8 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-base inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 cursor-pointer"
                  >
                    <span>
                      {game.roundNumber >= game.totalRounds
                        ? 'عرض النتائج النهائية'
                        : `الجولة التالية (${game.roundNumber + 1} / ${game.totalRounds})`}
                    </span>
                    <ArrowLeft className="w-5 h-5" />
                  </motion.button>
                ) : (
                  <p className="text-sm text-slate-400">
                    بانتظار صاحب الغرفة للانتقال إلى{' '}
                    {game.roundNumber >= game.totalRounds
                      ? 'النتائج النهائية...'
                      : 'الجولة التالية...'}
                  </p>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {/* ======================== PHASE 4: FINAL RESULTS ======================== */}
        {game.phase === 'final-results' && (
          <motion.section
            key="final-results"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            <div className="rounded-3xl bg-[#161F33] border border-amber-400/30 p-6 sm:p-8 text-center space-y-6">
              <div className="space-y-3">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shadow-lg shadow-amber-500/15">
                  <Trophy className="w-8 h-8" />
                </div>
                <p className="text-xs font-bold text-amber-300">
                  انتهى التحدي · {game.totalRounds} جولات ({game.usedLetters.join(' · ')})
                </p>
                {rankedPlayers[0] ? (
                  <>
                    <h2 className="font-display font-black text-2xl sm:text-4xl text-white">
                      بطل أتوبيس كومبليت: {rankedPlayers[0].name}!
                    </h2>
                    <p className="text-sm sm:text-base text-slate-300 tabular-nums">
                      تصدّر الترتيب بـ{' '}
                      <strong className="text-amber-300">
                        {game.matchScores[rankedPlayers[0].id] ?? 0} نقطة
                      </strong>
                    </p>
                  </>
                ) : (
                  <h2 className="font-display font-black text-2xl sm:text-3xl text-white">
                    النتائج النهائية
                  </h2>
                )}
              </div>

              <div className="space-y-2.5 max-w-2xl mx-auto text-right">
                {rankedPlayers.map((player, index) => {
                  const avatar = getAvatarById(player.avatarId);
                  const matchPts = game.matchScores[player.id] ?? 0;
                  const roomPts = room.scores?.[player.id] ?? matchPts;
                  const isChampion = index === 0;

                  return (
                    <div
                      key={player.id}
                      className={`rounded-2xl p-3.5 sm:p-4 border flex items-center justify-between gap-3 ${
                        isChampion
                          ? 'bg-amber-400/15 border-amber-400/50'
                          : 'bg-[#0E1525] border-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                            isChampion
                              ? 'bg-amber-400 text-[#0D1321]'
                              : 'bg-white/[0.06] text-slate-300'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <div
                          className={`w-11 h-11 rounded-2xl ${avatar.bgClass} flex items-center justify-center text-xl shrink-0`}
                          aria-hidden="true"
                        >
                          {avatar.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-bold text-base text-white truncate">
                              {player.name}
                            </span>
                            {isChampion && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
                            {player.isBot && <Bot className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </div>
                          <span className="text-xs text-slate-400 tabular-nums">
                            رصيد الغرفة الكلي: {roomPts} نقطة
                          </span>
                        </div>
                      </div>

                      <div className="text-left shrink-0 tabular-nums">
                        <span className="font-display font-black text-2xl text-amber-300">
                          {matchPts}
                        </span>
                        <span className="text-xs text-slate-400 block">نقطة</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                {isHost ? (
                  <>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => void onRestartGame()}
                      className="min-h-[52px] px-7 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-base inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                      <span>العب مرة أخرى</span>
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => void onReturnToLobby()}
                      className="min-h-[52px] px-6 rounded-2xl bg-[#0E1525] border border-white/15 hover:border-white/30 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <XCircle className="w-4 h-4 text-slate-400" />
                      <span>الرجوع للوبي</span>
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">
                    يمكن لصاحب الغرفة بدء تحدٍ جديد أو إعادتكم للوبي في أي وقت.
                  </p>
                )}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
