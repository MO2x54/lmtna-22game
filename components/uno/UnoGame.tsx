import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Clock,
  Flame,
  Hand,
  Layers,
  RotateCcw,
  RotateCw,
  SkipForward,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { sound } from '../../lib/sound';
import {
  UNO_COLORS,
  UNO_COLOR_LABELS_AR,
  canPlayUnoCard,
  sortUnoHand,
} from '../../lib/unoEngine';
import { getSyncedServerNow } from '../../services/roomService';
import type {
  Player,
  RoomState,
  UnoCard,
  UnoColor,
  UnoGameState,
  UnoLastAction,
} from '../../types/game';
import { WinnerPodium, type PodiumEntry } from '../WinnerPodium';
import {
  UnoActionOverlay,
  isAnimatedUnoAction,
  type AnimatedUnoActionType,
} from './UnoActionOverlay';
import { UNO_COLOR_VISUALS, UnoCardBack, UnoCardFace } from './UnoCard';
import { UnoCardFlightLayer, type UnoCardFlight } from './UnoCardFlightLayer';
import { UnoFannedHand } from './UnoFannedHand';

interface UnoGameProps {
  room: RoomState;
  game: UnoGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onPlayCard: (
    cardId: string,
    chosenColor?: UnoColor,
    declareUno?: boolean,
  ) => Promise<void> | void;
  onDrawCard: () => Promise<void> | void;
  onPassAfterDraw: () => Promise<void> | void;
  onCallUno: () => Promise<void> | void;
  onCatchUnoPenalty: (targetId?: string) => Promise<void> | void;
  onTimeoutTurn: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => Promise<void> | void;
}

type SeatSide = 'bottom' | 'top' | 'left' | 'right';

interface CompassSeatLayout {
  top: string[];
  left: string[];
  right: string[];
  sideByPlayerId: Record<string, SeatSide>;
}

/**
 * Distributes opponents around Top, Left, and Right in clockwise order starting after the current player (Bottom):
 * - 1 opponent (2p): Top
 * - 2 opponents (3p): Left + Top (balanced around table)
 * - 3 opponents (4p): Left + Top + Right
 * - 4+ opponents (5-8p): Left + Top row + Right (scales smoothly as players join)
 */
function assignCompassSeats(
  opponents: string[],
  currentPlayerId: string,
): CompassSeatLayout {
  const n = opponents.length;
  let left: string[] = [];
  let top: string[] = [];
  let right: string[] = [];

  if (n === 1) {
    top = [opponents[0]];
  } else if (n === 2) {
    left = [opponents[0]];
    top = [opponents[1]];
  } else if (n === 3) {
    left = [opponents[0]];
    top = [opponents[1]];
    right = [opponents[2]];
  } else if (n === 4) {
    left = [opponents[0]];
    top = [opponents[1], opponents[2]];
    right = [opponents[3]];
  } else if (n === 5) {
    left = [opponents[0]];
    top = [opponents[1], opponents[2], opponents[3]];
    right = [opponents[4]];
  } else if (n >= 6) {
    left = [opponents[0], opponents[1]];
    right = [opponents[n - 2], opponents[n - 1]];
    top = opponents.slice(2, n - 2);
  }

  const sideByPlayerId: Record<string, SeatSide> = {
    [currentPlayerId]: 'bottom',
  };
  for (const id of top) sideByPlayerId[id] = 'top';
  for (const id of left) sideByPlayerId[id] = 'left';
  for (const id of right) sideByPlayerId[id] = 'right';

  return { top, left, right, sideByPlayerId };
}

function DirectionRing({
  direction,
  colorHex,
  reversePulseKey,
}: {
  direction: 1 | -1;
  colorHex: string;
  reversePulseKey: number;
}) {
  const isClockwise = direction === 1;
  return (
    <motion.div
      key={`dir-pulse-${reversePulseKey}`}
      aria-hidden="true"
      initial={reversePulseKey > 0 ? { scale: 1.16 } : false}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 280, damping: 18 }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      <motion.div
        animate={{ rotate: isClockwise ? 360 : -360 }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
        className="w-full h-full flex items-center justify-center"
      >
        <svg
          viewBox="0 0 240 240"
          className={`w-full h-full transition-transform duration-300 ${
            isClockwise ? '' : '-scale-x-100'
          }`}
          fill="none"
        >
          <defs>
            <linearGradient id="uno-ring-grad-top" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={colorHex} stopOpacity="0.06" />
              <stop offset="55%" stopColor={colorHex} stopOpacity="0.7" />
              <stop offset="100%" stopColor={colorHex} stopOpacity="1" />
            </linearGradient>
            <linearGradient id="uno-ring-grad-bot" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={colorHex} stopOpacity="0.06" />
              <stop offset="55%" stopColor={colorHex} stopOpacity="0.7" />
              <stop offset="100%" stopColor={colorHex} stopOpacity="1" />
            </linearGradient>
          </defs>

          <path
            d="M 32 148 A 94 94 0 0 1 124 26"
            stroke="url(#uno-ring-grad-top)"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <polygon points="122,14 144,27 121,40" fill={colorHex} />

          <path
            d="M 208 92 A 94 94 0 0 1 116 214"
            stroke="url(#uno-ring-grad-bot)"
            strokeWidth="9.5"
            strokeLinecap="round"
          />
          <polygon points="118,226 96,213 119,200" fill={colorHex} />
        </svg>
      </motion.div>
    </motion.div>
  );
}

function getActionToneClass(action: UnoLastAction): string {
  if (action.type === 'uno-penalty' || action.type === 'timeout') {
    return 'text-rose-200';
  }
  if (action.type === 'uno') {
    return 'text-amber-200';
  }
  if (action.type === 'draw' && (action.count ?? 1) > 1) {
    return 'text-amber-200';
  }
  const color =
    action.chosenColor ??
    (action.card?.color && action.card.color !== 'wild'
      ? action.card.color
      : null);
  if (color === 'red') return 'text-red-200';
  if (color === 'yellow') return 'text-amber-200';
  if (color === 'green') return 'text-emerald-200';
  if (color === 'blue') return 'text-sky-200';
  return 'text-zinc-100';
}

interface OpponentSeatCardProps {
  playerId: string;
  player?: Player;
  cardCount: number;
  isTheirTurn: boolean;
  hasUnoSafe: boolean;
  isVulnerable: boolean;
  canCatch: boolean;
  isActionBusy: boolean;
  orientation: 'top' | 'side';
  compactTop?: boolean;
  onCatch: (targetId: string) => void;
  setSeatRef: (el: HTMLDivElement | null) => void;
}

