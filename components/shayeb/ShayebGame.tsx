import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import {
  Bot,
  CheckCircle2,
  Crown,
  Eye,
  Hand,
  Skull,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import {
  findShayebPairsInHand,
  getActiveShayebTurnPlayerId,
  getEffectiveShayebTurnStage,
  getShayebDonorPlayerId,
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
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

const SUIT_META: Record<
  ShayebSuit,
  { symbol: string; colorClass: string; label: string }
> = {
  spades: { symbol: '♠', colorClass: 'text-slate-900', label: 'بستوني' },
  hearts: { symbol: '♥', colorClass: 'text-rose-600', label: 'كوبة' },
  diamonds: { symbol: '♦', colorClass: 'text-rose-600', label: 'ديناري' },
  clubs: { symbol: '♣', colorClass: 'text-slate-900', label: 'سباتي' },
};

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
    <div ref={containerRef} className="w-full flex items-center justify-center overflow-visible">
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
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() =>
                setHoveredIdx((prev) => (prev === idx ? null : prev))
              }
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() =>
                setHoveredIdx((prev) => (prev === idx ? null : prev))
              }
              onClick={(e) => onPick(idx, e.currentTarget)}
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

  const donorFanWrapRef = useRef<HTMLDivElement>(null);
  const lastPairSlotRef = useRef<HTMLDivElement>(null);
  const myHandDockRef = useRef<HTMLElement>(null);
  const seatRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastAnimatedMoveIdRef = useRef<string | null>(game.lastMove?.id ?? null);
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

  // Clear all transient hand selection/hints whenever a fresh Shayeb game starts
  useEffect(() => {
    setIsBusy(false);
    setSelectedCardId(null);
    setDraggedCardId(null);
    setIsDropZoneActive(false);
    setPairHint(null);
    setFlights([]);
    setOptimisticHiddenIds(new Set());
    lastAnimatedMoveIdRef.current = game.lastMove?.id ?? null;
    optimisticLocalActionRef.current = null;
  }, [game.startedAt]);

  const playersMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const activeDrawerId = getActiveShayebTurnPlayerId(room.players ?? {}, game);
  const donorId = activeDrawerId
    ? getShayebDonorPlayerId(game, activeDrawerId, room.players ?? {})
    : null;
  const turnStage = getEffectiveShayebTurnStage(game, activeDrawerId);
  const isParticipant = game.turnOrder.includes(currentPlayerId);
  const isMyTurn = game.phase === 'playing' && activeDrawerId === currentPlayerId;
  const canDrawFromDonor = isMyTurn && turnStage === 'draw';
  const isWaitingMyPairDrop = isMyTurn && turnStage === 'discard-pair';

  const activeDrawer = activeDrawerId ? playersMap[activeDrawerId] : undefined;
  const donorPlayer = donorId ? playersMap[donorId] : undefined;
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

  const availablePairs = useMemo(() => findShayebPairsInHand(myHand), [myHand]);
  const pairableRanks = useMemo(() => {
    const set = new Set<string>();
    for (const [c] of availablePairs) {
      set.add(c.rank);
    }
    return set;
  }, [availablePairs]);

  const validSelectedCardId = useMemo(
    () =>
      selectedCardId && myHand.some((c) => c.id === selectedCardId)
        ? selectedCardId
        : null,
    [selectedCardId, myHand],
  );

  const fannedHandCards: FannedPlayingCardItem[] = useMemo(() => {
    return myHand.map((card) => {
      const isShayeb = Boolean(card.isShayeb || card.rank === 'K');
      const isSelected = validSelectedCardId === card.id;
      const isPairable = !isShayeb && pairableRanks.has(card.rank);
      const isNewlyDrawn = game.lastDrawnCardId === card.id;
      const badgeText = isSelected
        ? null
        : isNewlyDrawn
          ? 'مسحوبة'
          : isPairable
            ? 'زوج'
            : null;
      const badgeTone = isNewlyDrawn ? 'red' : 'emerald';

      return {
        id: card.id,
        rank: card.rank,
        suit: card.suit,
        isShayeb,
        isSelected,
        isPairable,
        badgeText,
        badgeTone,
        draggable: !isBusy && !isShayeb,
        ariaLabel: `ورقة ${card.rank} ${SUIT_META[card.suit].label}${
          isShayeb ? ' — الشايب' : isPairable ? ' — قابلة لتكوين زوج' : ''
        }`,
      };
    });
  }, [myHand, validSelectedCardId, pairableRanks, game.lastDrawnCardId, isBusy]);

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
  }, [game.lastMove, currentPlayerId, getRectCenter, launchFlights]);

  const handlePickCard = async (
    idx: number,
    sourceEl?: HTMLButtonElement | null,
  ) => {
    if (!canDrawFromDonor || isBusy) return;
    setIsBusy(true);
    setSelectedCardId(null);
    setPairHint(null);

    // Launch instant GPU card-back flight from tapped donor card into my hand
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
    if (game.phase !== 'playing' || isBusy) return;
    setIsBusy(true);
    setSelectedCardId(null);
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
      // Roll back optimistic hide if the remote call failed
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
          : 'لا توجد ورقة ثانية مطابقة لهذه الورقة الآن',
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
      setPairHint('اسحب الورقة فوق ورقة تطابقها في الرقم فقط');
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

  const myPlayer = playersMap[currentPlayerId];
  const myAvatar = getAvatarById(myPlayer?.avatarId ?? 'fox');
  const mySafe = isParticipant && myHand.length === 0;
  const hasShayebInHand = myHand.some((c) => c.isShayeb || c.rank === 'K');
  const lastPairKey = game.lastDiscardedPair
    ? `${game.lastDiscardedPair[0].id}-${game.lastDiscardedPair[1].id}`
    : 'none';

  // Finished Phase — Winner Podium (normal flow)
  if (game.phase === 'finished') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-7 space-y-4"
      >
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
      </motion.div>
    );
  }

  // Active Single-Screen 100dvh Table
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
            <span className="text-slate-600">·</span>
            <span className="text-[11px] sm:text-xs text-slate-300 tabular-nums truncate">
              دور {game.turnCount + 1} · مستبعد {game.discardedCount}
            </span>
          </div>
        </div>

        {game.lastMove && (
          <span className="text-[10px] sm:text-xs text-slate-400 truncate max-w-[46%]">
            {game.lastMove.drawerId === game.lastMove.donorId &&
            game.lastMove.matchedPair
              ? `${playersMap[game.lastMove.drawerId]?.name ?? 'لاعب'} أنزل زوجاً`
              : `${playersMap[game.lastMove.drawerId]?.name ?? 'لاعب'} سحب من ${playersMap[game.lastMove.donorId]?.name ?? 'لاعب'}`}
          </span>
        )}
      </header>

      {/* Row 2: Compact Seated Opponents Strip */}
      <section className="shrink-0 flex items-stretch justify-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
        {seatedOpponents.map((pid) => {
          const p = playersMap[pid];
          const avatar = getAvatarById(p?.avatarId ?? 'fox');
          const count = game.hands[pid]?.length ?? 0;
          const isTurn = pid === activeDrawerId;
          const isDonor = pid === donorId && turnStage === 'draw';
          const isSafe = count === 0;

          return (
            <div
              key={pid}
              ref={(el) => {
                seatRefs.current[pid] = el;
              }}
              className={`min-w-[96px] sm:min-w-[132px] flex-1 max-w-[180px] rounded-xl sm:rounded-2xl px-2 py-1.5 sm:px-2.5 sm:py-2 border transition-colors flex flex-col justify-between gap-1 shrink-0 ${
                isTurn
                  ? 'bg-amber-400/12 border-amber-400/80'
                  : isDonor
                    ? 'bg-sky-500/12 border-sky-400/65'
                    : isSafe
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

              {isTurn ? (
                <span className="block text-center text-[9px] sm:text-[10px] font-bold text-amber-200 bg-amber-400/15 rounded-md py-0.5 truncate">
                  {turnStage === 'discard-pair' ? 'ينزل زوجاً...' : 'دور السحب'}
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

      {/* Row 3: Center Felt Arena (Turn Prompt + Overlapping Donor Fan + Compact Last Discarded Pair) */}
      <section
        onDragOver={(e) => {
          if (draggedCardId) {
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
            : 'border-white/[0.09]'
        }`}
      >
        {/* Turn Prompt */}
        <div className="shrink-0 flex items-center justify-center gap-1.5 text-center px-1">
          <Hand className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="font-display font-bold text-xs sm:text-base text-white leading-snug line-clamp-2">
            {isWaitingMyPairDrop
              ? 'لديك زوج متشابه! أنزله من أوراقك بالأسفل قبل انتقال الدور'
              : canDrawFromDonor
                ? `دورك! اختر ورقة من أوراق ${donorPlayer?.name ?? 'اللاعب'}`
                : turnStage === 'discard-pair'
                  ? `${activeDrawer?.name ?? '...'} ينزل الزوج المتشابه...`
                  : `بانتظار ${activeDrawer?.name ?? '...'} ليسحب ورقة من ${donorPlayer?.name ?? '...'}`}
          </h2>
        </div>

        {/* Interactive Donor Fan + Last Discarded Pair */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-5">
          {/* Donor Face-Down Curved Fan */}
          <div
            ref={donorFanWrapRef}
            className="flex-1 w-full min-w-0 flex flex-col items-center justify-center gap-0.5"
          >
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
      </section>

      {/* Row 4: Bottom Player Seat with Overlapping UNO-Style Curved Fan */}
      <section
        ref={myHandDockRef}
        className={`shrink-0 rounded-2xl sm:rounded-3xl bg-[#15171E] border px-2.5 pt-2 pb-1.5 sm:px-4 sm:pt-2.5 sm:pb-2.5 transition-colors overflow-visible ${
          isMyTurn
            ? 'border-amber-400/65 shadow-lg shadow-amber-500/10'
            : 'border-white/[0.08]'
        }`}
      >
        {/* Compact Player Bar + Inline Quick Pair Drop Buttons */}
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
              {isMyTurn && (
                <span className="text-[10px] sm:text-xs font-bold text-amber-300 whitespace-nowrap">
                  · {isWaitingMyPairDrop ? 'أنزل الزوج' : 'دورك'}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {hasShayebInHand && (
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-400/35 rounded-lg px-2 py-0.5 whitespace-nowrap">
                <Skull className="w-3 h-3 shrink-0" />
                <span>الشايب بيدك!</span>
              </span>
            )}

            {availablePairs.slice(0, 2).map(([c1, c2]) => (
              <button
                key={`${c1.id}-${c2.id}`}
                type="button"
                disabled={isBusy}
                onClick={() => handleDropPairAction([c1.id, c2.id])}
                className="min-h-[28px] sm:min-h-[32px] px-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-[#0B0C10] text-[10px] sm:text-xs font-display font-extrabold inline-flex items-center gap-1 shadow transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span dir="ltr">
                  {c1.rank}
                  {SUIT_META[c1.suit].symbol}+{c2.rank}
                  {SUIT_META[c2.suit].symbol}
                </span>
                <span>إنزال</span>
              </button>
            ))}
            {availablePairs.length > 2 && (
              <span className="text-[10px] sm:text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-2 py-0.5 tabular-nums whitespace-nowrap">
                +{availablePairs.length - 2} أزواج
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
              أنت تشاهد هذه الجولة حالياً — ستنضم في الجولة القادمة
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
            newlyDrawnCardId={game.lastDrawnCardId ?? null}
            onCardClick={(item) => {
              const card = myHand.find((c) => c.id === item.id);
              if (card) void handleHandCardClick(card);
            }}
            onCardDragStart={(item, e: DragEvent<HTMLButtonElement>) => {
              setDraggedCardId(item.id);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', item.id);
            }}
            onCardDragEnd={() => {
              setDraggedCardId(null);
              setIsDropZoneActive(false);
            }}
            onCardDragOver={(item, e: DragEvent<HTMLButtonElement>) => {
              if (draggedCardId && draggedCardId !== item.id) {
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
