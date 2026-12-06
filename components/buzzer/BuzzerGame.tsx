import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  CheckCircle2,
  Clock,
  Crown,
  Lightbulb,
  Lock,
  RotateCcw,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getBotDifficultyLabel } from '../../lib/botEngine';
import {
  BUZZER_CORRECT_BASE_POINTS,
  BUZZER_OPEN_DURATION_SEC,
  BUZZER_STEAL_BASE_POINTS,
  BUZZER_STEAL_OPEN_DURATION_SEC,
  BUZZER_WRONG_PENALTY,
} from '../../lib/buzzerEngine';
import type { BuzzerGameState, Player, RoomState } from '../../types/game';

interface BuzzerGameProps {
  room: RoomState;
  game: BuzzerGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onPressBuzzer: () => Promise<boolean> | void;
  onSubmitAnswer: (optionIndex: number) => Promise<void> | void;
  onResolveTimeout: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;

export function BuzzerGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onPressBuzzer,
  onSubmitAnswer,
  onResolveTimeout,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: BuzzerGameProps) {
  const [now, setNow] = useState(() => Date.now());
  const [isPressing, setIsPressing] = useState(false);
  const timeoutGuardRef = useRef<string | null>(null);

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const isLockedOut = Boolean(game.lockedOutPlayerIds?.[currentPlayerId]);
  const isMyAnswerTurn =
    game.phase === 'answering' && game.activeBuzzerId === currentPlayerId;
  const activeBuzzerPlayer = game.activeBuzzerId
    ? playerMap[game.activeBuzzerId]
    : undefined;

  const activeDeadline =
    game.phase === 'open-buzz'
      ? game.buzzEndsAt
      : game.phase === 'answering'
        ? game.answerEndsAt
        : null;

  const totalWindowSec =
    game.phase === 'answering'
      ? game.answerDurationSec
      : game.isStealOpportunity
        ? BUZZER_STEAL_OPEN_DURATION_SEC
        : BUZZER_OPEN_DURATION_SEC;

  // High-frequency countdown tick for snappy buzzer urgency
  useEffect(() => {
    if (!activeDeadline) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 120);
    return () => window.clearInterval(id);
  }, [activeDeadline]);

  const remainingMs = activeDeadline ? Math.max(0, activeDeadline - now) : 0;
  const remainingSec = Math.ceil(remainingMs / 1000);
  const progressRatio = activeDeadline
    ? Math.max(0, Math.min(1, remainingMs / Math.max(1000, totalWindowSec * 1000)))
    : 0;

  // Auto-resolve timeout on deadline expiry (Host or active buzzer holder)
  useEffect(() => {
    if (!activeDeadline || remainingMs > 0) return;
    const canResolve = isHost || isMyAnswerTurn;
    if (!canResolve) return;
    const guardKey = `${game.roundNumber}:${game.phase}:${activeDeadline}`;
    if (timeoutGuardRef.current === guardKey) return;
    timeoutGuardRef.current = guardKey;
    void onResolveTimeout();
  }, [
    activeDeadline,
    remainingMs,
    isHost,
    isMyAnswerTurn,
    game.roundNumber,
    game.phase,
    onResolveTimeout,
  ]);

  const handleBuzzClick = async () => {
    if (game.phase !== 'open-buzz' || isLockedOut || isPressing) return;
    setIsPressing(true);
    try {
      await onPressBuzzer();
    } finally {
      setIsPressing(false);
    }
  };

  // Keyboard shortcuts: Space to buzz during open-buzz; 1..4 to answer when you hold the buzzer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (game.phase === 'open-buzz' && !isLockedOut && e.code === 'Space') {
        e.preventDefault();
        void handleBuzzClick();
      } else if (isMyAnswerTurn && e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        void onSubmitAnswer(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game.phase, isLockedOut, isMyAnswerTurn, onSubmitAnswer, isPressing]);

  const leaderboard = useMemo(() => {
    return [...players].sort((a, b) => {
      const sa = game.matchScores?.[a.id] ?? 0;
      const sb = game.matchScores?.[b.id] ?? 0;
      if (sb !== sa) return sb - sa;
      const ca = game.correctBuzzes?.[a.id] ?? 0;
      const cb = game.correctBuzzes?.[b.id] ?? 0;
      if (cb !== ca) return cb - ca;
      return a.joinedAt - b.joinedAt;
    });
  }, [players, game.matchScores, game.correctBuzzes]);

  const lastAttempt =
    game.attempts && game.attempts.length > 0
      ? game.attempts[game.attempts.length - 1]
      : null;

  // =========================================================================
  // FINAL RESULTS VIEW
  // =========================================================================
  if (game.phase === 'final-results') {
    const champion = leaderboard[0];
    const championAvatar = champion ? getAvatarById(champion.avatarId) : null;

    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6"
      >
        <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 sm:p-8 text-center space-y-5">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-amber-300 tabular-nums">
            <span>الجرس</span>
            <span aria-hidden="true">·</span>
            <span>نهاية التحدي ({game.totalRounds} جولات)</span>
          </div>

          {champion && championAvatar && (
            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <div
                  className={`w-20 h-20 rounded-2xl ${championAvatar.bgClass} flex items-center justify-center text-4xl ring-2 ring-amber-400/70`}
                  aria-hidden="true"
                >
                  {championAvatar.emoji}
                </div>
                <div className="w-8 h-8 rounded-xl bg-amber-400 text-[#0D1321] flex items-center justify-center absolute -top-2.5 -right-2.5 shadow-lg">
                  <Crown className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-1">
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  أسرع جرس: {champion.name}
                </h1>
                <p className="text-sm text-amber-300 font-semibold tabular-nums">
                  {game.matchScores?.[champion.id] ?? 0} نقطة ·{' '}
                  {game.correctBuzzes?.[champion.id] ?? 0} إجابات صحيحة
                  {(game.stealsCount?.[champion.id] ?? 0) > 0
                    ? ` · ${game.stealsCount[champion.id]} خطف`
                    : ''}
                </p>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-white/[0.08] space-y-2.5 text-right">
            {leaderboard.map((p, idx) => {
              const avatar = getAvatarById(p.avatarId);
              const score = game.matchScores?.[p.id] ?? 0;
              const correct = game.correctBuzzes?.[p.id] ?? 0;
              const steals = game.stealsCount?.[p.id] ?? 0;
              const isMe = p.id === currentPlayerId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                    idx === 0
                      ? 'bg-amber-400/10 border-amber-400/35'
                      : isMe
                        ? 'bg-white/[0.05] border-white/15'
                        : 'bg-[#0E1525] border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-sm font-bold text-slate-400 w-6 text-center tabular-nums shrink-0">
                      #{idx + 1}
                    </span>
                    <div
                      className={`w-10 h-10 rounded-xl ${avatar.bgClass} flex items-center justify-center text-lg shrink-0`}
                      aria-hidden="true"
                    >
                      {avatar.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {p.name}
                        {isMe ? ' (أنت)' : ''}
                      </div>
                      <div className="text-xs text-slate-400 tabular-nums">
                        {correct} إجابات صحيحة
                        {steals > 0 ? ` · ${steals} خطف` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="font-display font-extrabold text-lg text-amber-300 tabular-nums shrink-0">
                    {score}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            {isHost ? (
              <>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => void onRestartGame()}
                  className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-bold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>العب مرة أخرى</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={onReturnToLobby}
                  className="min-h-[48px] px-6 rounded-2xl bg-[#0E1525] hover:bg-white/[0.08] text-slate-200 border border-white/10 font-display font-bold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع للغرفة</span>
                </motion.button>
              </>
            ) : (
              <p className="text-xs text-slate-400">
                بانتظار صاحب الغرفة لبدء تحدٍ جديد أو العودة للغرفة
              </p>
            )}
          </div>
        </section>
      </motion.div>
    );
  }

  // =========================================================================
  // ACTIVE BUZZER ARENA (open-buzz / answering / round-results)
  // =========================================================================
  const question = game.currentQuestion;
  const summary = game.roundSummary;
  const isResults = game.phase === 'round-results' && Boolean(summary);
  const isUrgent =
    (game.phase === 'answering' && remainingSec <= 3) ||
    (game.phase === 'open-buzz' && remainingSec <= 4);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      {/* Top Compact HUD */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-300 font-medium tabular-nums">
          <span className="font-display font-bold text-white">الجرس</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-amber-300 font-bold">
            الجولة {game.roundNumber} / {game.totalRounds}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{question.category}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">
            {game.isStealOpportunity
              ? `خطف +${BUZZER_STEAL_BASE_POINTS}`
              : `إجابة +${BUZZER_CORRECT_BASE_POINTS}`}
          </span>
        </div>

        {isHost && (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#161F33] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-slate-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع للغرفة</span>
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Buzzer Stage */}
        <div className="lg:col-span-8 space-y-5">
          <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-7 space-y-6">
            {/* Timer Bar */}
            {(game.phase === 'open-buzz' || game.phase === 'answering') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs sm:text-sm tabular-nums">
                  <span className="text-slate-300 font-semibold">
                    {game.phase === 'open-buzz'
                      ? game.isStealOpportunity
                        ? 'فرصة خطف السؤال — الجرس مفتوح!'
                        : 'الجرس مفتوح — اضغط أولاً لحجز الإجابة'
                      : isMyAnswerTurn
                        ? 'دورك الآن! اختر الإجابة الصحيحة بسرعة'
                        : `حجز الجرس: ${activeBuzzerPlayer?.name ?? 'لاعب'}`}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono font-bold ${
                      isUrgent ? 'text-rose-400' : 'text-amber-300'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                    <span>{remainingSec} ثانية</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#0E1525] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-transform duration-100 origin-right ${
                      game.phase === 'answering'
                        ? isUrgent
                          ? 'bg-rose-500'
                          : 'bg-emerald-400'
                        : isUrgent
                          ? 'bg-rose-500'
                          : 'bg-amber-400'
                    }`}
                    style={{ transform: `scaleX(${progressRatio})` }}
                  />
                </div>
              </div>
            )}

            {/* Question Card */}
            <div className="space-y-2 text-center">
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white leading-snug text-balance">
                {question.question}
              </h2>
            </div>

            {/* Steal Alert after someone missed */}
            {game.phase === 'open-buzz' && game.isStealOpportunity && lastAttempt && (
              <div className="p-3.5 rounded-2xl bg-amber-400/10 border border-amber-400/35 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-200 text-center">
                <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {lastAttempt.outcome === 'timeout'
                    ? `انتهى وقت ${playerMap[lastAttempt.playerId]?.name ?? 'اللاعب'} (-${BUZZER_WRONG_PENALTY})!`
                    : `أخطأ ${playerMap[lastAttempt.playerId]?.name ?? 'اللاعب'} (-${BUZZER_WRONG_PENALTY})!`}{' '}
                  اضغط الجرس الآن واخطف السؤال بـ +{BUZZER_STEAL_BASE_POINTS} نقطة!
                </span>
              </div>
            )}

            {/* PHASE 1: CENTERPIECE GIANT BUZZER */}
            {game.phase === 'open-buzz' && (
              <div className="py-4 flex flex-col items-center justify-center gap-5">
                <motion.button
                  type="button"
                  disabled={isLockedOut || isPressing}
                  whileHover={isLockedOut ? undefined : { scale: 1.03 }}
                  whileTap={isLockedOut ? undefined : { scale: 0.93 }}
                  onClick={() => void handleBuzzClick()}
                  aria-label={isLockedOut ? 'تم قفل جرسك لهذا السؤال' : 'اضغط الجرس الآن'}
                  className={`relative w-48 h-48 sm:w-56 sm:h-56 rounded-full flex flex-col items-center justify-center gap-2 border-4 transition-all select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 ${
                    isLockedOut
                      ? 'bg-[#0E1525] border-slate-700 text-slate-500 cursor-not-allowed'
                      : 'bg-gradient-to-b from-rose-500 via-red-600 to-rose-800 border-amber-300/80 text-white shadow-[0_0_55px_-8px_rgba(244,63,94,0.65),inset_0_4px_18px_rgba(255,255,255,0.3)] hover:shadow-[0_0_70px_-4px_rgba(251,191,36,0.65),inset_0_4px_18px_rgba(255,255,255,0.35)] cursor-pointer'
                  }`}
                >
                  {isLockedOut ? (
                    <>
                      <Lock className="w-11 h-11 text-slate-500" />
                      <span className="font-display font-bold text-base">جرسك مقفول</span>
                      <span className="text-[11px] text-slate-400 px-4 text-center">
                        انتظر محاولة البقية
                      </span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-12 h-12 sm:w-14 sm:h-14 text-amber-200 drop-shadow" />
                      <span className="font-display font-extrabold text-xl sm:text-2xl tracking-tight">
                        اضغط الجرس!
                      </span>
                      <span className="text-xs text-rose-100/90 font-medium">
                        أو اضغط مفتاح المسافة Space
                      </span>
                    </>
                  )}
                </motion.button>

                <p className="text-xs text-slate-400 text-center">
                  الإجابة الصحيحة تمنح{' '}
                  <strong className="text-emerald-400 tabular-nums">
                    +{game.isStealOpportunity ? BUZZER_STEAL_BASE_POINTS : BUZZER_CORRECT_BASE_POINTS}
                  </strong>{' '}
                  نقطة{game.speedBonus !== false ? ' (+مكافأة سرعة)' : ''}، والخطأ يخصم{' '}
                  <strong className="text-rose-400 tabular-nums">-{BUZZER_WRONG_PENALTY}</strong>{' '}
                  نقطة ويفتح الفرصة للخطف.
                </p>
              </div>
            )}

            {/* PHASE 2: ANSWERING (Buzzer claimed) */}
            {game.phase === 'answering' && (
              <div className="space-y-5">
                {activeBuzzerPlayer && (
                  <div
                    className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                      isMyAnswerTurn
                        ? 'bg-emerald-500/15 border-emerald-400/50'
                        : 'bg-amber-400/10 border-amber-400/35'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-xl ${
                          getAvatarById(activeBuzzerPlayer.avatarId).bgClass
                        } flex items-center justify-center text-xl shrink-0`}
                        aria-hidden="true"
                      >
                        {getAvatarById(activeBuzzerPlayer.avatarId).emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-display font-bold text-white truncate">
                          {isMyAnswerTurn
                            ? 'أنت من ضغط الجرس أولاً!'
                            : `${activeBuzzerPlayer.name} ضغط الجرس أولاً!`}
                        </div>
                        <div className="text-xs text-slate-300">
                          {isMyAnswerTurn
                            ? 'اختر الإجابة الصحيحة الآن (أو اضغط ١–٤)'
                            : 'بانتظار اختياره قبل انتهاء الثواني...'}
                        </div>
                      </div>
                    </div>
                    <Bell className="w-6 h-6 text-amber-300 shrink-0" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {question.options.map((optionText, idx) => (
                    <motion.button
                      key={`${question.id}_bz_opt_${idx}`}
                      type="button"
                      disabled={!isMyAnswerTurn}
                      whileTap={isMyAnswerTurn ? { scale: 0.98 } : undefined}
                      onClick={() => void onSubmitAnswer(idx)}
                      className={`min-h-[68px] p-4 rounded-2xl border text-right flex items-center gap-3 transition-colors ${
                        isMyAnswerTurn
                          ? 'bg-[#0E1525] border-emerald-400/40 hover:border-emerald-400 hover:bg-[#131D32] text-white cursor-pointer'
                          : 'bg-[#0E1525]/65 border-white/[0.06] text-slate-400 cursor-default'
                      } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0 ${
                          isMyAnswerTurn
                            ? 'bg-emerald-400 text-[#0D1321]'
                            : 'bg-white/[0.07] text-slate-400'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="font-semibold text-sm sm:text-base leading-snug">
                        {optionText}
                      </span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {/* PHASE 3: ROUND RESULTS */}
            {isResults && summary && (
              <div className="space-y-5">
                {/* Outcome Banner */}
                <div
                  className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                    summary.winnerId
                      ? 'bg-emerald-500/12 border-emerald-400/40'
                      : 'bg-slate-800/60 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {summary.winnerId ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-6 h-6 text-rose-400 shrink-0" />
                    )}
                    <div>
                      <div className="text-sm sm:text-base font-display font-bold text-white">
                        {summary.winnerId
                          ? `${playerMap[summary.winnerId]?.name ?? 'اللاعب'} ${
                              summary.wasSteal ? 'خطف السؤال ببراعة!' : 'أجاب بشكل صحيح!'
                            }`
                          : summary.reason === 'timeout'
                            ? 'انتهى الوقت دون ضغط الجرس'
                            : 'لم يتمكن أحد من الإجابة الصحيحة'}
                      </div>
                      <div className="text-xs text-slate-300">
                        الإجابة الصحيحة:{' '}
                        <strong className="text-emerald-300">
                          {summary.correctOptionText}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Options Reveal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {question.options.map((optionText, idx) => {
                    const isCorrect = idx === summary.correctIndex;
                    return (
                      <div
                        key={`${question.id}_rev_${idx}`}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                          isCorrect
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-[#0E1525]/60 border-white/[0.05] text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-7 h-7 rounded-lg font-display font-bold text-xs flex items-center justify-center shrink-0 ${
                              isCorrect
                                ? 'bg-emerald-400 text-[#0D1321]'
                                : 'bg-white/[0.07] text-slate-400'
                            }`}
                          >
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span className="text-sm font-semibold">{optionText}</span>
                        </div>
                        {isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation */}
                {summary.explanation && (
                  <div className="p-4 rounded-2xl bg-[#0E1525] border border-white/[0.07] flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-amber-300">معلومة سريعة</div>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {summary.explanation}
                      </p>
                    </div>
                  </div>
                )}

                {/* Attempts Timeline */}
                {summary.attempts.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs text-slate-400">سجل محاولات الجرس في هذه الجولة</div>
                    <div className="space-y-2">
                      {summary.attempts.map((att, idx) => {
                        const p = playerMap[att.playerId];
                        const avatar = p ? getAvatarById(p.avatarId) : null;
                        return (
                          <div
                            key={att.id}
                            className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#0E1525] border border-white/[0.06]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono text-xs text-slate-500 tabular-nums">
                                #{idx + 1}
                              </span>
                              {avatar && (
                                <div
                                  className={`w-8 h-8 rounded-lg ${avatar.bgClass} flex items-center justify-center text-sm shrink-0`}
                                  aria-hidden="true"
                                >
                                  {avatar.emoji}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {p?.name ?? 'لاعب غادر'}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {att.outcome === 'correct'
                                    ? att.isSteal
                                      ? 'خطف صحيح'
                                      : 'إجابة صحيحة'
                                    : att.outcome === 'timeout'
                                      ? 'انتهى وقته'
                                      : att.outcome === 'left'
                                        ? 'غادر الجولة'
                                        : 'إجابة خاطئة'}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                                att.pointsDelta > 0
                                  ? 'text-emerald-400'
                                  : att.pointsDelta < 0
                                    ? 'text-rose-400'
                                    : 'text-slate-400'
                              }`}
                            >
                              {att.pointsDelta > 0
                                ? `+${att.pointsDelta}`
                                : att.pointsDelta}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Host Next Button */}
                <div className="pt-2 flex items-center justify-end">
                  {isHost ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => void onNextRound()}
                      className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-bold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>
                        {game.roundNumber >= game.totalRounds
                          ? 'عرض النتائج النهائية'
                          : 'السؤال التالي'}
                      </span>
                      <ArrowLeft className="w-4 h-4" />
                    </motion.button>
                  ) : (
                    <span className="text-xs text-slate-400">
                      بانتظار صاحب الغرفة للانتقال للسؤال التالي...
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Live Leaderboard & Buzzer Status Sidebar */}
        <aside className="lg:col-span-4 rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>لوحة الترتيب</span>
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">
              غرفة {room.code}
            </span>
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pl-0.5">
            {leaderboard.map((p, index) => {
              const avatar = getAvatarById(p.avatarId);
              const score = game.matchScores?.[p.id] ?? 0;
              const isMe = p.id === currentPlayerId;
              const isActive = game.phase === 'answering' && game.activeBuzzerId === p.id;
              const locked = Boolean(game.lockedOutPlayerIds?.[p.id]);

              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border ${
                    isActive
                      ? 'bg-emerald-500/15 border-emerald-400/50'
                      : isMe
                        ? 'bg-amber-400/10 border-amber-400/35'
                        : 'bg-[#0E1525] border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-bold text-slate-400 w-5 text-center tabular-nums shrink-0">
                      {index + 1}
                    </span>
                    <div
                      className={`w-9 h-9 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0`}
                      aria-hidden="true"
                    >
                      {avatar.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        {p.name}
                      </div>
                      <div className="text-[11px] flex items-center gap-1.5 text-slate-400">
                        {p.isBot && <span>{getBotDifficultyLabel(p.botDifficulty)}</span>}
                        {isActive ? (
                          <span className="text-emerald-400 font-semibold">يجيب الآن</span>
                        ) : locked && game.phase !== 'round-results' ? (
                          <span className="text-rose-400">مقفول</span>
                        ) : (
                          <span className="tabular-nums">
                            {game.correctBuzzes?.[p.id] ?? 0} صح
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {index === 0 && score > 0 && (
                      <Award className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                      {score}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
