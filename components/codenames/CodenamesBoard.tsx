import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  History,
  Send,
  Shield,
  SkipForward,
  Skull,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  getTeamLabel,
  getTeamSpymasterId,
  teamHasRealOperative,
} from '../../lib/codenamesEngine';
import type {
  CodenamesCard,
  CodenamesGameState,
  ConnectionMode,
  Player,
} from '../../types/game';

interface CodenamesBoardProps {
  game: CodenamesGameState;
  players: Record<string, Player>;
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  error: string | null;
  onSubmitClue: (word: string, count: number) => void;
  onGuessCard: (cardIndex: number) => void;
  onEndTurn: () => void;
  onSimulateDemoStep?: () => void;
}

const CLUE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function getCardColorArabicLabel(color: CodenamesCard['color']): string {
  switch (color) {
    case 'red':
      return 'أحمر';
    case 'blue':
      return 'أزرق';
    case 'neutral':
      return 'محايد';
    case 'assassin':
      return 'قاتلة';
  }
}

export function CodenamesBoard({
  game,
  players,
  currentPlayerId,
  isHost: _isHost,
  mode: _mode,
  error,
  onSubmitClue,
  onGuessCard,
  onEndTurn,
  onSimulateDemoStep: _onSimulateDemoStep,
}: CodenamesBoardProps) {
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState<number>(2);
  const [hideKeyMap, setHideKeyMap] = useState(false);

  const myAssignment = game.assignments[currentPlayerId];
  const isMySpymaster = myAssignment?.role === 'spymaster';
  const showSpymasterKey = isMySpymaster && !hideKeyMap;

  const activeSpymasterId = getTeamSpymasterId(game.assignments, game.currentTeam);
  const activeSpymaster = activeSpymasterId ? players[activeSpymasterId] : undefined;

  const hasRealOp = teamHasRealOperative(players, game.assignments, game.currentTeam);

  const canGiveClue =
    game.turnStage === 'giving-clue' && currentPlayerId === activeSpymasterId;

  const canGuess =
    game.turnStage === 'guessing' &&
    ((myAssignment?.team === game.currentTeam && myAssignment.role === 'operative') ||
      (!hasRealOp && myAssignment?.team === game.currentTeam));

  const canEndTurn =
    game.turnStage === 'guessing' && myAssignment?.team === game.currentTeam;

  const activeTeamIsRed = game.currentTeam === 'red';
  const activeTeamName = getTeamLabel(game.currentTeam);

  const handleClueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clueWord.trim()) return;
    onSubmitClue(clueWord, clueCount);
    setClueWord('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Team Score & Active Turn HUD */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
        {/* Red Team Score */}
        <div
          className={`md:col-span-3 rounded-2xl p-4 border flex items-center justify-between gap-3 transition-colors ${
            activeTeamIsRed
              ? 'bg-rose-500/18 border-rose-400 shadow-md shadow-rose-500/10'
              : 'bg-[#161F33] border-white/[0.08]'
          }`}
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>الفريق الأحمر</span>
            </p>
            <p className="text-[11px] text-slate-400">
              {activeTeamIsRed ? 'دوره الآن' : 'بانتظار دوره'}
            </p>
          </div>
          <div className="text-left tabular-nums">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-white">
              {game.redRemaining}
            </span>
            <span className="text-xs text-slate-400 mr-1">/ {game.redTotal}</span>
          </div>
        </div>

        {/* Center Status & Player Role */}
        <div className="md:col-span-6 rounded-2xl bg-[#161F33] border border-white/[0.08] p-4 flex flex-col justify-center gap-1.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
            <span className={activeTeamIsRed ? 'text-rose-300' : 'text-sky-300'}>
              دور {activeTeamName}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-amber-300">
              {game.turnStage === 'giving-clue'
                ? 'مرحلة إعطاء التلميح'
                : `مرحلة التخمين (متبقي ${game.guessesRemaining})`}
            </span>
          </div>

          {game.lastEventMessage && (
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {game.lastEventMessage}
            </p>
          )}
        </div>

        {/* Blue Team Score */}
        <div
          className={`md:col-span-3 rounded-2xl p-4 border flex items-center justify-between gap-3 transition-colors ${
            !activeTeamIsRed
              ? 'bg-sky-500/18 border-sky-400 shadow-md shadow-sky-500/10'
              : 'bg-[#161F33] border-white/[0.08]'
          }`}
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>الفريق الأزرق</span>
            </p>
            <p className="text-[11px] text-slate-400">
              {!activeTeamIsRed ? 'دوره الآن' : 'بانتظار دوره'}
            </p>
          </div>
          <div className="text-left tabular-nums">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-white">
              {game.blueRemaining}
            </span>
            <span className="text-xs text-slate-400 mr-1">/ {game.blueTotal}</span>
          </div>
        </div>
      </section>

      {/* Player Identity + Spymaster Privacy Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm px-1">
        <div className="flex items-center gap-2 text-slate-300">
          <span>فريقك:</span>
          <strong
            className={
              myAssignment?.team === 'red' ? 'text-rose-300' : 'text-sky-300'
            }
          >
            {myAssignment ? getTeamLabel(myAssignment.team) : 'مشاهد'}
          </strong>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>
            دورك:{' '}
            <strong className="text-amber-300">
              {isMySpymaster ? 'قائد الفريق (يرى الخريطة السرية)' : 'عضو مخمّن'}
            </strong>
          </span>
        </div>

        {isMySpymaster && (
          <button
            type="button"
            onClick={() => setHideKeyMap((prev) => !prev)}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#161F33] border border-white/10 hover:border-amber-400/40 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {hideKeyMap ? (
              <>
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>إظهار ألوان المفتاح</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                <span>إخفاء ألوان المفتاح مؤقتاً</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Clue Input OR Active Clue & End Turn Control Bar */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 sm:p-5 space-y-3">
        {game.turnStage === 'giving-clue' ? (
          canGiveClue ? (
            <form onSubmit={handleClueSubmit} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="font-display font-bold text-base text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>{`اكتب تلميحاً لفريقك (${activeTeamName})`}</span>
                </p>
              </div>

              <div className="flex flex-col lg:flex-row items-stretch gap-3">
                <input
                  type="text"
                  value={clueWord}
                  onChange={(e) => setClueWord(e.target.value)}
                  placeholder="كلمة تلميح واحدة (مثلاً: فضاء)"
                  maxLength={24}
                  className="flex-1 h-12 px-4 rounded-2xl bg-[#0E1525] border border-white/12 text-white placeholder:text-slate-500 text-base font-semibold focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                />

                {/* Number Picker 1..9 */}
                <div
                  className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
                  role="radiogroup"
                  aria-label="عدد الكلمات المرتبطة بالتلميح"
                >
                  {CLUE_NUMBERS.map((num) => {
                    const selected = clueCount === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setClueCount(num)}
                        className={`min-w-[40px] h-12 rounded-xl font-mono font-bold text-sm tabular-nums transition-colors shrink-0 cursor-pointer ${
                          selected
                            ? 'bg-amber-400 text-[#0D1321]'
                            : 'bg-[#0E1525] border border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={!clueWord.trim()}
                  className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  <span>إرسال التلميح</span>
                </motion.button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-1">
              <p className="text-sm text-slate-300">
                بانتظار قائد <strong className={activeTeamIsRed ? 'text-rose-300' : 'text-sky-300'}>{activeTeamName}</strong> ({activeSpymaster?.name ?? 'القائد'}) لكتابة التلميح...
              </p>
            </div>
          )
        ) : (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs text-slate-400">التلميح الحالي:</span>
                <span className="font-display font-extrabold text-2xl text-amber-300">
                  «{game.currentClue?.word}»
                </span>
                <span className="font-mono text-lg font-bold text-white tabular-nums">
                  ({game.currentClue?.count})
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 tabular-nums">
                {canGuess
                  ? `اضغط على البطاقة التي تطابق التلميح · التخمينات المتبقية: ${game.guessesRemaining}`
                  : `أعضاء ${activeTeamName} يخمّنون الآن · التخمينات المتبقية: ${game.guessesRemaining}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {canEndTurn && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={onEndTurn}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#0E1525] border border-white/15 hover:border-amber-400/50 text-slate-100 font-display font-bold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4 text-amber-400" />
                  <span>إنهاء الدور</span>
                </motion.button>
              )}
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-500/12 border border-rose-500/30 px-4 py-2.5 text-xs sm:text-sm text-rose-200 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* 5x5 Codenames Arabic Word Board */}
      <section aria-label="لوحة الكلمات 5×5" className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {game.board.map((card) => {
          const isInteractive = !card.revealed && canGuess;

          let cardStyle =
            'bg-[#1B263F] border border-white/12 text-slate-100';

          if (card.revealed) {
            if (card.color === 'red') {
              cardStyle = 'bg-rose-600/90 border-2 border-rose-300/80 text-white';
            } else if (card.color === 'blue') {
              cardStyle = 'bg-sky-600/90 border-2 border-sky-300/80 text-white';
            } else if (card.color === 'neutral') {
              cardStyle = 'bg-stone-600/75 border border-stone-400/40 text-stone-100';
            } else {
              cardStyle = 'bg-zinc-950 border-2 border-zinc-400 text-white';
            }
          } else if (showSpymasterKey) {
            if (card.color === 'red') {
              cardStyle = 'bg-rose-500/16 border-2 border-rose-400/70 text-rose-100';
            } else if (card.color === 'blue') {
              cardStyle = 'bg-sky-500/16 border-2 border-sky-400/70 text-sky-100';
            } else if (card.color === 'neutral') {
              cardStyle = 'bg-stone-500/12 border border-stone-400/35 text-stone-200';
            } else {
              cardStyle = 'bg-zinc-950/90 border-2 border-zinc-400/80 text-zinc-100';
            }
          }

          const showIdentityTag = card.revealed || showSpymasterKey;

          return (
            <motion.button
              key={card.index}
              type="button"
              disabled={!isInteractive}
              whileTap={isInteractive ? { scale: 0.95 } : undefined}
              onClick={() => isInteractive && onGuessCard(card.index)}
              aria-label={`بطاقة ${card.word}${
                showIdentityTag ? ` (${getCardColorArabicLabel(card.color)})` : ''
              }${card.revealed ? ' - مكشوفة' : ''}`}
              className={`relative min-h-[68px] sm:min-h-[88px] md:min-h-[96px] p-1.5 sm:p-3 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center text-center transition-all select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${cardStyle} ${
                isInteractive
                  ? 'cursor-pointer hover:border-amber-400/80 hover:-translate-y-0.5 shadow-sm'
                  : 'cursor-default'
              } ${card.revealed && showSpymasterKey ? 'opacity-55' : ''}`}
            >
              <span className="font-display font-bold text-xs sm:text-base md:text-lg leading-tight break-words">
                {card.word}
              </span>

              {showIdentityTag && (
                <span className="mt-1 inline-flex items-center gap-1 text-[9px] sm:text-[11px] font-semibold opacity-90">
                  {card.color === 'assassin' ? (
                    <Skull className="w-3 h-3" />
                  ) : card.revealed ? (
                    <Check className="w-3 h-3" />
                  ) : null}
                  <span>{getCardColorArabicLabel(card.color)}</span>
                </span>
              )}
            </motion.button>
          );
        })}
      </section>

      {/* Spymaster Legend (only when key is visible) */}
      {showSpymasterKey && (
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
          <span className="text-rose-300 font-semibold">■ أحمر</span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-300 font-semibold">■ أزرق</span>
          <span aria-hidden="true">·</span>
          <span className="text-stone-300 font-semibold">■ محايد</span>
          <span aria-hidden="true">·</span>
          <span className="text-zinc-200 font-semibold inline-flex items-center gap-1">
            <Skull className="w-3.5 h-3.5" />
            <span>قاتلة (خسارة فورية)</span>
          </span>
        </div>
      )}

      {/* Clue History */}
      {game.clueHistory.length > 0 && (
        <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 sm:p-5 space-y-3">
          <h3 className="font-display font-bold text-sm text-slate-200 flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            <span>سجل التلميحات</span>
          </h3>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm tabular-nums">
            {game.clueHistory.slice(0, 8).map((clue, idx) => (
              <div key={`${clue.turnNumber}-${idx}`} className="flex items-center gap-1.5">
                <span
                  className={`font-bold ${
                    clue.team === 'red' ? 'text-rose-300' : 'text-sky-300'
                  }`}
                >
                  {clue.team === 'red' ? 'الأحمر:' : 'الأزرق:'}
                </span>
                <span className="text-white font-semibold">«{clue.word}»</span>
                <span className="text-slate-400">({clue.count})</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
