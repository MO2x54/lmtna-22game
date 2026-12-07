import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Flame,
  Paintbrush,
  SendHorizontal,
  SkipForward,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getDrawConcreteCategoryLabel } from '../../data/drawWords';
import { useCountdownSound } from '../../hooks/useCountdownSound';
import { buildMaskedWordHint, countWordLetters } from '../../lib/drawEngine';
import { sound } from '../../lib/sound';
import type {
  ConnectionMode,
  DrawGameState,
  DrawStroke,
  Player,
} from '../../types/game';
import { DrawCanvas } from './DrawCanvas';

interface DrawPlayViewProps {
  game: DrawGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  onSyncStrokes: (strokes: DrawStroke[]) => void;
  onSubmitGuess: (text: string) => Promise<'correct' | 'close' | 'guess' | 'ignored'>;
  onEndTurn: () => void;
  onSimulateDemoAction?: () => void;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function DrawPlayView({
  game,
  players,
  currentPlayerId,
  isHost,
  mode: _mode,
  onSyncStrokes,
  onSubmitGuess,
  onEndTurn,
  onSimulateDemoAction: _onSimulateDemoAction,
}: DrawPlayViewProps) {
  const [guessInput, setGuessInput] = useState('');
  const [remainingSec, setRemainingSec] = useState<number>(() =>
    game.turnEndsAt
      ? Math.max(0, Math.ceil((game.turnEndsAt - Date.now()) / 1000))
      : game.drawDurationSec,
  );
  const autoEndedTurnRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const drawer = players.find((p) => p.id === game.drawerId);
  const drawerAvatar = getAvatarById(drawer?.avatarId ?? 'fox');
  const isDrawer = currentPlayerId === game.drawerId;
  const canDraw = isDrawer;
  const hasGuessedCorrectly = Boolean(game.guessedPlayerIds[currentPlayerId]);
  const secretWord = game.currentWord?.word ?? '';
  const wordCategory = game.currentWord
    ? getDrawConcreteCategoryLabel(game.currentWord.category)
    : '';
  const letterCount = countWordLetters(secretWord);
  const hasTimer = Boolean(game.turnEndsAt);
  const revealFirstLetter =
    hasTimer && remainingSec <= Math.floor(game.drawDurationSec / 2);

  const guessersTotal = players.filter((p) => p.id !== game.drawerId).length;
  const guessedCount = Object.keys(game.guessedPlayerIds).length;
  const isUrgent = hasTimer && remainingSec <= 15;

  useCountdownSound(remainingSec, hasTimer);

  // Synced countdown ticker
  useEffect(() => {
    if (!game.turnEndsAt) {
      setRemainingSec(0);
      return;
    }

    const tick = () => {
      const left = Math.max(0, Math.ceil((game.turnEndsAt! - Date.now()) / 1000));
      setRemainingSec(left);

      if (left === 0 && isHost && autoEndedTurnRef.current !== game.turnIndex) {
        autoEndedTurnRef.current = game.turnIndex;
        onEndTurn();
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [game.turnEndsAt, game.turnIndex, isHost, onEndTurn]);

  // Keep chat scrolled to latest message
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [game.messages.length]);

  const handleGuessSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = guessInput.trim();
    if (!trimmed || isDrawer) return;
    setGuessInput('');
    const result = await onSubmitGuess(trimmed);
    if (result === 'correct') {
      sound.correct();
    } else if (result === 'close') {
      sound.reveal();
    }
  };

  const sortedPlayers = [...players].sort(
    (a, b) => (game.matchScores[b.id] ?? 0) - (game.matchScores[a.id] ?? 0),
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4 sm:space-y-5"
    >
      {/* Top Turn HUD: Drawer + Secret/Masked Word + Countdown Timer */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] px-4 py-3.5 sm:px-6 sm:py-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Drawer Identity */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div
            className={`w-11 h-11 rounded-2xl ${drawerAvatar.bgClass} border border-white/10 flex items-center justify-center text-xl shrink-0 select-none`}
            aria-hidden="true"
          >
            {drawerAvatar.emoji}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold">
              <Paintbrush className="w-3.5 h-3.5" />
              <span>الرسام الآن</span>
            </div>
            <p className="font-display font-bold text-base text-white truncate">
              {drawer?.name ?? 'الرسام'}
              {isDrawer && <span className="text-slate-400 font-normal"> (أنت)</span>}
            </p>
          </div>
        </div>

        {/* Secret Word (Drawer / Guessed) OR Masked Hint (Guessers) */}
        <div className="text-center space-y-1">
          {isDrawer || hasGuessedCorrectly ? (
            <>
              <p className="text-xs text-slate-400">
                {isDrawer ? 'الكلمة السرية المطلوب رسمها' : 'أحسنت! خمّنت الكلمة صح'}
                {wordCategory && ` · ${wordCategory}`}
              </p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-amber-300 tracking-wide">
                {secretWord}
              </p>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-400 tabular-nums">
                {wordCategory} · {letterCount} حروف
                {revealFirstLetter && ' · تلميح الحرف الأول'}
              </p>
              <p
                dir="rtl"
                className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-[0.22em] select-none"
              >
                {buildMaskedWordHint(secretWord, revealFirstLetter)}
              </p>
            </>
          )}
        </div>

        {/* Countdown Timer / Untimed Badge */}
        {hasTimer ? (
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl border tabular-nums shrink-0 ${
              isUrgent
                ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                : 'bg-[#0E1525] border-white/10 text-amber-300'
            }`}
            aria-live="off"
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span dir="ltr" className="font-mono font-bold text-xl">
              {formatTimer(remainingSec)}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl border bg-[#0E1525] border-white/10 text-slate-300 shrink-0">
            <Clock className="w-4 h-4 shrink-0 text-slate-400" />
            <span className="font-display font-bold text-xs">بدون مؤقت</span>
          </div>
        )}
      </section>

      {/* Main 2-Column Stage: Canvas (8 cols) + Live Chat & Scores (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Canvas Column */}
        <div className="lg:col-span-8 space-y-3">
          <DrawCanvas
            strokes={game.strokes}
            canDraw={canDraw}
            onSyncStrokes={onSyncStrokes}
          />

          {/* Compact Turn Controls Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
            <span className="text-xs sm:text-sm text-slate-400 tabular-nums">
              خمّن بشكل صحيح: <strong className="text-white">{guessedCount}</strong> من{' '}
              {guessersTotal}
            </span>

            <div className="flex items-center gap-2 flex-wrap">
              {(isDrawer || (isHost && !hasTimer)) && (
                <button
                  type="button"
                  onClick={onEndTurn}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#161F33] border border-white/10 hover:border-white/25 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <SkipForward className="w-4 h-4 text-amber-400" />
                  <span>إنهاء الدور الآن</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Chat & Scores Column */}
        <div className="lg:col-span-4 space-y-4">
          {/* Guessing Chat Panel */}
          <section
            aria-label="شات التخمين المباشر"
            className="rounded-3xl bg-[#161F33] border border-white/[0.08] flex flex-col h-[360px] sm:h-[400px] lg:h-[450px] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white">شات التخمين</h3>
              <span className="text-xs text-slate-400">
                {isDrawer ? 'تخمينات أصحابك لحظياً' : 'اكتب تخمينك بسرعة'}
              </span>
            </div>

            {/* Messages Feed */}
            <div
              ref={chatScrollRef}
              className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2"
            >
              {game.messages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">
                  لم يكتب أحد تخميناً بعد...
                </p>
              ) : (
                game.messages.map((msg) => {
                  if (msg.kind === 'system') {
                    return (
                      <p
                        key={msg.id}
                        className="text-xs text-slate-400 text-center py-1"
                      >
                        {msg.text}
                      </p>
                    );
                  }

                  if (msg.kind === 'correct') {
                    return (
                      <div
                        key={msg.id}
                        className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-1.5 text-emerald-200 font-bold min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="truncate">{msg.text}</span>
                        </div>
                        {typeof msg.pointsEarned === 'number' && (
                          <span className="font-mono font-bold text-emerald-300 tabular-nums shrink-0">
                            +{msg.pointsEarned}
                          </span>
                        )}
                      </div>
                    );
                  }

                  if (msg.kind === 'close') {
                    return (
                      <div
                        key={msg.id}
                        className="rounded-2xl bg-amber-400/12 border border-amber-400/30 px-3 py-2 space-y-0.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-amber-200 truncate">
                            {msg.playerName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-amber-300 font-bold shrink-0">
                            <Flame className="w-3.5 h-3.5" />
                            <span>قريب جداً!</span>
                          </span>
                        </div>
                        <p className="text-slate-100 break-words">{msg.text}</p>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="rounded-2xl bg-[#0E1525] px-3 py-2 text-xs leading-relaxed"
                    >
                      <span className="font-bold text-slate-200 ml-1.5">
                        {msg.playerName}:
                      </span>
                      <span className="text-slate-300 break-words">{msg.text}</span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Guess Input Form */}
            <div className="p-3 border-t border-white/[0.07] bg-[#0E1525]/60">
              {isDrawer ? (
                <p className="text-xs text-slate-400 text-center py-2">
                  أنت الرسام في هذا الدور — ارسم الكلمة بدون كتابة حروف
                </p>
              ) : (
                <form onSubmit={handleGuessSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={guessInput}
                    onChange={(e) => setGuessInput(e.target.value)}
                    maxLength={60}
                    placeholder={
                      hasGuessedCorrectly
                        ? 'أحسنت! يمكنك الدردشة بدون كشف الكلمة...'
                        : 'اكتب تخمينك هنا...'
                    }
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-[#161F33] border border-white/10 focus:border-amber-400 focus:outline-none text-base sm:text-sm text-white placeholder:text-slate-500"
                  />
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.95 }}
                    disabled={!guessInput.trim()}
                    aria-label="إرسال التخمين"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-500 text-[#0D1321] flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <SendHorizontal className="w-4 h-4 rotate-180" />
                  </motion.button>
                </form>
              )}
            </div>
          </section>

          {/* Compact Match Scoreboard */}
          <section
            aria-label="نقاط اللاعبين الحالية"
            className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white">الترتيب المباشر</h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {players.length} لاعبين
              </span>
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {sortedPlayers.map((player) => {
                const avatar = getAvatarById(player.avatarId);
                const playerIsDrawer = player.id === game.drawerId;
                const playerGuessed = Boolean(game.guessedPlayerIds[player.id]);
                const score = game.matchScores[player.id] ?? 0;

                return (
                  <li
                    key={player.id}
                    className="py-2 first:pt-0.5 last:pb-0.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0 select-none`}
                        aria-hidden="true"
                      >
                        {avatar.emoji}
                      </div>
                      <span className="text-sm font-semibold text-white truncate">
                        {player.name}
                      </span>
                      {playerIsDrawer && (
                        <Paintbrush
                          className="w-3.5 h-3.5 text-amber-400 shrink-0"
                          aria-label="الرسام"
                        />
                      )}
                      {playerGuessed && (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-400 shrink-0"
                          aria-label="خمّن الكلمة صح"
                        />
                      )}
                    </div>

                    <span className="font-mono text-sm font-bold text-amber-300 tabular-nums shrink-0">
                      {score}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
