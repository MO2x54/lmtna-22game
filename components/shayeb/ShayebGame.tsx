import { useMemo, useState, type DragEvent } from 'react';
import {
  ArrowDownToLine,
  Bot,
  CheckCircle2,
  Crown,
  Hand,
  RotateCcw,
  Skull,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import {
  findShayebPairsInHand,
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
import { WinnerPodium, type PodiumEntry } from '../WinnerPodium';

interface ShayebGameProps {
  room: RoomState;
  game: ShayebGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onDrawCard: (cardIndex: number) => Promise<void> | void;
  onDropPair: (cardIds: [string, string]) => Promise<void> | void;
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

function PlayingCardFace({
  card,
  isSelected,
  isPairable,
  isNewlyDrawn,
  draggable,
  onClick,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: {
  card: ShayebCard;
  isSelected: boolean;
  isPairable: boolean;
  isNewlyDrawn: boolean;
  draggable: boolean;
  onClick: () => void;
  onDragStart: (e: DragEvent<HTMLButtonElement>) => void;
  onDragEnd: () => void;
  onDragOver: (e: DragEvent<HTMLButtonElement>) => void;
  onDrop: (e: DragEvent<HTMLButtonElement>) => void;
}) {
  const suit = SUIT_META[card.suit];
  const isShayeb = Boolean(card.isShayeb || card.rank === 'K');

  return (
    <button
      type="button"
      dir="ltr"
      draggable={draggable}
      onClick={onClick}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
      aria-pressed={isSelected}
      aria-label={`ورقة ${card.rank} ${suit.label}${isPairable ? ' — قابلة لتكوين زوج' : ''}`}
      className={`relative w-16 h-24 sm:w-20 sm:h-28 rounded-2xl border-2 p-2 flex flex-col justify-between shadow-lg select-none shrink-0 transition-transform duration-150 cursor-pointer ${
        isShayeb
          ? 'bg-gradient-to-br from-amber-100 via-white to-amber-200 border-amber-500 ring-2 ring-amber-400/50'
          : isSelected
            ? 'bg-gradient-to-br from-amber-50 via-white to-amber-100 border-amber-400 ring-4 ring-amber-400/55 -translate-y-2.5'
            : isPairable
              ? 'bg-gradient-to-br from-emerald-50 via-white to-slate-100 border-emerald-400 ring-2 ring-emerald-400/35 [@media(hover:hover)]:hover:-translate-y-1.5'
              : 'bg-gradient-to-br from-white to-slate-100 border-slate-300 [@media(hover:hover)]:hover:-translate-y-1'
      }`}
    >
      {isNewlyDrawn && !isSelected && (
        <span
          dir="rtl"
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-amber-400 text-[#0D1321] text-[9px] font-display font-extrabold whitespace-nowrap shadow"
        >
          مسحوبة
        </span>
      )}
      {isPairable && !isNewlyDrawn && !isSelected && (
        <span
          dir="rtl"
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-emerald-400 text-[#0D1321] text-[9px] font-display font-extrabold whitespace-nowrap shadow"
        >
          زوج
        </span>
      )}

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
    </button>
  );
}

export function ShayebGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onDrawCard,
  onDropPair,
  onRestartGame,
  onReturnToLobby,
}: ShayebGameProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [isDropZoneActive, setIsDropZoneActive] = useState(false);
  const [pairHint, setPairHint] = useState<string | null>(null);

  const playersMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const activeDrawerId = getActiveShayebTurnPlayerId(room.players ?? {}, game);
  const donorId = activeDrawerId ? getShayebDonorPlayerId(game, activeDrawerId) : null;
  const turnStage = game.turnStage ?? 'draw';
  const isMyTurn = game.phase === 'playing' && activeDrawerId === currentPlayerId;
  const canDrawFromDonor = isMyTurn && turnStage === 'draw';
  const isWaitingMyPairDrop = isMyTurn && turnStage === 'discard-pair';

  const activeDrawer = activeDrawerId ? playersMap[activeDrawerId] : undefined;
  const donorPlayer = donorId ? playersMap[donorId] : undefined;
  const donorCardCount = donorId ? (game.hands[donorId]?.length ?? 0) : 0;
  const myHand = useMemo(
    () => game.hands[currentPlayerId] ?? [],
    [game.hands, currentPlayerId],
  );
  const loserPlayer = game.loserId ? playersMap[game.loserId] : undefined;

  const availablePairs = useMemo(() => findShayebPairsInHand(myHand), [myHand]);
  const pairableRanks = useMemo(() => {
    const set = new Set<string>();
    for (const [c] of availablePairs) {
      set.add(c.rank);
    }
    return set;
  }, [availablePairs]);

  const validSelectedCardId = useMemo(
    () => (selectedCardId && myHand.some((c) => c.id === selectedCardId) ? selectedCardId : null),
    [selectedCardId, myHand],
  );

  const podiumEntries: PodiumEntry[] = useMemo(() => {
    const entries: PodiumEntry[] = game.winnersOrder.map((wid, idx) => {
      const wp = playersMap[wid];
      return {
        id: wid,
        name: wp?.name ?? 'لاعب',
        avatarId: wp?.avatarId,
        isBot: wp?.isBot,
        score: (game.turnOrder.length - idx) * 100,
        scoreText: `ناجٍ #${idx + 1}`,
        subtitle: 'تخلص من أوراقه بأمان',
      };
    });
    if (game.loserId && !game.winnersOrder.includes(game.loserId)) {
      const lp = playersMap[game.loserId];
      entries.push({
        id: game.loserId,
        name: lp?.name ?? 'لاعب',
        avatarId: lp?.avatarId,
        isBot: lp?.isBot,
        score: 0,
        scoreText: 'معه الشايب',
        subtitle: 'خاسر الجولة',
      });
    }
    return entries;
  }, [game.winnersOrder, game.loserId, game.turnOrder.length, playersMap]);

  const handlePickCard = async (idx: number) => {
    if (!canDrawFromDonor || isBusy) return;
    setIsBusy(true);
    setSelectedCardId(null);
    setPairHint(null);
    try {
      await onDrawCard(idx);
      sound.click();
    } finally {
      window.setTimeout(() => setIsBusy(false), 260);
    }
  };

  const handleDropPairAction = async (cardIds: [string, string]) => {
    if (game.phase !== 'playing' || isBusy) return;
    setIsBusy(true);
    setSelectedCardId(null);
    setDraggedCardId(null);
    setIsDropZoneActive(false);
    setPairHint(null);
    try {
      await onDropPair(cardIds);
    } finally {
      window.setTimeout(() => setIsBusy(false), 220);
    }
  };

  const handleHandCardClick = async (card: ShayebCard) => {
    if (game.phase !== 'playing' || isBusy) return;
    if (card.isShayeb || card.rank === 'K') {
      setSelectedCardId(null);
      setPairHint('ورقة الشايب مفردة ولا تتطابق مع أي ورقة أخرى.');
      sound.wrong();
      return;
    }

    if (!validSelectedCardId) {
      setSelectedCardId(card.id);
      setPairHint(
        pairableRanks.has(card.rank)
          ? `اختر الورقة الثانية برقم ${card.rank} لإنزال الزوج`
          : 'لا توجد ورقة ثانية مطابقة لهذه الورقة في يدك الآن',
      );
      sound.click();
      return;
    }

    if (validSelectedCardId === card.id) {
      setSelectedCardId(null);
      setPairHint(null);
      return;
    }

    const firstCard = myHand.find((c) => c.id === validSelectedCardId);
    if (firstCard && firstCard.rank === card.rank && !firstCard.isShayeb) {
      await handleDropPairAction([firstCard.id, card.id]);
      return;
    }

    setSelectedCardId(card.id);
    setPairHint('اختر ورقتين بنفس الرقم لتكوين زوج وإنزاله');
    sound.click();
  };

  const handleDropOntoCard = async (targetCard: ShayebCard) => {
    if (!draggedCardId || draggedCardId === targetCard.id || isBusy) return;
    const dragged = myHand.find((c) => c.id === draggedCardId);
    setDraggedCardId(null);
    if (
      !dragged ||
      dragged.isShayeb ||
      targetCard.isShayeb ||
      dragged.rank === 'K' ||
      dragged.rank !== targetCard.rank
    ) {
      setPairHint('يجب سحب ورقة فوق ورقة تطابقها في الرقم فقط');
      sound.wrong();
      return;
    }
    await handleDropPairAction([dragged.id, targetCard.id]);
  };

  const handleDropOntoZone = async () => {
    setIsDropZoneActive(false);
    if (!draggedCardId || isBusy) return;
    const dragged = myHand.find((c) => c.id === draggedCardId);
    setDraggedCardId(null);
    if (!dragged || dragged.isShayeb || dragged.rank === 'K') {
      setPairHint('لا يمكن إنزال الشايب أو ورقة مفردة');
      sound.wrong();
      return;
    }
    const partner = myHand.find(
      (c) => c.id !== dragged.id && !c.isShayeb && c.rank === dragged.rank,
    );
    if (!partner) {
      setPairHint(`لا يوجد معك ورقة أخرى برقم ${dragged.rank}`);
      sound.wrong();
      return;
    }
    await handleDropPairAction([dragged.id, partner.id]);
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
        </div>
      </header>

      {/* Players Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        {game.turnOrder.map((pid) => {
          const p = playersMap[pid];
          const avatar = getAvatarById(p?.avatarId ?? 'fox');
          const count = game.hands[pid]?.length ?? 0;
          const isTurn = game.phase === 'playing' && pid === activeDrawerId;
          const isDonor = game.phase === 'playing' && pid === donorId && turnStage === 'draw';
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
                  {turnStage === 'discard-pair' ? 'إنزال الزوج' : 'دور السحب'}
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
        <WinnerPodium
          title={`بقي الشايب مع: ${loserPlayer?.name ?? '—'}`}
          subtitle="تم منح نقاط الترتيب للناجين في رصيد الغرفة!"
          entries={podiumEntries}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          playAgainLabel="جولة جديدة"
          lobbyLabel="العودة للّوبي"
          onPlayAgain={onRestartGame}
          onReturnToLobby={onReturnToLobby}
        />
      ) : (
        <div className="space-y-5">
          {/* Draw Zone */}
          <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Hand className="w-5 h-5 text-amber-400 shrink-0" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  {isWaitingMyPairDrop
                    ? 'لديك زوج متشابه! أنزله من يدك بالأسفل قبل انتقال الدور'
                    : canDrawFromDonor
                      ? `دورك! اختر ورقة واحدة من يد ${donorPlayer?.name ?? 'اللاعب'}`
                      : turnStage === 'discard-pair'
                        ? `${activeDrawer?.name ?? '...'} ينزل الزوج المتشابه من يده...`
                        : `بانتظار ${activeDrawer?.name ?? '...'} ليسحب ورقة من ${donorPlayer?.name ?? '...'}`}
                </h2>
              </div>

              {game.lastMove && (
                <span className="text-xs text-slate-300">
                  {game.lastMove.drawerId === game.lastMove.donorId &&
                  game.lastMove.matchedPair
                    ? `${playersMap[game.lastMove.drawerId]?.name ?? 'لاعب'} أنزل زوجاً متطابقاً`
                    : `${playersMap[game.lastMove.drawerId]?.name ?? 'لاعب'} سحب ورقة من ${playersMap[game.lastMove.donorId]?.name ?? 'لاعب'}`}
                </span>
              )}
            </div>

            {donorCardCount > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-3">
                {Array.from({ length: donorCardCount }).map((_, idx) => (
                  <button
                    key={`donor-card-${donorId ?? 'none'}-${donorCardCount}-${idx}`}
                    type="button"
                    disabled={!canDrawFromDonor || isBusy}
                    onClick={() => handlePickCard(idx)}
                    aria-label={`سحب الورقة رقم ${idx + 1}`}
                    className={`w-14 h-22 sm:w-16 sm:h-24 rounded-2xl border-2 flex items-center justify-center transition-transform duration-150 shadow-md select-none ${
                      canDrawFromDonor
                        ? 'bg-gradient-to-br from-amber-500/25 via-[#1C2A48] to-[#0E1525] border-amber-400/70 hover:border-amber-300 [@media(hover:hover)]:hover:-translate-y-2 active:scale-95 cursor-pointer'
                        : 'bg-gradient-to-br from-[#1A2640] to-[#0E1525] border-white/15 opacity-70 cursor-default'
                    }`}
                  >
                    <span className="font-display font-extrabold text-lg text-amber-300/80">
                      ؟
                    </span>
                  </button>
                ))}
              </div>
            )}

            {game.lastDiscardedPair && (
              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-center gap-3 text-xs text-slate-400">
                <span>آخر زوج مستبعد:</span>
                <span
                  className="px-2.5 py-1 rounded-xl bg-[#0E1525] border border-white/10 font-mono font-bold text-white"
                  dir="ltr"
                >
                  {game.lastDiscardedPair[0].rank}
                  {SUIT_META[game.lastDiscardedPair[0].suit].symbol} +{' '}
                  {game.lastDiscardedPair[1].rank}
                  {SUIT_META[game.lastDiscardedPair[1].suit].symbol}
                </span>
              </div>
            )}
          </section>

          {/* My Hand + Manual Pair Drop Zone */}
          <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="font-display font-bold text-base text-white">
                  أوراقك الحالية ({myHand.length})
                </h3>
                {availablePairs.length > 0 && (
                  <p className="text-xs text-emerald-300 font-medium">
                    معك {availablePairs.length === 1 ? 'زوج متشابه' : `${availablePairs.length} أزواج متشابهة`} — اضغط الورقتين المتطابقتين أو اسحبهما للإنزال
                  </p>
                )}
              </div>

              {myHand.some((c) => c.isShayeb || c.rank === 'K') && (
                <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs font-bold">
                  انتبه: الشايب في يدك الآن!
                </span>
              )}
            </div>

            {/* Interactive Drop Zone / Quick Pair Actions when player holds matching pairs */}
            {availablePairs.length > 0 && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDropZoneActive(true);
                }}
                onDragLeave={() => setIsDropZoneActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropOntoZone();
                }}
                className={`rounded-2xl border-2 border-dashed p-3.5 sm:p-4 transition-colors space-y-3 ${
                  isDropZoneActive
                    ? 'bg-emerald-500/20 border-emerald-300'
                    : isWaitingMyPairDrop
                      ? 'bg-emerald-500/10 border-emerald-400/60'
                      : 'bg-[#0E1525]/80 border-emerald-400/35'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-200">
                    <ArrowDownToLine className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      اسحب الورقة إلى هنا أو فوق توأمها لإنزال الزوج المتشابه
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {availablePairs.map(([c1, c2]) => (
                      <button
                        key={`${c1.id}-${c2.id}`}
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDropPairAction([c1.id, c2.id])}
                        className="min-h-[38px] px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-[#0D1321] text-xs font-display font-extrabold inline-flex items-center gap-1.5 shadow transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span dir="ltr">
                          {c1.rank}
                          {SUIT_META[c1.suit].symbol} + {c2.rank}
                          {SUIT_META[c2.suit].symbol}
                        </span>
                        <span>إنزال الزوج</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {pairHint && (
              <p className="text-xs text-amber-300 font-semibold text-center">
                {pairHint}
              </p>
            )}

            {myHand.length === 0 ? (
              <div className="py-6 text-center text-emerald-300 font-display font-bold text-base">
                تخلصت من جميع أوراقك وأنت في أمان!
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-2">
                {myHand.map((card) => {
                  const isPairable = pairableRanks.has(card.rank);
                  const isNewlyDrawn = game.lastDrawnCardId === card.id;
                  return (
                    <PlayingCardFace
                      key={card.id}
                      card={card}
                      isSelected={validSelectedCardId === card.id}
                      isPairable={isPairable}
                      isNewlyDrawn={isNewlyDrawn}
                      draggable={!isBusy && !card.isShayeb && card.rank !== 'K'}
                      onClick={() => {
                        void handleHandCardClick(card);
                      }}
                      onDragStart={(e) => {
                        setDraggedCardId(card.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', card.id);
                      }}
                      onDragEnd={() => {
                        setDraggedCardId(null);
                        setIsDropZoneActive(false);
                      }}
                      onDragOver={(e) => {
                        if (draggedCardId && draggedCardId !== card.id) {
                          e.preventDefault();
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        void handleDropOntoCard(card);
                      }}
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </motion.div>
  );
}
