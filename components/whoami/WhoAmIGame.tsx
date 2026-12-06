import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  Lock,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  SkipForward,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import {
  getWhoAmIConcreteCategoryLabel,
  WHO_AM_I_QUICK_QUESTIONS,
} from '../../data/whoAmICharacters';
import {
  WHO_AM_I_MAX_GUESSES,
  WHO_AM_I_MAX_HINTS,
} from '../../lib/whoAmIEngine';
import { sound } from '../../lib/sound';
import type {
  Player,
  RoomState,
  WhoAmIAnswerValue,
  WhoAmIGameState,
} from '../../types/game';

interface WhoAmIGameProps {
  room: RoomState;
  game: WhoAmIGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onRevealHint: () => Promise<void> | void;
  onSubmitGuess: (guessText: string) => Promise<'correct' | 'wrong' | 'ignored'>;
  onAskQuestion: (questionText: string) => Promise<void> | void;
  onAnswerQuestion: (
    questionId: string,
    answer: WhoAmIAnswerValue,
  ) => Promise<void> | void;
  onEndTurn: () => Promise<void> | void;
  onNextTurn: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function WhoAmIGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onRevealHint,
  onSubmitGuess,
  onAskQuestion,
  onAnswerQuestion,
  onEndTurn,
  onNextTurn,
  onRestartGame,
  onReturnToLobby,
}: WhoAmIGameProps) {
  const [guessInput, setGuessInput] = useState('');
  const [questionInput, setQuestionInput] = useState('');
  const [guessFeedback, setGuessFeedback] = useState<string | null>(null);
  const [isBusyAction, setIsBusyAction] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);

  const autoEndedTurnRef = useRef<number | null>(null);

  const playersMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const activePlayer = playersMap[game.activePlayerId];
  const isMyTurn = currentPlayerId === game.activePlayerId;
  const activePlayerGone =
    game.phase === 'playing-turn' && !room.players?.[game.activePlayerId];

  useEffect(() => {
    setGuessInput('');
    setQuestionInput('');
    setGuessFeedback(null);
    setIsBusyAction(false);
    if (game.phase === 'playing-turn') {
      autoEndedTurnRef.current = null;
    } else if (game.phase === 'turn-summary') {
      sound.reveal();
    } else if (game.phase === 'final-results') {
      sound.victory();
    }
  }, [game.phase, game.turnIndex]);

  useEffect(() => {
    if (game.phase !== 'playing-turn' || !game.turnEndsAt) {
      setRemainingSec(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(
        0,
        Math.ceil((game.turnEndsAt! - Date.now()) / 1000),
      );
      setRemainingSec(diff);
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [game.phase, game.turnEndsAt]);

  // Host auto-ends turn if timer expires or active player disconnected
  useEffect(() => {
    if (!isHost || game.phase !== 'playing-turn') return;
    if (autoEndedTurnRef.current === game.turnIndex) return;

    if (activePlayerGone) {
      autoEndedTurnRef.current = game.turnIndex;
      void onEndTurn();
      return;
    }

    if (!game.turnEndsAt) return;
    const msLeft = game.turnEndsAt - Date.now();
    if (msLeft <= 0) {
      autoEndedTurnRef.current = game.turnIndex;
      void onEndTurn();
      return;
    }

    const timer = window.setTimeout(() => {
      if (autoEndedTurnRef.current !== game.turnIndex) {
        autoEndedTurnRef.current = game.turnIndex;
        void onEndTurn();
      }
    }, msLeft + 250);

    return () => window.clearTimeout(timer);
  }, [
    activePlayerGone,
    game.phase,
    game.turnEndsAt,
    game.turnIndex,
    isHost,
    onEndTurn,
  ]);

  const leaderboard = useMemo(() => {
    return [...players].sort((a, b) => {
      const scoreDiff =
        (game.matchScores[b.id] ?? 0) - (game.matchScores[a.id] ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      const solvedDiff =
        (game.solvedCountByPlayer[b.id] ?? 0) -
        (game.solvedCountByPlayer[a.id] ?? 0);
      if (solvedDiff !== 0) return solvedDiff;
      return a.joinedAt - b.joinedAt;
    });
  }, [players, game.matchScores, game.solvedCountByPlayer]);

  const remainingGuesses = Math.max(
    0,
    WHO_AM_I_MAX_GUESSES - game.guesses.length,
  );
  const remainingHints = Math.max(
    0,
    WHO_AM_I_MAX_HINTS - game.revealedHintsCount,
  );
  const categoryLabel = getWhoAmIConcreteCategoryLabel(
    game.currentCharacter.category,
  );

  const handleRevealHint = async () => {
    if (!isMyTurn || remainingHints <= 0 || isBusyAction) return;
    setIsBusyAction(true);
    try {
      await onRevealHint();
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleGuessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || remainingGuesses <= 0 || isBusyAction) return;
    const trimmed = guessInput.trim();
    if (!trimmed) {
      setGuessFeedback('اكتب اسم الشخصية أولاً قبل الإرسال.');
      return;
    }

    setIsBusyAction(true);
    setGuessFeedback(null);
    try {
      const outcome = await onSubmitGuess(trimmed);
      setGuessInput('');
      if (outcome === 'wrong') {
        const leftAfter = Math.max(0, remainingGuesses - 1);
        setGuessFeedback(
          leftAfter > 0
            ? `تخمين غير صحيح — تبقّت لك ${leftAfter} محاولات!`
            : 'انتهت محاولاتك في هذا الدور!',
        );
      }
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleAskQuestionText = async (text: string) => {
    if (!isMyTurn || isBusyAction) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    setIsBusyAction(true);
    try {
      await onAskQuestion(trimmed);
      if (text === questionInput) {
        setQuestionInput('');
      }
    } finally {
      setIsBusyAction(false);
    }
  };

  const activeAvatar = activePlayer
    ? getAvatarById(activePlayer.avatarId)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl bg-[#161F33] border border-white/[0.08] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display font-extrabold text-xl text-white">
                من أنا؟
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#0E1525] border border-white/10 text-xs font-mono font-bold text-amber-300 tabular-nums">
                دور {game.turnIndex + 1} / {game.turnOrder.length}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              التصنيف: {categoryLabel}
              {game.category === 'all' ? ' (متنوع / عشوائي)' : ''} · حتى ٥ تلميحات و٣ تخمينات فقط
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {game.phase === 'playing-turn' && (
            <div
              className={`min-h-[40px] px-3.5 rounded-xl border flex items-center gap-1.5 font-mono font-bold text-sm tabular-nums ${
                remainingSec <= 10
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
        {/* ================= PHASE 1: PLAYING TURN ================= */}
        {game.phase === 'playing-turn' && (
          <motion.section
            key={`turn-${game.turnIndex}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            {/* Left / Main Stage */}
            <div className="lg:col-span-7 space-y-5">
              {/* Identity Card (Secret hidden for active player, visible for spectators) */}
              <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl ${activeAvatar?.bgClass ?? 'bg-slate-700'} flex items-center justify-center text-xl shrink-0`}
                      aria-hidden="true"
                    >
                      {activeAvatar?.emoji ?? '🕵️'}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-bold text-base text-white">
                          {isMyTurn
                            ? 'دورك الآن!'
                            : `دور ${activePlayer?.name ?? 'لاعب'}`}
                        </span>
                        {activePlayer?.isBot && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-semibold text-indigo-200">
                            <Bot className="w-3 h-3" />
                            <span>بوت</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        {isMyTurn
                          ? 'اكتشف شخصيتك السرية قبل نفاد المحاولات أو الوقت'
                          : 'ساعده بإجابات (نعم / لا) دون حرق الاسم مباشرة!'}
                      </p>
                    </div>
                  </div>

                  {/* Attempts & Hints Pills */}
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-[#0E1525] border border-white/[0.08] text-xs font-bold text-slate-200 tabular-nums">
                      التخمينات المتبقية:{' '}
                      <span className="text-amber-300">
                        {remainingGuesses}/{WHO_AM_I_MAX_GUESSES}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Secret Identity Box */}
                {isMyTurn ? (
                  <div className="rounded-2xl bg-gradient-to-br from-[#0E1525] to-[#131C31] border border-amber-400/25 p-5 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>بطاقتك السرية مخفية عنك</span>
                      </div>
                      <p className="font-display font-extrabold text-3xl text-white tracking-wider">
                        ؟ ؟ ؟
                      </p>
                      <p className="text-xs text-slate-400">
                        التصنيف:{' '}
                        <span className="text-slate-200 font-semibold">
                          {categoryLabel}
                        </span>
                      </p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-300 shrink-0">
                      <HelpCircle className="w-8 h-8" />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-gradient-to-br from-amber-400/12 via-[#0E1525] to-[#0E1525] border border-amber-400/35 p-5 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                        <Eye className="w-3.5 h-3.5" />
                        <span>الشخصية السرية (للمشاهدين فقط)</span>
                      </div>
                      <p className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                        {game.currentCharacter.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        التصنيف: {categoryLabel}
                      </p>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                      <Sparkles className="w-7 h-7" />
                    </div>
                  </div>
                )}

                {/* 5 Progressive Hints */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-400" />
                      <span>
                        التلميحات المتدرجة ({game.revealedHintsCount} /{' '}
                        {WHO_AM_I_MAX_HINTS})
                      </span>
                    </h2>

                    {isMyTurn && remainingHints > 0 && (
                      <button
                        type="button"
                        disabled={isBusyAction}
                        onClick={handleRevealHint}
                        className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-[#0D1321] font-display font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>اكشف تلميحاً (-١٥ نقطة)</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {game.currentCharacter.hints.map((hintText, idx) => {
                      const isRevealed = idx < game.revealedHintsCount;
                      return (
                        <div
                          key={idx}
                          className={`rounded-2xl border px-4 py-3 flex items-start gap-3 transition-colors ${
                            isRevealed
                              ? 'bg-[#0E1525] border-amber-400/25 text-slate-100'
                              : 'bg-[#0E1525]/55 border-white/[0.06] text-slate-500'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                              isRevealed
                                ? 'bg-amber-400/15 text-amber-300'
                                : 'bg-white/[0.05] text-slate-500'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          {isRevealed ? (
                            <p className="text-sm leading-relaxed">{hintText}</p>
                          ) : (
                            <p className="text-xs flex items-center gap-1.5 py-1">
                              <Lock className="w-3.5 h-3.5" />
                              <span>
                                {!isMyTurn
                                  ? `تلميح ${idx + 1} (لم يطلبه اللاعب بعد)`
                                  : `تلميح ${idx + 1} مخفي — اضغط «اكشف تلميحاً» عند الحاجة`}
                              </span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Guessing Form (Active Player) + Guess History */}
                <div className="pt-4 border-t border-white/[0.07] space-y-3">
                  {isMyTurn ? (
                    <form onSubmit={handleGuessSubmit} className="space-y-3">
                      <label
                        htmlFor="who-am-i-guess-input"
                        className="block text-sm font-semibold text-slate-200"
                      >
                        تخمين الشخصية ({remainingGuesses} محاولات متبقية)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          id="who-am-i-guess-input"
                          type="text"
                          value={guessInput}
                          onChange={(e) => {
                            setGuessInput(e.target.value);
                            setGuessFeedback(null);
                          }}
                          disabled={remainingGuesses <= 0 || isBusyAction}
                          placeholder="اكتب اسم الشخصية أو الشيء هنا..."
                          maxLength={60}
                          className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#0E1525] border border-white/[0.12] focus:border-amber-400 focus:outline-none text-white placeholder:text-slate-500 text-sm"
                        />
                        <button
                          type="submit"
                          disabled={
                            remainingGuesses <= 0 ||
                            isBusyAction ||
                            !guessInput.trim()
                          }
                          className="min-h-[48px] px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-[#0D1321] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>خمّن الآن</span>
                        </button>
                      </div>

                      {guessFeedback && (
                        <p className="text-xs font-semibold text-rose-300">
                          {guessFeedback}
                        </p>
                      )}
                    </form>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>
                        محاولات {activePlayer?.name ?? 'اللاعب'} ({game.guesses.length}{' '}
                        / {WHO_AM_I_MAX_GUESSES})
                      </span>
                    </div>
                  )}

                  {game.guesses.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {game.guesses.map((g) => (
                        <span
                          key={g.id}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                            g.isCorrect
                              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                              : 'bg-rose-500/12 border-rose-400/30 text-rose-200'
                          }`}
                        >
                          {g.isCorrect ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          <span>
                            محاولة {g.attemptNumber}: {g.text}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

                  {isMyTurn && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isBusyAction}
                        onClick={() => void onEndTurn()}
                        className="text-xs text-slate-400 hover:text-amber-300 inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>استسلام وتخطي الدور</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Quick Yes/No Q&A + Live Standings */}
            <div className="lg:col-span-5 space-y-5">
              {/* Q&A Box */}
              <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                    <MessageCircleQuestion className="w-4 h-4 text-amber-400" />
                    <span>أسئلة سريعة (نعم / لا)</span>
                  </h2>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {game.questions.length} أسئلة
                  </span>
                </div>

                {isMyTurn && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {WHO_AM_I_QUICK_QUESTIONS.map((qText) => (
                        <button
                          key={qText}
                          type="button"
                          disabled={isBusyAction || game.questions.length >= 12}
                          onClick={() => void handleAskQuestionText(qText)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#0E1525] hover:bg-amber-400/15 border border-white/[0.08] hover:border-amber-400/40 text-xs text-slate-200 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          {qText}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleAskQuestionText(questionInput);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={questionInput}
                        onChange={(e) => setQuestionInput(e.target.value)}
                        placeholder="أو اكتب سؤالاً لصاحبك: هل أنا...؟"
                        maxLength={90}
                        disabled={isBusyAction || game.questions.length >= 12}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#0E1525] border border-white/[0.1] focus:border-amber-400 focus:outline-none text-xs text-white placeholder:text-slate-500"
                      />
                      <button
                        type="submit"
                        disabled={
                          isBusyAction ||
                          !questionInput.trim() ||
                          game.questions.length >= 12
                        }
                        className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-[#0D1321] font-bold text-xs transition-colors cursor-pointer"
                      >
                        اسأل
                      </button>
                    </form>
                  </div>
                )}

                {game.questions.length === 0 ? (
                  <div className="rounded-2xl bg-[#0E1525]/70 border border-white/[0.06] px-4 py-5 text-center text-xs text-slate-400">
                    {isMyTurn
                      ? 'اسأل أصدقاءك أو البوتات أي سؤال أعلاه لتضييق الاحتمالات!'
                      : `بانتظار أسئلة ${activePlayer?.name ?? 'اللاعب'} للإجابة عليها بـ نعم أو لا.`}
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                    {game.questions.map((q) => {
                      const entries = Object.entries(q.replies ?? {});
                      const myReply = q.replies?.[currentPlayerId];
                      return (
                        <div
                          key={q.id}
                          className="rounded-2xl bg-[#0E1525] border border-white/[0.07] p-3 space-y-2"
                        >
                          <p className="text-xs font-semibold text-white">
                            {q.text}
                          </p>

                          {!isMyTurn && (
                            <div className="flex items-center gap-1.5">
                              {(
                                [
                                  {
                                    val: 'yes',
                                    label: 'نعم',
                                    activeClass:
                                      'bg-emerald-500/25 border-emerald-400 text-emerald-200',
                                  },
                                  {
                                    val: 'no',
                                    label: 'لا',
                                    activeClass:
                                      'bg-rose-500/25 border-rose-400 text-rose-200',
                                  },
                                  {
                                    val: 'maybe',
                                    label: 'إلى حد ما',
                                    activeClass:
                                      'bg-amber-400/25 border-amber-400 text-amber-200',
                                  },
                                ] as const
                              ).map((btn) => {
                                const selected = myReply === btn.val;
                                return (
                                  <button
                                    key={btn.val}
                                    type="button"
                                    onClick={() =>
                                      void onAnswerQuestion(q.id, btn.val)
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                                      selected
                                        ? btn.activeClass
                                        : 'bg-white/[0.04] border-white/[0.08] text-slate-300 hover:border-white/20'
                                    }`}
                                  >
                                    {btn.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {entries.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {entries.map(([pid, ans]) => {
                                const pName = playersMap[pid]?.name ?? 'لاعب';
                                const ansLabel =
                                  ans === 'yes'
                                    ? 'نعم'
                                    : ans === 'no'
                                      ? 'لا'
                                      : 'إلى حد ما';
                                const ansStyle =
                                  ans === 'yes'
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
                                    : ans === 'no'
                                      ? 'bg-rose-500/15 text-rose-300 border-rose-400/25'
                                      : 'bg-amber-400/15 text-amber-200 border-amber-400/25';
                                return (
                                  <span
                                    key={pid}
                                    className={`px-2 py-0.5 rounded-lg border text-[11px] font-medium ${ansStyle}`}
                                  >
                                    {pName}: {ansLabel}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Live Standings Card */}
              <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>الترتيب المباشر</span>
                  </h2>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {players.length} لاعبين
                  </span>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {leaderboard.map((p, idx) => {
                    const av = getAvatarById(p.avatarId);
                    const isTurn = p.id === game.activePlayerId;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border ${
                          isTurn
                            ? 'bg-amber-400/12 border-amber-400/35'
                            : 'bg-[#0E1525] border-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-bold text-slate-400 w-4 tabular-nums">
                            {idx + 1}
                          </span>
                          <div
                            className={`w-8 h-8 rounded-lg ${av.bgClass} flex items-center justify-center text-sm shrink-0`}
                            aria-hidden="true"
                          >
                            {av.emoji}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                {p.name}
                              </span>
                              {p.isBot && (
                                <Bot className="w-3 h-3 text-indigo-300 shrink-0" />
                              )}
                            </div>
                            {isTurn && (
                              <span className="text-[10px] font-semibold text-amber-300">
                                دوره الآن
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="font-mono text-xs font-bold text-amber-300 tabular-nums shrink-0">
                          {game.matchScores[p.id] ?? 0} ن
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.section>
        )}

        {/* ================= PHASE 2: TURN SUMMARY ================= */}
        {game.phase === 'turn-summary' && game.turnSummary && (
          <motion.section
            key={`summary-${game.turnIndex}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-6"
          >
            <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 sm:p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                      game.turnSummary.solved
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                        : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                    }`}
                  >
                    {game.turnSummary.solved ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          أحسنت يا{' '}
                          {playersMap[game.turnSummary.playerId]?.name ?? 'بطل'}
                          ! تم كشف الشخصية
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>
                          {game.turnSummary.reason === 'timeout'
                            ? 'انتهى الوقت!'
                            : game.turnSummary.reason === 'out-of-guesses'
                              ? 'نفدت المحاولات الثلاث!'
                              : 'تم تخطي الدور'}
                        </span>
                      </>
                    )}
                  </span>

                  <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
                    الشخصية كانت: {game.turnSummary.characterName}
                  </h2>

                  <p className="text-sm text-slate-300">
                    التصنيف:{' '}
                    {getWhoAmIConcreteCategoryLabel(game.turnSummary.category)} ·
                    التلميحات المستخدمة: {game.turnSummary.hintsUsed}/
                    {WHO_AM_I_MAX_HINTS} · المحاولات:{' '}
                    {game.turnSummary.guessesUsed}/{WHO_AM_I_MAX_GUESSES} · الزمن:{' '}
                    {game.turnSummary.elapsedSec} ثانية
                  </p>
                </div>

                <div className="rounded-2xl bg-[#0E1525] border border-amber-400/30 px-6 py-4 text-center shrink-0">
                  <p className="text-xs text-slate-400">نقاط الدور</p>
                  <p className="font-mono font-extrabold text-3xl text-amber-300 tabular-nums">
                    +{game.turnSummary.pointsEarned}
                  </p>
                </div>
              </div>

              {/* Leaderboard between turns */}
              <div className="pt-5 border-t border-white/[0.07] space-y-3">
                <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>جدول الترتيب</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {leaderboard.map((p, idx) => {
                    const av = getAvatarById(p.avatarId);
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0E1525] border border-white/[0.06]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-bold text-amber-300 w-5 tabular-nums">
                            #{idx + 1}
                          </span>
                          <div
                            className={`w-9 h-9 rounded-xl ${av.bgClass} flex items-center justify-center text-base shrink-0`}
                            aria-hidden="true"
                          >
                            {av.emoji}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              عرف {game.solvedCountByPlayer[p.id] ?? 0} شخصيات
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-extrabold text-sm text-amber-300 tabular-nums">
                          {game.matchScores[p.id] ?? 0}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.07] flex justify-end">
                {isHost ? (
                  <button
                    type="button"
                    onClick={() => void onNextTurn()}
                    className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>
                      {game.turnIndex + 1 >= game.turnOrder.length
                        ? 'عرض النتائج النهائية'
                        : 'الدور التالي'}
                    </span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <p className="text-xs text-slate-400">
                    بانتظار صاحب الغرفة للانتقال للدور التالي...
                  </p>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {/* ================= PHASE 3: FINAL RESULTS ================= */}
        {game.phase === 'final-results' && (
          <motion.section
            key="final-results"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 sm:p-8 space-y-6"
          >
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                <Trophy className="w-8 h-8" />
              </div>
              <h2 className="font-display font-extrabold text-3xl text-white">
                نهاية جولة «من أنا؟»
              </h2>
              {leaderboard[0] && (
                <p className="text-base text-amber-300 font-bold flex items-center justify-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  <span>
                    الفائز: {leaderboard[0].name} برصيد{' '}
                    {game.matchScores[leaderboard[0].id] ?? 0} نقطة!
                  </span>
                </p>
              )}
            </div>

            <div className="space-y-2.5 max-w-2xl mx-auto">
              {leaderboard.map((p, idx) => {
                const av = getAvatarById(p.avatarId);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 p-4 rounded-2xl border ${
                      idx === 0
                        ? 'bg-amber-400/12 border-amber-400/35'
                        : 'bg-[#0E1525] border-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono font-extrabold text-base text-amber-300 w-7 tabular-nums">
                        #{idx + 1}
                      </span>
                      <div
                        className={`w-11 h-11 rounded-2xl ${av.bgClass} flex items-center justify-center text-xl shrink-0`}
                        aria-hidden="true"
                      >
                        {av.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-base text-white truncate">
                            {p.name}
                          </span>
                          {idx === 0 && (
                            <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-400 tabular-nums">
                          اكتشف {game.solvedCountByPlayer[p.id] ?? 0} شخصية
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-extrabold text-xl text-amber-300 tabular-nums">
                      {game.matchScores[p.id] ?? 0} ن
                    </span>
                  </div>
                );
              })}
            </div>

            {isHost ? (
              <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void onRestartGame()}
                  className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>لعب جولة جديدة</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="min-h-[48px] px-6 rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-white font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع للغرفة</span>
                </button>
              </div>
            ) : (
              <p className="text-center text-xs text-slate-400">
                بانتظار صاحب الغرفة لبدء جولة جديدة أو العودة للغرفة...
              </p>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