function OpponentSeatCard({
  playerId,
  player,
  cardCount,
  isTheirTurn,
  hasUnoSafe,
  isVulnerable,
  canCatch,
  isActionBusy,
  orientation,
  compactTop = false,
  onCatch,
  setSeatRef,
}: OpponentSeatCardProps) {
  const avatar = getAvatarById(player?.avatarId ?? 'fox');
  const isSide = orientation === 'side';
  const visibleBacksMobile = Math.min(cardCount, isSide ? 3 : compactTop ? 4 : 5);
  const visibleBacksDesktop = Math.min(cardCount, isSide ? 5 : 7);

  return (
    <div
      ref={setSeatRef}
      dir="rtl"
      className={`rounded-2xl border transition-all flex flex-col min-w-0 ${
        isSide
          ? 'w-full px-1.5 sm:px-2.5 py-1.5 sm:py-2 gap-1'
          : compactTop
            ? 'w-[106px] sm:w-[158px] px-2 py-1 sm:py-1.5 gap-0.5 sm:gap-1'
            : 'w-[156px] sm:w-[196px] px-2 sm:px-3 py-1 sm:py-1.5 gap-0.5 sm:gap-1'
      } ${
        isVulnerable
          ? 'bg-red-500/20 border-red-400/75 shadow-md shadow-red-600/20'
          : isTheirTurn
            ? 'bg-[#181E32]/95 border-amber-300/85 shadow-md shadow-amber-400/15'
            : 'bg-[#111421]/85 border-white/[0.08]'
      }`}
    >
      {/* Row 1: Avatar + Name + Dedicated Card Count Badge (zero overlap) */}
      <div
        className={`flex items-center justify-between gap-1 min-w-0 ${
          isSide ? 'max-sm:flex-col max-sm:gap-0.5' : ''
        }`}
      >
        <div
          className={`flex items-center gap-1 min-w-0 ${
            isSide ? 'max-sm:w-full max-sm:justify-between' : 'flex-1'
          }`}
        >
          <div
            className={`w-5 h-5 sm:w-7 sm:h-7 rounded-lg ${avatar.bgClass} border border-white/15 flex items-center justify-center text-[11px] sm:text-sm shrink-0`}
          >
            {avatar.emoji}
          </div>
          <span
            className={`font-bold text-white truncate ${
              isSide
                ? 'hidden sm:inline text-xs flex-1'
                : 'text-[10.5px] sm:text-xs flex-1'
            }`}
          >
            {player?.name ?? 'لاعب'}
          </span>
          {player?.isBot && (
            <Bot className="w-3 h-3 text-amber-300 shrink-0 hidden sm:inline" />
          )}
          {isSide && (
            <span
              title={`${cardCount} بطاقات`}
              className={`sm:hidden shrink-0 min-w-[20px] h-[18px] px-1 rounded-md font-mono font-extrabold text-[10px] flex items-center justify-center tabular-nums border ${
                cardCount <= 2
                  ? 'bg-red-500/25 border-red-400/55 text-red-100'
                  : 'bg-white/[0.08] border-white/12 text-white'
              }`}
            >
              {cardCount}
            </span>
          )}
        </div>

        {isSide && (
          <span className="sm:hidden w-full text-center text-[9.5px] font-bold text-white truncate leading-tight">
            {player?.name ?? 'لاعب'}
          </span>
        )}

        <span
          title={`${cardCount} بطاقات`}
          className={`${isSide ? 'hidden sm:flex' : 'flex'} shrink-0 min-w-[20px] sm:min-w-[22px] h-[18px] sm:h-5.5 px-1 sm:px-1.5 rounded-lg font-mono font-extrabold text-[10px] sm:text-[11px] items-center justify-center tabular-nums border ${
            cardCount <= 2
              ? 'bg-red-500/25 border-red-400/55 text-red-100'
              : 'bg-white/[0.08] border-white/12 text-white'
          }`}
        >
          {cardCount}
        </span>
      </div>

      {/* Row 2: Mini Fanned "لمتنا" Card Backs */}
      <div
        dir="ltr"
        className={`flex items-center justify-center ${
          isSide ? 'h-[26px] sm:h-[38px]' : 'h-[26px] sm:h-[38px]'
        }`}
      >
        {cardCount > 0 ? (
          <>
            <div className="flex sm:hidden items-center justify-center -space-x-2.5">
              {Array.from({ length: visibleBacksMobile }).map((_, bIdx) => {
                const mid = (visibleBacksMobile - 1) / 2;
                const angle = (bIdx - mid) * 6;
                return (
                  <div
                    key={bIdx}
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <UnoCardBack size="xs" />
                  </div>
                );
              })}
            </div>
            <div className="hidden sm:flex items-center justify-center -space-x-2.5">
              {Array.from({ length: visibleBacksDesktop }).map((_, bIdx) => {
                const mid = (visibleBacksDesktop - 1) / 2;
                const angle = (bIdx - mid) * 4.5;
                return (
                  <div
                    key={bIdx}
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <UnoCardBack size="sm" />
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <span className="text-[9.5px] font-bold text-emerald-300">
            0 كروت
          </span>
        )}
      </div>

      {/* Row 3: Single Clean Status Indicator or Catch Button (Zero Truncation) */}
      {isVulnerable && canCatch ? (
        <button
          type="button"
          disabled={isActionBusy}
          onClick={() => onCatch(playerId)}
          className="w-full min-h-[24px] sm:min-h-[28px] px-1 sm:px-1.5 py-0.5 rounded-lg sm:rounded-xl bg-[#C81E2B] hover:bg-[#DC2626] text-white font-display font-extrabold text-[9.5px] sm:text-[11px] inline-flex items-center justify-center gap-0.5 sm:gap-1 shadow cursor-pointer"
        >
          <AlertTriangle className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
          <span>كشف +2</span>
        </button>
      ) : hasUnoSafe ? (
        <div className="flex items-center justify-center gap-1 min-h-[16px]">
          <span className="px-1.5 py-0.5 rounded-md bg-[#C81E2B] text-white font-display font-black text-[9px] leading-none shadow-sm">
            أونو!
          </span>
          {isTheirTurn && !isSide && (
            <span className="text-[9.5px] sm:text-[10px] font-semibold text-amber-300">
              يلعب الآن
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center min-h-[16px]">
          <span
            className={`text-[9.5px] sm:text-[10px] font-semibold truncate ${
              isTheirTurn ? 'text-amber-300' : 'text-zinc-400'
            }`}
          >
            {isTheirTurn ? (
              isSide ? (
                <>
                  <span className="sm:hidden">دوره</span>
                  <span className="hidden sm:inline">يلعب الآن</span>
                </>
              ) : (
                'يلعب الآن'
              )
            ) : (
              'منتظر'
            )}
          </span>
        </div>
      )}
    </div>
  );
}

export function UnoGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onPlayCard,
  onDrawCard,
  onPassAfterDraw,
  onCallUno,
  onCatchUnoPenalty,
  onTimeoutTurn,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: UnoGameProps) {
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [isActionBusy, setIsActionBusy] = useState(false);
  const [localArmedUno, setLocalArmedUno] = useState(false);
  const [nowMs, setNowMs] = useState(() => getSyncedServerNow());
  const [activeOverlayAction, setActiveOverlayAction] = useState<
    (UnoLastAction & { type: AnimatedUnoActionType }) | null
  >(null);
  const [reversePulseKey, setReversePulseKey] = useState(0);
  const [cardFlights, setCardFlights] = useState<UnoCardFlight[]>([]);

  const lastActionIdRef = useRef<string | null>(null);
  const initializedActionRef = useRef(false);
  const timeoutFiredKeyRef = useRef<string | null>(null);
  const autoForcedDrawKeyRef = useRef<string | null>(null);
  const flightTimersRef = useRef<number[]>([]);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const discardPileRef = useRef<HTMLDivElement | null>(null);
  const drawPileRef = useRef<HTMLDivElement | null>(null);
  const seatRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const setSeatRef = useCallback(
    (pid: string) => (el: HTMLDivElement | null) => {
      seatRefs.current[pid] = el;
    },
    [],
  );

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const myHand = useMemo(
    () => sortUnoHand(game.hands?.[currentPlayerId] ?? []),
    [game.hands, currentPlayerId],
  );

  const isParticipant = game.turnOrder.includes(currentPlayerId);
  const waitingSpectatorsCount = Math.max(0, players.length - game.turnOrder.length);
  const isMyTurn =
    game.phase === 'playing' &&
    isParticipant &&
    game.currentTurnId === currentPlayerId;

  const activeColorVisual =
    UNO_COLOR_VISUALS[game.activeColor] ?? UNO_COLOR_VISUALS.red;

  const pendingDrawCount = game.pendingDrawCount ?? 0;
  const pendingDrawType = game.pendingDrawType ?? null;

  const playableIds = useMemo(() => {
    if (!isMyTurn) return new Set<string>();
    if (game.pendingDrawnCardId) {
      const drawn = myHand.find((c) => c.id === game.pendingDrawnCardId);
      if (
        drawn &&
        canPlayUnoCard(
          drawn,
          game.topCard,
          game.activeColor,
          pendingDrawCount,
          pendingDrawType,
        )
      ) {
        return new Set<string>([drawn.id]);
      }
      return new Set<string>();
    }
    const set = new Set<string>();
    for (const card of myHand) {
      if (
        canPlayUnoCard(
          card,
          game.topCard,
          game.activeColor,
          pendingDrawCount,
          pendingDrawType,
        )
      ) {
        set.add(card.id);
      }
    }
    return set;
  }, [
    isMyTurn,
    game.pendingDrawnCardId,
    myHand,
    game.topCard,
    game.activeColor,
    pendingDrawCount,
    pendingDrawType,
  ]);

  const hasPlayableCard = playableIds.size > 0;
  const iCalledUno = Boolean(game.unoCalledBy?.[currentPlayerId]);
  const isUnoArmed = iCalledUno || localArmedUno;

  const canArmUnoWithTwo =
    isMyTurn && myHand.length === 2 && hasPlayableCard && !isUnoArmed;
  const canCallUnoWithOne =
    game.phase === 'playing' &&
    isParticipant &&
    myHand.length === 1 &&
    !iCalledUno;
  const canPressUno = canArmUnoWithTwo || canCallUnoWithOne;

  const opponents = useMemo(() => {
    const order = game.turnOrder ?? [];
    if (order.length === 0) return [];
    const myIdx = order.indexOf(currentPlayerId);
    const rotated =
      myIdx >= 0
        ? [...order.slice(myIdx + 1), ...order.slice(0, myIdx)]
        : order;
    return rotated.filter((id) => id !== currentPlayerId);
  }, [game.turnOrder, currentPlayerId]);

  const compassSeats = useMemo(
    () => assignCompassSeats(opponents, currentPlayerId),
    [opponents, currentPlayerId],
  );

  // Turn timer countdown & smooth progress ratio
  const hasTurnTimer =
    game.phase === 'playing' &&
    typeof game.turnEndsAt === 'number' &&
    game.turnEndsAt > 0;
  const remainingMs = hasTurnTimer
    ? Math.max(0, (game.turnEndsAt ?? 0) - nowMs)
    : null;
  const remainingSec =
    remainingMs !== null ? Math.max(0, Math.ceil(remainingMs / 1000)) : null;
  const timerProgressPct =
    hasTurnTimer && (game.turnDurationSec ?? 0) > 0 && remainingMs !== null
      ? Math.max(0, Math.min(100, (remainingMs / ((game.turnDurationSec ?? 20) * 1000)) * 100))
      : 0;

  useEffect(() => {
    if (!hasTurnTimer) return;
    setNowMs(getSyncedServerNow());
    const id = window.setInterval(() => {
      setNowMs(getSyncedServerNow());
    }, 200);
    return () => window.clearInterval(id);
  }, [hasTurnTimer, game.turnEndsAt]);

  useEffect(() => {
    if (!hasTurnTimer || !game.turnEndsAt) return;
    const key = `${game.roundNumber}:${game.turnCount}:${game.turnEndsAt}`;
    if (timeoutFiredKeyRef.current === key) return;

    const graceMs = isMyTurn ? 150 : isHost ? 700 : 1600;
    const remaining = game.turnEndsAt - nowMs;
    if (remaining <= -graceMs) {
      timeoutFiredKeyRef.current = key;
      void onTimeoutTurn();
    }
  }, [
    hasTurnTimer,
    game.turnEndsAt,
    game.roundNumber,
    game.turnCount,
    nowMs,
    isMyTurn,
    isHost,
    onTimeoutTurn,
  ]);

  // Safety fallback: if a room ever lands on a player with pendingDrawCount > 0 and NO defense card, auto-draw without requiring a click
  useEffect(() => {
    if (
      !isMyTurn ||
      pendingDrawCount <= 0 ||
      hasPlayableCard ||
      Boolean(game.pendingDrawnCardId) ||
      isActionBusy
    ) {
      return;
    }
    const key = `${game.roundNumber}:${game.turnCount}:${pendingDrawCount}`;
    if (autoForcedDrawKeyRef.current === key) return;
    autoForcedDrawKeyRef.current = key;

    const timer = window.setTimeout(() => {
      void onDrawCard();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [
    isMyTurn,
    pendingDrawCount,
    hasPlayableCard,
    game.pendingDrawnCardId,
    game.roundNumber,
    game.turnCount,
    isActionBusy,
    onDrawCard,
  ]);

  useEffect(() => {
    if (!isMyTurn) {
      setPendingWildCard(null);
    }
  }, [isMyTurn]);

  useEffect(() => {
    if (myHand.length !== 2) {
      setLocalArmedUno(false);
    }
  }, [myHand.length]);

  useEffect(() => {
    return () => {
      for (const t of flightTimersRef.current) {
        window.clearTimeout(t);
      }
      flightTimersRef.current = [];
    };
  }, []);

  const measurePointInArena = useCallback(
    (
      el: HTMLElement | null,
      fallbackSide: SeatSide | 'center' | 'draw',
    ): { x: number; y: number } => {
      const arena = arenaRef.current;
      if (!arena) return { x: 180, y: 200 };
      const arenaRect = arena.getBoundingClientRect();

      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          return {
            x: r.left - arenaRect.left + r.width / 2,
            y: r.top - arenaRect.top + r.height / 2,
          };
        }
      }

      const w = arenaRect.width || 360;
      const h = arenaRect.height || 480;
      if (fallbackSide === 'top') return { x: w * 0.5, y: h * 0.12 };
      if (fallbackSide === 'bottom') return { x: w * 0.5, y: h * 0.86 };
      if (fallbackSide === 'left') return { x: w * 0.1, y: h * 0.44 };
      if (fallbackSide === 'right') return { x: w * 0.9, y: h * 0.44 };
      if (fallbackSide === 'draw') return { x: w * 0.68, y: h * 0.44 };
      return { x: w * 0.44, y: h * 0.44 };
    },
    [],
  );

  // Synchronized Action-Card Overlays + Card Flight Animations + Sound (strictly once per unique action.id)
  useEffect(() => {
    const action = game.lastAction;
    if (!action) return;

    if (!initializedActionRef.current) {
      initializedActionRef.current = true;
      lastActionIdRef.current = action.id;
      return;
    }

    if (action.id === lastActionIdRef.current) return;
    lastActionIdRef.current = action.id;

    if (action.type === 'uno') {
      sound.buzz();
    } else if (action.type === 'uno-penalty' || action.type === 'timeout') {
      sound.wrong();
    } else if (
      action.type === 'draw2' ||
      action.type === 'wild4' ||
      action.type === 'skip' ||
      action.type === 'reverse'
    ) {
      sound.reveal();
    } else if (action.type === 'play' || action.type === 'wild' || action.type === 'draw') {
      sound.click();
    }

    if (action.type === 'reverse') {
      setReversePulseKey((k) => k + 1);
    }

    // Build synchronized card flights (Play -> Center AND Draw/Penalty -> Target Seat)
    const spawnedFlights: UnoCardFlight[] = [];
    const actorSide: SeatSide =
      compassSeats.sideByPlayerId[action.actorId] ??
      (action.actorId === currentPlayerId ? 'bottom' : 'top');

    const isCardPlayAction =
      Boolean(action.card) &&
      (action.type === 'play' ||
        action.type === 'skip' ||
        action.type === 'reverse' ||
        action.type === 'draw2' ||
        action.type === 'wild' ||
        action.type === 'wild4' ||
        action.type === 'win');

    if (isCardPlayAction && action.card) {
      const from = measurePointInArena(seatRefs.current[action.actorId] ?? null, actorSide);
      const to = measurePointInArena(discardPileRef.current, 'center');
      const fromRotate =
        actorSide === 'left'
          ? -24
          : actorSide === 'right'
            ? 24
            : actorSide === 'top'
              ? 14
              : -12;
      spawnedFlights.push({
        id: `fly-play-${action.id}`,
        kind: 'play',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        card: action.card,
        activeColor: action.chosenColor ?? game.activeColor,
        fromRotate,
        toRotate: -3,
        delayMs: 0,
      });
    }

    // Forced draw attached to +2 / +4 (automatic forced draw or immediate rule)
    if (action.forcedDrawTargetId && (action.forcedDrawCount ?? 0) > 0) {
      const victimId = action.forcedDrawTargetId;
      const victimSide: SeatSide =
        compassSeats.sideByPlayerId[victimId] ??
        (victimId === currentPlayerId ? 'bottom' : 'top');
      const from = measurePointInArena(drawPileRef.current, 'draw');
      const to = measurePointInArena(seatRefs.current[victimId] ?? null, victimSide);
      const penaltyCount = action.forcedDrawCount ?? action.count ?? 2;
      spawnedFlights.push({
        id: `fly-forced-${action.id}`,
        kind: 'draw',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        cardCount: penaltyCount,
        badgeText: `+${penaltyCount} إجباري`,
        delayMs: isCardPlayAction ? 220 : 0,
      });
    } else if (
      action.type === 'draw' ||
      (action.type === 'timeout' && (action.count ?? 0) > 0)
    ) {
      const from = measurePointInArena(drawPileRef.current, 'draw');
      const to = measurePointInArena(seatRefs.current[action.actorId] ?? null, actorSide);
      const cnt = action.count ?? 1;
      spawnedFlights.push({
        id: `fly-draw-${action.id}`,
        kind: 'draw',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        cardCount: cnt,
        badgeText: cnt > 1 ? `+${cnt}` : null,
        delayMs: 0,
      });
    } else if (action.type === 'uno-penalty' && action.targetId) {
      const victimSide: SeatSide =
        compassSeats.sideByPlayerId[action.targetId] ??
        (action.targetId === currentPlayerId ? 'bottom' : 'top');
      const from = measurePointInArena(drawPileRef.current, 'draw');
      const to = measurePointInArena(seatRefs.current[action.targetId] ?? null, victimSide);
      spawnedFlights.push({
        id: `fly-penalty-${action.id}`,
        kind: 'draw',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        cardCount: 2,
        badgeText: '+2 عقوبة!',
        delayMs: 0,
      });
    }

    if (spawnedFlights.length > 0) {
      const idsToClear = new Set(spawnedFlights.map((f) => f.id));
      setCardFlights((prev) => [...prev.slice(-4), ...spawnedFlights]);
      const clearTimer = window.setTimeout(() => {
        setCardFlights((prev) => prev.filter((f) => !idsToClear.has(f.id)));
      }, 1050);
      flightTimersRef.current.push(clearTimer);
    }

    if (isAnimatedUnoAction(action)) {
      setActiveOverlayAction(action);
      const timer = window.setTimeout(() => {
        setActiveOverlayAction((cur) => (cur?.id === action.id ? null : cur));
      }, 1150);
      return () => window.clearTimeout(timer);
    }
  }, [game.lastAction, game.activeColor, compassSeats.sideByPlayerId, currentPlayerId, measurePointInArena]);

  const activeTurnPlayer = playerMap[game.currentTurnId];

  // Compact 3-line fading action log synced via Firebase
  const recentLog = useMemo(() => {
    const list =
      game.recentActions && game.recentActions.length > 0
        ? game.recentActions
        : game.lastAction
          ? [game.lastAction]
          : [];
    return list.slice(-3);
  }, [game.recentActions, game.lastAction]);

  const runAction = async (fn: () => Promise<void> | void) => {
    if (isActionBusy) return;
    setIsActionBusy(true);
    try {
      await Promise.resolve(fn());
    } finally {
      setIsActionBusy(false);
    }
  };

  const handleCardClick = (card: UnoCard) => {
    if (!isMyTurn || isActionBusy || !playableIds.has(card.id)) return;
    sound.click();
    if (card.color === 'wild') {
      setPendingWildCard(card);
      return;
    }
    const declareUnoNow = myHand.length === 2 && isUnoArmed;
    void runAction(() => onPlayCard(card.id, undefined, declareUnoNow));
  };

  const handleChooseWildColor = (color: UnoColor) => {
    if (!pendingWildCard || isActionBusy) return;
    const cardToPlay = pendingWildCard;
    setPendingWildCard(null);
    sound.click();
    const declareUnoNow = myHand.length === 2 && isUnoArmed;
    void runAction(() => onPlayCard(cardToPlay.id, color, declareUnoNow));
  };

  const handleDrawFromPile = () => {
    if (!isMyTurn || isActionBusy || Boolean(game.pendingDrawnCardId)) return;
    sound.click();
    void runAction(() => onDrawCard());
  };

  const handlePassAfterDraw = () => {
    if (!isMyTurn || isActionBusy || !game.pendingDrawnCardId) return;
    sound.click();
    void runAction(() => onPassAfterDraw());
  };

  const handlePressUno = () => {
    if (!canPressUno || isActionBusy) return;
    sound.buzz();
    if (myHand.length === 2) {
      setLocalArmedUno(true);
    }
    void runAction(() => onCallUno());
  };

  const handleCatchPenalty = (targetId: string) => {
    if (isActionBusy) return;
    sound.buzz();
    void runAction(() => onCatchUnoPenalty(targetId));
  };

  // Multi-round intermediate screen
  if (game.phase === 'round-end') {
    const roundWinnerId = game.roundWinnerId ?? game.winnerId;
    const roundWinner = roundWinnerId ? playerMap[roundWinnerId] : null;
    const standings = [...game.turnOrder]
      .map((pid) => ({
        id: pid,
        player: playerMap[pid],
        matchScore: game.matchScores?.[pid] ?? 0,
        remaining: game.handCounts?.[pid] ?? 0,
      }))
      .sort((a, b) => b.matchScore - a.matchScore);

    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-[#15171E] border border-white/[0.08] p-5 sm:p-7 space-y-5"
        >
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 mx-auto">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white">
              فاز {roundWinner?.name ?? 'لاعب'} بالجولة {game.roundNumber} من {game.totalRounds}!
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300">
              حصل على{' '}
              <span className="font-mono font-bold text-amber-300">
                +{game.roundScoreAwarded} نقطة
              </span>{' '}
              من مجموع بطاقات المنافسين
            </p>
          </div>

          <ul className="space-y-2">
            {standings.map((row, idx) => {
              const avatar = getAvatarById(row.player?.avatarId ?? 'fox');
              const isSelf = row.id === currentPlayerId;
              const wonThisRound = row.id === roundWinnerId;
              return (
                <li
                  key={row.id}
                  className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 border ${
                    wonThisRound
                      ? 'bg-amber-400/12 border-amber-400/45'
                      : isSelf
                        ? 'bg-[#C81E2B]/12 border-[#E12D39]/35'
                        : 'bg-[#0F1117] border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-bold text-zinc-400 w-5 text-center">
                      #{idx + 1}
                    </span>
                    <div
                      className={`w-8 h-8 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0`}
                    >
                      {avatar.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-white truncate">
                          {row.player?.name ?? 'لاعب'}
                        </span>
                        {row.player?.isBot && (
                          <Bot className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-zinc-400 block">
                        {wonThisRound
                          ? 'صفّى جميع بطاقاته'
                          : `تبقّى لديه ${row.remaining} ${row.remaining === 1 ? 'بطاقة' : 'بطاقات'}`}
                      </span>
                    </div>
                  </div>
                  <span className="font-display font-extrabold text-sm text-amber-300 tabular-nums shrink-0">
                    {row.matchScore} نقطة
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="pt-3 border-t border-white/[0.07]">
            {isHost ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={isActionBusy}
                  onClick={() => void runAction(() => onNextRound())}
                  className="min-h-[46px] px-6 rounded-2xl bg-[#C81E2B] hover:bg-[#DC2626] text-white font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-[#C81E2B]/25 cursor-pointer"
                >
                  <span>بدء الجولة {game.roundNumber + 1}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    void onReturnToLobby();
                  }}
                  className="min-h-[46px] px-6 rounded-2xl bg-[#0F1117] border border-white/12 hover:border-white/25 text-zinc-100 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>العودة للّوبي</span>
                </button>
              </div>
            ) : (
              <p className="text-center text-xs sm:text-sm text-zinc-400">
                بانتظار صاحب الغرفة لبدء الجولة التالية...
              </p>
            )}
          </div>
        </motion.section>
      </div>
    );
  }

  // Final finished podium
  if (game.phase === 'finished') {
    const winnerPlayer = game.winnerId ? playerMap[game.winnerId] : null;
    const isMultiRound = (game.totalRounds ?? 1) > 1;
    const podiumEntries: PodiumEntry[] = game.turnOrder
      .map((pid) => {
        const p = playerMap[pid];
        const remaining = game.handCounts?.[pid] ?? 0;
        const isWinner = pid === game.winnerId;
        const matchPts = game.matchScores?.[pid] ?? 0;
        const totalRoomScore = room.scores?.[pid] ?? 0;

        if (isMultiRound) {
          return {
            id: pid,
            name: p?.name ?? 'لاعب',
            avatarId: p?.avatarId,
            isBot: p?.isBot,
            score: matchPts,
            scoreText: `${matchPts} نقطة`,
            subtitle: `الرصيد الكلي بالغرفة: ${totalRoomScore}`,
          };
        }

        return {
          id: pid,
          name: p?.name ?? 'لاعب',
          avatarId: p?.avatarId,
          isBot: p?.isBot,
          score: isWinner
            ? 100000 + totalRoomScore
            : Math.max(0, 1000 - remaining * 20) + totalRoomScore,
          scoreText: isWinner
            ? `+${game.roundScoreAwarded} نقطة`
            : remaining === 1
              ? 'بطاقة واحدة'
              : `${remaining} بطاقات`,
          subtitle: isWinner
            ? `صفّى أوراقه بالكامل · المجموع ${totalRoomScore}`
            : `الرصيد الكلي: ${totalRoomScore} نقطة`,
        };
      })
      .sort((a, b) => b.score - a.score);

    return (
      <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <WinnerPodium
          title={
            winnerPlayer
              ? isMultiRound
                ? `بطل أونو: ${winnerPlayer.name}!`
                : `فاز ${winnerPlayer.name} بجولة أونو!`
              : 'انتهت مباراة أونو!'
          }
          subtitle={
            isMultiRound
              ? `اكتملت ${game.totalRounds} جولات · تم احتساب مجموع نقاط جميع الجولات`
              : `تم إضافة +${game.roundScoreAwarded} نقطة لرصيد الفائز من مجموع بطاقات المنافسين`
          }
          entries={podiumEntries}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          playAgainLabel={isMultiRound ? 'مباراة جديدة' : 'جولة جديدة'}
          lobbyLabel="العودة للّوبي"
          isBusy={isActionBusy}
          onPlayAgain={() => void runAction(() => onRestartGame())}
          onReturnToLobby={onReturnToLobby}
        />
      </div>
    );
  }

  const pendingDrawnCard = game.pendingDrawnCardId
    ? myHand.find((c) => c.id === game.pendingDrawnCardId) ?? null
    : null;

  const isTimerUrgent = remainingSec !== null && remainingSec <= 5;
  const isTimerWarn = remainingSec !== null && remainingSec > 5 && remainingSec <= 9;
  const hasSideRails = compassSeats.left.length > 0 || compassSeats.right.length > 0;

  return (
    <div className="w-full max-w-5xl mx-auto flex-1 min-h-0 flex flex-col px-1.5 sm:px-5 py-1 sm:py-2 gap-1 sm:gap-2">
      {/* Slim Top Status Bar */}
      <section className="shrink-0 rounded-xl sm:rounded-2xl bg-[#15171E] border border-white/[0.08] px-2 sm:px-4 py-1 sm:py-1.5 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-[#C81E2B]/18 border border-[#E12D39]/40 px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-display font-black text-red-200 tabular-nums shrink-0">
            <span>UNO</span>
            <span className="opacity-65">·</span>
            <span>
              {game.totalRounds > 1
                ? `${game.roundNumber}/${game.totalRounds}`
                : `ج${game.roundNumber}`}
            </span>
          </span>

          {/* Active Color Indicator */}
          <div
            className={`inline-flex items-center gap-1 rounded-lg sm:rounded-xl border px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-bold shrink-0 ${activeColorVisual.badgeClass}`}
          >
            <span
              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-white/70 shrink-0 ${activeColorVisual.swatchClass}`}
            />
            <span>{activeColorVisual.labelAr}</span>
          </div>

          {/* Direction Indicator */}
          <div
            className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-[#0F1117] border border-white/10 px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-semibold text-zinc-200 shrink-0"
            title={game.direction === 1 ? 'مع عقارب الساعة' : 'عكس عقارب الساعة'}
          >
            {game.direction === 1 ? (
              <RotateCw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300 shrink-0" />
            ) : (
              <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {game.direction === 1 ? 'مع عقارب الساعة' : 'عكس عقارب الساعة'}
            </span>
          </div>

          {pendingDrawCount > 0 && (
            <div className="inline-flex items-center gap-0.5 rounded-lg sm:rounded-xl bg-red-500/20 border border-red-400/55 px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-display font-black text-red-100 shrink-0">
              <Flame className="w-3 h-3 text-amber-300 shrink-0" />
              <span dir="ltr">+{pendingDrawCount}</span>
            </div>
          )}

          {waitingSpectatorsCount > 0 && (
            <div className="hidden md:inline-flex items-center gap-1 rounded-xl bg-sky-500/12 border border-sky-400/30 px-2 py-1 text-[11px] font-semibold text-sky-200 shrink-0">
              <Users className="w-3 h-3 shrink-0" />
              <span>+{waitingSpectatorsCount} للجولة القادمة</span>
            </div>
          )}
        </div>

        {/* Turn Timer & Current Turn */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {remainingSec !== null && (
            <div
              className={`inline-flex items-center gap-1 rounded-lg sm:rounded-xl border px-1.5 sm:px-2 py-0.5 sm:py-1 text-[11px] sm:text-xs font-mono font-extrabold tabular-nums ${
                isTimerUrgent
                  ? 'bg-red-500/25 border-red-400/65 text-red-100 animate-pulse'
                  : isTimerWarn
                    ? 'bg-amber-400/20 border-amber-300/55 text-amber-100'
                    : 'bg-[#0F1117] border-white/12 text-zinc-200'
              }`}
            >
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>{remainingSec}ث</span>
            </div>
          )}

          <div
            className={`inline-flex items-center gap-1 rounded-lg sm:rounded-xl border px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-bold max-w-[116px] sm:max-w-none ${
              isMyTurn
                ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-100'
                : 'bg-[#0F1117] border-white/10 text-zinc-200'
            }`}
          >
            {activeTurnPlayer && (
              <span className="text-xs sm:text-sm leading-none shrink-0">
                {getAvatarById(activeTurnPlayer.avatarId).emoji}
              </span>
            )}
            <span className="truncate">
              {isMyTurn ? 'دورك الآن' : activeTurnPlayer?.name ?? 'لاعب'}
            </span>
          </div>
        </div>
      </section>

      {/* Main UNO Tabletop Arena — Compass Seating (Top / Left / Right / Bottom) + 100dvh Mobile Fit */}
      <section
        ref={arenaRef}
        className="relative flex-1 min-h-0 flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-white/[0.09] overflow-hidden shadow-2xl px-1.5 sm:px-4 pt-1.5 sm:pt-3 pb-1.5 sm:pb-3 gap-1 sm:gap-2"
        style={{
          background: `radial-gradient(ellipse 72% 54% at 50% 44%, ${activeColorVisual.glowRgba} 0%, rgba(16, 20, 36, 0.96) 54%, #0A0C14 100%)`,
        }}
      >
        {/* Synchronized Card Flight Layer (Player -> Center & Draw Pile -> Target Player) */}
        <UnoCardFlightLayer flights={cardFlights} />

        {/* TOP SEAT(S) */}
        {compassSeats.top.length > 0 && (
          <div className="relative z-10 shrink-0 flex items-start justify-center gap-1.5 sm:gap-2.5">
            {compassSeats.top.map((pid) => {
              const opp = playerMap[pid];
              const cardCount = game.handCounts?.[pid] ?? 0;
              return (
                <OpponentSeatCard
                  key={pid}
                  playerId={pid}
                  player={opp}
                  cardCount={cardCount}
                  isTheirTurn={game.currentTurnId === pid}
                  hasUnoSafe={cardCount === 1 && Boolean(game.unoCalledBy?.[pid])}
                  isVulnerable={
                    game.unoVulnerablePlayerId === pid &&
                    cardCount === 1 &&
                    !game.unoCalledBy?.[pid]
                  }
                  canCatch={isParticipant}
                  isActionBusy={isActionBusy}
                  orientation="top"
                  compactTop={compassSeats.top.length >= 2}
                  onCatch={handleCatchPenalty}
                  setSeatRef={setSeatRef(pid)}
                />
              );
            })}
          </div>
        )}

        {/* MIDDLE COMPASS ROW: Physical Left Seat(s) | Center Table + Log | Physical Right Seat(s) */}
        <div
          dir="ltr"
          className={`relative z-10 flex-1 min-h-0 grid items-center gap-1.5 sm:gap-3 ${
            hasSideRails
              ? 'grid-cols-[72px_minmax(0,1fr)_72px] sm:grid-cols-[136px_minmax(0,1fr)_136px] md:grid-cols-[158px_minmax(0,1fr)_158px]'
              : 'grid-cols-1'
          }`}
        >
          {/* Physical LEFT Seat Rail */}
          {hasSideRails && (
            <div className="flex flex-col items-center justify-center gap-1.5 sm:gap-2.5 min-w-0">
              {compassSeats.left.map((pid) => {
                const opp = playerMap[pid];
                const cardCount = game.handCounts?.[pid] ?? 0;
                return (
                  <OpponentSeatCard
                    key={pid}
                    playerId={pid}
                    player={opp}
                    cardCount={cardCount}
                    isTheirTurn={game.currentTurnId === pid}
                    hasUnoSafe={cardCount === 1 && Boolean(game.unoCalledBy?.[pid])}
                    isVulnerable={
                      game.unoVulnerablePlayerId === pid &&
                      cardCount === 1 &&
                      !game.unoCalledBy?.[pid]
                    }
                    canCatch={isParticipant}
                    isActionBusy={isActionBusy}
                    orientation="side"
                    onCatch={handleCatchPenalty}
                    setSeatRef={setSeatRef(pid)}
                  />
                );
              })}
            </div>
          )}

          {/* CENTER TABLE: Discard Card + Direction Ring + Draw Pile ("لمتنا") + 3-Line Fading Log */}
          <div
            dir="rtl"
            className="flex flex-col items-center justify-center min-w-0 gap-2 sm:gap-2.5 py-1"
          >
            <div className="flex items-center justify-center gap-2.5 sm:gap-9">
              {/* Draw Pile ("لمتنا") */}
              <div
                ref={drawPileRef}
                className="flex flex-col items-center gap-0.5 sm:gap-1 shrink-0"
              >
                <button
                  type="button"
                  disabled={
                    !isMyTurn || Boolean(game.pendingDrawnCardId) || isActionBusy
                  }
                  onClick={handleDrawFromPile}
                  aria-label={
                    pendingDrawCount > 0
                      ? `سحب ${pendingDrawCount} بطاقات`
                      : 'سحب بطاقة من كومة السحب'
                  }
                  className={`group relative bg-transparent border-0 p-0 focus:outline-none ${
                    isMyTurn && !game.pendingDrawnCardId
                      ? 'cursor-pointer'
                      : 'cursor-default'
                  }`}
                >
                  <div className="relative scale-[0.76] sm:scale-100 origin-center">
                    <div className="absolute -bottom-1 -right-1 opacity-60 pointer-events-none">
                      <UnoCardBack size="md" />
                    </div>
                    <div
                      className={`relative transition-transform duration-150 ${
                        isMyTurn && !game.pendingDrawnCardId
                          ? pendingDrawCount > 0
                            ? 'group-hover:-translate-y-1.5 group-active:scale-95 ring-[3px] ring-red-400 shadow-[0_0_24px_rgba(248,113,113,0.6)] rounded-[12px]'
                            : !hasPlayableCard
                              ? 'group-hover:-translate-y-1.5 group-active:scale-95 ring-[3px] ring-amber-300 shadow-[0_0_24px_rgba(250,204,21,0.55)] rounded-[12px]'
                              : 'group-hover:-translate-y-1 group-active:scale-95 ring-2 ring-white/40 rounded-[12px]'
                          : 'opacity-90'
                      }`}
                    >
                      <UnoCardBack size="md" />
                    </div>
                  </div>
                </button>

                <div className="text-center leading-none -mt-1.5 sm:mt-0">
                  <span
                    className={`block text-[9.5px] sm:text-xs font-display font-extrabold ${
                      isMyTurn && !game.pendingDrawnCardId && pendingDrawCount > 0
                        ? 'text-red-300'
                        : isMyTurn && !game.pendingDrawnCardId && !hasPlayableCard
                          ? 'text-amber-300'
                          : 'text-zinc-200'
                    }`}
                  >
                    {isMyTurn && !game.pendingDrawnCardId
                      ? pendingDrawCount > 0
                        ? `اسحب +${pendingDrawCount}`
                        : hasPlayableCard
                          ? 'اسحب كرت'
                          : 'اضغط للسحب!'
                      : 'كومة السحب'}
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-mono text-zinc-400 tabular-nums">
                    {game.drawPileCount} كرت
                  </span>
                </div>
              </div>

              {/* Active Discard Pile + Direction Ring + Action Symbol Overlay */}
              <div
                ref={discardPileRef}
                className="relative w-[118px] h-[118px] sm:w-[196px] sm:h-[196px] flex items-center justify-center shrink-0"
              >
                <DirectionRing
                  direction={game.direction}
                  colorHex={activeColorVisual.ringColor}
                  reversePulseKey={reversePulseKey}
                />

                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={game.topCard.id}
                    initial={{ scale: 0.78, opacity: 0.25, rotate: -10 }}
                    animate={{ scale: 1, opacity: 1, rotate: -3 }}
                    exit={{ scale: 0.88, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28, delay: 0.14 }}
                    className="relative z-10 scale-[0.78] sm:scale-100 origin-center"
                  >
                    <UnoCardFace
                      card={game.topCard}
                      size="lg"
                      activeColor={game.activeColor}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Synchronized Action-Card Overlay (Skip, Reverse, +2, Wild, +4, UNO) */}
                <UnoActionOverlay
                  action={activeOverlayAction}
                  activeColor={game.activeColor}
                />

                {game.topCard.color === 'wild' && (
                  <div
                    className={`absolute -bottom-1 sm:-bottom-1.5 z-20 inline-flex items-center gap-1 rounded-lg sm:rounded-xl border px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[11px] font-display font-extrabold shadow-lg backdrop-blur-sm ${activeColorVisual.badgeClass}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full border border-white/70 ${activeColorVisual.swatchClass}`}
                    />
                    <span>{activeColorVisual.labelAr}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 3-Line Fading Recent Action Feed directly under the center table (Unobstructed) */}
            {recentLog.length > 0 && (
              <div
                aria-live="polite"
                className="w-full max-w-md mx-auto text-center space-y-0.5 min-h-[36px] sm:min-h-[44px] flex flex-col justify-end px-1 mt-0.5"
              >
                {recentLog.map((entry, idx) => {
                  const distanceFromNewest = recentLog.length - 1 - idx;
                  const opacityClass =
                    distanceFromNewest === 0
                      ? 'opacity-100 font-bold text-[10.5px] sm:text-[13px]'
                      : distanceFromNewest === 1
                        ? 'opacity-65 font-medium text-[9.5px] sm:text-xs'
                        : 'opacity-40 font-normal text-[9px] sm:text-[11px] hidden min-[370px]:block';
                  return (
                    <p
                      key={entry.id}
                      className={`leading-tight truncate transition-opacity ${opacityClass} ${getActionToneClass(
                        entry,
                      )}`}
                    >
                      {entry.message}
                    </p>
                  );
                })}
              </div>
            )}
          </div>

          {/* Physical RIGHT Seat Rail */}
          {hasSideRails && (
            <div className="flex flex-col items-center justify-center gap-1.5 sm:gap-2.5 min-w-0">
              {compassSeats.right.map((pid) => {
                const opp = playerMap[pid];
                const cardCount = game.handCounts?.[pid] ?? 0;
                return (
                  <OpponentSeatCard
                    key={pid}
                    playerId={pid}
                    player={opp}
                    cardCount={cardCount}
                    isTheirTurn={game.currentTurnId === pid}
                    hasUnoSafe={cardCount === 1 && Boolean(game.unoCalledBy?.[pid])}
                    isVulnerable={
                      game.unoVulnerablePlayerId === pid &&
                      cardCount === 1 &&
                      !game.unoCalledBy?.[pid]
                    }
                    canCatch={isParticipant}
                    isActionBusy={isActionBusy}
                    orientation="side"
                    onCatch={handleCatchPenalty}
                    setSeatRef={setSeatRef(pid)}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* BOTTOM PLAYER ZONE: Clean Fanned Arc Hand + Integrated Turn/Action Dock (Zero Floating Center Banners) */}
        <div
          ref={setSeatRef(currentPlayerId)}
          className="relative z-20 shrink-0 flex flex-col gap-1.5 sm:gap-2 pt-0.5"
        >
          {/* Fanned Arc Player Hand — Zero Horizontal Scrollbar */}
          <div>
            {isParticipant ? (
              myHand.length > 0 ? (
                <UnoFannedHand
                  cards={myHand}
                  playableIds={playableIds}
                  pendingDrawnCardId={game.pendingDrawnCardId}
                  isMyTurn={isMyTurn}
                  disabled={isActionBusy}
                  onCardClick={handleCardClick}
                />
              ) : (
                <p className="text-center text-xs sm:text-sm text-emerald-300 font-bold py-3">
                  صفّيت جميع كروتك!
                </p>
              )
            ) : (
              <p className="text-center text-[11px] sm:text-xs text-zinc-400 py-3">
                أنت في وضع المشاهدة لهذه الجولة — ستنضم تلقائياً في الجولة القادمة.
              </p>
            )}
          </div>

          {/* Slim Bottom Player Turn, Timer & Action Dock (Draw / Pass / UNO integrated cleanly) */}
          <div
            className={`w-full max-w-md mx-auto rounded-xl sm:rounded-2xl border px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 transition-colors ${
              isMyTurn
                ? pendingDrawnCard
                  ? 'bg-[#1D1B14]/95 border-amber-400/60 shadow-lg shadow-amber-500/10'
                  : 'bg-[#171C2D]/95 border-emerald-400/55 shadow-lg shadow-emerald-500/10'
                : 'bg-[#111420]/90 border-white/[0.08]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl ${
                  getAvatarById(playerMap[currentPlayerId]?.avatarId ?? 'fox').bgClass
                } border border-white/15 flex items-center justify-center text-sm sm:text-base shrink-0`}
              >
                {getAvatarById(playerMap[currentPlayerId]?.avatarId ?? 'fox').emoji}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-display font-extrabold text-[11px] sm:text-sm truncate ${
                      isMyTurn && pendingDrawnCard ? 'text-amber-200' : 'text-white'
                    }`}
                  >
                    {isMyTurn
                      ? pendingDrawnCard
                        ? 'العب الكرت المسحوب أو تخطّ'
                        : pendingDrawCount > 0 && hasPlayableCard
                          ? `تراكم +${pendingDrawCount} · دافع أو اسحب`
                          : 'دورك الآن!'
                      : `بانتظار ${activeTurnPlayer?.name ?? 'اللاعب'}...`}
                  </span>
                  <span className="text-[10.5px] sm:text-[11px] font-mono font-bold text-zinc-300 tabular-nums shrink-0">
                    {myHand.length} كروت
                  </span>
                </div>

                {hasTurnTimer ? (
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-200 ease-linear ${
                        isTimerUrgent
                          ? 'bg-red-500'
                          : isTimerWarn
                            ? 'bg-amber-400'
                            : isMyTurn
                              ? pendingDrawnCard
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                              : 'bg-sky-400/70'
                      }`}
                      style={{ width: `${timerProgressPct}%` }}
                    />
                  </div>
                ) : (
                  <p className="text-[10px] sm:text-[11px] text-zinc-400 truncate">
                    {isMyTurn
                      ? pendingDrawnCard
                        ? 'اضغط على الكرت المضيء في يدك للعبه فوراً'
                        : pendingDrawCount > 0 && hasPlayableCard
                          ? `العب ${pendingDrawType === 'wild4' ? '+4' : '+2 أو +4'} أو اسحب +${pendingDrawCount}`
                          : hasPlayableCard
                            ? `لديك ${playableIds.size} ${playableIds.size === 1 ? 'كرت متاح' : 'كروت متاحة'}`
                            : 'اضغط على كومة «لمتنا» للسحب'
                      : 'جهّز كرتك للدور القادم'}
                  </p>
                )}
              </div>
            </div>

            {/* Integrated Dock Controls (UNO / Pass / Draw) */}
            <div className="flex items-center gap-1.5 shrink-0">
              {canPressUno && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  disabled={isActionBusy}
                  onClick={handlePressUno}
                  className="min-h-[30px] sm:min-h-[36px] px-2.5 sm:px-3.5 rounded-lg sm:rounded-xl bg-gradient-to-l from-[#E12D39] via-[#C81E2B] to-[#F59E0B] hover:brightness-110 text-white font-display font-black text-[11px] sm:text-xs tracking-wide inline-flex items-center gap-1 shadow-md shadow-red-600/35 border border-amber-200/60 cursor-pointer"
                >
                  <Hand className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>أونو!</span>
                </motion.button>
              )}

              {!canPressUno && isUnoArmed && myHand.length <= 2 && (
                <span className="min-h-[28px] px-2 rounded-lg bg-emerald-500/18 border border-emerald-400/45 text-emerald-200 font-display font-extrabold text-[10.5px] inline-flex items-center gap-1">
                  <Check className="w-3 h-3 shrink-0" />
                  <span>أونو</span>
                </span>
              )}

              {isMyTurn && pendingDrawnCard && (
                <button
                  type="button"
                  disabled={isActionBusy}
                  onClick={handlePassAfterDraw}
                  className="min-h-[30px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg sm:rounded-xl bg-white/[0.09] hover:bg-white/[0.16] border border-white/15 text-zinc-100 font-display font-bold text-[11px] sm:text-xs inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <SkipForward className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>تخطي</span>
                </button>
              )}

              {isMyTurn && !game.pendingDrawnCardId && (
                <button
                  type="button"
                  disabled={isActionBusy}
                  onClick={handleDrawFromPile}
                  className={`min-h-[30px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg sm:rounded-xl font-display font-extrabold text-[11px] sm:text-xs inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    pendingDrawCount > 0
                      ? 'bg-[#C81E2B] hover:bg-[#DC2626] text-white shadow'
                      : hasPlayableCard
                        ? 'bg-white/[0.07] hover:bg-white/[0.14] border border-white/12 text-zinc-100'
                        : 'bg-amber-400 hover:bg-amber-300 text-[#0B0C10] shadow-md shadow-amber-500/25'
                  }`}
                >
                  <Layers className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>
                    {pendingDrawCount > 0 ? `+${pendingDrawCount}` : 'سحب'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Wild Color Picker Modal */}
      <AnimatePresence>
        {pendingWildCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPendingWildCard(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-[#151824] border border-white/15 p-5 sm:p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display font-extrabold text-lg text-white">
                    اختر اللون الجديد
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {pendingWildCard.value === 'wild4'
                      ? game.allowStacking
                        ? 'سيزداد التراكم بمقدار +4 ويتغير اللون فوراً'
                        : 'سيسحب اللاعب التالي 4 بطاقات إجبارياً ويتغير اللون فوراً'
                      : 'سيتغير لون اللعب فوراً للون الذي تختاره'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingWildCard(null)}
                  aria-label="إلغاء اختيار اللون"
                  className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex justify-center">
                <UnoCardFace card={pendingWildCard} size="md" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {UNO_COLORS.map((color) => {
                  const visual = UNO_COLOR_VISUALS[color];
                  return (
                    <motion.button
                      key={color}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleChooseWildColor(color)}
                      className={`min-h-[56px] rounded-2xl border-2 font-display font-black text-base text-white shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${visual.buttonClass}`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full bg-white/90 shadow-inner" />
                      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                        {UNO_COLOR_LABELS_AR[color]}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
