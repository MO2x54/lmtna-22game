import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Crown,
  Hand,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import {
  getActiveShayebTurnPlayerId,
  getShayebDonorPlayerId,
} from '../../lib/shayebEngine';
import { sound } from '../../lib/sound';
import type {
  Player,
  RoomState,
  ShayebCard,
  ShayebGameState,
  ShayebSuit,
} from '../../types/game';

interface ShayebGameProps {
  room: RoomState;
  game: ShayebGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onDrawCard: (cardIndex: number) => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

const SUIT_META: Record<
  ShayebSuit,
  { symbol: string; colorClass: string; label: string }
> = {
  spades: { symbol: '♠', colorClass: 'text-slate-900', label: 'بستوني' },
  hearts: { symbol: '♥', colorClass: 'text-rose-600', label: 'كبة' },
  diamonds: { symbol: '♦', colorClass: 'text-rose-600', label: 'ديناري' },
  clubs: { symbol: '♣', colorClass: 'text-slate-900', label: 'سباتي' },
};

function PlayingCardFace({ card }: { card: ShayebCard }) {
  const suit = SUIT_META[card.suit];
  const isShayeb = Boolean(card.isShayeb || card.rank === 'K');

  return (
    <div
      dir="ltr"
      className={`w-16 h-24 sm:w-20 sm:h-28 rounded-2xl border-2 p-2 flex flex-col justify-between shadow-lg select-none shrink-0 ${
        isShayeb
          ? 'bg-gradient-to-br from-amber-100 via-white to-amber-200 border-amber-500 ring-2 ring-amber-400/50'
          : 'bg-gradient-to-br from-white to-slate-100 border-slate-300'
      }`}
    >
      <div className={`flex items-center justify-between text-xs sm:text-sm font-mono font-extrabold leading-none ${suit.colorClass}`}>
        <span>{card.rank}</span>
        <span>{suit.symbol}</span>
      </div>

      <div className="flex flex-col items-center justify-center">
        <span className={`text-2xl sm:text-3xl leading-none ${suit.colorClass}`}>
          {suit.symbol}
        </span>
        {isShayeb && (
          <span className="mt-1 px-1.5 py-0.5 rounded bg-amber-500 text-[#0D1321] text-[9px] font-display font-extrabold">
            الشايب
          </span>
        )}
      </div>

      <div className={`flex items-center justify-between text-xs sm:text-sm font-mono font-extrabold leading-none rotate-180 ${suit.colorClass}`}>
        <span>{card.rank}</span>
        <span>{suit.symbol}</span>
      </div>
    </div>
  );
}

export function ShayebGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onDrawCard,
  onRestartGame,
  onReturnToLobby,
}: ShayebGameProps) {
  const [isBusy, setIsBusy] = useState(false);

  const playersMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const activeDrawerId = getActiveShayebTurnPlayerId(room.players ?? {}, game);
  const donorId = activeDrawerId ? getShayebDonorPlayerId(game, activeDrawerId) : null;
  const isMyTurn = game.phase === 'playing' && activeDrawerId === currentPlayerId;

  const activeDrawer = activeDrawerId ? playersMap[activeDrawerId] : undefined;
  const donorPlayer = donorId ? playersMap[donorId] : undefined;
  const donorCardCount = donorId ? (game.hands[donorId]?.length ?? 0) : 0;
  const myHand = game.hands[currentPlayerId] ?? [];
  const loserPlayer = game.loserId ? playersMap[game.loserId] : undefined;

  const handlePickCard = async (idx: number) => {
    if (!isMyTurn || isBusy) return;
    setIsBusy(true);
    try {
      await onDrawCard(idx);
      sound.click();
    } finally {
      window.setTimeout(() => setIsBusy(false), 260);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl bg-[#161F33] border border-white/[0.08] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-white">الشايب</h1>
            <p className="text-xs text-slate-400 tabular-nums">
              الدور رقم {game.turnCount + 1} · الأوراق المستبعدة: {game.discardedCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {isHost && game.phase === 'finished' && (
            <button
              type="button"
              onClick={onRestartGame}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>توزيع جديد</span>
            </button>
          )}
          {isHost && (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="min-h-[40px] px-3.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>رجوع للغرفة</span>
            </button>
          )}
        </div>
      </header>

      {/* Players Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        {game.turnOrder.map((pid) => {
          const p = playersMap[pid];
          const avatar = getAvatarById(p?.avatarId ?? 'fox');
          const count = game.hands[pid]?.length ?? 0;
          const isTurn = game.phase === 'playing' && pid === activeDrawerId;
          const isDonor = game.phase === 'playing' && pid === donorId;
          const isSafe = count === 0;
          const isLoser = game.phase === 'finished' && game.loserId === pid;

          return (
            <div
              key={pid}
              className={`rounded-2xl p-3 border transition-all space-y-2 ${
                isLoser
                  ? 'bg-rose-500/15 border-rose-400/50'
                  : isTurn
                    ? 'bg-amber-400/15 border-amber-400'
                    : isDonor
                      ? 'bg-sky-500/10 border-sky-400/40'
                      : isSafe
                        ? 'bg-emerald-500/10 border-emerald-400/30'
                        : 'bg-[#161F33] border-white/[0.08]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-8 h-8 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0`}
                >
                  {avatar.emoji}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-white truncate">
                      {p?.name ?? 'لاعب'}
                    </span>
                    {p?.isBot && <Bot className="w-3 h-3 text-cyan-300 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {isSafe ? 'ناجٍ!' : `${count} ورقة`}
                  </p>
                </div>
              </div>

              {isTurn && (
                <span className="block text-center text-[10px] font-bold text-amber-300 bg-amber-400/15 rounded-lg py-0.5">
                  دور السحب
                </span>
              )}
              {isDonor && !isTurn && (
                <span className="block text-center text-[10px] font-bold text-sky-300 bg-sky-500/15 rounded-lg py-0.5">
                  يُسحب منه
                </span>
              )}
              {isSafe && game.phase === 'playing' && (
                <span className="inline-flex items-center justify-center gap-1 w-full text-[10px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>خرج بأمان</span>
                </span>
              )}
              {isLoser && (
                <span className="inline-flex items-center justify-center gap-1 w-full text-[10px] font-bold text-rose-300">
                  <Skull className="w-3 h-3" />
                  <span>معه الشايب!</span>
                </span>
              )}
            </div>
          );
        })}
      </section>

      {game.phase === 'finished' ? (
        <section className="rounded-3xl bg-[#161F33] border border-amber-400/35 p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
            <Skull className="w-8 h-8 text-rose-300" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-rose-300">انتهت الجولة!</p>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              بقي الشايب مع: {loserPlayer?.name ?? '—'}
            </h2>
            <p className="text-sm text-slate-400">
              حصل الناجون على نقاط الترتيب في رصيد الغرفة!
            </p>
          </div>

          {game.winnersOrder.length > 0 && (
            <div className="max-w-md mx-auto space-y-2 text-right">
              {game.winnersOrder.map((wid, idx) => {
                const wp = playersMap[wid];
                const avatar = getAvatarById(wp?.avatarId ?? 'fox');
                return (
                  <div
                    key={wid}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#0E1525] border border-white/[0.06]"
                  >
                    <div className="flex items-center gap-2.5">
                      <Trophy className="w-4 h-4 text-emerald-400" />
                      <span className={`w-8 h-8 rounded-xl ${avatar.bgClass} flex items-center justify-center`}>
                        {avatar.emoji}
                      </span>
                      <span className="font-bold text-sm text-white">{wp?.name ?? 'لاعب'}</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-300">
                      ناجٍ #{idx + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {isHost && (
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onRestartGame}
                className="min-h-[46px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>جولة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onReturnToLobby}
                className="min-h-[46px] px-6 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>رجوع للغرفة</span>
              </button>
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-5">
          {/* Draw Zone */}
          <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Hand className="w-5 h-5 text-amber-400" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  {isMyTurn
                    ? `دورك! اختر ورقة واحدة من يد ${donorPlayer?.name ?? 'اللاعب'}`
                    : `بانتظار ${activeDrawer?.name ?? '...'} ليسحب ورقة من ${donorPlayer?.name ?? '...'}`}
                </h2>
              </div>

              {game.lastMove && (
                <span className="text-xs text-slate-300">
                  {playersMap[game.lastMove.drawerId]?.name ?? 'لاعب'} سحب من{' '}
                  {playersMap[game.lastMove.donorId]?.name ?? 'لاعب'}
                  {game.lastMove.matchedPair ? ' وكون زوجاً!' : ''}
                </span>
              )}
            </div>

            {donorCardCount > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-3">
                {Array.from({ length: donorCardCount }).map((_, idx) => (
                  <motion.button
                    key={`donor-card-${idx}`}
                    type="button"
                    disabled={!isMyTurn || isBusy}
                    whileHover={isMyTurn ? { y: -8 } : undefined}
                    whileTap={isMyTurn ? { scale: 0.96 } : undefined}
                    onClick={() => handlePickCard(idx)}
                    aria-label={`سحب الورقة رقم ${idx + 1}`}
                    className={`w-14 h-22 sm:w-16 sm:h-24 rounded-2xl border-2 flex items-center justify-center transition-all shadow-md ${
                      isMyTurn
                        ? 'bg-gradient-to-br from-amber-500/25 via-[#1C2A48] to-[#0E1525] border-amber-400/70 hover:border-amber-300 cursor-pointer'
                        : 'bg-gradient-to-br from-[#1A2640] to-[#0E1525] border-white/15 opacity-75 cursor-default'
                    }`}
                  >
                    <span className="font-display font-extrabold text-lg text-amber-300/80">
                      ؟
                    </span>
                  </motion.button>
                ))}
              </div>
            )}

            {game.lastDiscardedPair && (
              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-center gap-3 text-xs text-slate-400">
                <span>آخر زوج مستبعد:</span>
                <span className="px-2.5 py-1 rounded-xl bg-[#0E1525] border border-white/10 font-mono font-bold text-white" dir="ltr">
                  {game.lastDiscardedPair[0].rank}
                  {SUIT_META[game.lastDiscardedPair[0].suit].symbol} +{' '}
                  {game.lastDiscardedPair[1].rank}
                  {SUIT_META[game.lastDiscardedPair[1].suit].symbol}
                </span>
              </div>
            )}
          </section>

          {/* My Hand */}
          <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-white">
                أوراقك الحالية ({myHand.length})
              </h3>
              {myHand.some((c) => c.isShayeb || c.rank === 'K') && (
                <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs font-bold">
                  انتبه: الشايب في يدك الآن!
                </span>
              )}
            </div>

            {myHand.length === 0 ? (
              <div className="py-6 text-center text-emerald-300 font-display font-bold text-base">
                تخلصت من جميع أوراقك وأنت في أمان!
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                {myHand.map((card) => (
                  <PlayingCardFace key={card.id} card={card} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </motion.div>
  );
}
