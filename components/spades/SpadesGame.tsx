import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Crown,
  Spade,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import {
  getActiveSpadesTurnPlayerId,
  getLegalSpadesCards,
  getSpadesTeamIndex,
} from '../../lib/spadesEngine';
import { sound } from '../../lib/sound';
import type {
  Player,
  RoomState,
  SpadesGameState,
} from '../../types/game';
import { WinnerPodium, type PodiumEntry } from '../WinnerPodium';
import { StandardPlayingCard } from '../cards/PlayingCardCenterArt';
import {
  PlayingCardFannedHand,
  type FannedPlayingCardItem,
} from '../cards/PlayingCardFannedHand';

interface SpadesGameProps {
  room: RoomState;
  game: SpadesGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onSubmitBid: (bid: number) => Promise<void> | void;
  onPlayCard: (cardId: string) => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

export function SpadesGame({
  game,
  players,
  currentPlayerId,
  isHost,
  onSubmitBid,
  onPlayCard,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: SpadesGameProps) {
  const [isBusy, setIsBusy] = useState(false);

  const playersMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const activeTurnId = getActiveSpadesTurnPlayerId(game);
  const isMyTurn = activeTurnId === currentPlayerId;
  const myTeam = getSpadesTeamIndex(game.turnOrder, currentPlayerId);
  const myHand = game.hands[currentPlayerId] ?? [];

  const legalCardIds = useMemo(() => {
    if (game.phase !== 'playing' || !isMyTurn) return new Set<string>();
    const legal = getLegalSpadesCards(myHand, game.currentTrick, game.spadesBroken);
    return new Set(legal.map((c) => c.id));
  }, [game.currentTrick, game.phase, game.spadesBroken, isMyTurn, myHand]);

  const team0Ids = [game.turnOrder[0], game.turnOrder[2]].filter(Boolean);
  const team1Ids = [game.turnOrder[1], game.turnOrder[3]].filter(Boolean);

  const fannedHandCards: FannedPlayingCardItem[] = useMemo(() => {
    return myHand.map((card) => {
      const canPlay = legalCardIds.has(card.id);
      const dimmed = game.phase === 'playing' && isMyTurn && !canPlay;
      return {
        id: card.id,
        rank: card.rank,
        suit: card.suit,
        isPlayable: canPlay,
        isDimmed: dimmed,
      };
    });
  }, [myHand, legalCardIds, game.phase, isMyTurn]);

  const handleBid = async (bid: number) => {
    if (game.phase !== 'bidding' || !isMyTurn || isBusy) return;
    setIsBusy(true);
    try {
      await onSubmitBid(bid);
      sound.vote();
    } finally {
      window.setTimeout(() => setIsBusy(false), 220);
    }
  };

  const prevPhaseRef = useRef(game.phase);
  useEffect(() => {
    if (prevPhaseRef.current !== 'round-results' && game.phase === 'round-results') {
      sound.roundEnd();
    }
    prevPhaseRef.current = game.phase;
  }, [game.phase]);

  const podiumEntries: PodiumEntry[] = useMemo(() => {
    return game.turnOrder.map((pid) => {
      const p = playersMap[pid];
      const teamIdx = getSpadesTeamIndex(game.turnOrder, pid) ?? 0;
      const teamScore = game.teamScores[teamIdx] ?? 0;
      const isWinnerTeam = teamIdx === game.winnerTeamIndex;
      return {
        id: pid,
        name: p?.name ?? 'لاعب',
        avatarId: p?.avatarId,
        isBot: p?.isBot,
        score: (isWinnerTeam ? 10000 : 0) + teamScore,
        scoreText: `${teamScore} نقطة`,
        subtitle: teamIdx === 0 ? 'الفريق الأول' : 'الفريق الثاني',
      };
    });
  }, [game.turnOrder, game.teamScores, game.winnerTeamIndex, playersMap]);

  const handlePlay = async (cardId: string) => {
    if (game.phase !== 'playing' || !isMyTurn || isBusy || !legalCardIds.has(cardId)) return;
    setIsBusy(true);
    try {
      await onPlayCard(cardId);
      sound.click();
    } finally {
      window.setTimeout(() => setIsBusy(false), 220);
    }
  };

  // Finished or Round Results screen (can scroll normally outside compact viewport lock)
  if (game.phase === 'finished' && game.roundSummary) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-7 space-y-4"
      >
        <WinnerPodium
          title={`فاز ${game.winnerTeamIndex === 0 ? 'الفريق الأول' : 'الفريق الثاني'} بالمباراة!`}
          subtitle={`النتيجة النهائية بعد ${game.roundNumber} جولات`}
          entries={podiumEntries}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          playAgainLabel="مباراة جديدة"
          lobbyLabel="العودة للّوبي"
          onPlayAgain={onRestartGame}
          onReturnToLobby={onReturnToLobby}
          extraContent={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {game.roundSummary.teams.map((t) => (
                <div
                  key={t.teamIndex}
                  className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-3.5 space-y-1.5 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-white">
                      {t.teamIndex === 0 ? 'الفريق الأول' : 'الفريق الثاني'}
                    </span>
                    <span
                      dir="ltr"
                      className={`font-mono font-extrabold tabular-nums ${
                        t.totalDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {t.totalDelta >= 0 ? `+${t.totalDelta}` : t.totalDelta}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 tabular-nums">
                    العقد: {t.teamBid} · المحقق: {t.teamTricks} · الأكياس: +{t.bagsGained}
                  </p>
                  <p className="text-xs text-amber-300 font-bold tabular-nums">
                    الإجمالي النهائي: {t.newScore} نقطة
                  </p>
                </div>
              ))}
            </div>
          }
        />
      </motion.div>
    );
  }

  if (game.phase === 'round-results' && game.roundSummary) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="max-w-4xl mx-auto px-3.5 sm:px-6 py-4 sm:py-7"
      >
        <section className="rounded-3xl bg-[#1B1E26] border border-amber-400/30 p-5 sm:p-6 space-y-5">
          <div className="text-center space-y-1">
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white">
              {`نتيجة الجولة ${game.roundSummary.roundNumber}`}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {game.roundSummary.teams.map((t) => (
              <div
                key={t.teamIndex}
                className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-4 space-y-2 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-white">
                    {t.teamIndex === 0 ? 'الفريق الأول' : 'الفريق الثاني'}
                  </span>
                  <span
                    dir="ltr"
                    className={`font-mono font-extrabold tabular-nums ${
                      t.totalDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {t.totalDelta >= 0 ? `+${t.totalDelta}` : t.totalDelta}
                  </span>
                </div>
                <p className="text-xs text-slate-400 tabular-nums">
                  العقد: {t.teamBid} · المحقق: {t.teamTricks} · الأكياس: +{t.bagsGained}
                </p>
                <p className="text-xs text-amber-300 font-bold tabular-nums">
                  الإجمالي الآن: {t.newScore} نقطة
                </p>
              </div>
            ))}
          </div>

          <div className="flex justify-center gap-3 pt-1">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={onNextRound}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#B83842] hover:bg-[#DC2626] text-white font-display font-extrabold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>الجولة التالية</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="min-h-[44px] px-5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع للغرفة</span>
                </button>
              </>
            ) : (
              <p className="text-xs text-slate-400">
                بانتظار صاحب الغرفة للمتابعة...
              </p>
            )}
          </div>
        </section>
      </motion.div>
    );
  }

  // Active Single-Screen 100dvh Table (Bidding & Playing)
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-5 py-1.5 sm:py-3 flex flex-col gap-1.5 sm:gap-2.5 overflow-hidden"
    >
      {/* Row 1: Compact Scoreboard & Round HUD */}
      <header className="shrink-0 grid grid-cols-12 items-center gap-1.5 sm:gap-2.5 rounded-2xl bg-[#1B1E26] border border-white/[0.08] px-2.5 py-1.5 sm:px-4 sm:py-2">
        {/* Team 0 */}
        <div
          className={`col-span-4 rounded-xl px-2 py-1 sm:px-3 sm:py-1.5 border flex items-center justify-between gap-1.5 min-w-0 ${
            myTeam === 0
              ? 'bg-amber-400/12 border-amber-400/40'
              : 'bg-[#16191F] border-white/[0.06]'
          }`}
        >
          <div className="min-w-0">
            <p className="font-display font-bold text-[10px] sm:text-xs text-white truncate">
              فريق 1{myTeam === 0 ? ' (أنت)' : ''}
            </p>
            <p className="hidden sm:block text-[10px] text-slate-400 truncate">
              {team0Ids.map((id) => playersMap[id]?.name ?? 'لاعب').join(' و ')}
            </p>
          </div>
          <div className="text-left shrink-0">
            <span className="font-mono font-extrabold text-sm sm:text-lg text-amber-300 tabular-nums leading-none block">
              {game.teamScores[0]}
            </span>
            <span className="text-[9px] text-slate-400 tabular-nums leading-none">
              كيس {game.teamBags[0]}/10
            </span>
          </div>
        </div>

        {/* Center Match Pill */}
        <div className="col-span-4 flex flex-col items-center justify-center text-center min-w-0">
          <div className="flex items-center gap-1 text-[11px] sm:text-xs font-display font-extrabold text-white">
            <Spade className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="tabular-nums">ج{game.roundNumber}</span>
            <span className="text-slate-500">·</span>
            <span className="text-amber-300 tabular-nums">
              {game.completedTricksCount}/13
            </span>
          </div>
          <span className="text-[9px] sm:text-[11px] text-slate-400 tabular-nums truncate max-w-full">
            {game.spadesBroken ? 'تم كسر البستوني ♠' : `الهدف ${game.targetScore}`}
          </span>
        </div>

        {/* Team 1 */}
        <div
          className={`col-span-4 rounded-xl px-2 py-1 sm:px-3 sm:py-1.5 border flex items-center justify-between gap-1.5 min-w-0 ${
            myTeam === 1
              ? 'bg-amber-400/12 border-amber-400/40'
              : 'bg-[#16191F] border-white/[0.06]'
          }`}
        >
          <div className="min-w-0">
            <p className="font-display font-bold text-[10px] sm:text-xs text-white truncate">
              فريق 2{myTeam === 1 ? ' (أنت)' : ''}
            </p>
            <p className="hidden sm:block text-[10px] text-slate-400 truncate">
              {team1Ids.map((id) => playersMap[id]?.name ?? 'لاعب').join(' و ')}
            </p>
          </div>
          <div className="text-left shrink-0">
            <span className="font-mono font-extrabold text-sm sm:text-lg text-amber-300 tabular-nums leading-none block">
              {game.teamScores[1]}
            </span>
            <span className="text-[9px] text-slate-400 tabular-nums leading-none">
              كيس {game.teamBags[1]}/10
            </span>
          </div>
        </div>
      </header>

      {/* Row 2: 4 Compact Player Seats in a Single Row */}
      <section className="shrink-0 grid grid-cols-4 gap-1.5 sm:gap-2.5">
        {game.turnOrder.map((pid) => {
          const p = playersMap[pid];
          const avatar = getAvatarById(p?.avatarId ?? 'fox');
          const isTurn = activeTurnId === pid;
          const bid = game.bids[pid];
          const won = game.tricksWon[pid] ?? 0;

          return (
            <div
              key={pid}
              className={`rounded-xl sm:rounded-2xl px-2 py-1.5 sm:px-3 sm:py-2 border transition-colors min-w-0 ${
                isTurn
                  ? 'bg-amber-400/15 border-amber-400 shadow-sm shadow-amber-500/15'
                  : 'bg-[#1B1E26] border-white/[0.08]'
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span
                  className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl ${avatar.bgClass} flex items-center justify-center text-xs sm:text-base shrink-0`}
                >
                  {avatar.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-0.5 min-w-0">
                    <span className="text-[10px] sm:text-xs font-bold text-white truncate">
                      {p?.name ?? 'لاعب'}
                    </span>
                    {p?.isBot && (
                      <Bot className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-cyan-300 shrink-0" />
                    )}
                  </div>
                  <p className="text-[9px] sm:text-[11px] text-slate-400 tabular-nums truncate leading-tight">
                    {typeof bid === 'number'
                      ? `${won}/${bid === 0 ? 'نيل' : bid}`
                      : 'بانتظار...'}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Row 3: Center Felt Arena (Bidding Panel OR Trick Table) */}
      <section className="flex-1 min-h-0 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#152238] via-[#101B2E] to-[#0D1525] border border-white/[0.09] px-3 py-2 sm:p-4 flex flex-col justify-center gap-2 sm:gap-3 shadow-xl overflow-hidden">
        {game.phase === 'bidding' ? (
          <div className="flex flex-col items-center justify-center gap-2 sm:gap-3 text-center">
            <h2 className="font-display font-bold text-xs sm:text-base text-white leading-snug">
              {isMyTurn
                ? 'دورك للمزايدة — كم لفة تتوقع أن تفوز بها؟'
                : `بانتظار ${playersMap[activeTurnId ?? '']?.name ?? '...'} لإعلان رهانه`}
            </h2>

            {isMyTurn && (
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 w-full max-w-md mx-auto">
                {Array.from({ length: 14 }).map((_, bid) => (
                  <button
                    key={bid}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleBid(bid)}
                    className={`min-h-[38px] sm:min-h-[44px] px-1 rounded-xl border font-mono font-bold text-xs sm:text-sm tabular-nums transition-colors cursor-pointer ${
                      bid === 0
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                        : 'bg-[#16191F] border-white/10 text-white hover:border-amber-400 hover:text-amber-300'
                    }`}
                  >
                    {bid === 0 ? 'نيل' : bid}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="shrink-0 flex items-center justify-between gap-2 min-w-0">
              <h2 className="font-display font-bold text-xs sm:text-sm text-white truncate">
                {isMyTurn
                  ? 'دورك — اختر ورقة من المروحة للعبها'
                  : `الدور الآن: ${playersMap[activeTurnId ?? '']?.name ?? '...'}`}
              </h2>
              {game.lastCompletedTrick && (
                <span className="text-[10px] sm:text-xs text-emerald-300 inline-flex items-center gap-1 shrink-0 truncate max-w-[46%]">
                  <Crown className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="truncate">
                    فاز: {playersMap[game.lastCompletedTrick.winnerId]?.name ?? 'لاعب'}
                  </span>
                </span>
              )}
            </div>

            <div className="flex-1 min-h-[106px] sm:min-h-[136px] rounded-2xl bg-[#0B1220]/70 border border-white/[0.06] px-2.5 py-2 flex items-center justify-center gap-2.5 sm:gap-5 overflow-hidden">
              {game.currentTrick.length === 0 ? (
                <p className="text-xs sm:text-sm text-slate-400 text-center">
                  طاولة فارغة — ابدأ اللفة بلعب ورقة مناسبة.
                </p>
              ) : (
                game.currentTrick.map((play, idx) => (
                  <motion.div
                    key={play.card.id}
                    initial={{ opacity: 0, y: 14, scale: 0.88 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      rotate: (idx - (game.currentTrick.length - 1) / 2) * 3.5,
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="sm:hidden">
                      <StandardPlayingCard
                        rank={play.card.rank}
                        suit={play.card.suit}
                        size="sm"
                      />
                    </div>
                    <div className="hidden sm:block">
                      <StandardPlayingCard
                        rank={play.card.rank}
                        suit={play.card.suit}
                        size="md"
                      />
                    </div>
                    <span className="text-[10px] sm:text-xs font-semibold text-slate-300 truncate max-w-[68px] sm:max-w-[90px]">
                      {playersMap[play.playerId]?.name ?? 'لاعب'}
                    </span>
                  </motion.div>
                ))
              )}
            </div>
          </>
        )}
      </section>

      {/* Row 4: Bottom Player Seat with Overlapping UNO-Style Curved Fan */}
      <section
        className={`shrink-0 rounded-2xl sm:rounded-3xl bg-[#1B1E26] border px-2 pt-2 pb-1.5 sm:px-4 sm:pt-2.5 sm:pb-2.5 transition-colors overflow-visible ${
          isMyTurn
            ? 'border-amber-400/65 shadow-lg shadow-amber-500/10'
            : 'border-white/[0.08]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-1 mb-0.5 sm:mb-1">
          <h3 className="font-display font-bold text-xs sm:text-sm text-white tabular-nums">
            أوراقك ({myHand.length})
          </h3>
          {game.phase === 'playing' && isMyTurn && (
            <span className="text-[11px] sm:text-xs font-bold text-amber-300">
              اضغط على ورقة مضيئة للعبها
            </span>
          )}
        </div>

        <PlayingCardFannedHand
          cards={fannedHandCards}
          disabled={game.phase !== 'playing' || !isMyTurn || isBusy}
          compact
          onCardClick={(item) => {
            void handlePlay(item.id);
          }}
        />
      </section>
    </motion.div>
  );
}
