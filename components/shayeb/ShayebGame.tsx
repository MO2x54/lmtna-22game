import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  Hand,
  Play,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getSyncedServerNow } from '../../lib/playerPresence';
import {
  getActiveShayebTurnPlayerId,
  getEffectiveShayebTurnStage,
  getShayebDonorPlayerId,
  getShayebPlacementPoints,
  SHAYEB_INITIAL_DISCARD_SEC,
  SHAYEB_LOSER_POINTS,
  SHAYEB_TOTAL_ROUNDS,
  sortShayebHand,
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
import { StandardPlayingCard } from '../cards/PlayingCardCenterArt';
import {
  PlayingCardFannedHand,
  type FannedPlayingCardItem,
} from '../cards/PlayingCardFannedHand';

interface ShayebGameProps {
  room: RoomState;
  game: ShayebGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onDrawCard: (cardIndex: number) => Promise<void> | void;
  onDropPair: (cardIds: [string, string]) => Promise<void> | void;
  onPassTurn: () => Promise<void> | void;
  onMarkInitialReady: () => Promise<void> | void;
  onFinishInitialDiscard: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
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

const RANK_LABELS_AR = ['المركز الأول', 'المركز الثاني', 'المركز الثالث'] as const;

function MiniFaceDownFan({
  count,
  highlightTone,
}: {
  count: number;
  highlightTone: 'turn' | 'donor' | 'default';
}) {
  if (count <= 0) return null;
  const visibleCards = Math.min(count, 6);
  const mid = (visibleCards - 1) / 2;

  return (
    <div
      className="hidden sm:flex items-center justify-center h-6 pt-0.5"
      aria-hidden="true"
    >
      <div className="flex items-center justify-center">
        {Array.from({ length: visibleCards }).map((_, idx) => {
          const offset = idx - mid;
          const rotateDeg = offset * 4.5;
          const liftPx = Math.abs(offset) * 0.7;
          return (
            <span
              key={idx}
              style={{
                marginInlineStart: idx === 0 ? 0 : -10,
                transform: `translateY(${liftPx}px) rotate(${rotateDeg}deg)`,
              }}
              className={`relative w-4 h-6 rounded-[4px] border shadow-sm flex items-center justify-center overflow-hidden ${
                highlightTone === 'donor'
                  ? 'bg-gradient-to-br from-[#2B1522] via-[#17213A] to-[#0B0E16] border-amber-300/75'
                  : highlightTone === 'turn'
                    ? 'bg-gradient-to-br from-[#2D1820] via-[#1B1E32] to-[#0C0F18] border-amber-400/65'
                    : 'bg-gradient-to-br from-[#231520] via-[#141A2B] to-[#0B0D14] border-white/25'
              }`}
            >
              <span
                className={`absolute inset-[1.5px] rounded-[2px] border ${
                  highlightTone === 'donor'
                    ? 'border-amber-300/45'
                    : 'border-amber-400/25'
                }`}
              />
            </span>
          );
        })}
        {count > visibleCards && (
          <span className="mr-1 text-[9px] font-mono font-bold text-slate-300 tabular-nums">
            +{count - visibleCards}
          </span>
        )}
      </div>
    </div>
  );
}

function ShayebCardBackContent({ active }: { active: boolean }) {
  return (
    <span className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-[9px]">
      <svg
        viewBox="0 0 64 92"
        className="absolute inset-0 w-full h-full pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="4"
          y="4"
          width="56"
          height="84"
          rx="6"
          stroke={active ? '#FCD34D' : '#D4AF37'}
          strokeOpacity={active ? '0.6' : '0.32'}
          strokeWidth="1.2"
        />
        <rect
          x="7"
          y="7"
          width="50"
          height="78"
          rx="4"
          stroke="#E12D39"
          strokeOpacity={active ? '0.45' : '0.24'}
          strokeWidth="0.9"
          strokeDasharray="2 1.8"
        />
        <path
          d="M32 13L51 46L32 79L13 46L32 13Z"
          stroke={active ? '#FBBF24' : '#94A3B8'}
          strokeOpacity={active ? '0.34' : '0.18'}
          strokeWidth="1"
        />
        <path
          d="M32 21L45 46L32 71L19 46L32 21Z"
          fill="#C81E2B"
          fillOpacity={active ? '0.18' : '0.1'}
          stroke="#F59E0B"
          strokeOpacity={active ? '0.35' : '0.2'}
          strokeWidth="0.85"
        />
      </svg>

      <span
        className={`relative z-10 w-[132%] py-0.5 -rotate-[22deg] flex items-center justify-center border-y shadow-sm ${
          active
            ? 'bg-[#0B0D14]/90 border-amber-400/55 shadow-amber-500/15'
            : 'bg-[#0B0D14]/82 border-amber-400/30'
        }`}
      >
        <span
          className={`font-display font-extrabold text-[10px] sm:text-[11px] leading-none tracking-tight select-none ${
            active ? 'text-amber-200' : 'text-amber-200/75'
          }`}
        >
          لمّتنا
        </span>
      </span>
    </span>
  );
}

interface ShayebCardFlight {
  id: string;
  kind: 'back' | 'face';
  card?: ShayebCard;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  fromRotate: number;
  toRotate: number;
  durationMs: number;
  delayMs?: number;
}

function ShayebCardFlightLayer({ flights }: { flights: ShayebCardFlight[] }) {
  if (flights.length === 0) return null;
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      <AnimatePresence>
        {flights.map((flight) => (
          <motion.div
            key={flight.id}
            initial={{
              x: flight.fromX,
              y: flight.fromY,
              rotate: flight.fromRotate,
              scale: 1,
              opacity: 0.98,
            }}
            animate={{
              x: flight.toX,
              y: flight.toY,
              rotate: flight.toRotate,
              scale: flight.kind === 'face' ? 0.92 : 0.96,
              opacity: 1,
            }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{
              duration: flight.durationMs / 1000,
              delay: (flight.delayMs ?? 0) / 1000,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="fixed left-0 top-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
          >
            {flight.kind === 'face' && flight.card ? (
              <StandardPlayingCard
                rank={flight.card.rank}
                suit={flight.card.suit}
                size="sm"
                isShayeb={Boolean(flight.card.isShayeb || flight.card.rank === 'K')}
              />
            ) : (
              <div className="w-[54px] h-[78px] sm:w-[62px] sm:h-[90px] rounded-xl border-2 border-amber-300/80 bg-gradient-to-br from-[#2C131E] via-[#151A2C] to-[#0B0D14] shadow-2xl shadow-amber-500/25 flex items-center justify-center overflow-hidden">
                <ShayebCardBackContent active />
              </div>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/**
 * Overlapping curved face-down fan for the donor player's cards.
 * Keeps up to 16 cards in ONE compact, interactive curved arc without ever wrapping into tall rows.
 */
function DonorFaceDownFan({
  donorId,
  donorName,
  count,
  canDraw,
  disabled,
  onPick,
}: {
  donorId: string;
  donorName: string;
  count: number;
  canDraw: boolean;
  disabled: boolean;
  onPick: (idx: number, sourceEl: HTMLButtonElement | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [metrics, setMetrics] = useState(() => ({
    containerWidth: 320,
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 390,
  }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const nextContainer = Math.floor(el.clientWidth);
      const nextViewport =
        typeof window !== 'undefined' ? window.innerWidth : nextContainer;
      if (nextContainer > 0) {
        setMetrics((prev) =>
          prev.containerWidth === nextContainer &&
          prev.viewportWidth === nextViewport
            ? prev
            : { containerWidth: nextContainer, viewportWidth: nextViewport },
        );
      }
    };
    update();
    window.addEventListener('resize', update);
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(el);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', update);
      };
    }
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (hoveredIdx !== null && hoveredIdx >= count) {
      setHoveredIdx(null);
    }
  }, [count, hoveredIdx]);

  const isMobile = metrics.viewportWidth < 640;
  const cardWidth = isMobile ? 52 : 64;
  const cardHeight = isMobile ? 76 : 94;

  const layout = useMemo(() => {
    const safeWidth = Math.max(220, metrics.containerWidth - 16);
    if (count <= 1) {
      return { step: 0, totalWidth: cardWidth, maxAngle: 0, maxDrop: 0 };
    }
    const idealStep = Math.round(cardWidth * 0.56);
    const fittedStep = (safeWidth - cardWidth) / (count - 1);
    const step = Math.max(15, Math.min(idealStep, fittedStep));
    const totalWidth = cardWidth + step * (count - 1);
    const maxAngle = Math.min(isMobile ? 14 : 18, Math.max(4, count * 1.6));
    const maxDrop = Math.min(isMobile ? 12 : 16, Math.max(2, count * 1.2));
    return { step, totalWidth, maxAngle, maxDrop };
  }, [count, cardWidth, metrics.containerWidth, isMobile]);

  const stageHeight = cardHeight + layout.maxDrop + (isMobile ? 16 : 22);

  return (
    <div
      ref={containerRef}
      className="w-full flex items-center justify-center overflow-visible"
    >
      <div
        dir="ltr"
        className="relative mx-auto select-none"
        style={{
          width: `${layout.totalWidth}px`,
          height: `${stageHeight}px`,
        }}
      >
        {Array.from({ length: count }).map((_, idx) => {
          const t = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1;
          const angle = t * layout.maxAngle;
          const dropY = t * t * layout.maxDrop;
          const isHovered = canDraw && !disabled && hoveredIdx === idx;
          const leftPx = idx * layout.step;
          const liftY = isHovered ? (isMobile ? -12 : -16) : 0;

          return (
            <button
              key={`donor-card-${donorId}-${idx}`}
              type="button"
              disabled={!canDraw || disabled}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && canDraw && !disabled) {
                  setHoveredIdx(idx);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') {
                  setHoveredIdx((prev) => (prev === idx ? null : prev));
                }
              }}
              onClick={(e) => {
                setHoveredIdx(null);
                onPick(idx, e.currentTarget);
              }}
              aria-label={`سحب الورقة رقم ${idx + 1} من ${donorName}`}
              style={{
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
                zIndex: isHovered ? 50 : idx + 1,
                transformOrigin: '50% 90%',
                transform: `translate3d(${leftPx}px, ${dropY + liftY}px, 0) rotate(${
                  isHovered ? angle * 0.25 : angle
                }deg) scale(${isHovered ? 1.07 : 1})`,
              }}
              className={`absolute left-0 top-3 rounded-xl border-2 p-0 flex items-center justify-center shadow-lg select-none overflow-hidden transition-transform duration-200 ease-out will-change-transform ${
                canDraw
                  ? 'bg-gradient-to-br from-[#2C131E] via-[#151A2C] to-[#0B0D14] border-amber-400/85 hover:border-amber-300 shadow-amber-500/20 cursor-pointer'
                  : 'bg-gradient-to-br from-[#1F131B] via-[#121623] to-[#0B0D14] border-white/20 opacity-85 cursor-default'
              }`}
            >
              <ShayebCardBackContent active={canDraw} />
            </button>
          );
        })}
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
  onDropPair,
  onPassTurn,
  onMarkInitialReady,
  onFinishInitialDiscard,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: ShayebGameProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [isDropZoneActive, setIsDropZoneActive] = useState(false);
  const [pairHint, setPairHint] = useState<string | null>(null);
  const [flights, setFlights] = useState<ShayebCardFlight[]>([]);
  const [optimisticHiddenIds, setOptimisticHiddenIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [flashDrawnCardId, setFlashDrawnCardId] = useState<string | null>(null);
  const [initialRemainingMs, setInitialRemainingMs] = useState<number>(() =>
    game.initialDiscardEndsAt
      ? Math.max(0, game.initialDiscardEndsAt - getSyncedServerNow())
      : 0,
  );

  const donorFanWrapRef = useRef<HTMLDivElement>(null);
  const lastPairSlotRef = useRef<HTMLDivElement>(null);
  const myHandDockRef = useRef<HTMLElement>(null);
  const seatRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastAnimatedMoveIdRef = useRef<string | null>(game.lastMove?.id ?? null);
  const lastFlashedDrawKeyRef = useRef<string | null>(null);
  const autoEndedInitialKeyRef = useRef<string | null>(null);
  const optimisticLocalActionRef = useRef<{
    kind: 'draw' | 'pair';
    pairKey?: string;
    at: number;
  } | null>(null);
  const flightTimersRef = useRef<number[]>([]);

  const launchFlights = useCallback((items: ShayebCardFlight[]) => {
    if (items.length === 0) return;
    setFlights((prev) => [...prev, ...items]);
    for (const item of items) {
      const cleanupDelay = item.durationMs + (item.delayMs ?? 0) + 90;
      const timerId = window.setTimeout(() => {
        setFlights((prev) => prev.filter((f) => f.id !== item.id));
      }, cleanupDelay);
      flightTimersRef.current.push(timerId);
    }
  }, []);

  useEffect(() => {
    return () => {
      for (const t of flightTimersRef.current) {
        window.clearTimeout(t);
      }
      flightTimersRef.current = [];
    };
  }, []);

  // Reset transient local UI whenever a new round or fresh match starts
  useEffect(() => {
    setIsBusy(false);
    setSelectedCardId(null);
    setDraggedCardId(null);
    setIsDropZoneActive(false);
    setPairHint(null);
    setFlights([]);
    setOptimisticHiddenIds(new Set());
    setFlashDrawnCardId(null);
    lastAnimatedMoveIdRef.current = game.lastMove?.id ?? null;
    lastFlashedDrawKeyRef.current = null;
    optimisticLocalActionRef.current = null;
    autoEndedInitialKeyRef.current = null;
  }, [game.startedAt, game.roundNumber]);

  // Clear selection and transient drawn-card highlight when turn or phase changes
  useEffect(() => {
    setSelectedCardId(null);
    setPairHint(null);
    if (
      game.phase !== 'playing' ||
      game.currentTurnId !== currentPlayerId ||
      game.turnStage !== 'post-draw'
    ) {
      setFlashDrawnCardId(null);
    }
  }, [game.phase, game.currentTurnId, game.turnStage, currentPlayerId]);

  // Briefly highlight a newly drawn card then settle it cleanly back into the fan
  useEffect(() => {
    const isPostDrawForMe =
      game.phase === 'playing' &&
      game.currentTurnId === currentPlayerId &&
      game.turnStage === 'post-draw' &&
      Boolean(game.lastDrawnCardId);

    if (!isPostDrawForMe || !game.lastDrawnCardId) {
      setFlashDrawnCardId(null);
      return;
    }

    const drawKey = `${game.roundNumber}:${game.turnCount}:${game.lastMove?.id ?? ''}:${game.lastDrawnCardId}`;
    if (lastFlashedDrawKeyRef.current === drawKey) {
      return;
    }
    lastFlashedDrawKeyRef.current = drawKey;
    setFlashDrawnCardId(game.lastDrawnCardId);

    const timer = window.setTimeout(() => {
      setFlashDrawnCardId((prev) => (prev === game.lastDrawnCardId ? null : prev));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    game.phase,
    game.currentTurnId,
    game.turnStage,
    game.lastDrawnCardId,
    game.roundNumber,
    game.turnCount,
    game.lastMove?.id,
    currentPlayerId,
  ]);

  // Synced countdown timer during the initial pair-discard grace period
  useEffect(() => {
    if (game.phase !== 'initial-discard' || !game.initialDiscardEndsAt) {
      setInitialRemainingMs(0);
      return;
    }

    const roundKey = `${game.roundNumber}:${game.startedAt}`;
    const tick = () => {
      const remaining = Math.max(
        0,
        (game.initialDiscardEndsAt ?? 0) - getSyncedServerNow(),
      );
      setInitialRemainingMs(remaining);
      if (remaining <= 0 && autoEndedInitialKeyRef.current !== roundKey) {
        autoEndedInitialKeyRef.current = roundKey;
        void onFinishInitialDiscard();
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [
    game.phase,
    game.initialDiscardEndsAt,
    game.roundNumber,
    game.startedAt,
    onFinishInitialDiscard,
  ]);

  const playersMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const isInitialDiscard = game.phase === 'initial-discard';
  const activeDrawerId = getActiveShayebTurnPlayerId(room.players ?? {}, game);
  const donorId = activeDrawerId
    ? getShayebDonorPlayerId(game, activeDrawerId, room.players ?? {})
    : null;
  const turnStage = getEffectiveShayebTurnStage(game, activeDrawerId);
  const isParticipant = game.turnOrder.includes(currentPlayerId);
  const isMyTurn = game.phase === 'playing' && activeDrawerId === currentPlayerId;
  const canDrawFromDonor = isMyTurn && turnStage === 'draw';
  const isMyPostDraw = isMyTurn && turnStage === 'post-draw';
  const canDropPairsNow =
    (isInitialDiscard && isParticipant) || isMyPostDraw;

  const activeDrawer = activeDrawerId ? playersMap[activeDrawerId] : undefined;
  const donorPlayer = donorId ? playersMap[donorId] : undefined;
  const dealerPlayer = game.dealerId ? playersMap[game.dealerId] : undefined;
  const starterPlayer = game.starterId ? playersMap[game.starterId] : undefined;
  const donorCardCount = donorId ? (game.hands[donorId]?.length ?? 0) : 0;

  const myHand = useMemo(
    () => sortShayebHand(game.hands[currentPlayerId] ?? []),
    [game.hands, currentPlayerId],
  );
  const loserPlayer = game.loserId ? playersMap[game.loserId] : undefined;

  const seatedOpponents = useMemo(() => {
    const myIdx = game.turnOrder.indexOf(currentPlayerId);
    if (myIdx < 0) return game.turnOrder;
    const ordered: string[] = [];
    for (let offset = 1; offset < game.turnOrder.length; offset++) {
      ordered.push(game.turnOrder[(myIdx + offset) % game.turnOrder.length]);
    }
    return ordered;
  }, [game.turnOrder, currentPlayerId]);

  const initialReadyIds = game.initialReadyIds ?? [];
  const amIInitialReady = initialReadyIds.includes(currentPlayerId);
  const initialDurationMs =
    (game.initialDiscardDurationSec || SHAYEB_INITIAL_DISCARD_SEC) * 1000;
  const initialRemainingSec = Math.ceil(initialRemainingMs / 1000);
  const initialProgressPct = Math.max(
    0,
    Math.min(100, (initialRemainingMs / Math.max(1, initialDurationMs)) * 100),
  );

  const validSelectedCardId = useMemo(
    () =>
      selectedCardId && myHand.some((c) => c.id === selectedCardId)
        ? selectedCardId
        : null,
    [selectedCardId, myHand],
  );

  // Notice: we intentionally do NOT highlight or badge available pairs in hand!
  // Checking for matching pairs remains 100% the player's responsibility before passing.
  const activeNewlyDrawnCardId =
    game.phase === 'playing' &&
    isMyPostDraw &&
    flashDrawnCardId &&
    flashDrawnCardId === game.lastDrawnCardId &&
    !validSelectedCardId
      ? flashDrawnCardId
      : null;

  const fannedHandCards: FannedPlayingCardItem[] = useMemo(() => {
    return myHand.map((card) => {
      const isShayeb = Boolean(card.isShayeb || card.rank === 'K');
      const isSelected = validSelectedCardId === card.id;
      const isNewlyDrawn = activeNewlyDrawnCardId === card.id;

      return {
        id: card.id,
        rank: card.rank,
        suit: card.suit,
        isShayeb,
        isSelected,
        isPairable: false,
        badgeText: isSelected ? null : isNewlyDrawn ? 'مسحوبة' : null,
        badgeTone: 'red',
        draggable: !isBusy && canDropPairsNow && !isShayeb,
        ariaLabel: `ورقة ${card.rank} ${SUIT_META[card.suit].label}${
          isShayeb ? ' — الشايب' : ''
        }`,
      };
    });
  }, [
    myHand,
    validSelectedCardId,
    activeNewlyDrawnCardId,
    isBusy,
    canDropPairsNow,
  ]);

  // Sorted cumulative match standings across rounds 1..5
  const cumulativeStandings = useMemo(() => {
    const scores = game.matchScores ?? {};
    return [...game.turnOrder]
      .map((pid) => ({
        id: pid,
        player: playersMap[pid],
        totalScore: scores[pid] ?? 0,
        roundDelta: game.roundPoints?.[pid] ?? 0,
        isLoserThisRound: game.loserId === pid,
      }))
      .sort((a, b) => b.totalScore - a.totalScore);
  }, [game.turnOrder, game.matchScores, game.roundPoints, game.loserId, playersMap]);

  const podiumEntries: PodiumEntry[] = useMemo(() => {
    return cumulativeStandings.map((row) => {
      const roundsSummary = (game.roundHistory ?? [])
        .map((entry) => `ج${entry.roundNumber}: ${entry.roundPoints[row.id] ?? 0}`)
        .join(' · ');
      return {
        id: row.id,
        name: row.player?.name ?? 'لاعب',
        avatarId: row.player?.avatarId,
        isBot: row.player?.isBot,
        score: row.totalScore,
        scoreText: `${row.totalScore} نقطة`,
        subtitle: roundsSummary || 'إجمالي ٥ جولات',
      };
    });
  }, [cumulativeStandings, game.roundHistory]);

  // Remove optimistic hidden IDs once those cards actually leave the player's synced hand
  useEffect(() => {
    if (optimisticHiddenIds.size === 0) return;
    const handIds = new Set(myHand.map((c) => c.id));
    let changed = false;
    const next = new Set<string>();
    for (const id of optimisticHiddenIds) {
      if (handIds.has(id)) {
        next.add(id);
      } else {
        changed = true;
      }
    }
    if (changed) {
      setOptimisticHiddenIds(next);
    }
  }, [myHand, optimisticHiddenIds]);

  const getRectCenter = useCallback((el: Element | null | undefined) => {
    if (!el) {
      return {
        x: typeof window !== 'undefined' ? window.innerWidth / 2 : 200,
        y: typeof window !== 'undefined' ? window.innerHeight / 2 : 340,
      };
    }
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, []);

  // Animate remote / bot draws & pair drops smoothly when game.lastMove updates
  useEffect(() => {
    const move = game.lastMove;
    if (!move || move.id === lastAnimatedMoveIdRef.current) return;
    lastAnimatedMoveIdRef.current = move.id;

    // Pass events don't fly cards
    if (move.kind === 'pass') return;

    const now = Date.now();
    const opt = optimisticLocalActionRef.current;
    if (move.drawerId === currentPlayerId && opt && now - opt.at < 2400) {
      if (move.matchedPair && opt.kind === 'pair') {
        const key = [...move.matchedPair.map((c) => c.id)].sort().join('|');
        if (opt.pairKey === key) {
          optimisticLocalActionRef.current = null;
          return;
        }
      } else if (!move.matchedPair && opt.kind === 'draw') {
        optimisticLocalActionRef.current = null;
        return;
      }
    }

    if (move.matchedPair) {
      const [c1, c2] = move.matchedPair;
      const fromEl =
        move.drawerId === currentPlayerId
          ? myHandDockRef.current
          : seatRefs.current[move.drawerId];
      const from = getRectCenter(fromEl);
      const to = getRectCenter(lastPairSlotRef.current ?? donorFanWrapRef.current);
      launchFlights([
        {
          id: `rem_pair_a_${move.id}`,
          kind: 'face',
          card: c1,
          fromX: from.x - 16,
          fromY: from.y,
          toX: to.x - 10,
          toY: to.y,
          fromRotate: -12,
          toRotate: -7,
          durationMs: 280,
        },
        {
          id: `rem_pair_b_${move.id}`,
          kind: 'face',
          card: c2,
          fromX: from.x + 16,
          fromY: from.y,
          toX: to.x + 10,
          toY: to.y,
          fromRotate: 12,
          toRotate: 7,
          durationMs: 280,
          delayMs: 35,
        },
      ]);
      return;
    }

    // Remote / bot draw animation
    if (move.drawerId !== move.donorId) {
      const donorAnchor =
        seatRefs.current[move.donorId] ?? donorFanWrapRef.current;
      const drawerAnchor =
        move.drawerId === currentPlayerId
          ? myHandDockRef.current
          : seatRefs.current[move.drawerId];
      const from = getRectCenter(donorAnchor);
      const to = getRectCenter(drawerAnchor);
      launchFlights([
        {
          id: `rem_draw_${move.id}`,
          kind: 'back',
          fromX: from.x,
          fromY: from.y,
          toX: to.x,
          toY: to.y,
          fromRotate: -8,
          toRotate: 6,
          durationMs: 280,
        },
      ]);
    }
  }, [game.lastMove, currentPlayerId, getRectCenter, launchFlights]);

  const handlePickCard = async (
    idx: number,
    sourceEl?: HTMLButtonElement | null,
  ) => {
    if (!canDrawFromDonor || isBusy) return;
    setIsBusy(true);
    setSelectedCardId(null);
    setPairHint(null);

    const from = getRectCenter(sourceEl ?? donorFanWrapRef.current);
    const to = getRectCenter(myHandDockRef.current);
    optimisticLocalActionRef.current = { kind: 'draw', at: Date.now() };
    sound.click();
    launchFlights([
      {
        id: `local_draw_${Date.now()}_${idx}`,
        kind: 'back',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        fromRotate: -6,
        toRotate: 4,
        durationMs: 250,
      },
    ]);

    try {
      await onDrawCard(idx);
    } finally {
      window.setTimeout(() => setIsBusy(false), 180);
    }
  };

  const handleDropPairAction = async (cardIds: [string, string]) => {
    if (!canDropPairsNow || isBusy) return;
    setIsBusy(true);
    setSelectedCardId(null);
    setFlashDrawnCardId(null);
    setDraggedCardId(null);
    setIsDropZoneActive(false);
    setPairHint(null);

    const card1 = myHand.find((c) => c.id === cardIds[0]);
    const card2 = myHand.find((c) => c.id === cardIds[1]);
    if (card1 && card2) {
      const el1 = myHandDockRef.current?.querySelector(
        `[data-hand-card-id="${card1.id}"]`,
      );
      const el2 = myHandDockRef.current?.querySelector(
        `[data-hand-card-id="${card2.id}"]`,
      );
      const from1 = getRectCenter(el1 ?? myHandDockRef.current);
      const from2 = getRectCenter(el2 ?? myHandDockRef.current);
      const to = getRectCenter(lastPairSlotRef.current ?? donorFanWrapRef.current);
      const now = Date.now();
      optimisticLocalActionRef.current = {
        kind: 'pair',
        pairKey: [...cardIds].sort().join('|'),
        at: now,
      };
      setOptimisticHiddenIds((prev) => {
        const next = new Set(prev);
        next.add(card1.id);
        next.add(card2.id);
        return next;
      });
      sound.correct();
      launchFlights([
        {
          id: `local_pair_a_${now}_${card1.id}`,
          kind: 'face',
          card: card1,
          fromX: from1.x,
          fromY: from1.y,
          toX: to.x - 10,
          toY: to.y,
          fromRotate: -10,
          toRotate: -7,
          durationMs: 260,
        },
        {
          id: `local_pair_b_${now}_${card2.id}`,
          kind: 'face',
          card: card2,
          fromX: from2.x,
          fromY: from2.y,
          toX: to.x + 10,
          toY: to.y,
          fromRotate: 10,
          toRotate: 7,
          durationMs: 260,
          delayMs: 30,
        },
      ]);
    }

    try {
      await onDropPair(cardIds);
    } catch {
      setOptimisticHiddenIds((prev) => {
        const next = new Set(prev);
        next.delete(cardIds[0]);
        next.delete(cardIds[1]);
        return next;
      });
    } finally {
      window.setTimeout(() => setIsBusy(false), 110);
    }
  };

  const handlePassTurnAction = async () => {
    if (!isMyPostDraw || isBusy) return;
    setIsBusy(true);
    setSelectedCardId(null);
    setFlashDrawnCardId(null);
    setPairHint(null);
    try {
      await onPassTurn();
    } finally {
      window.setTimeout(() => setIsBusy(false), 160);
    }
  };

  const handleHandCardClick = async (card: ShayebCard) => {
    if (isBusy) return;
    setFlashDrawnCardId(null);

    if (!canDropPairsNow) {
      if (canDrawFromDonor) {
        setPairHint(
          `اسحب ورقة من ${donorPlayer?.name ?? 'اللاعب السابق'} أولاً قبل رمي أي زوج!`,
        );
      } else if (game.phase === 'playing') {
        setPairHint('رمي الأزواج متاح في دورك بعد السحب فقط.');
      }
      sound.wrong();
      return;
    }

    if (card.isShayeb || card.rank === 'K') {
      setSelectedCardId(null);
      setPairHint('ورقة الشايب (K♥) مفردة ولا تتطابق مع أي ورقة أخرى.');
      sound.wrong();
      return;
    }

    if (!validSelectedCardId) {
      setSelectedCardId(card.id);
      setPairHint(`اضغط على ورقة أخرى تحمل الرقم ${card.rank} لرمي الزوج`);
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
    setPairHint(`اضغط على ورقة أخرى تحمل الرقم ${card.rank} لرمي الزوج`);
    sound.click();
  };

  const handleDropOntoCard = async (targetCard: ShayebCard) => {
    if (!canDropPairsNow || !draggedCardId || draggedCardId === targetCard.id || isBusy) {
      setDraggedCardId(null);
      return;
    }
    const dragged = myHand.find((c) => c.id === draggedCardId);
    setDraggedCardId(null);
    if (
      !dragged ||
      dragged.isShayeb ||
      targetCard.isShayeb ||
      dragged.rank === 'K' ||
      dragged.rank !== targetCard.rank
    ) {
      setPairHint('اسحب الورقة فوق ورقة مطابقة لها في الرقم فقط');
      sound.wrong();
      return;
    }
    await handleDropPairAction([dragged.id, targetCard.id]);
  };

  const handleDropOntoZone = async () => {
    setIsDropZoneActive(false);
    if (!canDropPairsNow || !draggedCardId || isBusy) {
      setDraggedCardId(null);
      return;
    }
    const dragged = myHand.find((c) => c.id === draggedCardId);
    setDraggedCardId(null);
    if (!dragged || dragged.isShayeb || dragged.rank === 'K') {
      setPairHint('لا يمكن رمي ورقة الشايب أو ورقة مفردة');
      sound.wrong();
      return;
    }
    // Only drop onto table if the player already selected its matching partner
    const selectedPartner =
      validSelectedCardId && validSelectedCardId !== dragged.id
        ? myHand.find(
            (c) =>
              c.id === validSelectedCardId &&
              !c.isShayeb &&
              c.rank === dragged.rank,
          )
        : undefined;
    if (!selectedPartner) {
      setSelectedCardId(dragged.id);
      setPairHint(`اسحبها فوق الورقة المطابقة لرقم ${dragged.rank} أو اضغط على الورقتين معاً`);
      sound.click();
      return;
    }
    await handleDropPairAction([dragged.id, selectedPartner.id]);
  };

  const myPlayer = playersMap[currentPlayerId];
  const myAvatar = getAvatarById(myPlayer?.avatarId ?? 'fox');
  const mySafe = isParticipant && myHand.length === 0;
  const hasShayebInHand = myHand.some((c) => c.isShayeb || c.rank === 'K');
  const lastPairKey = game.lastDiscardedPair
    ? `${game.lastDiscardedPair[0].id}-${game.lastDiscardedPair[1].id}`
    : 'none';
  const totalRounds = game.totalRounds || SHAYEB_TOTAL_ROUNDS;
  const totalSeatedCount = Math.max(1, game.turnOrder.length);
  const initialStarterCards = Math.ceil(49 / totalSeatedCount);

  // ---------- Phase 3: Round Results (Between Rounds 1..4) ----------
  if (game.phase === 'round-results') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="flex-1 min-h-0 flex flex-col max-w-3xl w-full mx-auto px-2.5 sm:px-5 py-2 sm:py-3.5 overflow-hidden"
        dir="rtl"
      >
        <section className="flex-1 min-h-0 rounded-2xl sm:rounded-3xl bg-[#15171E] border border-white/[0.09] p-3 sm:p-5 shadow-2xl flex flex-col gap-3 overflow-hidden">
          {/* Pinned Header */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-base sm:text-xl text-white truncate">
                  نتيجة الجولة {game.roundNumber} من {totalRounds}
                </h2>
                <p className="text-[11px] sm:text-sm text-slate-400 truncate">
                  بقي الشايب (K♥) مع:{' '}
                  <span className="font-bold text-rose-300">
                    {loserPlayer?.name ?? '—'}
                  </span>
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-amber-400/12 border border-amber-400/30 text-amber-200 font-display font-bold text-[11px] sm:text-xs tabular-nums shrink-0">
              متبقي {totalRounds - game.roundNumber}{' '}
              {totalRounds - game.roundNumber === 1 ? 'جولة' : 'جولات'}
            </span>
          </div>

          {/* Internally Scrollable Placements + Cumulative Standings */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3.5 pl-0.5">
            {/* Round Placement Breakdown */}
            <div className="space-y-1.5">
              <h3 className="text-[11px] sm:text-xs font-bold text-slate-400">
                ترتيب هذه الجولة ونقاطها ({totalSeatedCount} لاعبين)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
                {game.winnersOrder.map((wid, idx) => {
                  const wp = playersMap[wid];
                  const av = getAvatarById(wp?.avatarId ?? 'fox');
                  const pts =
                    game.roundPoints?.[wid] ??
                    getShayebPlacementPoints(idx, false);
                  return (
                    <div
                      key={wid}
                      className={`rounded-xl sm:rounded-2xl px-3 py-2 border flex items-center justify-between gap-2 ${
                        idx === 0
                          ? 'bg-amber-400/10 border-amber-400/45'
                          : 'bg-emerald-500/8 border-emerald-400/25'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl ${av.bgClass} border border-white/10 flex items-center justify-center text-sm sm:text-base shrink-0`}
                        >
                          {av.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-white truncate">
                            {wp?.name ?? 'لاعب'}
                          </p>
                          <p className="text-[10px] sm:text-[11px] text-slate-400">
                            {RANK_LABELS_AR[idx] ?? `المركز #${idx + 1}`}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-sm sm:text-base text-emerald-300 tabular-nums shrink-0">
                        +{pts}
                      </span>
                    </div>
                  );
                })}

                {game.loserId && (
                  <div className="rounded-xl sm:rounded-2xl px-3 py-2 border bg-rose-500/10 border-rose-400/35 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl ${
                          getAvatarById(loserPlayer?.avatarId ?? 'fox').bgClass
                        } border border-white/10 flex items-center justify-center text-sm sm:text-base shrink-0`}
                      >
                        {getAvatarById(loserPlayer?.avatarId ?? 'fox').emoji}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-white truncate">
                          {loserPlayer?.name ?? 'لاعب'}
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-rose-300 flex items-center gap-1">
                          <Skull className="w-3 h-3 shrink-0" />
                          <span>
                            حامل الشايب (المركز الأخير · #{totalSeatedCount})
                          </span>
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-black text-sm sm:text-base text-rose-300 tabular-nums shrink-0">
                      +{game.roundPoints?.[game.loserId] ?? SHAYEB_LOSER_POINTS}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Cumulative Match Standings */}
            <div className="space-y-1.5">
              <h3 className="text-[11px] sm:text-xs font-bold text-slate-400">
                الترتيب العام التراكمي ({game.roundNumber} / {totalRounds} جولات)
              </h3>
              <div className="space-y-1.5">
                {cumulativeStandings.map((row, idx) => {
                  const av = getAvatarById(row.player?.avatarId ?? 'fox');
                  return (
                    <div
                      key={row.id}
                      className={`rounded-xl sm:rounded-2xl px-3 py-2 border flex items-center justify-between gap-2 ${
                        idx === 0
                          ? 'bg-amber-400/10 border-amber-400/40'
                          : 'bg-[#0F1118] border-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg text-xs font-mono font-black flex items-center justify-center shrink-0 ${
                            idx === 0
                              ? 'bg-amber-400 text-[#0B0C10]'
                              : 'bg-white/[0.06] text-slate-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span
                          className={`w-7 h-7 rounded-xl ${av.bgClass} border border-white/10 flex items-center justify-center text-sm shrink-0`}
                        >
                          {av.emoji}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-white truncate">
                          {row.player?.name ?? 'لاعب'}
                          {row.id === currentPlayerId ? ' (أنت)' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono font-bold text-emerald-300/90 tabular-nums">
                          +{row.roundDelta}
                        </span>
                        <span className="font-mono font-black text-sm sm:text-base text-white tabular-nums">
                          {row.totalScore}{' '}
                          <span className="text-[11px] font-normal text-slate-400">
                            نقطة
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pinned Bottom Next Round Host CTA (Always Visible Without Scrolling) */}
          <div className="shrink-0 sticky bottom-0 z-20 pt-2.5 border-t border-white/[0.08] bg-[#15171E]">
            {isHost ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  setIsBusy(true);
                  try {
                    await onNextRound();
                  } finally {
                    setIsBusy(false);
                  }
                }}
                className="w-full min-h-[44px] sm:min-h-[48px] px-5 py-2.5 rounded-2xl bg-gradient-to-l from-[#E12D39] to-[#C81E2B] hover:from-[#F43F5E] hover:to-[#DC2626] disabled:opacity-50 text-white font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-lg shadow-rose-900/30 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>
                  الجولة التالية ({game.roundNumber + 1} / {totalRounds})
                </span>
              </button>
            ) : (
              <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] py-2.5 px-4 text-center text-xs sm:text-sm text-slate-300 font-semibold">
                بانتظار صاحب الغرفة لبدء الجولة {game.roundNumber + 1} من{' '}
                {totalRounds}...
              </div>
            )}
          </div>
        </section>
      </motion.div>
    );
  }

  // ---------- Phase 4: Match Finished (After Round 5) ----------
  if (game.phase === 'finished') {
    const championIds =
      game.matchWinnerIds && game.matchWinnerIds.length > 0
        ? game.matchWinnerIds
        : cumulativeStandings[0]
          ? [cumulativeStandings[0].id]
          : [];
    const championNames = championIds
      .map((id) => playersMap[id]?.name ?? 'لاعب')
      .join(' و ');
    const topScore = cumulativeStandings[0]?.totalScore ?? 0;

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-7 space-y-4"
      >
        <WinnerPodium
          title={`بطل الشايب: ${championNames}`}
          subtitle={`أعلى مجموع بعد ${totalRounds} جولات (${topScore} نقطة) · آخر حامل للشايب: ${loserPlayer?.name ?? '—'}`}
          entries={podiumEntries}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          playAgainLabel="مباراة جديدة (٥ جولات)"
          lobbyLabel="العودة للّوبي"
          onPlayAgain={onRestartGame}
          onReturnToLobby={onReturnToLobby}
        />
      </motion.div>
    );
  }

  // ---------- Active Single-Screen 100dvh Table ('initial-discard' | 'playing') ----------
  const lastMoveSummary = (() => {
    const mv = game.lastMove;
    if (!mv) return null;
    const actorName = playersMap[mv.drawerId]?.name ?? 'لاعب';
    if (mv.kind === 'pass') return `${actorName} مرّر الدور`;
    if (mv.matchedPair) return `${actorName} رمى زوجاً`;
    if (mv.drawerId !== mv.donorId) {
      return `${actorName} سحب من ${playersMap[mv.donorId]?.name ?? 'لاعب'}`;
    }
    return null;
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-5 py-1.5 sm:py-3 flex flex-col gap-1.5 sm:gap-2.5 overflow-hidden"
    >
      {/* Row 1: Ultra-Compact Match HUD Bar */}
      <header className="shrink-0 flex items-center justify-between gap-2 rounded-2xl bg-[#15171E] border border-white/[0.08] px-3 py-1.5 sm:px-4 sm:py-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
            <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 text-xs sm:text-sm">
            <h1 className="font-display font-extrabold text-white shrink-0">
              الشايب
            </h1>
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400/15 text-amber-200 text-[10px] sm:text-xs font-bold tabular-nums shrink-0">
              جولة {game.roundNumber}/{totalRounds}
            </span>
            <span className="text-[11px] sm:text-xs text-slate-400 tabular-nums truncate">
              مستبعد {game.discardedCount}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          {lastMoveSummary && (
            <span className="text-[10px] sm:text-xs text-slate-400 truncate max-w-[150px] sm:max-w-[260px]">
              {lastMoveSummary}
            </span>
          )}
        </div>
      </header>

      {/* Row 2: Compact Seated Opponents Strip */}
      <section
        className={`shrink-0 flex items-stretch gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 ${
          seatedOpponents.length <= 4 ? 'justify-center' : 'justify-start'
        }`}
      >
        {seatedOpponents.map((pid) => {
          const p = playersMap[pid];
          const avatar = getAvatarById(p?.avatarId ?? 'fox');
          const count = game.hands[pid]?.length ?? 0;
          const isTurn = !isInitialDiscard && pid === activeDrawerId;
          const isDonor =
            !isInitialDiscard && pid === donorId && turnStage === 'draw';
          const isSafe = count === 0;
          const isReady = isInitialDiscard && initialReadyIds.includes(pid);
          const isDealer = pid === game.dealerId;
          const matchPts = game.matchScores?.[pid] ?? 0;

          return (
            <div
              key={pid}
              ref={(el) => {
                seatRefs.current[pid] = el;
              }}
              className={`${
                seatedOpponents.length >= 5
                  ? 'min-w-[88px] sm:min-w-[116px]'
                  : 'min-w-[96px] sm:min-w-[132px]'
              } flex-1 max-w-[190px] rounded-xl sm:rounded-2xl px-2 py-1.5 sm:px-2.5 sm:py-2 border transition-colors flex flex-col justify-between gap-1 shrink-0 ${
                isTurn
                  ? 'bg-amber-400/12 border-amber-400/80'
                  : isDonor
                    ? 'bg-sky-500/12 border-sky-400/65'
                    : isSafe || isReady
                      ? 'bg-emerald-500/10 border-emerald-400/35'
                      : 'bg-[#15171E]/90 border-white/[0.08]'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl ${avatar.bgClass} border border-white/10 flex items-center justify-center text-xs sm:text-sm shrink-0 select-none`}
                >
                  {avatar.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-[11px] sm:text-xs font-bold text-white truncate">
                      {p?.name ?? 'لاعب'}
                    </span>
                    {p?.isBot && (
                      <Bot className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-cyan-300 shrink-0" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 tabular-nums leading-tight truncate">
                    {isSafe
                      ? 'ناجٍ!'
                      : `${count} ${count === 1 ? 'ورقة' : count <= 10 ? 'أوراق' : 'ورقة'}`}
                    {matchPts > 0 ? ` · ${matchPts}ن` : ''}
                  </p>
                </div>
              </div>

              {!isSafe && (
                <MiniFaceDownFan
                  count={count}
                  highlightTone={
                    isDonor ? 'donor' : isTurn ? 'turn' : 'default'
                  }
                />
              )}

              {isInitialDiscard ? (
                <span
                  className={`block text-center text-[9px] sm:text-[10px] font-bold rounded-md py-0.5 truncate ${
                    isReady
                      ? 'text-emerald-200 bg-emerald-500/15'
                      : isDealer
                        ? 'text-slate-300 bg-white/[0.06]'
                        : 'text-amber-200/80 bg-amber-400/10'
                  }`}
                >
                  {isReady
                    ? '✓ جاهز'
                    : isDealer
                      ? 'الموزع'
                      : pid === game.starterId
                        ? `يبدأ أولاً (${initialStarterCards})`
                        : 'يرمي أزواجه...'}
                </span>
              ) : isTurn ? (
                <span className="block text-center text-[9px] sm:text-[10px] font-bold text-amber-200 bg-amber-400/15 rounded-md py-0.5 truncate">
                  {turnStage === 'post-draw' ? 'يفحص أوراقه...' : 'دور السحب'}
                </span>
              ) : isDonor ? (
                <span className="block text-center text-[9px] sm:text-[10px] font-bold text-sky-200 bg-sky-500/15 rounded-md py-0.5 truncate">
                  {canDrawFromDonor ? 'اسحب منه الآن' : 'يُسحب منه'}
                </span>
              ) : null}
            </div>
          );
        })}
      </section>

      {/* Row 3: Center Felt Arena */}
      <section
        onDragOver={(e) => {
          if (draggedCardId && canDropPairsNow) {
            e.preventDefault();
            setIsDropZoneActive(true);
          }
        }}
        onDragLeave={() => setIsDropZoneActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          void handleDropOntoZone();
        }}
        className={`flex-1 min-h-0 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#152238] via-[#101B2E] to-[#0D1525] border px-2.5 py-2 sm:p-4 flex flex-col justify-center gap-1.5 sm:gap-3 shadow-xl overflow-hidden transition-colors ${
          isDropZoneActive
            ? 'border-emerald-400 ring-2 ring-emerald-400/40'
            : isInitialDiscard
              ? 'border-emerald-400/35'
              : 'border-white/[0.09]'
        }`}
      >
        {isInitialDiscard ? (
          /* ---------- Phase 1 Center: Initial Pair-Discard Grace Period ---------- */
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-2 sm:gap-3 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs sm:text-sm font-display font-extrabold">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>مهلة رمي الأزواج الأولية</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border font-mono font-black text-xs sm:text-sm tabular-nums ${
                  initialRemainingSec <= 5
                    ? 'bg-rose-500/20 border-rose-400/45 text-rose-200'
                    : 'bg-amber-400/15 border-amber-400/35 text-amber-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{initialRemainingSec} ث</span>
              </span>
            </div>

            {/* Countdown Progress Bar */}
            <div className="w-full max-w-md h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  initialRemainingSec <= 5
                    ? 'bg-rose-500'
                    : initialRemainingSec <= 10
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ width: `${initialProgressPct}%` }}
              />
            </div>

            <p className="text-[11px] sm:text-sm text-slate-200 max-w-lg leading-snug px-1">
              اضغط على أي ورقتين متشابهتين في الرقم (بغض النظر عن الشكل) لرميهما قبل بدء الأدوار.
              <span className="block text-[10px] sm:text-xs text-slate-400 mt-0.5">
                الموزع: {dealerPlayer?.name ?? '—'} · يبدأ اللعب:{' '}
                <strong className="text-amber-300">
                  {starterPlayer?.name ?? '—'}
                </strong>
              </span>
            </p>

            {/* Last Discarded Pair + Ready Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              <div
                ref={lastPairSlotRef}
                className="flex items-center gap-2 rounded-2xl bg-black/25 border border-white/[0.08] px-3 py-1.5"
              >
                <span className="text-[10px] sm:text-xs font-semibold text-slate-400 whitespace-nowrap">
                  آخر زوج
                </span>
                {game.lastDiscardedPair ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={lastPairKey}
                      initial={{ opacity: 0, scale: 0.84 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.84 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      dir="ltr"
                      className="flex items-center -space-x-3 will-change-transform"
                    >
                      <div style={{ transform: 'rotate(-7deg)' }}>
                        <StandardPlayingCard
                          rank={game.lastDiscardedPair[0].rank}
                          suit={game.lastDiscardedPair[0].suit}
                          size="xs"
                        />
                      </div>
                      <div style={{ transform: 'rotate(7deg)' }}>
                        <StandardPlayingCard
                          rank={game.lastDiscardedPair[1].rank}
                          suit={game.lastDiscardedPair[1].suit}
                          size="xs"
                        />
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <span className="text-xs text-slate-500 px-2">—</span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {isParticipant && (
                  <button
                    type="button"
                    disabled={isBusy || amIInitialReady}
                    onClick={async () => {
                      setIsBusy(true);
                      try {
                        await onMarkInitialReady();
                      } finally {
                        setIsBusy(false);
                      }
                    }}
                    className={`min-h-[38px] px-4 rounded-xl text-xs sm:text-sm font-display font-extrabold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      amIInitialReady
                        ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 cursor-default'
                        : 'bg-emerald-400 hover:bg-emerald-300 text-[#0B0C10] shadow-md'
                    }`}
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {amIInitialReady
                        ? `جاهز (${initialReadyIds.length}/${game.turnOrder.length})`
                        : 'جاهز لبدء الأدوار'}
                    </span>
                  </button>
                )}

                {isHost && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      setIsBusy(true);
                      try {
                        await onFinishInitialDiscard();
                      } finally {
                        setIsBusy(false);
                      }
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200 text-xs sm:text-sm font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span>بدء الأدوار الآن</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ---------- Phase 2 Center: Active Playing Turns ---------- */
          <>
            {/* Turn Prompt */}
            <div className="shrink-0 flex items-center justify-center gap-1.5 text-center px-1">
              <Hand className="w-4 h-4 text-amber-400 shrink-0" />
              <h2 className="font-display font-bold text-xs sm:text-base text-white leading-snug line-clamp-2">
                {isMyPostDraw
                  ? 'سحبت ورقة! افحص أوراقك لرمي أي زوج متاح، ثم اضغط تمرير الدور'
                  : canDrawFromDonor
                    ? `دورك: اسحب ورقة أولاً من ${donorPlayer?.name ?? 'اللاعب السابق'}`
                    : turnStage === 'post-draw'
                      ? `${activeDrawer?.name ?? '...'} يفحص أوراقه قبل تمرير الدور...`
                      : `بانتظار ${activeDrawer?.name ?? '...'} ليسحب ورقة من ${donorPlayer?.name ?? '...'}`}
              </h2>
            </div>

            {/* Interactive Donor Fan / Post-Draw Pass Control + Last Discarded Pair */}
            <div className="flex-1 min-h-0 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-5">
              <div
                ref={donorFanWrapRef}
                className="flex-1 w-full min-w-0 flex flex-col items-center justify-center gap-1.5"
              >
                {isMyPostDraw ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-2 px-3 rounded-2xl bg-amber-400/8 border border-amber-400/30 max-w-md w-full text-center">
                    <p className="text-[11px] sm:text-xs text-slate-200 leading-snug">
                      لديك فرصة رمي الأزواج المتشابهة في الرقم من يدك الآن — أو مرّر الدور مباشرة.
                    </p>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handlePassTurnAction()}
                      className="min-h-[42px] px-6 rounded-xl bg-gradient-to-l from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-50 text-[#0B0C10] font-display font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                    >
                      <span>تمرير الدور</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                ) : (
                  <>
                    {donorPlayer && donorCardCount > 0 && (
                      <span className="text-[10px] sm:text-xs font-semibold text-slate-400 tabular-nums">
                        أوراق {donorPlayer.name} ({donorCardCount})
                      </span>
                    )}
                    {donorId && donorCardCount > 0 && (
                      <DonorFaceDownFan
                        donorId={donorId}
                        donorName={donorPlayer?.name ?? 'اللاعب'}
                        count={donorCardCount}
                        canDraw={canDrawFromDonor}
                        disabled={isBusy}
                        onPick={(idx, sourceEl) => {
                          void handlePickCard(idx, sourceEl);
                        }}
                      />
                    )}
                  </>
                )}
              </div>

              {/* Compact Last Discarded Pair (always mounted as landing target for pair flights) */}
              <div
                ref={lastPairSlotRef}
                className="shrink-0 flex sm:flex-col items-center justify-center gap-2 sm:gap-1.5 pt-1 sm:pt-0 sm:pr-4 border-t sm:border-t-0 sm:border-r border-white/[0.07] min-w-[92px]"
              >
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 whitespace-nowrap">
                  آخر زوج نزل
                </span>
                {game.lastDiscardedPair ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={lastPairKey}
                      initial={{ opacity: 0, scale: 0.82, y: -6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.82 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      dir="ltr"
                      className="flex items-center -space-x-3 will-change-transform"
                    >
                      <div style={{ transform: 'rotate(-7deg)' }}>
                        <StandardPlayingCard
                          rank={game.lastDiscardedPair[0].rank}
                          suit={game.lastDiscardedPair[0].suit}
                          size="xs"
                        />
                      </div>
                      <div style={{ transform: 'rotate(7deg)' }}>
                        <StandardPlayingCard
                          rank={game.lastDiscardedPair[1].rank}
                          suit={game.lastDiscardedPair[1].suit}
                          size="xs"
                        />
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <div className="w-[62px] h-[54px] sm:h-[68px] rounded-xl border border-dashed border-white/15 bg-white/[0.02] flex items-center justify-center text-[10px] text-slate-500">
                    —
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Row 4: Bottom Player Seat with Overlapping UNO-Style Curved Fan */}
      <section
        ref={myHandDockRef}
        className={`shrink-0 rounded-2xl sm:rounded-3xl bg-[#15171E] border px-2.5 pt-2 pb-1.5 sm:px-4 sm:pt-2.5 sm:pb-2.5 transition-colors overflow-visible ${
          isMyTurn || isInitialDiscard
            ? 'border-amber-400/65 shadow-lg shadow-amber-500/10'
            : 'border-white/[0.08]'
        }`}
      >
        {/* Compact Player Bar */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 px-0.5 mb-0.5">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl ${myAvatar.bgClass} border border-white/10 flex items-center justify-center text-sm sm:text-base shrink-0 select-none`}
            >
              {myAvatar.emoji}
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display font-bold text-xs sm:text-sm text-white truncate max-w-[100px] sm:max-w-[160px]">
                {myPlayer?.name ?? 'أنت'}
              </span>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                ({myHand.length})
              </span>
              {(game.matchScores?.[currentPlayerId] ?? 0) > 0 && (
                <span className="text-[10px] sm:text-xs font-mono font-bold text-amber-200/90 tabular-nums shrink-0">
                  · {game.matchScores[currentPlayerId]}ن
                </span>
              )}
              {isInitialDiscard ? (
                <span className="text-[10px] sm:text-xs font-bold text-emerald-300 whitespace-nowrap">
                  · ارمِ أزواجك
                </span>
              ) : isMyTurn ? (
                <span className="text-[10px] sm:text-xs font-bold text-amber-300 whitespace-nowrap">
                  · {isMyPostDraw ? 'ارمِ أو مرّر' : 'اسحب أولاً'}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {hasShayebInHand && (
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-400/35 rounded-lg px-2 py-0.5 whitespace-nowrap">
                <Skull className="w-3 h-3 shrink-0" />
                <span>الشايب بيدك!</span>
              </span>
            )}
            {currentPlayerId === game.dealerId && isInitialDiscard && (
              <span className="text-[10px] font-bold text-slate-300 bg-white/[0.06] border border-white/10 rounded-lg px-2 py-0.5 whitespace-nowrap">
                أنت الموزع
              </span>
            )}
            {currentPlayerId === game.starterId && isInitialDiscard && (
              <span className="text-[10px] font-bold text-amber-200 bg-amber-400/15 border border-amber-400/30 rounded-lg px-2 py-0.5 whitespace-nowrap">
                تبدأ أولاً ({initialStarterCards}{' '}
                {initialStarterCards <= 10 ? 'أوراق' : 'ورقة'})
              </span>
            )}
          </div>
        </div>

        {pairHint && (
          <p className="text-[10px] sm:text-xs text-amber-300 font-semibold text-center leading-tight mb-0.5 truncate">
            {pairHint}
          </p>
        )}

        {!isParticipant ? (
          <div className="py-4 flex items-center justify-center gap-2 text-center text-slate-300 text-xs sm:text-sm">
            <Eye className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="font-display font-bold text-white">
              أنت تشاهد هذه الجولة حالياً — ستنضم في المباراة القادمة
            </span>
          </div>
        ) : mySafe ? (
          <div className="py-4 flex items-center justify-center gap-2 text-emerald-300 font-display font-bold text-sm sm:text-base">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>تخلصت من جميع أوراقك وأنت في أمان!</span>
          </div>
        ) : (
          <PlayingCardFannedHand
            cards={fannedHandCards}
            disabled={isBusy}
            compact
            hiddenCardIds={optimisticHiddenIds}
            newlyDrawnCardId={activeNewlyDrawnCardId}
            onCardClick={(item) => {
              const card = myHand.find((c) => c.id === item.id);
              if (card) void handleHandCardClick(card);
            }}
            onCardDragStart={(item, e: DragEvent<HTMLButtonElement>) => {
              if (!canDropPairsNow) return;
              setDraggedCardId(item.id);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', item.id);
            }}
            onCardDragEnd={() => {
              setDraggedCardId(null);
              setIsDropZoneActive(false);
            }}
            onCardDragOver={(item, e: DragEvent<HTMLButtonElement>) => {
              if (canDropPairsNow && draggedCardId && draggedCardId !== item.id) {
                e.preventDefault();
              }
            }}
            onCardDrop={(item, e: DragEvent<HTMLButtonElement>) => {
              e.preventDefault();
              const targetCard = myHand.find((c) => c.id === item.id);
              if (targetCard) void handleDropOntoCard(targetCard);
            }}
          />
        )}
      </section>

      {/* UNO-Style GPU Card Flight Overlay */}
      <ShayebCardFlightLayer flights={flights} />
    </motion.div>
  );
}
