import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Crown,
  Hash,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getSharedQuizCategoryLabel } from '../../data/quizCategories';
import {
  formatMeenElaqrabNumber,
  haveAllActiveMeenElaqrabPlayersGuessed,
  MEEN_ELAQRAB_EXACT_BONUS,
  MEEN_ELAQRAB_WIN_POINTS,
  parseMeenElaqrabInput,
} from '../../lib/meenElaqrabEngine';
import { sound } from '../../lib/sound';
import type { MeenElaqrabGameState, Player, RoomState } from '../../types/game';

interface MeenElaqrabGameProps {
  room: RoomState;
  game: MeenElaqrabGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onSubmitGuess: (guess: number) => Promise<void>;
  onRevealRound: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function MeenElaqrabGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onSubmitGuess,
  onRevealRound,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: MeenElaqrabGameProps) {
  const [rawInput, setRawInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);

  const autoRevealRoundRef = useRef<number | null>(null);
  const myGuess = game.guesses[currentPlayerId];
  const hasSubmitted = typeof myGuess === 'number' && Number.isFinite(myGuess);

  const playersMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  useEffect(() => {
    setLocalError(null);
    setIsSubmitting(false);
    if (game.phase === 'guessing') {
      autoRevealRoundRef.current = null;
      setRawInput(
        typeof game.guesses[currentPlayerId] === 'number'
          ? String(game.guesses[currentPlayerId])
          : '',
      );
    } else if (game.phase === 'round-results') {
      sound.reveal();
    } else if (game.phase === 'final-results') {
      sound.victory();
    }
  }, [game.phase, game.roundNumber]);

  useEffect(() => {
    if (game.phase !== 'guessing' || !game.phaseEndsAt) {
      setRemainingSec(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.ceil((game.phaseEndsAt! - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [game.phase, game.phaseEndsAt]);

  useEffect(() => {
    if (!isHost || game.phase !== 'guessing') return;
    if (autoRevealRoundRef.current === game.roundNumber) return;

    if (haveAllActiveMeenElaqrabPlayersGuessed(room.players ?? {}, game.guesses)) {
      autoRevealRoundRef.current = game.roundNumber;
      void onRevealRound();
    }
  }, [game.guesses, game.phase, game.roundNumber, isHost, onRevealRound, room.players]);

  useEffect(() => {
    if (!isHost || game.phase !== 'guessing' || !game.phaseEndsAt) return;
    if (autoRevealRoundRef.current === game.roundNumber) return;

    const msLeft = game.phaseEndsAt - Date.now();
    if (msLeft <= 0) {
      autoRevealRoundRef.current = game.roundNumber;
      void onRevealRound();
      return;
    }

    const timer = window.setTimeout(() => {
      if (autoRevealRoundRef.current !== game.roundNumber) {
        autoRevealRoundRef.current = game.roundNumber;
        void onRevealRound();
      }
    }, msLeft + 250);

    return () => window.clearTimeout(timer);
  }, [game.phase, game.phaseEndsAt, game.roundNumber, isHost, onRevealRound]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (game.phase !== 'guessing' || isSubmitting) return;
    const parsed = parseMeenElaqrabInput(rawInput);
    if (parsed === null) {
      setLocalError('اكتب رقماً صحيحاً أولاً (مثال: ١٩٩٠ أو 12.5).');
      return;
    }
    setLocalError(null);
    setIsSubmitting(true);
    try {
      await onSubmitGuess(parsed);
      sound.vote();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'تعذر إرسال التخمين.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const leaderboard = useMemo(() => {
    return [...players].sort((a, b) => {
      const diff = (game.matchScores[b.id] ?? 0) - (game.matchScores[a.id] ?? 0);
      if (diff !== 0) return diff;
      return a.joinedAt - b.joinedAt;
    });
  }, [players, game.matchScores]);

  const guessedCount = players.filter(
    (p) => typeof game.guesses[p.id] === 'number',
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      {/* Top Bar */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl bg-[#161F33] border border-white/[0.08] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display font-extrabold text-xl text-white">
                مين الأقرب؟
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#0E1525] border border-white/10 text-xs font-mono font-bold text-amber-300 tabular-nums">
                سؤال {game.roundNumber} / {game.totalRounds}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {game.currentQuestion.category}
              {game.category === 'mixed'
                ? ` (${getSharedQuizCategoryLabel(game.category)})`
                : ''}{' '}
              · الوحدة: {game.currentQuestion.unit}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {game.phase === 'guessing' && (
            <div
              className={`min-h-[40px] px-3.5 rounded-xl border flex items-center gap-1.5 font-mono font-bold text-sm tabular-nums ${
                remainingSec <= 5
                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                  : 'bg-[#0E1525] border-white/10 text-amber-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span dir="ltr">{formatSec(remainingSec)}</span>
            </div>
          )}

          {isHost && (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>رجوع للغرفة</span>
            </button>
          )}
        </div>
      </header>

      <AnimatePresence mode="wait">
        {game.phase === 'guessing' && (
          <motion.section
            key={`guessing-${game.roundNumber}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <div className="lg:col-span-7 rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 space-y-6">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/12 border border-amber-400/25 text-amber-300 text-xs font-bold">
                  <Hash className="w-3.5 h-3.5" />
                  <span>{game.currentQuestion.category}</span>
                </span>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white leading-snug">
                  {game.currentQuestion.prompt}
                </h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="meen-elaqrab-input"
                    className="block text-sm font-semibold text-slate-200"
                  >
                    تخمينك الرقمي ({game.currentQuestion.unit})
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      id="meen-elaqrab-input"
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={rawInput}
                      onChange={(e) => setRawInput(e.target.value)}
                      placeholder="0"
                      className="flex-1 h-14 px-4 rounded-2xl bg-[#0E1525] border border-white/10 text-white text-xl font-mono font-bold text-center focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="min-h-[56px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span>{hasSubmitted ? 'تحديث التخمين' : 'تأكيد التخمين'}</span>
                    </button>
                  </div>
                </div>

                {localError && (
                  <p className="text-xs font-semibold text-rose-300">{localError}</p>
                )}

                {hasSubmitted && (
                  <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/30 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      تم حفظ تخمينك:{' '}
                      <strong className="font-mono" dir="ltr">
                        {formatMeenElaqrabNumber(myGuess)}
                      </strong>{' '}
                      ({game.currentQuestion.unit}) — يمكنك تعديله قبل انتهاء الوقت.
                    </span>
                  </div>
                )}
              </form>

              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs text-slate-400">
                  أجاب {guessedCount} من {players.length} لاعبين
                </span>
                <span className="text-xs text-slate-400">
                  تُكشف الإجابة تلقائياً عند إجابة الجميع أو انتهاء الوقت.
                </span>
              </div>
            </div>

            {/* Players Submission Status */}
            <aside className="lg:col-span-5 rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-white">
                  حالة التخمينات
                </h3>
                <span className="text-xs font-mono text-amber-300 tabular-nums">
                  {guessedCount}/{players.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {players.map((p) => {
                  const avatar = getAvatarById(p.avatarId);
                  const done = typeof game.guesses[p.id] === 'number';
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-400/25'
                          : 'bg-[#0E1525] border-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0`}
                        >
                          {avatar.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-white truncate">
                              {p.name}
                            </span>
                            {p.isBot && <Bot className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {game.matchScores[p.id] ?? 0} نقطة
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-xl ${
                          done
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-white/[0.05] text-slate-400'
                        }`}
                      >
                        {done ? 'جاهز ✓' : 'يفكّر...'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </aside>
          </motion.section>
        )}

        {game.phase === 'round-results' && game.roundSummary && (
          <motion.section
            key={`results-${game.roundNumber}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-5"
          >
            {/* Correct Answer Banner */}
            <div className="rounded-3xl bg-gradient-to-br from-[#1B2A48] to-[#131C31] border border-amber-400/35 p-6 text-center space-y-3">
              <p className="text-xs font-bold text-amber-300">الإجابة الصحيحة</p>
              <div className="flex items-baseline justify-center gap-2 flex-wrap">
                <span
                  dir="ltr"
                  className="font-mono font-extrabold text-4xl sm:text-5xl text-white tabular-nums"
                >
                  {formatMeenElaqrabNumber(game.roundSummary.correctAnswer)}
                </span>
                <span className="font-display font-bold text-lg text-amber-300">
                  {game.roundSummary.unit}
                </span>
              </div>
              {game.currentQuestion.fact && (
                <p className="text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
                  {game.currentQuestion.fact}
                </p>
              )}
            </div>

            {/* Ranked Guesses */}
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-display font-bold text-lg text-white">
                  ترتيب القُرب في الجولة
                </h3>
                <span className="text-xs text-slate-400">
                  الأقرب: +{MEEN_ELAQRAB_WIN_POINTS} · إصابة دقيقة: +{MEEN_ELAQRAB_EXACT_BONUS}
                </span>
              </div>

              {game.roundSummary.entries.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">
                  لم يُرسل أي لاعب تخميناً في هذه الجولة.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {game.roundSummary.entries.map((entry) => {
                    const p = playersMap[entry.playerId];
                    const avatar = getAvatarById(p?.avatarId ?? 'fox');
                    const isWinner = game.roundSummary!.winnerIds.includes(entry.playerId);

                    return (
                      <div
                        key={entry.playerId}
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                          isWinner
                            ? 'bg-amber-400/12 border-amber-400/40'
                            : 'bg-[#0E1525] border-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-xl font-mono font-extrabold text-sm flex items-center justify-center shrink-0 ${
                              isWinner
                                ? 'bg-amber-400 text-[#0D1321]'
                                : 'bg-white/[0.06] text-slate-300'
                            }`}
                          >
                            #{entry.rank}
                          </span>
                          <span
                            className={`w-10 h-10 rounded-xl ${avatar.bgClass} flex items-center justify-center text-lg shrink-0`}
                          >
                            {avatar.emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display font-bold text-sm sm:text-base text-white truncate">
                                {p?.name ?? 'لاعب'}
                              </span>
                              {entry.isExact && (
                                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                                  إصابة دقيقة!
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 tabular-nums">
                              الفارق:{' '}
                              <span dir="ltr" className="font-mono text-slate-200">
                                {formatMeenElaqrabNumber(entry.diff)}
                              </span>{' '}
                              {game.roundSummary?.unit}
                            </p>
                          </div>
                        </div>

                        <div className="text-left shrink-0 space-y-0.5">
                          <p className="font-mono font-extrabold text-base text-white tabular-nums" dir="ltr">
                            {formatMeenElaqrabNumber(entry.guess)}
                          </p>
                          {entry.pointsEarned > 0 && (
                            <p className="text-xs font-bold text-amber-300 tabular-nums">
                              +{entry.pointsEarned} نقطة
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pt-3 border-t border-white/[0.07] flex justify-end">
                {isHost ? (
                  <button
                    type="button"
                    onClick={onNextRound}
                    className="min-h-[46px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>
                      {game.roundNumber >= game.totalRounds
                        ? 'عرض النتيجة النهائية'
                        : 'السؤال التالي'}
                    </span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">
                    بانتظار صاحب الغرفة للانتقال للسؤال التالي...
                  </span>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {game.phase === 'final-results' && (
          <motion.section
            key="final-results"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl bg-[#161F33] border border-amber-400/30 p-6 sm:p-8 space-y-6 text-center"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center">
              <Trophy className="w-8 h-8 text-amber-300" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-amber-300">الترتيب النهائي</p>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                بطل مين الأقرب: {leaderboard[0]?.name ?? '—'}
              </h2>
            </div>

            <div className="max-w-xl mx-auto space-y-2.5 text-right">
              {leaderboard.map((p, idx) => {
                const avatar = getAvatarById(p.avatarId);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border ${
                      idx === 0
                        ? 'bg-amber-400/12 border-amber-400/40'
                        : 'bg-[#0E1525] border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {idx === 0 ? (
                        <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                      ) : (
                        <span className="w-5 text-center font-mono text-sm font-bold text-slate-400">
                          {idx + 1}
                        </span>
                      )}
                      <span
                        className={`w-10 h-10 rounded-xl ${avatar.bgClass} flex items-center justify-center text-lg shrink-0`}
                      >
                        {avatar.emoji}
                      </span>
                      <span className="font-display font-bold text-white truncate">
                        {p.name}
                      </span>
                    </div>
                    <span className="font-mono font-extrabold text-amber-300 tabular-nums">
                      {game.matchScores[p.id] ?? 0} نقطة
                    </span>
                  </div>
                );
              })}
            </div>

            {isHost ? (
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onRestartGame}
                  className="min-h-[46px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>لعب مرة أخرى</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="min-h-[46px] px-6 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>العودة للغرفة</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                بانتظار صاحب الغرفة لبدء جولة جديدة أو العودة للغرفة.
              </p>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
