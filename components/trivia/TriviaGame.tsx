import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getBotDifficultyLabel } from '../../lib/botEngine';
import type { Player, RoomState, TriviaGameState } from '../../types/game';

interface TriviaGameProps {
  room: RoomState;
  game: TriviaGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onSubmitAnswer: (optionIndex: number) => Promise<void> | void;
  onRevealRound: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;

function getDifficultyLabel(d: 'easy' | 'medium' | 'hard'): string {
  if (d === 'easy') return 'سهل';
  if (d === 'hard') return 'صعب';
  return 'متوسط';
}

export function TriviaGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onSubmitAnswer,
  onRevealRound,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: TriviaGameProps) {
  const [now, setNow] = useState(() => Date.now());
  const autoRevealRoundRef = useRef<number | null>(null);

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const myAnswer = game.answers?.[currentPlayerId];
  const hasAnswered = Boolean(myAnswer);

  const answeredCount = useMemo(
    () => players.filter((p) => Boolean(game.answers?.[p.id])).length,
    [players, game.answers],
  );

  // Live countdown ticker
  useEffect(() => {
    if (game.phase !== 'question' || !game.questionEndsAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [game.phase, game.questionEndsAt]);

  const remainingMs =
    game.phase === 'question' && game.questionEndsAt
      ? Math.max(0, game.questionEndsAt - now)
      : 0;
  const remainingSec = Math.ceil(remainingMs / 1000);
  const totalMs = Math.max(1000, game.questionDurationSec * 1000);
  const progressRatio =
    game.phase === 'question' ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;

  // Auto-reveal when countdown reaches zero (driven by Host)
  useEffect(() => {
    if (!isHost || game.phase !== 'question' || !game.questionEndsAt) return;
    if (remainingMs > 0) return;
    if (autoRevealRoundRef.current === game.roundNumber) return;
    autoRevealRoundRef.current = game.roundNumber;
    void onRevealRound();
  }, [isHost, game.phase, game.questionEndsAt, game.roundNumber, remainingMs, onRevealRound]);

  // Keyboard shortcuts 1..4 for snappy answering
  useEffect(() => {
    if (game.phase !== 'question' || hasAnswered) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        void onSubmitAnswer(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game.phase, hasAnswered, onSubmitAnswer]);

  const leaderboard = useMemo(() => {
    return [...players].sort((a, b) => {
      const sa = game.matchScores?.[a.id] ?? 0;
      const sb = game.matchScores?.[b.id] ?? 0;
      if (sb !== sa) return sb - sa;
      const ca = game.correctCounts?.[a.id] ?? 0;
      const cb = game.correctCounts?.[b.id] ?? 0;
      if (cb !== ca) return cb - ca;
      return a.joinedAt - b.joinedAt;
    });
  }, [players, game.matchScores, game.correctCounts]);

  const myStreak = game.streaks?.[currentPlayerId] ?? 0;
  const isUrgent = game.phase === 'question' && remainingSec <= 5;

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
            <span>معلومات عامة</span>
            <span aria-hidden="true">·</span>
            <span>نهاية المسابقة ({game.totalRounds} أسئلة)</span>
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
                  بطل المعلومات: {champion.name}
                </h1>
                <p className="text-sm text-amber-300 font-semibold tabular-nums">
                  {game.matchScores?.[champion.id] ?? 0} نقطة ·{' '}
                  {game.correctCounts?.[champion.id] ?? 0} إجابات صحيحة من {game.totalRounds}
                </p>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-white/[0.08] space-y-2.5 text-right">
            {leaderboard.map((p, idx) => {
              const avatar = getAvatarById(p.avatarId);
              const score = game.matchScores?.[p.id] ?? 0;
              const correct = game.correctCounts?.[p.id] ?? 0;
              const bestStreak = game.bestStreaks?.[p.id] ?? 0;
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
                        {correct}/{game.totalRounds} صحيحة
                        {bestStreak >= 2 ? ` · أفضل سلسلة ×${bestStreak}` : ''}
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
                بانتظار صاحب الغرفة لبدء مسابقة جديدة أو العودة للغرفة
              </p>
            )}
          </div>
        </section>
      </motion.div>
    );
  }

  // =========================================================================
  // ACTIVE QUESTION & ROUND RESULTS VIEW
  // =========================================================================
  const summary = game.roundSummary;
  const question = game.currentQuestion;
  const isResults = game.phase === 'round-results' && Boolean(summary);
  const myEntry = summary?.entries.find((e) => e.playerId === currentPlayerId);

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
          <span className="font-display font-bold text-white">معلومات عامة</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-amber-300 font-bold">
            السؤال {game.roundNumber} / {game.totalRounds}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{question.category}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">{getDifficultyLabel(question.difficulty)}</span>
        </div>

        <div className="flex items-center gap-3">
          {myStreak >= 2 && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>سلسلة ×{myStreak}</span>
            </span>
          )}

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
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Question Arena */}
        <div className="lg:col-span-8 space-y-5">
          <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-7 space-y-6">
            {/* Timer & Answer Progress */}
            {game.phase === 'question' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs sm:text-sm tabular-nums">
                  <span className="text-slate-400">
                    تمت الإجابة: <strong className="text-white">{answeredCount}</strong> / {players.length}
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
                    className={`h-full rounded-full transition-transform duration-200 origin-right ${
                      isUrgent ? 'bg-rose-500' : 'bg-amber-400'
                    }`}
                    style={{ transform: `scaleX(${progressRatio})` }}
                  />
                </div>
              </div>
            )}

            {/* Question Prompt */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>اختر الإجابة الصحيحة{game.phase === 'question' ? ' (أو اضغط ١–٤)' : ''}</span>
              </div>
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white leading-snug text-balance">
                {question.question}
              </h2>
            </div>

            {/* 4 Multiple Choice Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {question.options.map((optionText, idx) => {
                const isSelectedByMe = myAnswer?.optionIndex === idx;
                const isCorrectOption = isResults && summary?.correctIndex === idx;
                const isMyWrongPick = isResults && isSelectedByMe && !isCorrectOption;

                let cardStyle =
                  'bg-[#0E1525] border-white/[0.09] hover:border-amber-400/50 hover:bg-[#131C30] text-white';

                if (isResults) {
                  if (isCorrectOption) {
                    cardStyle = 'bg-emerald-500/15 border-emerald-400 text-white';
                  } else if (isMyWrongPick) {
                    cardStyle = 'bg-rose-500/15 border-rose-400 text-rose-100';
                  } else {
                    cardStyle = 'bg-[#0E1525]/70 border-white/[0.05] text-slate-400';
                  }
                } else if (isSelectedByMe) {
                  cardStyle = 'bg-amber-400/15 border-amber-400 text-white';
                } else if (hasAnswered) {
                  cardStyle = 'bg-[#0E1525]/60 border-white/[0.05] text-slate-400';
                }

                const disabled = game.phase !== 'question' || hasAnswered;

                return (
                  <motion.button
                    key={`${question.id}_opt_${idx}`}
                    type="button"
                    disabled={disabled}
                    whileTap={disabled ? undefined : { scale: 0.98 }}
                    onClick={() => void onSubmitAnswer(idx)}
                    className={`min-h-[68px] p-4 rounded-2xl border text-right flex items-center justify-between gap-3 transition-colors ${cardStyle} ${
                      disabled ? 'cursor-default' : 'cursor-pointer'
                    } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0 ${
                          isCorrectOption
                            ? 'bg-emerald-400 text-[#0D1321]'
                            : isMyWrongPick
                              ? 'bg-rose-400 text-[#0D1321]'
                              : isSelectedByMe
                                ? 'bg-amber-400 text-[#0D1321]'
                                : 'bg-white/[0.07] text-slate-300'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="font-semibold text-sm sm:text-base leading-snug">
                        {optionText}
                      </span>
                    </div>

                    {isCorrectOption && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    )}
                    {isMyWrongPick && (
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Post-selection waiting feedback */}
            {game.phase === 'question' && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06]">
                <p className="text-xs sm:text-sm text-slate-300">
                  {hasAnswered
                    ? 'تم تسجيل إجابتك! بانتظار بقية اللاعبين أو انتهاء الوقت...'
                    : game.speedBonus !== false
                      ? 'اختر إجابتك بسرعة لكسب مكافأة السرعة (+٥٠ نقطة إضافية).'
                      : 'اختر الإجابة الصحيحة قبل انتهاء المؤقت.'}
                </p>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => void onRevealRound()}
                    className="min-h-[40px] px-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-bold text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    كشف الإجابة الآن
                  </button>
                )}
              </div>
            )}

            {/* Round Results: Explanation + Personal Result + Next CTA */}
            {isResults && summary && (
              <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                {/* Personal Outcome Banner */}
                <div
                  className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                    myEntry?.isCorrect
                      ? 'bg-emerald-500/10 border-emerald-400/35'
                      : 'bg-rose-500/10 border-rose-400/30'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {myEntry?.isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                    )}
                    <div className="text-sm font-bold text-white">
                      {myEntry?.isCorrect
                        ? 'إجابة صحيحة! أحسنت'
                        : myEntry?.optionIndex === null
                          ? 'انتهى الوقت قبل إرسال إجابتك'
                          : 'إجابة خاطئة — حظ أوفر في السؤال القادم'}
                    </div>
                  </div>
                  <div className="font-display font-extrabold text-base tabular-nums text-amber-300">
                    {myEntry?.pointsEarned ? `+${myEntry.pointsEarned} نقطة` : '0 نقطة'}
                  </div>
                </div>

                {/* Brief Educational Explanation */}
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

                {/* Round Answers Breakdown */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                    <span>نتائج اللاعبين في هذا السؤال</span>
                    <span>
                      أجاب صح: {summary.correctCount} / {summary.entries.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {summary.entries.map((entry) => {
                      const p = playerMap[entry.playerId];
                      if (!p) return null;
                      const avatar = getAvatarById(p.avatarId);
                      const isFastest = summary.fastestCorrectId === entry.playerId;
                      return (
                        <div
                          key={entry.playerId}
                          className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#0E1525] border border-white/[0.06]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg ${avatar.bgClass} flex items-center justify-center text-sm shrink-0`}
                              aria-hidden="true"
                            >
                              {avatar.emoji}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                                <span>{p.name}</span>
                                {isFastest && (
                                  <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 tabular-nums">
                                {entry.isCorrect
                                  ? `صح · ${((entry.responseMs ?? 0) / 1000).toFixed(1)} ث`
                                  : entry.optionIndex === null
                                    ? 'لم يُجب'
                                    : 'خطأ'}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                              entry.pointsEarned > 0 ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                          >
                            {entry.pointsEarned > 0 ? `+${entry.pointsEarned}` : '0'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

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

        {/* Live Leaderboard Sidebar */}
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
              const streak = game.streaks?.[p.id] ?? 0;
              const answered = Boolean(game.answers?.[p.id]);
              const isMe = p.id === currentPlayerId;

              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border ${
                    isMe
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
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        {p.isBot && <span>{getBotDifficultyLabel(p.botDifficulty)}</span>}
                        {game.phase === 'question' ? (
                          <span className={answered ? 'text-emerald-400' : 'text-slate-500'}>
                            {answered ? 'أجاب' : 'يفكر...'}
                          </span>
                        ) : streak >= 2 ? (
                          <span className="text-orange-300 tabular-nums">سلسلة ×{streak}</span>
                        ) : (
                          <span className="tabular-nums">
                            {game.correctCounts?.[p.id] ?? 0} صح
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
