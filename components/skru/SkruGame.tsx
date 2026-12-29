import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Bot,
  Check,
  Crown,
  Eye,
  HelpCircle,
  History,
  Maximize2,
  Megaphone,
  Play,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { getAvatarById } from '../../data/avatars';
import { getServerNow } from '../../lib/serverTime';
import {
  SKRU_MIN_TURNS_FOR_CALL,
  SKRU_MODE_LABELS,
  SKRU_TEAM_LABELS,
  getSkruCardLabel,
  getSkruCardShortHint,
  getSkruTopDiscard,
  hasPlayerPeekedAllOwnCards,
  isSkruTriggerableCard,
} from '../../lib/skruEngine';
import { sound } from '../../lib/sound';
import type {
  Player,
  RoomState,
  SkruAlaKefakCommand,
  SkruCard,
  SkruGameState,
  SkruPlayerAction,
  SkruTeamId,
} from '../../types/game';
import { WinnerPodium, type PodiumEntry } from '../WinnerPodium';
import {
  SKRU_CARD_DIMS,
  SkruCardView,
  type SkruCardSize,
  type SkruFlipDuration,
} from './SkruCardView';

interface RelativeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FlyingCardItem {
  id: string;
  card: SkruCard | null;
  startFaceDown: boolean;
  endFaceDown: boolean;
  flipDurationMs?: SkruFlipDuration;
  from: RelativeRect;
  to: RelativeRect;
  size: SkruCardSize;
  startScale: number;
  endScale: number;
  durationMs: number;
  delayMs?: number;
  arcHeight: number;
  startRotateDeg?: number;
  midTiltDeg: number;
  endRotateDeg?: number;
  accent?: 'good' | 'warn' | 'special' | 'none';
  routeLabel?: string;
}

interface MismatchFlashState {
  id: string;
  playerId: string;
  cardIndex: number;
}

interface ReplicateRevealState {
  playerId: string;
  cardIndex: number;
  card: SkruCard;
  faceUp: boolean;
  flipDurationMs: SkruFlipDuration;
  status: 'peeking' | 'matched' | 'wrong';
}

interface PendingExtraSlotState {
  playerId: string;
  slotIndex: number;
  tone: 'warn' | 'special';
}

interface BotDrawnHoldState {
  playerId: string;
  rect: RelativeRect;
  size: SkruCardSize;
}

const computeCardScaleForRect = (
  rect: RelativeRect,
  renderSize: SkruCardSize,
  rotDeg: number,
): number => {
  const dims = SKRU_CARD_DIMS[renderSize];
  const isSide = Math.abs(rotDeg) === 90;
  const actualW = isSide ? rect.h : rect.w;
  if (actualW <= 0 || dims.w <= 0) return 1;
  return Math.max(0.32, Math.min(1.6, actualW / dims.w));
};

const SingleFlightSprite: React.FC<{
  item: FlyingCardItem;
  onLanded: (id: string) => void;
}> = ({ item, onLanded }) => {
  const [faceDown, setFaceDown] = useState(item.startFaceDown);
  const outerRef = useRef<HTMLDivElement | null>(null);
  const liftRef = useRef<HTMLDivElement | null>(null);
  const onLandedRef = useRef(onLanded);
  onLandedRef.current = onLanded;

  const dims = SKRU_CARD_DIMS[item.size];
  const fromCenterX = item.from.x + item.from.w / 2;
  const fromCenterY = item.from.y + item.from.h / 2;
  const toCenterX = item.to.x + item.to.w / 2;
  const toCenterY = item.to.y + item.to.h / 2;

  const fromX = fromCenterX - dims.w / 2;
  const fromY = fromCenterY - dims.h / 2;
  const toX = toCenterX - dims.w / 2;
  const toY = toCenterY - dims.h / 2;

  const startRot = item.startRotateDeg ?? 0;
  const endRot = item.endRotateDeg ?? 0;
  const delayMs = item.delayMs ?? 0;
  const peakScale = Math.max(item.startScale, item.endScale) * 1.1;

  // Trigger 3D rotateY flip smoothly inside the single uninterrupted flight
  useEffect(() => {
    if (item.startFaceDown === item.endFaceDown) return;
    const t = window.setTimeout(() => {
      setFaceDown(item.endFaceDown);
    }, Math.max(25, delayMs + 35));
    return () => window.clearTimeout(t);
  }, [item.startFaceDown, item.endFaceDown, delayMs]);

  // Single uninterrupted GPU animation (translate3d + rotate + arc lift + scale + perspective 1200px)
  useLayoutEffect(() => {
    const outerEl = outerRef.current;
    const liftEl = liftRef.current;
    let settled = false;
    const finishOnce = () => {
      if (settled) return;
      settled = true;
      onLandedRef.current(item.id);
    };

    const fallbackTimer = window.setTimeout(
      finishOnce,
      delayMs + item.durationMs + 140,
    );

    if (!outerEl || !liftEl || typeof outerEl.animate !== 'function') {
      return () => window.clearTimeout(fallbackTimer);
    }

    const outerAnim = outerEl.animate(
      [
        {
          transform: `translate3d(${fromX}px, ${fromY}px, 0px) rotate(${startRot}deg)`,
        },
        {
          transform: `translate3d(${toX}px, ${toY}px, 0px) rotate(${endRot}deg)`,
        },
      ],
      {
        duration: item.durationMs,
        delay: delayMs,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'both',
      },
    );

    const liftAnim = liftEl.animate(
      [
        {
          transform: `translate3d(0px, 0px, 0px) scale(${item.startScale}) rotate(0deg)`,
          offset: 0,
        },
        {
          transform: `translate3d(0px, ${item.arcHeight}px, 50px) scale(${peakScale}) rotate(${item.midTiltDeg}deg)`,
          offset: 0.45,
        },
        {
          transform: `translate3d(0px, 0px, 0px) scale(${item.endScale}) rotate(0deg)`,
          offset: 1,
        },
      ],
      {
        duration: item.durationMs,
        delay: delayMs,
        easing: 'ease-in-out',
        fill: 'both',
      },
    );

    outerAnim.finished.then(finishOnce).catch(finishOnce);

    return () => {
      window.clearTimeout(fallbackTimer);
      outerAnim.cancel();
      liftAnim.cancel();
    };
  }, [
    item.id,
    fromX,
    fromY,
    toX,
    toY,
    startRot,
    endRot,
    item.startScale,
    item.endScale,
    peakScale,
    item.arcHeight,
    item.midTiltDeg,
    item.durationMs,
    delayMs,
  ]);

  const ctrlX = (fromCenterX + toCenterX) / 2;
  const ctrlY = (fromCenterY + toCenterY) / 2 + item.arcHeight * 1.45;
  const apexX = 0.25 * fromCenterX + 0.5 * ctrlX + 0.25 * toCenterX;
  const apexY = 0.25 * fromCenterY + 0.5 * ctrlY + 0.25 * toCenterY;

  const durationSec = item.durationMs / 1000;
  const delaySec = delayMs / 1000;

  const accentRing =
    item.accent === 'good'
      ? 'ring-2 ring-emerald-400 shadow-[0_14px_26px_rgba(0,0,0,0.52)]'
      : item.accent === 'warn'
      ? 'ring-2 ring-rose-500 shadow-[0_14px_26px_rgba(190,18,60,0.45)]'
      : item.accent === 'special'
      ? 'ring-2 ring-amber-300 shadow-[0_14px_26px_rgba(0,0,0,0.52)]'
      : 'shadow-[0_14px_26px_rgba(0,0,0,0.55)]';

  const strokeColor =
    item.accent === 'good'
      ? '#34D399'
      : item.accent === 'warn'
      ? '#FB7185'
      : '#FCD34D';

  const badgeToneClass =
    item.accent === 'good'
      ? 'bg-[#0B2239]/95 border-emerald-400/70 text-emerald-100'
      : item.accent === 'warn'
      ? 'bg-[#320D1A]/95 border-rose-400/75 text-rose-100'
      : 'bg-[#0B1A2E]/95 border-[#D4B474]/75 text-[#F3D89B]';

  const markerId = `skru_arr_${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

  return (
    <>
      {/* Directional ghost arc trail + origin/destination slot rings */}
      <svg className="pointer-events-none absolute inset-0 w-full h-full overflow-visible">
        <defs>
          <marker
            id={markerId}
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="4"
            orient="auto"
          >
            <path
              d="M1 1.2L7 4L1 6.8"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
        </defs>
        <motion.circle
          cx={fromCenterX}
          cy={fromCenterY}
          r={Math.max(10, Math.min(20, item.from.w * 0.34))}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeDasharray="4 3"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: [0, 0.85, 0], scale: [0.8, 1.05, 1.15] }}
          transition={{
            duration: durationSec * 0.85,
            delay: delaySec,
            ease: 'easeOut',
          }}
        />
        <motion.path
          d={`M ${fromCenterX} ${fromCenterY} Q ${ctrlX} ${ctrlY} ${toCenterX} ${toCenterY}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="6 5"
          markerEnd={`url(#${markerId})`}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1], opacity: [0, 0.85, 0] }}
          transition={{
            duration: durationSec,
            delay: delaySec,
            times: [0, 0.72, 1],
            ease: [0.22, 1, 0.36, 1],
          }}
        />
        <motion.circle
          cx={toCenterX}
          cy={toCenterY}
          r={Math.max(11, Math.min(22, item.to.w * 0.38))}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.2"
          initial={{ opacity: 0, scale: 1.25 }}
          animate={{ opacity: [0, 0.9, 0], scale: [1.25, 1, 0.92] }}
          transition={{
            duration: durationSec,
            delay: delaySec + durationSec * 0.2,
            ease: 'easeOut',
          }}
        />
      </svg>

      {/* Compact Arabic Origin -> Destination Route Label */}
      {item.routeLabel && (
        <motion.div
          dir="rtl"
          initial={{ opacity: 0, y: 6, scale: 0.9 }}
          animate={{
            opacity: [0, 1, 1, 0],
            y: [6, 0, -2, -6],
            scale: [0.92, 1, 1, 0.95],
          }}
          transition={{
            duration: durationSec,
            delay: delaySec,
            times: [0, 0.16, 0.82, 1],
            ease: 'easeOut',
          }}
          style={{
            left: apexX,
            top: Math.max(14, apexY - 22),
            transform: 'translate(-50%, -50%)',
          }}
          className={`pointer-events-none absolute z-40 px-2.5 py-0.5 rounded-lg border text-[10px] sm:text-[11px] font-black shadow-lg whitespace-nowrap ${badgeToneClass}`}
        >
          {item.routeLabel}
        </motion.div>
      )}

      {/* Single Shared GPU-Accelerated Flying Card (perspective 1200px) */}
      <div
        ref={outerRef}
        className="pointer-events-none absolute top-0 left-0 z-30 will-change-transform [perspective:1200px]"
      >
        <div
          ref={liftRef}
          className="will-change-transform [transform-style:preserve-3d]"
        >
          <SkruCardView
            card={item.card}
            faceDown={faceDown}
            flipDurationMs={item.flipDurationMs ?? 850}
            size={item.size}
            className={accentRing}
          />
        </div>
      </div>
    </>
  );
};

// Rotated side-rail slot dimensions (width = card height, height = card width)
const SIDE_SLOT_CLASSES: Record<SkruCardSize, string> = {
  micro: 'w-[37px] h-[26px]',
  tiny: 'w-[48px] h-[34px]',
  xs: 'w-[64px] h-[44px]',
  compact: 'w-[68px] h-[48px]',
  sm: 'w-[86px] h-[60px]',
  ml: 'w-[104px] h-[72px]',
  md: 'w-[120px] h-[84px]',
  lg: 'w-[140px] h-[98px]',
  xl: 'w-[160px] h-[112px]',
};

// Placeholder deck/discard empty slot dimensions matching exact SkruCardSize
const EMPTY_SLOT_CLASSES: Record<SkruCardSize, string> = {
  micro: 'w-[26px] h-[37px] rounded-[5px]',
  tiny: 'w-[34px] h-[48px] rounded-[6px]',
  xs: 'w-[44px] h-[64px] rounded-lg',
  compact: 'w-[48px] h-[68px] rounded-lg',
  sm: 'w-[60px] h-[86px] rounded-xl',
  ml: 'w-[72px] h-[104px] rounded-xl',
  md: 'w-[84px] h-[120px] rounded-xl',
  lg: 'w-[98px] h-[140px] rounded-2xl',
  xl: 'w-[112px] h-[160px] rounded-2xl',
};

const TEAM_STYLES: Record<
  SkruTeamId,
  {
    label: string;
    shortLabel: string;
    ring: string;
    panel: string;
    text: string;
    dot: string;
  }
> = {
  A: {
    label: SKRU_TEAM_LABELS.A,
    shortLabel: 'أزرق',
    ring: 'ring-2 ring-sky-400',
    panel: 'bg-[#10293B] border-sky-400/40',
    text: 'text-sky-300',
    dot: 'bg-sky-400',
  },
  B: {
    label: SKRU_TEAM_LABELS.B,
    shortLabel: 'أحمر',
    ring: 'ring-2 ring-rose-400',
    panel: 'bg-[#351720] border-rose-400/40',
    text: 'text-rose-300',
    dot: 'bg-rose-400',
  },
};

interface SkruGameProps {
  room: RoomState;
  game: SkruGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onReadyPeek: (forceStart?: boolean) => Promise<void>;
  onAction: (action: SkruPlayerAction) => Promise<void>;
  onNextRound: () => Promise<void>;
  onRestartGame: () => Promise<void>;
  onReturnToLobby: () => Promise<void>;
}

export const SkruGame: React.FC<SkruGameProps> = ({
  room,
  game: liveGame,
  players,
  currentPlayerId,
  isHost,
  onReadyPeek,
  onAction,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}) => {
  // Presentation state decoupled from live Firebase state so cards NEVER snap/pop before landing
  const [displayGame, setDisplayGame] = useState<SkruGameState>(liveGame);
  const game = displayGame;

  const [nowMs, setNowMs] = useState<number>(() => getServerNow());
  const [isBusy, setIsBusy] = useState(false);
  const [isVisualAnimating, setIsVisualAnimating] = useState(false);
  const [pickingCenterReplace, setPickingCenterReplace] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [startPeekIndices, setStartPeekIndices] = useState<number[]>([]);
  const [optimisticOwnPeek, setOptimisticOwnPeek] = useState<{
    turnCount: number;
    indices: number[];
  } | null>(null);
  const [flyingCards, setFlyingCards] = useState<FlyingCardItem[]>([]);
  const [hiddenSlots, setHiddenSlots] = useState<string[]>([]);
  const [hideTopDiscard, setHideTopDiscard] = useState(false);
  const [hideDrawnOnDeck, setHideDrawnOnDeck] = useState(false);
  const [replicateReveal, setReplicateReveal] =
    useState<ReplicateRevealState | null>(null);
  const [pendingExtraSlot, setPendingExtraSlot] =
    useState<PendingExtraSlotState | null>(null);
  const [botDrawnHold, setBotDrawnHold] = useState<BotDrawnHoldState | null>(null);
  const [hideBotDrawn, setHideBotDrawn] = useState(false);
  const [mismatchFlash, setMismatchFlash] = useState<MismatchFlashState | null>(
    null,
  );
  const [skruCallPulse, setSkruCallPulse] = useState<{
    id: string;
    callerId: string;
  } | null>(null);
  const [drawnCardFlipRevealed, setDrawnCardFlipRevealed] = useState(false);
  const [roundRevealFlipped, setRoundRevealFlipped] = useState(false);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 720 },
  );
  const [tableSize, setTableSize] = useState<{ w: number; h: number }>({
    w: 960,
    h: 580,
  });

  const timeoutFiredKeyRef = useRef<string | null>(null);
  const lastEventIdRef = useRef<string | null>(null);
  // Seeded with any already-existing Skru call so reconnecting/remounting never replays a stale horn
  const lastPlayedSkruCallIdRef = useRef<string | null>(
    liveGame.skruCallEvent?.id ?? null,
  );
  const localSkruHornKeyRef = useRef<string | null>(null);
  const skruPulseTimerRef = useRef<number | null>(null);
  const prevPhaseRef = useRef<SkruGameState['phase']>(liveGame.phase);
  const tableRootRef = useRef<HTMLDivElement | null>(null);
  const anchorMapRef = useRef<Record<string, HTMLElement | null>>({});
  const unmountedRef = useRef(false);
  const committedLiveRef = useRef<SkruGameState>(liveGame);
  const lastQueuedAnimIdRef = useRef<string | null>(
    liveGame.lastMoveAnim?.id ?? null,
  );
  const animQueueRef = useRef<
    Array<{ prev: SkruGameState; next: SkruGameState; animate: boolean }>
  >([]);
  const animRunningRef = useRef(false);
  const flightResolversRef = useRef<Map<string, () => void>>(new Map());
  const botDrawnHoldRef = useRef<BotDrawnHoldState | null>(null);
  botDrawnHoldRef.current = botDrawnHold;
  const activeTimersRef = useRef<number[]>([]);

  // Track viewport size smoothly across both portrait and landscape orientations
  useEffect(() => {
    const updateViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);

    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
    };
  }, []);

  // Measure ACTUAL green felt table bounds via ResizeObserver so nothing ever overlaps or clips
  useEffect(() => {
    const el = tableRootRef.current;
    if (!el) return;

    const updateRect = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setTableSize((prev) =>
          Math.abs(prev.w - rect.width) > 2 || Math.abs(prev.h - rect.height) > 2
            ? { w: Math.round(rect.width), h: Math.round(rect.height) }
            : prev,
        );
      }
    };

    updateRect();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateRect);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [game.phase]);

  const requestLandscapeFullscreen = useCallback(async () => {
    try {
      const rootEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (typeof rootEl.requestFullscreen === 'function') {
          await rootEl.requestFullscreen();
        } else if (typeof rootEl.webkitRequestFullscreen === 'function') {
          await rootEl.webkitRequestFullscreen();
        }
      }
      const orientationApi = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (o: string) => Promise<void> })
        | undefined;
      if (typeof orientationApi?.lock === 'function') {
        await orientationApi.lock('landscape');
      }
    } catch {
      // User can rotate device manually or tap continue
    }
  }, []);

  const isSmallScreen = Math.min(viewport.w, viewport.h) < 640;

  const setAnchor = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) {
        anchorMapRef.current[key] = el;
      } else {
        delete anchorMapRef.current[key];
      }
    },
    [],
  );

  const measureAnchor = useCallback((key: string): RelativeRect | null => {
    const root = tableRootRef.current;
    const el = anchorMapRef.current[key];
    if (!root || !el) return null;
    const rootRect = root.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;
    return {
      x: rect.left - rootRect.left,
      y: rect.top - rootRect.top,
      w: rect.width,
      h: rect.height,
    };
  }, []);

  const resolvePlayerSlotRect = useCallback(
    (playerId: string, cardIndex?: number): RelativeRect | null => {
      if (typeof cardIndex === 'number') {
        const direct = measureAnchor(`hand:${playerId}:${cardIndex}`);
        if (direct) return direct;
        if (cardIndex > 0) {
          const prevSlot = measureAnchor(`hand:${playerId}:${cardIndex - 1}`);
          if (prevSlot) return prevSlot;
        }
        const firstSlot = measureAnchor(`hand:${playerId}:0`);
        if (firstSlot) return firstSlot;
      }
      return measureAnchor(`player:${playerId}`);
    },
    [measureAnchor],
  );

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      for (const t of activeTimersRef.current) {
        window.clearTimeout(t);
      }
      activeTimersRef.current = [];
      if (skruPulseTimerRef.current !== null) {
        window.clearTimeout(skruPulseTimerRef.current);
        skruPulseTimerRef.current = null;
      }
      for (const resolve of flightResolversRef.current.values()) {
        resolve();
      }
      flightResolversRef.current.clear();
    };
  }, []);

  const sleep = useCallback((ms: number): Promise<void> => {
    return new Promise((resolve) => {
      const t = window.setTimeout(() => {
        activeTimersRef.current = activeTimersRef.current.filter((x) => x !== t);
        resolve();
      }, ms);
      activeTimersRef.current.push(t);
    });
  }, []);

  const nextFrame = useCallback((): Promise<void> => {
    return new Promise((resolve) => {
      window.requestAnimationFrame(() => resolve());
    });
  }, []);

  const handleFlightLanded = useCallback((id: string) => {
    const resolver = flightResolversRef.current.get(id);
    if (resolver) {
      flightResolversRef.current.delete(id);
      resolver();
    }
  }, []);

  const runFlights = useCallback(async (items: FlyingCardItem[]): Promise<void> => {
    if (items.length === 0 || unmountedRef.current) return;
    const promises = items.map(
      (it) =>
        new Promise<void>((resolve) => {
          flightResolversRef.current.set(it.id, resolve);
        }),
    );
    setFlyingCards(items);
    await Promise.all(promises);
  }, []);

  useEffect(() => {
    setNowMs(getServerNow());
    const id = window.setInterval(() => {
      setNowMs(getServerNow());
    }, 200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (game.phase === 'peek-start') {
      setStartPeekIndices([]);
    } else if (prevPhaseRef.current === 'peek-start' && game.phase === 'playing') {
      // Smoothly flip both start-peeked cards back face-down when all players are ready or 20s timer expires
      sound.cardSlide();
    }
    prevPhaseRef.current = game.phase;
  }, [game.roundNumber, game.phase]);

  // True 3D flip reveal for cards inside the Round Reveal modal
  useEffect(() => {
    if (game.phase !== 'round-reveal') {
      setRoundRevealFlipped(false);
      return;
    }
    setRoundRevealFlipped(false);
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setRoundRevealFlipped(true);
        sound.cardFlip();
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [game.phase, game.roundNumber]);

  useEffect(() => {
    setPickingCenterReplace(false);
  }, [game.turnPlayerId, game.turnStep, game.turnCount, game.phase]);

  // Clear optimistic own-card peek once Firebase activePeek takes over or turn/step moves on
  useEffect(() => {
    if (!optimisticOwnPeek) return;
    const stillInOwnPeekAction =
      game.phase === 'playing' &&
      game.turnPlayerId === currentPlayerId &&
      game.turnCount === optimisticOwnPeek.turnCount &&
      (game.turnStep === 'action-spy-own' ||
        game.turnStep === 'action-eye-master-own' ||
        game.turnStep === 'action-see-swap-peek');
    if (!stillInOwnPeekAction) {
      setOptimisticOwnPeek(null);
    }
  }, [
    optimisticOwnPeek,
    game.phase,
    game.turnPlayerId,
    game.turnCount,
    game.turnStep,
    currentPlayerId,
  ]);

  const triggerSkruCallerPulse = useCallback((id: string, callerId: string) => {
    setSkruCallPulse({ id, callerId });
    if (skruPulseTimerRef.current !== null) {
      window.clearTimeout(skruPulseTimerRef.current);
    }
    skruPulseTimerRef.current = window.setTimeout(() => {
      setSkruCallPulse((curr) => (curr?.id === id ? null : curr));
      skruPulseTimerRef.current = null;
    }, 2500);
  }, []);

  // Synchronized Firebase listener for SKRU calls (plays horn once per call + brief caller pulse)
  useEffect(() => {
    const callEv = liveGame.skruCallEvent;
    if (!callEv) {
      setSkruCallPulse(null);
      return;
    }
    if (callEv.id === lastPlayedSkruCallIdRef.current) return;
    lastPlayedSkruCallIdRef.current = callEv.id;

    // Skip stale broadcasts (e.g. reconnecting late to an already-called round)
    if (Math.abs(getServerNow() - callEv.at) > 8000) return;

    const roundCallerKey = `${liveGame.roundNumber}:${callEv.callerId}`;
    const alreadyPlayedLocally = localSkruHornKeyRef.current === roundCallerKey;
    if (alreadyPlayedLocally) {
      localSkruHornKeyRef.current = null;
    } else {
      try {
        sound.skruHorn();
      } catch {
        // ignore audio errors
      }
    }
    triggerSkruCallerPulse(callEv.id, callEv.callerId);
  }, [liveGame.skruCallEvent, liveGame.roundNumber, triggerSkruCallerPulse]);

  useEffect(() => {
    const ev = game.lastEvent;
    if (!ev || ev.id === lastEventIdRef.current) return;
    lastEventIdRef.current = ev.id;
    // Do not overlap reveal chime on top of the SKRU horn
    const callEv = game.skruCallEvent;
    if (callEv && Math.abs(ev.at - callEv.at) < 500) {
      return;
    }
    // Replicate outcomes play their dedicated sounds in exact sequence (flip -> hold -> chime OR buzzer)
    const animKind = game.lastMoveAnim?.kind;
    if (
      animKind === 'replicate-fail' ||
      animKind === 'replicate-success' ||
      animKind === 'burn-zero'
    ) {
      return;
    }
    try {
      if (ev.tone === 'special') {
        sound.reveal();
      } else if (ev.tone === 'good') {
        sound.correct();
      }
    } catch {
      // ignore audio errors
    }
  }, [game.lastEvent, game.lastMoveAnim?.kind, game.skruCallEvent]);

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const getPlayerName = useCallback(
    (pid: string) => playerMap[pid]?.name ?? room.players?.[pid]?.name ?? 'لاعب',
    [playerMap, room.players],
  );

  const interactionLocked = isBusy || isVisualAnimating;

  const runAction = useCallback(
    async (fn: () => Promise<void>) => {
      if (interactionLocked) return;
      setIsBusy(true);
      try {
        await fn();
      } finally {
        setIsBusy(false);
      }
    },
    [interactionLocked],
  );

  const isMyTurn = game.turnPlayerId === currentPlayerId;
  const amInGame = game.playerOrder.includes(currentPlayerId);
  const myHand = game.hands[currentPlayerId] ?? [];
  const centerCard = getSkruTopDiscard(game);
  const isTeamMode = game.gameMode === 'teams';
  const myKnownOwnSet = useMemo(() => {
    const set = new Set<number>(game.knownOwnIndices?.[currentPlayerId] ?? []);
    if (game.phase === 'peek-start') {
      for (const idx of startPeekIndices) set.add(idx);
    }
    return set;
  }, [game.knownOwnIndices, currentPlayerId, game.phase, startPeekIndices]);
  const myAllOwnPeeked = useMemo(
    () =>
      hasPlayerPeekedAllOwnCards(
        game.hands,
        game.knownOwnIndices,
        currentPlayerId,
      ),
    [game.hands, game.knownOwnIndices, currentPlayerId],
  );
  const teamScores = useMemo(
    () => ({
      A: game.teamCumulativeScores?.A ?? 0,
      B: game.teamCumulativeScores?.B ?? 0,
    }),
    [game.teamCumulativeScores],
  );
  const getPlayerTeam = useCallback(
    (pid: string): SkruTeamId | null =>
      isTeamMode ? game.playerTeams?.[pid] ?? null : null,
    [isTeamMode, game.playerTeams],
  );

  // Opponents ordered clockwise starting after current player
  const opponents = useMemo(() => {
    const order = game.playerOrder;
    const myIdx = order.indexOf(currentPlayerId);
    if (myIdx === -1) return order;
    const result: string[] = [];
    for (let offset = 1; offset < order.length; offset++) {
      result.push(order[(myIdx + offset) % order.length]);
    }
    return result;
  }, [game.playerOrder, currentPlayerId]);

  const isSlotPubliclySpied = useCallback(
    (ownerId: string, cardIndex: number): boolean => {
      const markers = game.publicEyeMarkers;
      if (!Array.isArray(markers) || markers.length === 0) return false;
      return markers.some(
        (m) =>
          m.ownerId === ownerId &&
          m.cardIndex === cardIndex &&
          m.expiresAt > nowMs,
      );
    },
    [game.publicEyeMarkers, nowMs],
  );

  const isPortraitTable = tableSize.h > tableSize.w * 1.05;
  const isNarrowPortraitTable = isPortraitTable || tableSize.w < 540;

  // Balanced 4-edge seat assignment around the table (works identically in Portrait & Landscape!)
  const seatLayout = useMemo(() => {
    const n = opponents.length;
    if (n === 0) return { top: [] as string[], right: [] as string[], left: [] as string[] };
    if (n === 1) return { top: [opponents[0]], right: [], left: [] };
    if (n === 2) return { top: [], right: [opponents[0]], left: [opponents[1]] };
    if (n === 3) return { top: [opponents[1]], right: [opponents[0]], left: [opponents[2]] };
    if (n === 4) {
      return {
        top: [opponents[1], opponents[2]],
        right: [opponents[0]],
        left: [opponents[3]],
      };
    }
    return {
      right: [opponents[0]],
      top: [opponents[1], opponents[2], opponents[3]],
      left: [opponents[4]],
    };
  }, [opponents]);

  const maxTopHandCount = useMemo(() => {
    let maxLen = 4;
    for (const pid of seatLayout.top) {
      const len =
        (game.hands[pid]?.length ?? 0) +
        (pendingExtraSlot?.playerId === pid ? 1 : 0);
      if (len > maxLen) maxLen = len;
    }
    return maxLen;
  }, [seatLayout.top, game.hands, pendingExtraSlot]);

  const maxSideHandCount = useMemo(() => {
    let maxLen = 4;
    for (const pid of [...seatLayout.left, ...seatLayout.right]) {
      const len =
        (game.hands[pid]?.length ?? 0) +
        (pendingExtraSlot?.playerId === pid ? 1 : 0);
      if (len > maxLen) maxLen = len;
    }
    return maxLen;
  }, [seatLayout.left, seatLayout.right, game.hands, pendingExtraSlot]);

  // ---------- MATHEMATICALLY GUARANTEED ZERO-OVERLAP 4-ROW LAYOUT ENGINE ----------
  // Computes exact card tiers from measured tableSize & real seat counts for both Portrait & Landscape.
  const layoutMetrics = useMemo(() => {
    const { w, h } = tableSize;
    const isNarrowPortrait = isNarrowPortraitTable;
    const isPortrait = isPortraitTable;
    const isUltraShort = h < 350;
    const isShort = h < 500;
    const isSpacious = h >= 650 && w >= 1000;
    const sideVerticalStack = isPortrait || w < 740;

    // 1. Top opponent card size (Larger, clearly readable & tappable while never clipping HUD)
    const topCount = Math.max(1, seatLayout.top.length);
    const topHudReserve = isNarrowPortrait
      ? 24
      : isTeamMode
      ? 258
      : 224;
    const availTopW = Math.max(176, w - topHudReserve);
    const perTopSeatBudget =
      (availTopW - Math.max(0, topCount - 1) * (topCount >= 3 ? 12 : 18)) /
      topCount;
    const maxTopCardH = Math.max(
      48,
      Math.floor(
        h * (isPortrait ? 0.145 : isUltraShort ? 0.15 : isShort ? 0.17 : 0.19),
      ),
    );

    const oppOrder: SkruCardSize[] = ['sm', 'compact', 'xs', 'tiny', 'micro'];
    const oppStartIdx = isUltraShort
      ? 3
      : isPortrait
      ? topCount >= 3
        ? 3
        : topCount === 2
        ? 2
        : 0
      : 0;
    let topOppCardSize: SkruCardSize = 'micro';
    let topTightOverlap = false;
    for (let i = oppStartIdx; i < oppOrder.length; i++) {
      const cand = oppOrder[i];
      const dims = SKRU_CARD_DIMS[cand];
      const seatPad = 14;
      const neededSeatW = maxTopHandCount * dims.w + (maxTopHandCount - 1) * 3 + seatPad;
      if (neededSeatW <= perTopSeatBudget && dims.h <= maxTopCardH) {
        topOppCardSize = cand;
        break;
      }
    }
    const chosenTopSeatW =
      maxTopHandCount * SKRU_CARD_DIMS[topOppCardSize].w +
      (maxTopHandCount - 1) * 2 +
      14;
    topTightOverlap = chosenTopSeatW > perTopSeatBudget || maxTopHandCount > 4;

    // Estimate exact vertical bands so Row 2 (side seats + center piles) NEVER overflows or clips!
    const topBandH =
      seatLayout.top.length > 0
        ? (isNarrowPortrait ? 42 : 10) + SKRU_CARD_DIMS[topOppCardSize].h + 34
        : 44;
    const laneBandH = isUltraShort ? 26 : 36;

    // 2. Local player hand card size (Noticeably enlarged for effortless readability!)
    const handCount = Math.max(
      1,
      myHand.length + (pendingExtraSlot?.playerId === currentPlayerId ? 1 : 0),
    );
    // In Portrait, Megaphone/Ready sits cleanly in the footer bar BELOW the cards so hand uses full width!
    const sideBtnBudget = isPortrait ? 0 : isUltraShort ? 64 : 84;
    const availHandWidth = Math.max(200, w - (isPortrait ? 24 : 36) - sideBtnBudget);
    const maxLocalCardH = Math.max(
      64,
      Math.floor(
        h * (isPortrait ? 0.235 : isUltraShort ? 0.29 : isShort ? 0.295 : 0.29),
      ),
    );

    const localSizeOrder: SkruCardSize[] = [
      'xl',
      'lg',
      'md',
      'ml',
      'sm',
      'compact',
      'xs',
      'tiny',
    ];
    let localCardSize: SkruCardSize = 'sm';
    for (const candidate of localSizeOrder) {
      const dims = SKRU_CARD_DIMS[candidate];
      const minGap = handCount <= 4 ? (isPortrait ? 6 : 8) : 4;
      const neededW = handCount * dims.w + (handCount - 1) * minGap;
      if (neededW <= availHandWidth && dims.h <= maxLocalCardH) {
        localCardSize = candidate;
        break;
      }
    }
    const localNeededWithGap =
      handCount * SKRU_CARD_DIMS[localCardSize].w + (handCount - 1) * 5;
    const tightLocalOverlap = localNeededWithGap > availHandWidth;
    const bottomBandH =
      SKRU_CARD_DIMS[localCardSize].h + (isPortrait ? 68 : isUltraShort ? 46 : 62);

    // 3. Real remaining vertical budget for Row 2 (Side seats + Center piles)
    const middleBandH = Math.max(108, h - topBandH - laneBandH - bottomBandH);

    // 4. Side opponent card size (Larger & tappable, rotated ±90deg => each card occupies `dims.w` vertically!)
    const hasSides = seatLayout.left.length > 0 || seatLayout.right.length > 0;
    let sideOppCardSize: SkruCardSize = isPortrait ? 'xs' : topOppCardSize;
    let sideTightOverlap = false;
    if (hasSides) {
      const sideStartIdx = isUltraShort ? 3 : isPortrait ? 1 : 0;
      const sideOverheadH = sideVerticalStack ? 56 : 16;
      const minCenterClearW = isPortrait ? 146 : isShort ? 185 : 220;
      let picked: SkruCardSize = 'micro';
      let foundClean = false;
      for (let i = sideStartIdx; i < oppOrder.length; i++) {
        const cand = oppOrder[i];
        const dims = SKRU_CARD_DIMS[cand];
        const slotH = dims.w; // rotated 90deg!
        const gap = maxSideHandCount > 4 ? 1 : 3;
        const neededH =
          maxSideHandCount * slotH + (maxSideHandCount - 1) * gap + sideOverheadH;
        const sideWPerEdge = dims.h + (sideVerticalStack ? 20 : 88);
        const remainingCenterW = w - sideWPerEdge * 2 - 20;
        if (neededH <= middleBandH && remainingCenterW >= minCenterClearW) {
          picked = cand;
          foundClean = true;
          break;
        }
      }
      sideOppCardSize = picked;
      const microNeed =
        maxSideHandCount * SKRU_CARD_DIMS[picked].w +
        (maxSideHandCount - 1) * 2 +
        sideOverheadH;
      sideTightOverlap = !foundClean || microNeed > middleBandH;
    }

    // 5. Center pile card size (Draw + Discard piles + unclipped labels inside middleBandH)
    const sideRailReserve = hasSides
      ? (SKRU_CARD_DIMS[sideOppCardSize].h + (sideVerticalStack ? 20 : 88)) * 2
      : 20;
    const availCenterW = Math.max(146, w - sideRailReserve - 20);
    const maxCenterCardH = Math.max(
      58,
      middleBandH - (isUltraShort ? 30 : 46),
    );
    const centerSizeOrder: SkruCardSize[] = [
      'lg',
      'md',
      'ml',
      'sm',
      'compact',
      'xs',
      'tiny',
    ];
    let centerCardSize: SkruCardSize = 'xs';
    for (const candidate of centerSizeOrder) {
      const dims = SKRU_CARD_DIMS[candidate];
      const deckMetaW = isPortrait || w < 640 ? 22 : 52;
      const centerGap = isPortrait ? 16 : isSpacious ? 44 : 28;
      const neededCenterW = dims.w * 2 + deckMetaW + centerGap;
      if (dims.h <= maxCenterCardH && neededCenterW <= availCenterW) {
        centerCardSize = candidate;
        break;
      }
    }

    return {
      isNarrowPortrait,
      isPortrait,
      sideVerticalStack,
      isUltraShort,
      isShort,
      isSpacious,
      oppCardSize: topOppCardSize,
      topOppCardSize,
      topTightOverlap,
      sideOppCardSize,
      sideTightOverlap,
      centerCardSize,
      localCardSize,
      tightLocalOverlap,
    };
  }, [
    tableSize,
    isNarrowPortraitTable,
    isPortraitTable,
    isTeamMode,
    seatLayout.top.length,
    seatLayout.left.length,
    seatLayout.right.length,
    maxTopHandCount,
    maxSideHandCount,
    myHand.length,
    pendingExtraSlot?.playerId,
    currentPlayerId,
  ]);

  const getSeatRotation = useCallback(
    (playerId: string): number => {
      if (seatLayout.right.includes(playerId)) return -90;
      if (seatLayout.left.includes(playerId)) return 90;
      return 0;
    },
    [seatLayout],
  );

  // Clamped turn & peek timer calculation (peekEndsAt strictly [0, 20], turnExpiresAt strictly [0, maxTurnSeconds])
  const timerState = useMemo(() => {
    if (game.phase === 'peek-start' && game.peekEndsAt) {
      const maxSec = 20;
      const rawSec = Math.ceil((game.peekEndsAt - nowMs) / 1000);
      const sec = Number.isFinite(rawSec)
        ? Math.min(maxSec, Math.max(0, rawSec))
        : maxSec;
      const pct = Math.min(100, Math.max(0, (sec / maxSec) * 100));
      return { active: true, sec, maxSec, pct, urgent: sec <= 4 };
    }
    if (
      (game.phase === 'playing' || game.phase === 'thief-guess') &&
      game.settings.turnDurationSec > 0 &&
      game.turnExpiresAt
    ) {
      const maxSec = game.settings.turnDurationSec;
      const rawSec = Math.ceil((game.turnExpiresAt - nowMs) / 1000);
      const sec = Number.isFinite(rawSec)
        ? Math.min(maxSec, Math.max(0, rawSec))
        : maxSec;
      const pct = Math.min(100, Math.max(0, (sec / maxSec) * 100));
      return { active: true, sec, maxSec, pct, urgent: sec <= 6 };
    }
    return { active: false, sec: 0, maxSec: 30, pct: 0, urgent: false };
  }, [game.phase, game.peekEndsAt, game.settings.turnDurationSec, game.turnExpiresAt, nowMs]);

  const myReadyFlag = Boolean(game.peekReadyIds[currentPlayerId]);
  const requiredStartPeeks = Math.min(2, myHand.length);
  const hasPickedAllStartPeeks = startPeekIndices.length >= requiredStartPeeks;

  // Auto-advance timers safely (paused while a card flip/flight is actively animating)
  useEffect(() => {
    if (interactionLocked) return;

    if (game.phase === 'peek-start' && game.peekEndsAt && nowMs >= game.peekEndsAt + 250) {
      const key = `peek_${game.roundNumber}_${game.peekEndsAt}`;
      if (timeoutFiredKeyRef.current !== key && (isHost || amInGame)) {
        timeoutFiredKeyRef.current = key;
        const pickedSnapshot = [...startPeekIndices];
        void (async () => {
          if (pickedSnapshot.length > 0 && !myReadyFlag) {
            await onAction({
              type: 'record-start-peek',
              handIndices: pickedSnapshot,
            });
          }
          await onReadyPeek(false);
        })();
      }
      return;
    }

    if (
      game.phase === 'playing' &&
      game.turnStep === 'viewing-peek' &&
      game.activePeek &&
      nowMs >= game.activePeek.expiresAt
    ) {
      const isViewer = game.activePeek.viewerId === currentPlayerId;
      const hostGracePassed = isHost && nowMs >= game.activePeek.expiresAt + 1200;
      const key = `viewpeek_${game.turnCount}_${game.activePeek.expiresAt}`;
      if (timeoutFiredKeyRef.current !== key && (isViewer || hostGracePassed)) {
        timeoutFiredKeyRef.current = key;
        if (isViewer) {
          sound.cardSlide();
        }
        void onAction({ type: isViewer ? 'confirm-peek' : 'timeout' });
      }
      return;
    }

    if (
      (game.phase === 'playing' || game.phase === 'thief-guess') &&
      game.turnExpiresAt &&
      game.settings.turnDurationSec > 0
    ) {
      const myTurnExpired = isMyTurn && nowMs >= game.turnExpiresAt + 200;
      const hostGraceExpired = isHost && nowMs >= game.turnExpiresAt + 1800;
      if (myTurnExpired || hostGraceExpired) {
        const key = `turn_${game.roundNumber}_${game.turnCount}_${game.phase}_${game.turnExpiresAt}`;
        if (timeoutFiredKeyRef.current !== key) {
          timeoutFiredKeyRef.current = key;
          void onAction({ type: 'timeout' });
        }
      }
    }
  }, [
    interactionLocked,
    game.phase,
    game.peekEndsAt,
    game.roundNumber,
    game.turnStep,
    game.activePeek,
    game.turnCount,
    game.turnExpiresAt,
    game.settings.turnDurationSec,
    nowMs,
    isHost,
    amInGame,
    isMyTurn,
    myReadyFlag,
    startPeekIndices,
    currentPlayerId,
    onReadyPeek,
    onAction,
  ]);

  // Play a crisp card flip audio cue when an in-place private peek opens (7/8, 9/10, كعب داير, بص وبدل)
  const isPrivatePeekViewing =
    game.turnStep === 'viewing-peek' &&
    Boolean(game.activePeek) &&
    game.activePeek?.viewerId === currentPlayerId;

  const isSeeSwapDeciding =
    isMyTurn &&
    game.turnStep === 'action-see-swap-decide' &&
    Boolean(game.seeSwapFirstTarget);

  const isPrivatePeekActive = isPrivatePeekViewing || isSeeSwapDeciding;

  // True 3D flip & gentle lift for local player's newly drawn card on the draw pile (850ms)
  const isMyDrawnCardOnDeck =
    isMyTurn &&
    game.phase === 'playing' &&
    game.turnStep === 'deciding-drawn' &&
    Boolean(game.drawnCard);

  useEffect(() => {
    if (!isMyDrawnCardOnDeck || !game.drawnCard?.id) {
      setDrawnCardFlipRevealed(false);
      return;
    }
    setDrawnCardFlipRevealed(false);
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setDrawnCardFlipRevealed(true);
        sound.cardFlip();
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [isMyDrawnCardOnDeck, game.drawnCard?.id]);

  // Keep latest layout/lookup helpers in a ref so the sequential animation runner never captures stale values
  const animHelpersRef = useRef({
    currentPlayerId,
    getPlayerName,
    measureAnchor,
    resolvePlayerSlotRect,
    getSeatRotation,
    centerCardSize: layoutMetrics.centerCardSize,
    localCardSize: layoutMetrics.localCardSize,
    oppCardSize: layoutMetrics.oppCardSize,
  });
  animHelpersRef.current = {
    currentPlayerId,
    getPlayerName,
    measureAnchor,
    resolvePlayerSlotRect,
    getSeatRotation,
    centerCardSize: layoutMetrics.centerCardSize,
    localCardSize: layoutMetrics.localCardSize,
    oppCardSize: layoutMetrics.oppCardSize,
  };

  // Sequential, promise-awaited presentation engine:
  // Holds displayGame on PRE-ACTION state, runs true 3D flips & ONE continuous GPU flight,
  // and commits displayGame = nextGame on the EXACT frame the card lands!
  const processAnimQueue = useCallback(async () => {
    if (animRunningRef.current) return;
    animRunningRef.current = true;
    setIsVisualAnimating(true);

    try {
      while (animQueueRef.current.length > 0 && !unmountedRef.current) {
        // If multiple stale moves piled up (e.g. background tab), fast-forward to latest
        if (animQueueRef.current.length > 3) {
          const latest = animQueueRef.current[animQueueRef.current.length - 1];
          animQueueRef.current = [latest];
        }

        const job = animQueueRef.current.shift()!;
        const { prev, next, animate } = job;
        const anim = next.lastMoveAnim;

        const clearTransientOverlays = () => {
          setFlyingCards([]);
          setHiddenSlots([]);
          setHideTopDiscard(false);
          setHideDrawnOnDeck(false);
          setHideBotDrawn(false);
          setPendingExtraSlot(null);
          setReplicateReveal(null);
          setMismatchFlash(null);
        };

        if (
          !animate ||
          !anim ||
          !tableRootRef.current ||
          Math.abs(getServerNow() - anim.at) > 7000
        ) {
          clearTransientOverlays();
          if (next.turnStep !== 'deciding-drawn' || next.phase !== 'playing') {
            setBotDrawnHold(null);
          }
          setDisplayGame(next);
          continue;
        }

        // Ensure displayGame is firmly on prev before measuring source rects
        setDisplayGame(prev);
        await nextFrame();
        if (unmountedRef.current) break;

        const h = animHelpersRef.current;
        const deckRect = h.measureAnchor('deck');
        const drawnRect = h.measureAnchor('drawn-card');
        const discardRect = h.measureAnchor('discard');
        const isActorMe = anim.actorId === h.currentPlayerId;
        const actorLabel = isActorMe ? 'مكانك' : h.getPlayerName(anim.actorId);
        const pileSize = h.centerCardSize;
        const actorRot = h.getSeatRotation(anim.actorId);
        const targetRot = anim.targetPlayerId
          ? h.getSeatRotation(anim.targetPlayerId)
          : 0;

        // Helper: distinguish replicate burning Green 0 from draw/replace burning Green 0
        const isReplicateBurn =
          anim.kind === 'burn-zero' &&
          prev.turnStep === 'choose-action' &&
          typeof anim.actorHandIndex === 'number';
        const isReplaceDrawBurn =
          anim.kind === 'burn-zero' &&
          prev.turnStep === 'deciding-drawn' &&
          typeof anim.actorHandIndex === 'number';
        const isThrowDrawnBurn =
          anim.kind === 'burn-zero' &&
          prev.turnStep === 'deciding-drawn' &&
          typeof anim.actorHandIndex !== 'number';

        // =========================================================================
        // 1. EXACT "البصرة" / REPLICATE SEQUENCE (STEP-BY-STEP, AWAITED)
        // =========================================================================
        if (
          anim.kind === 'replicate-success' ||
          isReplicateBurn ||
          anim.kind === 'replicate-fail'
        ) {
          const isMatch = anim.kind !== 'replicate-fail';
          const tappedIdx = isMatch ? anim.actorHandIndex : anim.targetHandIndex;
          const tappedCard = isMatch
            ? anim.publicCard ?? prev.hands[anim.actorId]?.[tappedIdx ?? -1] ?? null
            : anim.secondaryPublicCard ??
              prev.hands[anim.actorId]?.[tappedIdx ?? -1] ??
              null;

          if (typeof tappedIdx === 'number' && tappedCard) {
            // STEP 1: Flip the tapped card 3D face-up right in its hand slot (~800ms)
            sound.cardFlip();
            setReplicateReveal({
              playerId: anim.actorId,
              cardIndex: tappedIdx,
              card: tappedCard,
              faceUp: true,
              flipDurationMs: 800,
              status: 'peeking',
            });
            await sleep(820);
            if (unmountedRef.current) break;

            // STEP 2: Hold face-up (~600ms) so everyone clearly reads match vs. mismatch
            await sleep(600);
            if (unmountedRef.current) break;

            if (isMatch) {
              // STEP 3A (CORRECT MATCH): Positive chime + ONE continuous arc face-up to center (~860ms)
              sound.correct();
              setReplicateReveal((curr) =>
                curr ? { ...curr, status: 'matched' } : null,
              );
              const fromSlot = h.resolvePlayerSlotRect(anim.actorId, tappedIdx);
              if (fromSlot && discardRect) {
                const startScale = computeCardScaleForRect(
                  fromSlot,
                  pileSize,
                  actorRot,
                );
                const endScale = computeCardScaleForRect(
                  discardRect,
                  pileSize,
                  0,
                );
                setHiddenSlots([`hand:${anim.actorId}:${tappedIdx}`]);
                setReplicateReveal(null);
                await runFlights([
                  {
                    id: `${anim.id}_rep_ok`,
                    card: tappedCard,
                    startFaceDown: false,
                    endFaceDown: false,
                    from: fromSlot,
                    to: discardRect,
                    size: pileSize,
                    startScale,
                    endScale,
                    durationMs: 880,
                    arcHeight: -44,
                    startRotateDeg: actorRot,
                    midTiltDeg: isReplicateBurn ? 12 : 6,
                    endRotateDeg: 0,
                    accent: isReplicateBurn ? 'special' : 'good',
                    routeLabel: isReplicateBurn
                      ? 'حرق ٠ ⟵ إلى الوسط'
                      : `مطابقة ✓: من ${actorLabel} ⟵ إلى الوسط`,
                  },
                ]);
              }
            } else {
              // STEP 3B (WRONG MATCH): Buzzer + red shake, flip smoothly back face-down (~700ms),
              // THEN fly penalty card in ONE smooth arc (~950ms) directly into its new empty slot!
              sound.skruWrongBuzzer();
              setMismatchFlash({
                id: anim.id,
                playerId: anim.actorId,
                cardIndex: tappedIdx,
              });
              setReplicateReveal((curr) =>
                curr ? { ...curr, status: 'wrong' } : null,
              );
              await sleep(180);
              if (unmountedRef.current) break;

              // Smooth 3D flip back face-down (~700ms) right in its slot
              setReplicateReveal({
                playerId: anim.actorId,
                cardIndex: tappedIdx,
                card: tappedCard,
                faceUp: false,
                flipDurationMs: 700,
                status: 'wrong',
              });
              await sleep(740);
              if (unmountedRef.current) break;

              setReplicateReveal(null);
              setMismatchFlash(null);

              // Open the exact new empty destination slot so we measure its real landing rect
              const newSlotIdx =
                typeof anim.actorHandIndex === 'number'
                  ? anim.actorHandIndex
                  : (prev.hands[anim.actorId]?.length ?? 0);
              setPendingExtraSlot({
                playerId: anim.actorId,
                slotIndex: newSlotIdx,
                tone: 'warn',
              });
              await nextFrame();
              await nextFrame();
              if (unmountedRef.current) break;

              const penaltyCard = anim.publicCard ?? getSkruTopDiscard(prev);
              const freshDiscardRect = h.measureAnchor('discard') ?? discardRect;
              const newSlotRect = h.resolvePlayerSlotRect(
                anim.actorId,
                newSlotIdx,
              );

              if (freshDiscardRect && newSlotRect) {
                sound.cardSlide();
                const startScale = computeCardScaleForRect(
                  freshDiscardRect,
                  pileSize,
                  0,
                );
                const endScale = computeCardScaleForRect(
                  newSlotRect,
                  pileSize,
                  actorRot,
                );
                setHideTopDiscard(true);
                await runFlights([
                  {
                    id: `${anim.id}_rep_fail`,
                    card: penaltyCard,
                    startFaceDown: false,
                    endFaceDown: true,
                    flipDurationMs: 850,
                    from: freshDiscardRect,
                    to: newSlotRect,
                    size: pileSize,
                    startScale,
                    endScale,
                    durationMs: 960,
                    arcHeight: -48,
                    startRotateDeg: 0,
                    midTiltDeg: -10,
                    endRotateDeg: actorRot,
                    accent: 'warn',
                    routeLabel: `عقوبة: من الأرض ⟵ إلى ${actorLabel}`,
                  },
                ]);
              }
            }
          }
        }
        // =========================================================================
        // 2. DRAW FROM DECK (Local: 3D flip lift on deck; Opponent: smooth arc to held spot)
        // =========================================================================
        else if (anim.kind === 'draw') {
          if (!isActorMe && deckRect) {
            sound.cardSlide();
            const actorSeat = h.resolvePlayerSlotRect(anim.actorId, 0);
            const holdRect: RelativeRect = actorSeat
              ? {
                  x: deckRect.x + (actorSeat.x - deckRect.x) * 0.38,
                  y: deckRect.y + (actorSeat.y - deckRect.y) * 0.38,
                  w: deckRect.w,
                  h: deckRect.h,
                }
              : {
                  x: deckRect.x,
                  y: deckRect.y - 26,
                  w: deckRect.w,
                  h: deckRect.h,
                };
            await runFlights([
              {
                id: `${anim.id}_draw`,
                card: null,
                startFaceDown: true,
                endFaceDown: true,
                from: deckRect,
                to: holdRect,
                size: pileSize,
                startScale: 1,
                endScale: 0.92,
                durationMs: 880,
                arcHeight: -34,
                startRotateDeg: 0,
                midTiltDeg: -7,
                endRotateDeg: -4,
                accent: 'none',
                routeLabel: `من الكومة ⟵ إلى ${actorLabel}`,
              },
            ]);
            if (!unmountedRef.current) {
              setBotDrawnHold({
                playerId: anim.actorId,
                rect: holdRect,
                size: pileSize,
              });
            }
          }
        }
        // =========================================================================
        // 3. THROW DRAWN CARD TO CENTER (ONE continuous curve from held card -> discard)
        // =========================================================================
        else if (anim.kind === 'throw-drawn' || isThrowDrawnBurn) {
          const fromOrigin = isActorMe
            ? drawnRect ?? deckRect
            : botDrawnHoldRef.current?.playerId === anim.actorId
            ? botDrawnHoldRef.current.rect
            : deckRect;
          if (fromOrigin && discardRect) {
            sound.cardSlide();
            if (isActorMe) {
              setHideDrawnOnDeck(true);
            } else {
              setHideBotDrawn(true);
            }
            const startScale = isActorMe
              ? computeCardScaleForRect(fromOrigin, pileSize, 0)
              : 0.92;
            const endScale = computeCardScaleForRect(discardRect, pileSize, 0);
            await runFlights([
              {
                id: `${anim.id}_throw`,
                card: anim.publicCard ?? getSkruTopDiscard(next),
                startFaceDown: !isActorMe,
                endFaceDown: false,
                flipDurationMs: 850,
                from: fromOrigin,
                to: discardRect,
                size: pileSize,
                startScale,
                endScale,
                durationMs: 920,
                arcHeight: -42,
                startRotateDeg: isActorMe ? 0 : -4,
                midTiltDeg: 9,
                endRotateDeg: 0,
                accent: isThrowDrawnBurn ? 'special' : 'special',
                routeLabel: isThrowDrawnBurn
                  ? 'حرق ٠ ⟵ إلى الوسط'
                  : 'من الكومة ⟵ إلى الوسط',
              },
            ]);
          }
          setBotDrawnHold(null);
        }
        // =========================================================================
        // 4. REPLACE HAND CARD WITH DRAWN CARD (Simultaneous continuous crossover)
        // =========================================================================
        else if (anim.kind === 'replace-from-draw' || isReplaceDrawBurn) {
          const fromOrigin = isActorMe
            ? drawnRect ?? deckRect
            : botDrawnHoldRef.current?.playerId === anim.actorId
            ? botDrawnHoldRef.current.rect
            : deckRect;
          const actorSlot = h.resolvePlayerSlotRect(
            anim.actorId,
            anim.actorHandIndex,
          );
          if (fromOrigin && actorSlot && discardRect) {
            sound.cardSlide();
            if (isActorMe) {
              setHideDrawnOnDeck(true);
            } else {
              setHideBotDrawn(true);
            }
            if (typeof anim.actorHandIndex === 'number') {
              setHiddenSlots([`hand:${anim.actorId}:${anim.actorHandIndex}`]);
            }
            const drawnCardForFlight = prev.drawnCard ?? null;
            const inStartScale = isActorMe
              ? computeCardScaleForRect(fromOrigin, pileSize, 0)
              : 0.92;
            const slotScale = computeCardScaleForRect(
              actorSlot,
              pileSize,
              actorRot,
            );
            const discardScale = computeCardScaleForRect(
              discardRect,
              pileSize,
              0,
            );

            await runFlights([
              {
                id: `${anim.id}_in`,
                card: isActorMe ? drawnCardForFlight : null,
                startFaceDown: !isActorMe,
                endFaceDown: true,
                flipDurationMs: 850,
                from: fromOrigin,
                to: actorSlot,
                size: pileSize,
                startScale: inStartScale,
                endScale: slotScale,
                durationMs: 940,
                arcHeight: -42,
                startRotateDeg: isActorMe ? 0 : -4,
                midTiltDeg: -8,
                endRotateDeg: actorRot,
                accent: 'special',
                routeLabel: `من الكومة ⟵ إلى ${actorLabel}`,
              },
              {
                id: `${anim.id}_out`,
                card: anim.publicCard ?? getSkruTopDiscard(next),
                startFaceDown: true,
                endFaceDown: false,
                flipDurationMs: 850,
                from: actorSlot,
                to: discardRect,
                size: pileSize,
                startScale: slotScale,
                endScale: discardScale,
                durationMs: 980,
                delayMs: 100,
                arcHeight: -48,
                startRotateDeg: actorRot,
                midTiltDeg: 10,
                endRotateDeg: 0,
                accent: isReplaceDrawBurn ? 'special' : 'none',
              },
            ]);
          }
          setBotDrawnHold(null);
        }
        // =========================================================================
        // 5. REPLACE HAND CARD WITH CENTER CARD (Smooth 2-card crossover, zero early snap)
        // =========================================================================
        else if (anim.kind === 'replace-from-center') {
          const actorSlot = h.resolvePlayerSlotRect(
            anim.actorId,
            anim.actorHandIndex,
          );
          if (discardRect && actorSlot) {
            sound.cardSlide();
            setHideTopDiscard(true);
            if (typeof anim.actorHandIndex === 'number') {
              setHiddenSlots([`hand:${anim.actorId}:${anim.actorHandIndex}`]);
            }
            const discardScale = computeCardScaleForRect(
              discardRect,
              pileSize,
              0,
            );
            const slotScale = computeCardScaleForRect(
              actorSlot,
              pileSize,
              actorRot,
            );
            await runFlights([
              {
                id: `${anim.id}_take`,
                card: anim.secondaryPublicCard ?? getSkruTopDiscard(prev),
                startFaceDown: false,
                endFaceDown: true,
                flipDurationMs: 850,
                from: discardRect,
                to: actorSlot,
                size: pileSize,
                startScale: discardScale,
                endScale: slotScale,
                durationMs: 950,
                arcHeight: -44,
                startRotateDeg: 0,
                midTiltDeg: -8,
                endRotateDeg: actorRot,
                accent: 'special',
                routeLabel: `من الأرض ⟵ إلى ${actorLabel}`,
              },
              {
                id: `${anim.id}_put`,
                card: anim.publicCard ?? getSkruTopDiscard(next),
                startFaceDown: true,
                endFaceDown: false,
                flipDurationMs: 850,
                from: actorSlot,
                to: discardRect,
                size: pileSize,
                startScale: slotScale,
                endScale: discardScale,
                durationMs: 980,
                delayMs: 90,
                arcHeight: -26,
                startRotateDeg: actorRot,
                midTiltDeg: 8,
                endRotateDeg: 0,
                accent: 'none',
              },
            ]);
          }
        }
        // =========================================================================
        // 6. BASRA / REPLICA ACTION CARD DISCARD (Hand slot -> Center pile)
        // =========================================================================
        else if (anim.kind === 'replica-discard') {
          const actorSlot = h.resolvePlayerSlotRect(
            anim.actorId,
            anim.actorHandIndex,
          );
          if (actorSlot && discardRect) {
            sound.cardSlide();
            if (typeof anim.actorHandIndex === 'number') {
              setHiddenSlots([`hand:${anim.actorId}:${anim.actorHandIndex}`]);
            }
            const slotScale = computeCardScaleForRect(
              actorSlot,
              pileSize,
              actorRot,
            );
            const discardScale = computeCardScaleForRect(
              discardRect,
              pileSize,
              0,
            );
            await runFlights([
              {
                id: `${anim.id}_basra_dump`,
                card: anim.publicCard ?? getSkruTopDiscard(next),
                startFaceDown: true,
                endFaceDown: false,
                flipDurationMs: 850,
                from: actorSlot,
                to: discardRect,
                size: pileSize,
                startScale: slotScale,
                endScale: discardScale,
                durationMs: 920,
                arcHeight: -44,
                startRotateDeg: actorRot,
                midTiltDeg: 8,
                endRotateDeg: 0,
                accent: 'good',
                routeLabel: `البصرة: من ${actorLabel} ⟵ إلى الوسط`,
              },
            ]);
          }
        }
        // =========================================================================
        // 7. GIVE CARD ("خد بس": Actor slot -> Target's new empty slot)
        // =========================================================================
        else if (anim.kind === 'give-card' && anim.targetPlayerId) {
          const targetId = anim.targetPlayerId;
          const newTargetIdx =
            typeof anim.targetHandIndex === 'number'
              ? anim.targetHandIndex
              : (prev.hands[targetId]?.length ?? 0);
          setPendingExtraSlot({
            playerId: targetId,
            slotIndex: newTargetIdx,
            tone: 'special',
          });
          await nextFrame();
          await nextFrame();
          if (unmountedRef.current) break;

          const actorSlot = h.resolvePlayerSlotRect(
            anim.actorId,
            anim.actorHandIndex,
          );
          const targetSlot = h.resolvePlayerSlotRect(targetId, newTargetIdx);
          const targetLabel =
            targetId === h.currentPlayerId
              ? 'مكانك'
              : h.getPlayerName(targetId);

          if (actorSlot && targetSlot) {
            sound.cardSlide();
            if (typeof anim.actorHandIndex === 'number') {
              setHiddenSlots([`hand:${anim.actorId}:${anim.actorHandIndex}`]);
            }
            const startScale = computeCardScaleForRect(
              actorSlot,
              pileSize,
              actorRot,
            );
            const endScale = computeCardScaleForRect(
              targetSlot,
              pileSize,
              targetRot,
            );
            await runFlights([
              {
                id: `${anim.id}_give`,
                card: null,
                startFaceDown: true,
                endFaceDown: true,
                from: actorSlot,
                to: targetSlot,
                size: pileSize,
                startScale,
                endScale,
                durationMs: 960,
                arcHeight: -48,
                startRotateDeg: actorRot,
                midTiltDeg: 10,
                endRotateDeg: targetRot,
                accent: 'warn',
                routeLabel: `خد بس: من ${actorLabel} ⟵ إلى ${targetLabel}`,
              },
            ]);
          }
        }
        // =========================================================================
        // 8. SWAP CARDS ("خد وهات" / "بص وبدل": Simultaneous 2-way smooth arc)
        // =========================================================================
        else if (anim.kind === 'swap-cards' && anim.targetPlayerId) {
          const firstPlayerId = anim.sourcePlayerId ?? anim.actorId;
          const firstHandIdx = anim.sourceHandIndex ?? anim.actorHandIndex;
          const firstLabel =
            firstPlayerId === h.currentPlayerId
              ? 'مكانك'
              : h.getPlayerName(firstPlayerId);
          const targetLabel =
            anim.targetPlayerId === h.currentPlayerId
              ? 'مكانك'
              : h.getPlayerName(anim.targetPlayerId);
          const firstRot = h.getSeatRotation(firstPlayerId);
          const firstSlot = h.resolvePlayerSlotRect(firstPlayerId, firstHandIdx);
          const targetSlot = h.resolvePlayerSlotRect(
            anim.targetPlayerId,
            anim.targetHandIndex,
          );

          if (firstSlot && targetSlot) {
            sound.cardSlide();
            const toHide: string[] = [];
            if (typeof firstHandIdx === 'number') {
              toHide.push(`hand:${firstPlayerId}:${firstHandIdx}`);
            }
            if (typeof anim.targetHandIndex === 'number') {
              toHide.push(`hand:${anim.targetPlayerId}:${anim.targetHandIndex}`);
            }
            setHiddenSlots(toHide);
            const firstScale = computeCardScaleForRect(
              firstSlot,
              pileSize,
              firstRot,
            );
            const targetScale = computeCardScaleForRect(
              targetSlot,
              pileSize,
              targetRot,
            );
            await runFlights([
              {
                id: `${anim.id}_swap_a`,
                card: null,
                startFaceDown: true,
                endFaceDown: true,
                from: firstSlot,
                to: targetSlot,
                size: pileSize,
                startScale: firstScale,
                endScale: targetScale,
                durationMs: 1000,
                arcHeight: -46,
                startRotateDeg: firstRot,
                midTiltDeg: 12,
                endRotateDeg: targetRot,
                accent: 'special',
                routeLabel: `تبديل: من ${firstLabel} ⇄ إلى ${targetLabel}`,
              },
              {
                id: `${anim.id}_swap_b`,
                card: null,
                startFaceDown: true,
                endFaceDown: true,
                from: targetSlot,
                to: firstSlot,
                size: pileSize,
                startScale: targetScale,
                endScale: firstScale,
                durationMs: 1000,
                arcHeight: 34,
                startRotateDeg: targetRot,
                midTiltDeg: -12,
                endRotateDeg: firstRot,
                accent: 'special',
              },
            ]);
          }
        }

        if (unmountedRef.current) break;

        // ATOMIC LANDING COMMIT: mount destination card and clear flying layer in ONE render frame!
        clearTransientOverlays();
        if (next.turnStep !== 'deciding-drawn' || next.phase !== 'playing') {
          setBotDrawnHold(null);
        }
        setDisplayGame(next);
      }
    } finally {
      animRunningRef.current = false;
      if (!unmountedRef.current) {
        setIsVisualAnimating(false);
      }
    }
  }, [nextFrame, runFlights, sleep]);

  // Enqueue every incoming Firebase SkruGameState update through our presentation sequencer
  useEffect(() => {
    const prev = committedLiveRef.current;
    if (liveGame === prev) return;
    committedLiveRef.current = liveGame;

    // Immediate reset on new round, peek-start, or finished podium
    const isRoundReset =
      liveGame.roundNumber !== prev.roundNumber ||
      liveGame.phase === 'peek-start' ||
      liveGame.phase === 'finished';

    if (isRoundReset) {
      lastQueuedAnimIdRef.current = liveGame.lastMoveAnim?.id ?? null;
      animQueueRef.current = [];
      setFlyingCards([]);
      setHiddenSlots([]);
      setHideTopDiscard(false);
      setHideDrawnOnDeck(false);
      setHideBotDrawn(false);
      setPendingExtraSlot(null);
      setReplicateReveal(null);
      setMismatchFlash(null);
      setBotDrawnHold(null);
      setDisplayGame(liveGame);
      return;
    }

    const anim = liveGame.lastMoveAnim;
    const isFreshNewAnim =
      Boolean(anim) &&
      anim!.id !== lastQueuedAnimIdRef.current &&
      Math.abs(getServerNow() - anim!.at) <= 7000 &&
      prev.phase === 'playing';

    if (isFreshNewAnim) {
      lastQueuedAnimIdRef.current = anim!.id;
      animQueueRef.current.push({ prev, next: liveGame, animate: true });
      void processAnimQueue();
    } else if (animRunningRef.current) {
      animQueueRef.current.push({ prev, next: liveGame, animate: false });
    } else {
      if (liveGame.turnStep !== 'deciding-drawn' || liveGame.phase !== 'playing') {
        setBotDrawnHold(null);
      }
      setDisplayGame(liveGame);
    }
  }, [liveGame, processAnimQueue]);

  const getPeekedCard = useCallback(
    (ownerId: string, cardIndex: number): SkruCard | null => {
      if (
        game.activePeek &&
        game.activePeek.viewerId === currentPlayerId &&
        (game.turnStep === 'viewing-peek' ||
          game.turnStep === 'action-see-swap-decide')
      ) {
        const hit = game.activePeek.targets.find(
          (t) => t.ownerId === ownerId && t.cardIndex === cardIndex,
        );
        return hit ? hit.card : null;
      }
      if (
        isMyTurn &&
        ownerId === currentPlayerId &&
        game.turnStep === 'action-eye-master-own'
      ) {
        const pickedHit = game.eyeMasterPickedTargets.find(
          (t) => t.ownerId === currentPlayerId && t.cardIndex === cardIndex,
        );
        if (pickedHit) return pickedHit.card;
      }
      if (
        ownerId === currentPlayerId &&
        optimisticOwnPeek &&
        optimisticOwnPeek.turnCount === game.turnCount &&
        optimisticOwnPeek.indices.includes(cardIndex)
      ) {
        return game.hands[currentPlayerId]?.[cardIndex] ?? null;
      }
      return null;
    },
    [
      game.activePeek,
      game.turnStep,
      game.eyeMasterPickedTargets,
      game.turnCount,
      game.hands,
      currentPlayerId,
      isMyTurn,
      optimisticOwnPeek,
    ],
  );

  const canPickOpponentCard = useCallback(
    (oppId: string, cardIndex?: number): boolean => {
      if (!isMyTurn || game.phase !== 'playing' || interactionLocked) return false;
      if (game.turnStep === 'action-spy-other') return true;
      if (game.turnStep === 'action-swap-other') return true;
      if (game.turnStep === 'action-give-target') return true;
      if (game.turnStep === 'action-see-swap-peek') return true;
      if (game.turnStep === 'action-eye-master-others') {
        return !game.eyeMasterPickedTargets.some((t) => t.ownerId === oppId);
      }
      if (game.turnStep === 'action-see-swap-second') {
        const first = game.seeSwapFirstTarget;
        if (!first) return false;
        if (game.seeSwapMode === 'swap-own' && first.ownerId !== currentPlayerId) {
          return false;
        }
        if (
          typeof cardIndex === 'number' &&
          first.ownerId === oppId &&
          first.cardIndex === cardIndex
        ) {
          return false;
        }
        return true;
      }
      return false;
    },
    [
      isMyTurn,
      game.phase,
      game.turnStep,
      game.eyeMasterPickedTargets,
      game.seeSwapFirstTarget,
      game.seeSwapMode,
      currentPlayerId,
      interactionLocked,
    ],
  );

  const handleOpponentCardClick = useCallback(
    (oppId: string, cardIndex: number) => {
      if (!canPickOpponentCard(oppId, cardIndex)) return;
      if (game.turnStep === 'action-give-target') {
        void runAction(() =>
          onAction({ type: 'give-pick-target', targetPlayerId: oppId }),
        );
        return;
      }
      if (
        game.turnStep === 'action-spy-other' ||
        game.turnStep === 'action-eye-master-others' ||
        game.turnStep === 'action-see-swap-peek'
      ) {
        sound.cardFlip();
      }
      if (game.turnStep === 'action-spy-other') {
        void runAction(() =>
          onAction({ type: 'spy-other', targetPlayerId: oppId, cardIndex }),
        );
      } else if (game.turnStep === 'action-swap-other') {
        void runAction(() =>
          onAction({ type: 'swap-pick-other', targetPlayerId: oppId, cardIndex }),
        );
      } else if (game.turnStep === 'action-eye-master-others') {
        void runAction(() =>
          onAction({ type: 'eye-master-pick', targetPlayerId: oppId, cardIndex }),
        );
      } else if (game.turnStep === 'action-see-swap-peek') {
        void runAction(() =>
          onAction({ type: 'see-swap-peek', targetPlayerId: oppId, cardIndex }),
        );
      } else if (game.turnStep === 'action-see-swap-second') {
        void runAction(() =>
          onAction({ type: 'see-swap-second', targetPlayerId: oppId, cardIndex }),
        );
      }
    },
    [canPickOpponentCard, game.turnStep, onAction, runAction],
  );

  const canPickStartPeek =
    game.phase === 'peek-start' &&
    amInGame &&
    !myReadyFlag &&
    startPeekIndices.length < requiredStartPeeks;

  const canPickOwnCard = useMemo(() => {
    if (!isMyTurn || game.phase !== 'playing' || interactionLocked) return false;
    if (
      game.turnStep === 'action-see-swap-second' &&
      game.seeSwapMode === 'swap-other'
    ) {
      return false;
    }
    return (
      game.turnStep === 'choose-action' ||
      game.turnStep === 'deciding-drawn' ||
      game.turnStep === 'action-spy-own' ||
      game.turnStep === 'action-eye-master-own' ||
      game.turnStep === 'action-swap-own' ||
      game.turnStep === 'action-give-own' ||
      game.turnStep === 'action-replica-discard' ||
      game.turnStep === 'action-see-swap-peek' ||
      game.turnStep === 'action-see-swap-second'
    );
  }, [isMyTurn, game.phase, game.turnStep, game.seeSwapMode, interactionLocked]);

  const handleOwnCardClick = useCallback(
    (handIndex: number) => {
      if (game.phase === 'peek-start') {
        if (!canPickStartPeek || startPeekIndices.includes(handIndex)) return;
        sound.cardFlip();
        setStartPeekIndices((prev) =>
          prev.length < requiredStartPeeks && !prev.includes(handIndex)
            ? [...prev, handIndex]
            : prev,
        );
        return;
      }

      if (!canPickOwnCard) return;
      if (game.turnStep === 'choose-action') {
        if (pickingCenterReplace) {
          setPickingCenterReplace(false);
          void runAction(() =>
            onAction({ type: 'replace-from-center', handIndex }),
          );
        } else {
          // Sequential replicate engine handles flip -> hold -> chime+fly OR buzzer+flip-back+penalty-fly
          void runAction(() => onAction({ type: 'replicate', handIndex }));
        }
        return;
      }
      if (game.turnStep === 'deciding-drawn') {
        void runAction(() =>
          onAction({ type: 'replace-from-draw', handIndex }),
        );
        return;
      }
      if (game.turnStep === 'action-spy-own') {
        sound.cardFlip();
        setOptimisticOwnPeek({ turnCount: game.turnCount, indices: [handIndex] });
        void runAction(() => onAction({ type: 'spy-own', handIndex }));
        return;
      }
      if (game.turnStep === 'action-eye-master-own') {
        sound.cardFlip();
        setOptimisticOwnPeek((prev) => {
          const base =
            prev && prev.turnCount === game.turnCount ? prev.indices : [];
          return {
            turnCount: game.turnCount,
            indices: base.includes(handIndex) ? base : [...base, handIndex],
          };
        });
        void runAction(() =>
          onAction({
            type: 'eye-master-pick',
            targetPlayerId: currentPlayerId,
            cardIndex: handIndex,
          }),
        );
        return;
      }
      if (game.turnStep === 'action-swap-own') {
        sound.click();
        void runAction(() => onAction({ type: 'swap-pick-own', handIndex }));
        return;
      }
      if (game.turnStep === 'action-give-own') {
        sound.click();
        void runAction(() => onAction({ type: 'give-pick-own', handIndex }));
        return;
      }
      if (game.turnStep === 'action-replica-discard') {
        void runAction(() => onAction({ type: 'replica-discard', handIndex }));
        return;
      }
      if (game.turnStep === 'action-see-swap-peek') {
        sound.cardFlip();
        setOptimisticOwnPeek({ turnCount: game.turnCount, indices: [handIndex] });
        void runAction(() =>
          onAction({
            type: 'see-swap-peek',
            targetPlayerId: currentPlayerId,
            cardIndex: handIndex,
          }),
        );
        return;
      }
      if (game.turnStep === 'action-see-swap-second') {
        if (
          game.seeSwapFirstTarget?.ownerId === currentPlayerId &&
          game.seeSwapFirstTarget.cardIndex === handIndex
        ) {
          return;
        }
        void runAction(() =>
          onAction({
            type: 'see-swap-second',
            targetPlayerId: currentPlayerId,
            cardIndex: handIndex,
          }),
        );
      }
    },
    [
      game.phase,
      game.turnCount,
      canPickStartPeek,
      startPeekIndices,
      requiredStartPeeks,
      canPickOwnCard,
      game.turnStep,
      game.seeSwapFirstTarget,
      pickingCenterReplace,
      currentPlayerId,
      onAction,
      runAction,
    ],
  );

  const guidanceText = useMemo(() => {
    if (game.phase === 'peek-start') {
      if (myReadyFlag) {
        return `أنت مستعد! بانتظار بقية اللاعبين (${timerState.sec} ث)...`;
      }
      if (startPeekIndices.length === 0) {
        return `اختر أي كارتين من أوراقك لكشفهما (${startPeekIndices.length}/${requiredStartPeeks})`;
      }
      if (startPeekIndices.length < requiredStartPeeks) {
        return `اختر كرتاً ثانياً لكشفه وحفظه (${startPeekIndices.length}/${requiredStartPeeks})`;
      }
      return 'احفظ الكرتين جيداً ثم اضغط «مستعد» لبدء اللعب!';
    }
    if (game.phase === 'thief-guess') {
      if (game.skruCalledBy === currentPlayerId) {
        return 'يوجد «حرامي»! خمّن من يحمله.';
      }
      return `بانتظار تخمين ${getPlayerName(game.skruCalledBy ?? '')}...`;
    }
    if (game.phase !== 'playing') return '';

    if (!isMyTurn) {
      const activeName = getPlayerName(game.turnPlayerId);
      if (game.turnStep === 'deciding-drawn') {
        return `${activeName} سحب كرتاً ويفكّر...`;
      }
      if (game.turnStep === 'viewing-peek') {
        return `${activeName} يعاين كرتاً سراً...`;
      }
      if (game.turnStep.startsWith('action-')) {
        return `${activeName} ينفّذ أمر الكرت الخاص...`;
      }
      return `دور ${activeName}`;
    }

    if (game.turnStep === 'choose-action') {
      if (pickingCenterReplace) {
        return 'اضغط كرتاً من يدك لاستبداله بكرت الوسط';
      }
      return 'دورك! اسحب من الكومة، أو بدّل بالوسط، أو طابق كرتك';
    }
    if (game.turnStep === 'deciding-drawn') {
      return 'اضغط كرتاً من يدك للاستبدال، أو اضغط الوسط للرمي';
    }
    if (game.turnStep === 'action-spy-own') {
      return 'اختر كرتاً من أوراقك لكشفه سراً';
    }
    if (game.turnStep === 'action-spy-other') {
      return 'اختر كرتاً من أوراق أي لاعب آخر لكشفه سراً';
    }
    if (game.turnStep === 'action-eye-master-choice') {
      return 'كعب داير! اختر كشف ٢ من ورقك أو ١ من كل لاعب';
    }
    if (game.turnStep === 'action-eye-master-own') {
      const left = Math.max(
        1,
        Math.min(2, myHand.length) - game.eyeMasterPickedTargets.length,
      );
      return `كعب داير: اختر ${left === 2 ? 'كرتين' : 'كرتاً آخر'} من ورقك`;
    }
    if (game.turnStep === 'action-eye-master-others') {
      const othersCount = opponents.filter(
        (id) => (game.hands[id]?.length ?? 0) > 0,
      ).length;
      const pickedCount = game.eyeMasterPickedTargets.length;
      return `كعب داير: اختر كرتاً من كل لاعب (${pickedCount}/${othersCount})`;
    }
    if (game.turnStep === 'action-swap-own') {
      return 'خد وهات (١/٢): اختر كرتاً من يدك للتبديل سراً';
    }
    if (game.turnStep === 'action-swap-other') {
      return 'خد وهات (٢/٢): اختر كرتاً من لاعب آخر للتبديل';
    }
    if (game.turnStep === 'action-give-own') {
      return 'خد بس (١/٢): اختر كرتاً من يدك لتزرعه عند لاعب آخر';
    }
    if (game.turnStep === 'action-give-target') {
      return 'خد بس (٢/٢): اضغط أي لاعب لإعطائه الكرت بدون مقابل';
    }
    if (game.turnStep === 'action-replica-discard') {
      return 'بصرة: اختر كرتاً من يدك للتخلص منه مباشرة في الوسط';
    }
    if (game.turnStep === 'action-see-swap-peek') {
      return 'بص وبدل (١/٢): اختر أي كرت على الطاولة لكشفه سراً';
    }
    if (game.turnStep === 'action-see-swap-decide') {
      return 'بص وبدل: قرّر التبديل أو الاكتفاء بالمعاينة';
    }
    if (game.turnStep === 'action-see-swap-second') {
      return game.seeSwapMode === 'swap-own'
        ? 'بص وبدل (٢/٢): اختر كرتاً من يدك للتبديل'
        : 'بص وبدل (٢/٢): اختر كرتاً من لاعب آخر للتبديل';
    }
    if (game.turnStep === 'action-ala-kefak-choice') {
      return 'على كيفك! اختر أي أمر تريد تنفيذه الآن';
    }
    if (game.turnStep === 'viewing-peek') {
      return isPrivatePeekViewing ? 'معاينة سرية — سيُقلب الكرت تلقائياً' : '';
    }
    return 'دورك الآن';
  }, [
    game.phase,
    myReadyFlag,
    timerState.sec,
    startPeekIndices.length,
    requiredStartPeeks,
    game.skruCalledBy,
    game.turnPlayerId,
    game.turnStep,
    game.seeSwapMode,
    game.eyeMasterPickedTargets.length,
    game.hands,
    currentPlayerId,
    isMyTurn,
    isPrivatePeekViewing,
    pickingCenterReplace,
    myHand.length,
    opponents,
    getPlayerName,
  ]);

  const canCallSkru =
    game.phase === 'playing' &&
    isMyTurn &&
    game.turnStep === 'choose-action' &&
    !game.skruCalledBy &&
    game.turnCount >= SKRU_MIN_TURNS_FOR_CALL;

  const turnsUntilSkru = Math.max(0, SKRU_MIN_TURNS_FOR_CALL - game.turnCount);

  // ---------- FINISHED PODIUM VIEW ----------
  if (game.phase === 'finished') {
    const sortedEntries: PodiumEntry[] = [...game.playerOrder]
      .sort(
        (a, b) =>
          (game.cumulativeScores[a] ?? 0) - (game.cumulativeScores[b] ?? 0),
      )
      .map((pid) => {
        const p = playerMap[pid] ?? room.players?.[pid];
        const tid = getPlayerTeam(pid);
        return {
          id: pid,
          name: tid
            ? `${p?.name ?? 'لاعب'} (${TEAM_STYLES[tid].shortLabel})`
            : p?.name ?? 'لاعب',
          avatarId: p?.avatarId ?? 'fox',
          score: game.cumulativeScores[pid] ?? 0,
          isBot: Boolean(p?.isBot),
        };
      });

    const champ = sortedEntries[0];
    const resolvedWinnerTeam: SkruTeamId | 'tie' | null = isTeamMode
      ? game.winnerTeamId ??
        (teamScores.A < teamScores.B
          ? 'A'
          : teamScores.B < teamScores.A
            ? 'B'
            : 'tie')
      : null;

    const finishedTitle = isTeamMode
      ? resolvedWinnerTeam === 'A'
        ? `فاز ${SKRU_TEAM_LABELS.A}!`
        : resolvedWinnerTeam === 'B'
          ? `فاز ${SKRU_TEAM_LABELS.B}!`
          : 'تعادل التيمين في سكرو!'
      : champ
        ? `بطل سكرو: ${champ.name}!`
        : 'انتهت لعبة سكرو!';

    const finishedSubtitle = isTeamMode
      ? `أقل مجموع نقاط للتيم يفوز · اكتملت ${game.totalRounds} جولات`
      : `أقل مجموع نقاط يفوز · اكتملت ${game.totalRounds} جولات`;

    return (
      <div
        dir="rtl"
        className="h-full min-h-0 flex flex-col overflow-y-auto px-3 sm:px-6 py-4 skru-felt-surface"
      >
        <div className="max-w-3xl w-full mx-auto flex flex-col gap-3 my-auto">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D1E35] hover:bg-[#142C4C] border border-[#D4B474]/30 text-xs font-bold text-slate-100 transition cursor-pointer"
            >
              <History className="w-4 h-4 text-[#E5C88B]" />
              <span>سجل الجولات ({game.roundHistory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D1E35] hover:bg-[#142C4C] border border-[#D4B474]/30 text-xs font-bold text-slate-100 transition cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#E5C88B]" />
              <span>كيف تلعب؟</span>
            </button>
          </div>

          {isTeamMode && (
            <div className="grid grid-cols-2 gap-2.5">
              {(['A', 'B'] as SkruTeamId[]).map((tid) => {
                const st = TEAM_STYLES[tid];
                const isWinner = resolvedWinnerTeam === tid;
                const members = game.playerOrder.filter(
                  (pid) => game.playerTeams?.[pid] === tid,
                );
                return (
                  <div
                    key={tid}
                    className={`rounded-2xl border p-3 flex flex-col gap-1.5 ${st.panel} ${
                      isWinner ? 'ring-2 ring-amber-400' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs sm:text-sm font-black inline-flex items-center gap-1.5 ${st.text}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                      {isWinner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-300">
                          <Crown className="w-3.5 h-3.5" />
                          الفائز
                        </span>
                      )}
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-white tabular-nums">
                      {teamScores[tid]}{' '}
                      <span className="text-xs font-bold text-stone-300">نقطة</span>
                    </div>
                    <div className="text-[11px] text-stone-300 font-semibold truncate">
                      {members.map((pid) => getPlayerName(pid)).join(' · ')}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <WinnerPodium
            title={finishedTitle}
            subtitle={finishedSubtitle}
            entries={sortedEntries}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            playAgainLabel="مباراة جديدة"
            lobbyLabel="العودة للّوبي"
            isBusy={isBusy}
            onPlayAgain={() => void runAction(() => onRestartGame())}
            onReturnToLobby={() => void runAction(() => onReturnToLobby())}
          />
        </div>

        {showHistoryModal && (
          <RoundHistoryModal
            game={game}
            getPlayerName={getPlayerName}
            onClose={() => setShowHistoryModal(false)}
          />
        )}
        {showRulesModal && (
          <HowToPlayModal onClose={() => setShowRulesModal(false)} />
        )}
      </div>
    );
  }

  // ---------- REFINED AVATAR WITH WARM GOLD ACTIVE-TURN AURA + OPTIONAL COUNTDOWN ----------
  const renderPlayerCircle = (
    pid: string,
    activeTurn: boolean,
    compact = false,
  ) => {
    const p = playerMap[pid];
    const avatar = getAvatarById(p?.avatarId ?? 'fox');
    const team = getPlayerTeam(pid);
    const isSkruPulsing = skruCallPulse?.callerId === pid;

    return (
      <span className="inline-flex items-center gap-1 shrink-0">
        <span
          className={`relative ${
            compact ? 'w-5 h-5 text-[11px]' : 'w-6 h-6 sm:w-7 sm:h-7 text-xs sm:text-sm'
          } rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
            avatar.bgClass
          } ${
            isSkruPulsing
              ? 'ring-2 ring-amber-300 shadow-[0_0_0_3px_rgba(220,38,38,0.55),0_0_16px_rgba(251,191,36,0.55)] scale-110'
              : activeTurn
              ? 'ring-2 ring-[#F3D89B] shadow-[0_0_0_3px_rgba(229,200,139,0.28),0_0_14px_rgba(229,200,139,0.45)] scale-105'
              : team
              ? TEAM_STYLES[team].ring
              : 'ring-1 ring-white/25'
          }`}
        >
          {isSkruPulsing && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-amber-300/85 animate-ping"
            />
          )}
          {avatar.imageUrl ? (
            <img
              src={avatar.imageUrl}
              alt={avatar.label}
              draggable={false}
              decoding="async"
              className={
                avatar.imageFit === 'cover'
                  ? 'w-full h-full rounded-full object-cover select-none pointer-events-none'
                  : 'w-[92%] h-[92%] rounded-full object-contain select-none pointer-events-none'
              }
            />
          ) : (
            avatar.emoji
          )}
        </span>
        {activeTurn && timerState.active && (
          <span
            className={`${
              compact ? 'min-w-[18px] h-4 px-1 text-[9.5px]' : 'min-w-[22px] h-5 px-1.5 text-[10.5px]'
            } rounded-md flex items-center justify-center font-black tabular-nums leading-none shadow-sm border ${
              timerState.urgent
                ? 'bg-rose-600 text-white border-rose-300/70'
                : 'bg-[#E5C88B] text-[#0B1729] border-[#FAF0D7]/70'
            }`}
          >
            {timerState.sec}
          </span>
        )}
      </span>
    );
  };

  // ---------- TOP RAIL OPPONENT SEAT (Single Row, Dedicated Grid Slot + Calm Gold Turn Highlight) ----------
  const renderTopOpponent = (oppId: string) => {
    const p = playerMap[oppId];
    const hand = game.hands[oppId] ?? [];
    const score = game.cumulativeScores[oppId] ?? 0;
    const oppTeam = getPlayerTeam(oppId);
    const isOppTurn = game.phase === 'playing' && game.turnPlayerId === oppId;
    const calledSkru = game.skruCalledBy === oppId;
    const targetable = canPickOpponentCard(oppId);
    const alreadyPickedByEyeMaster =
      game.turnStep === 'action-eye-master-others' &&
      game.eyeMasterPickedTargets.some((t) => t.ownerId === oppId);
    const tightOverlap = layoutMetrics.topTightOverlap || hand.length > 4;
    const compact = layoutMetrics.isUltraShort || layoutMetrics.isNarrowPortrait;

    return (
      <div
        key={oppId}
        ref={setAnchor(`player:${oppId}`)}
        className={`relative shrink-0 min-w-0 flex flex-col items-center gap-1 rounded-2xl px-1.5 py-1 transition-all duration-300 ${
          isOppTurn
            ? 'bg-[#E5C88B]/[0.1] ring-1 ring-[#E5C88B]/65 shadow-[0_0_22px_rgba(229,200,139,0.2)] translate-y-0.5'
            : 'ring-1 ring-transparent'
        }`}
      >
        <div
          dir="ltr"
          className={`flex flex-nowrap items-center justify-center ${
            tightOverlap ? '-space-x-1.5' : compact ? 'gap-0.5' : 'gap-1'
          }`}
        >
          {hand.length === 0 && pendingExtraSlot?.playerId !== oppId ? (
            game.turnStep === 'action-give-target' && targetable ? (
              <button
                type="button"
                onClick={() => handleOpponentCardClick(oppId, 0)}
                className="text-[9.5px] font-black text-stone-950 bg-amber-400 hover:bg-amber-300 px-2 py-1 rounded-md shadow cursor-pointer"
              >
                ازرع هنا
              </button>
            ) : (
              <span className="text-[9px] font-bold text-amber-200 px-2 py-1">
                بلا أوراق
              </span>
            )
          ) : (
            <>
              {hand.map((card, idx) => {
                const peeked = getPeekedCard(oppId, idx);
                const isRepSlot =
                  replicateReveal?.playerId === oppId &&
                  replicateReveal.cardIndex === idx;
                const cardTargetable = canPickOpponentCard(oppId, idx);
                const isSeeSwapFirst =
                  game.turnStep === 'action-see-swap-second' &&
                  game.seeSwapFirstTarget?.ownerId === oppId &&
                  game.seeSwapFirstTarget.cardIndex === idx;
                const isFlashing =
                  mismatchFlash?.playerId === oppId &&
                  mismatchFlash.cardIndex === idx;
                const isHiddenInFlight = hiddenSlots.includes(
                  `hand:${oppId}:${idx}`,
                );
                const shownCard = isRepSlot ? replicateReveal.card : peeked;
                const isFaceUp = isRepSlot
                  ? replicateReveal.faceUp
                  : Boolean(peeked);
                const isInPlacePeeked = !isRepSlot && Boolean(peeked);
                const spiedPublic = isSlotPubliclySpied(oppId, idx);
                return (
                  <div
                    key={`${oppId}_${idx}_${card.id}`}
                    ref={setAnchor(`hand:${oppId}:${idx}`)}
                    className={`inline-flex shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isInPlacePeeked
                        ? 'relative z-40 translate-y-2 scale-[1.22]'
                        : isRepSlot && isFaceUp
                        ? 'relative z-30 translate-y-1 scale-110'
                        : ''
                    } ${
                      isHiddenInFlight ? 'opacity-0 pointer-events-none' : ''
                    }`}
                  >
                    <SkruCardView
                      card={shownCard ?? null}
                      faceDown={!isFaceUp}
                      flipDurationMs={
                        isRepSlot
                          ? replicateReveal.flipDurationMs
                          : isInPlacePeeked
                          ? 900
                          : 850
                      }
                      size={layoutMetrics.topOppCardSize}
                      spiedPublic={spiedPublic}
                      selected={
                        isSeeSwapFirst ||
                        isInPlacePeeked ||
                        (isRepSlot && isFaceUp)
                      }
                      highlighted={cardTargetable}
                      mismatchFlash={isFlashing}
                      badge={
                        isRepSlot && replicateReveal.status === 'matched'
                          ? 'مطابقة ✓'
                          : null
                      }
                      badgeTone={
                        isRepSlot && replicateReveal.status === 'matched'
                          ? 'good'
                          : 'gold'
                      }
                      onClick={
                        cardTargetable
                          ? () => handleOpponentCardClick(oppId, idx)
                          : undefined
                      }
                      ariaLabel={`كرت ${idx + 1} للاعب ${getPlayerName(oppId)}`}
                    />
                  </div>
                );
              })}
              {pendingExtraSlot?.playerId === oppId && (
                <div
                  ref={setAnchor(`hand:${oppId}:${pendingExtraSlot.slotIndex}`)}
                  className={`${EMPTY_SLOT_CLASSES[layoutMetrics.topOppCardSize]} shrink-0 border-2 border-dashed ${
                    pendingExtraSlot.tone === 'warn'
                      ? 'border-rose-400/70 bg-rose-500/15'
                      : 'border-[#E5C88B]/70 bg-[#E5C88B]/10'
                  }`}
                />
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1 leading-none">
          {renderPlayerCircle(oppId, isOppTurn, compact)}
          <span
            className={`${
              compact ? 'text-[10px] max-w-[64px]' : 'text-[11px] sm:text-xs max-w-[92px]'
            } font-extrabold truncate drop-shadow ${
              isOppTurn ? 'text-[#F3D89B]' : 'text-slate-100'
            }`}
          >
            {getPlayerName(oppId)}
          </span>
          {oppTeam && (
            <span
              className={`text-[9px] font-black shrink-0 ${TEAM_STYLES[oppTeam].text}`}
            >
              {TEAM_STYLES[oppTeam].shortLabel}
            </span>
          )}
          {p?.isBot && !compact && (
            <Bot className="w-2.5 h-2.5 text-sky-200/75 shrink-0" />
          )}
          <span className="text-[9px] sm:text-[10px] font-black text-[#E5C88B] tabular-nums shrink-0">
            {score} ن
          </span>
          {calledSkru && (
            <span
              className={`relative inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#B91C1C] text-[8.5px] font-black text-white transition-all duration-300 ${
                skruCallPulse?.callerId === oppId
                  ? 'ring-2 ring-amber-300/90 shadow-[0_0_14px_rgba(220,38,38,0.75)] scale-110'
                  : ''
              }`}
            >
              {skruCallPulse?.callerId === oppId && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded bg-amber-300/45 animate-ping"
                />
              )}
              <Megaphone
                className={`w-2.5 h-2.5 relative ${
                  skruCallPulse?.callerId === oppId ? 'text-amber-200 animate-bounce' : ''
                }`}
              />
              <span className="relative">سكرو</span>
            </span>
          )}
          {alreadyPickedByEyeMaster && (
            <span className="inline-flex items-center px-1 py-0.5 rounded bg-emerald-500 text-[8.5px] font-black text-stone-950">
              <Check className="w-2.5 h-2.5" />
            </span>
          )}
        </div>
      </div>
    );
  };

  // ---------- SIDE RAIL OPPONENT SEAT (Rotated ±90deg, Mathematically Guaranteed Zero Clipping) ----------
  const renderSideOpponent = (oppId: string, side: 'right' | 'left') => {
    const p = playerMap[oppId];
    const hand = game.hands[oppId] ?? [];
    const score = game.cumulativeScores[oppId] ?? 0;
    const oppTeam = getPlayerTeam(oppId);
    const isOppTurn = game.phase === 'playing' && game.turnPlayerId === oppId;
    const calledSkru = game.skruCalledBy === oppId;
    const targetable = canPickOpponentCard(oppId);
    const alreadyPickedByEyeMaster =
      game.turnStep === 'action-eye-master-others' &&
      game.eyeMasterPickedTargets.some((t) => t.ownerId === oppId);

    const isRight = side === 'right';
    const cardRotClass = isRight ? '-rotate-90' : 'rotate-90';
    const tightOverlap = layoutMetrics.sideTightOverlap || hand.length > 4;
    const compact =
      layoutMetrics.isUltraShort ||
      layoutMetrics.sideOppCardSize === 'micro' ||
      layoutMetrics.sideVerticalStack;
    const stackedVertical = layoutMetrics.sideVerticalStack;

    const nameplateEl = (
      <div
        className={`flex flex-col items-center justify-center gap-0.5 ${
          stackedVertical
            ? 'w-[54px]'
            : compact
            ? 'w-[48px]'
            : 'w-[60px] sm:w-[74px]'
        }`}
      >
        {renderPlayerCircle(oppId, isOppTurn, compact)}
        <span
          className={`${
            compact ? 'text-[9.5px]' : 'text-[10.5px] sm:text-xs'
          } font-extrabold truncate max-w-full text-center leading-tight drop-shadow ${
            isOppTurn ? 'text-[#F3D89B]' : 'text-slate-100'
          }`}
        >
          {getPlayerName(oppId)}
        </span>
        <div className="flex items-center justify-center gap-0.5 text-[9px] font-black tabular-nums leading-none">
          {oppTeam && (
            <span className={TEAM_STYLES[oppTeam].text}>
              {TEAM_STYLES[oppTeam].shortLabel}
            </span>
          )}
          <span className="text-[#E5C88B]">{score} ن</span>
          {p?.isBot && !compact && (
            <Bot className="w-2.5 h-2.5 text-sky-200/75" />
          )}
        </div>
        {calledSkru && (
          <span
            className={`relative inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#B91C1C] text-[8px] font-black text-white transition-all duration-300 ${
              skruCallPulse?.callerId === oppId
                ? 'ring-2 ring-amber-300/90 shadow-[0_0_14px_rgba(220,38,38,0.75)] scale-110'
                : ''
            }`}
          >
            {skruCallPulse?.callerId === oppId && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded bg-amber-300/45 animate-ping"
              />
            )}
            <Megaphone
              className={`w-2 h-2 relative ${
                skruCallPulse?.callerId === oppId ? 'text-amber-200 animate-bounce' : ''
              }`}
            />
            <span className="relative">سكرو</span>
          </span>
        )}
        {alreadyPickedByEyeMaster && (
          <span className="inline-flex items-center px-1 py-0.5 rounded bg-emerald-500 text-[8px] font-black text-stone-950">
            <Check className="w-2.5 h-2.5" />
          </span>
        )}
      </div>
    );

    const cardColumnEl = (
      <div
        className={`flex flex-col flex-nowrap items-center justify-center ${
          tightOverlap
            ? '-space-y-1'
            : compact
            ? 'gap-[2px]'
            : 'gap-[3px]'
        }`}
      >
        {hand.length === 0 && pendingExtraSlot?.playerId !== oppId ? (
          game.turnStep === 'action-give-target' && targetable ? (
            <button
              type="button"
              onClick={() => handleOpponentCardClick(oppId, 0)}
              className="text-[9.5px] font-black text-stone-950 bg-amber-400 hover:bg-amber-300 px-2 py-1 rounded-md shadow cursor-pointer"
            >
              ازرع هنا
            </button>
          ) : (
            <span className="text-[9px] font-bold text-[#E5C88B] py-1">
              بلا أوراق
            </span>
          )
        ) : (
          <>
            {hand.map((card, idx) => {
              const peeked = getPeekedCard(oppId, idx);
              const isRepSlot =
                replicateReveal?.playerId === oppId &&
                replicateReveal.cardIndex === idx;
              const cardTargetable = canPickOpponentCard(oppId, idx);
              const isSeeSwapFirst =
                game.turnStep === 'action-see-swap-second' &&
                game.seeSwapFirstTarget?.ownerId === oppId &&
                game.seeSwapFirstTarget.cardIndex === idx;
              const isFlashing =
                mismatchFlash?.playerId === oppId &&
                mismatchFlash.cardIndex === idx;
              const isHiddenInFlight = hiddenSlots.includes(
                `hand:${oppId}:${idx}`,
              );
              const shownCard = isRepSlot ? replicateReveal.card : peeked;
              const isFaceUp = isRepSlot
                ? replicateReveal.faceUp
                : Boolean(peeked);
              const isInPlacePeeked = !isRepSlot && Boolean(peeked);
              const spiedPublic = isSlotPubliclySpied(oppId, idx);
              return (
                <div
                  key={`${oppId}_${idx}_${card.id}`}
                  ref={setAnchor(`hand:${oppId}:${idx}`)}
                  className={`${SIDE_SLOT_CLASSES[layoutMetrics.sideOppCardSize]} flex items-center justify-center shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isInPlacePeeked
                      ? `relative z-40 scale-[1.24] ${
                          isRight ? '-translate-x-2.5' : 'translate-x-2.5'
                        }`
                      : isRepSlot && isFaceUp
                      ? 'relative z-30 scale-110'
                      : ''
                  } ${
                    isHiddenInFlight ? 'opacity-0 pointer-events-none' : ''
                  }`}
                >
                  {/* Smoothly un-rotate upright when peeked in place so player reads it effortlessly */}
                  <div
                    className={`transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isInPlacePeeked ? 'rotate-0' : cardRotClass
                    }`}
                  >
                    <SkruCardView
                      card={shownCard ?? null}
                      faceDown={!isFaceUp}
                      flipDurationMs={
                        isRepSlot
                          ? replicateReveal.flipDurationMs
                          : isInPlacePeeked
                          ? 900
                          : 850
                      }
                      size={layoutMetrics.sideOppCardSize}
                      spiedPublic={spiedPublic}
                      selected={
                        isSeeSwapFirst ||
                        isInPlacePeeked ||
                        (isRepSlot && isFaceUp)
                      }
                      highlighted={cardTargetable}
                      mismatchFlash={isFlashing}
                      badge={
                        isRepSlot && replicateReveal.status === 'matched'
                          ? 'مطابقة ✓'
                          : null
                      }
                      badgeTone={
                        isRepSlot && replicateReveal.status === 'matched'
                          ? 'good'
                          : 'gold'
                      }
                      onClick={
                        cardTargetable
                          ? () => handleOpponentCardClick(oppId, idx)
                          : undefined
                      }
                      ariaLabel={`كرت ${idx + 1} للاعب ${getPlayerName(oppId)}`}
                    />
                  </div>
                </div>
              );
            })}
            {pendingExtraSlot?.playerId === oppId && (
              <div
                ref={setAnchor(`hand:${oppId}:${pendingExtraSlot.slotIndex}`)}
                className={`${SIDE_SLOT_CLASSES[layoutMetrics.sideOppCardSize]} flex items-center justify-center shrink-0`}
              >
                <div className={cardRotClass}>
                  <div
                    className={`${EMPTY_SLOT_CLASSES[layoutMetrics.sideOppCardSize]} border-2 border-dashed ${
                      pendingExtraSlot.tone === 'warn'
                        ? 'border-rose-400/70 bg-rose-500/15'
                        : 'border-[#E5C88B]/70 bg-[#E5C88B]/10'
                    }`}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );

    return (
      <div
        key={oppId}
        ref={setAnchor(`player:${oppId}`)}
        className={`relative shrink-0 flex items-center rounded-2xl px-1.5 py-1.5 transition-all duration-300 ${
          isOppTurn
            ? `bg-[#E5C88B]/[0.1] ring-1 ring-[#E5C88B]/65 shadow-[0_0_22px_rgba(229,200,139,0.2)] ${
                isRight ? '-translate-x-0.5' : 'translate-x-0.5'
              }`
            : 'ring-1 ring-transparent'
        } ${
          stackedVertical
            ? 'flex-col gap-1.5'
            : `${compact ? 'gap-1' : 'gap-1.5 sm:gap-2'} ${
                isRight ? 'flex-row' : 'flex-row-reverse'
              }`
        }`}
      >
        {stackedVertical ? (
          <>
            {nameplateEl}
            {cardColumnEl}
          </>
        ) : (
          <>
            {cardColumnEl}
            {nameplateEl}
          </>
        )}
      </div>
    );
  };

  // ---------- MAIN 100dvh CLASSIC FELT TABLETOP (STRICT NON-OVERLAPPING SPATIAL GRID) ----------
  const myReady = Boolean(game.peekReadyIds[currentPlayerId]);
  const readyCount = game.playerOrder.filter((id) => game.peekReadyIds[id]).length;

  const isThrownSpecial = Boolean(
    game.drawnCard && isSkruTriggerableCard(game.drawnCard),
  );

  const visibleDiscardTop = hideTopDiscard
    ? game.discardPile.length > 1
      ? game.discardPile[game.discardPile.length - 2]
      : null
    : centerCard;

  const canDrawFromDeck =
    isMyTurn &&
    game.phase === 'playing' &&
    game.turnStep === 'choose-action' &&
    game.deck.length > 0 &&
    !interactionLocked;

  const canTapCenterForReplace =
    isMyTurn &&
    game.phase === 'playing' &&
    game.turnStep === 'choose-action' &&
    Boolean(centerCard) &&
    !interactionLocked;

  const canTapCenterToThrow =
    isMyTurn &&
    game.phase === 'playing' &&
    game.turnStep === 'deciding-drawn' &&
    Boolean(game.drawnCard) &&
    !interactionLocked;

  const isOtherDrawing =
    !isMyTurn &&
    game.phase === 'playing' &&
    game.turnStep === 'deciding-drawn' &&
    Boolean(game.drawnCard);

  const myTeam = getPlayerTeam(currentPlayerId);
  const modeShortLabel =
    game.gameMode === 'thief'
      ? 'الحرامي'
      : game.gameMode === 'teams'
        ? 'صاحب صاحبه'
        : 'كلاسيك';

  const renderHudRight = () => (
    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <button
        type="button"
        onClick={() => setShowHistoryModal(true)}
        title={`الجولة ${game.roundNumber} من ${game.totalRounds} — ${SKRU_MODE_LABELS[game.gameMode]} — سجل النقاط`}
        aria-label={`الجولة ${game.roundNumber} من ${game.totalRounds}`}
        className={`${
          layoutMetrics.isUltraShort ? 'h-7 px-2' : 'h-8 sm:h-9 px-2.5 sm:px-3'
        } rounded-xl bg-[#0A1628]/92 hover:bg-[#132642] border border-[#D4B474]/45 inline-flex items-center justify-center gap-1 transition active:scale-95 cursor-pointer shadow whitespace-nowrap`}
      >
        <span className="text-xs sm:text-[13px] font-black text-[#F3D89B] leading-none tabular-nums">
          {game.roundNumber}
        </span>
        <span className="text-[10px] sm:text-[11px] font-bold text-[#D4B474]/75 leading-none tabular-nums">
          / {game.totalRounds}
        </span>
      </button>

      {isTeamMode ? (
        <button
          type="button"
          onClick={() => setShowHistoryModal(true)}
          className={`${
            layoutMetrics.isUltraShort ? 'h-7 px-2' : 'h-8 sm:h-9 px-2.5 sm:px-3'
          } rounded-xl bg-[#0A1628]/92 hover:bg-[#132642] border border-[#D4B474]/35 inline-flex items-center gap-1.5 text-[10.5px] sm:text-xs font-black tabular-nums cursor-pointer shadow whitespace-nowrap`}
          title="مجموع نقاط التيمات (الأقل يتصدر)"
        >
          <span className="text-sky-300">أزرق {teamScores.A}</span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="text-rose-300">أحمر {teamScores.B}</span>
        </button>
      ) : (
        !layoutMetrics.isUltraShort && (
          <span
            className="h-8 sm:h-9 px-3 rounded-xl bg-[#0A1628]/92 border border-[#D4B474]/35 inline-flex items-center justify-center text-[11px] sm:text-xs font-extrabold text-[#F5DFAA] whitespace-nowrap shadow"
            title={SKRU_MODE_LABELS[game.gameMode]}
          >
            {modeShortLabel}
          </span>
        )
      )}
    </div>
  );

  const renderHudLeft = () => (
    <div className="flex items-center gap-1.5 shrink-0">
      {isSmallScreen && (
        <button
          type="button"
          onClick={() => void requestLandscapeFullscreen()}
          className={`${
            layoutMetrics.isUltraShort ? 'w-7 h-7' : 'w-8 h-8'
          } rounded-xl bg-[#0A1628]/92 hover:bg-[#132642] border border-[#D4B474]/35 flex items-center justify-center text-[#E5C88B] transition active:scale-95 cursor-pointer shadow`}
          title="ملء الشاشة"
          aria-label="ملء الشاشة"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={() => setShowRulesModal(true)}
        className={`${
          layoutMetrics.isUltraShort ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'
        } rounded-xl bg-[#0A1628]/92 hover:bg-[#132642] border border-[#D4B474]/35 flex items-center justify-center text-[#E5C88B] transition active:scale-95 cursor-pointer shadow`}
        title="كيف تلعب سكرو؟"
        aria-label="كيف تلعب سكرو؟"
      >
        <HelpCircle className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div
      dir="rtl"
      className="relative h-full min-h-0 flex flex-col overflow-hidden select-none bg-[#16110E] p-1 sm:p-2 text-white"
    >
      {/* Classic Matte Deep-Navy Felt Card Table with Subtle Woven Pattern & Walnut/Brass Rail */}
      <div
        ref={tableRootRef}
        className="relative flex-1 min-h-0 grid grid-rows-[auto_1fr_auto_auto] overflow-hidden skru-felt-surface rounded-xl sm:rounded-2xl border-[3px] border-[#422E1E] ring-1 ring-inset ring-[#D4B474]/25 shadow-[inset_0_0_54px_rgba(3,9,18,0.62)]"
      >
        {/* Subtle Dark Rail Edge Vignettes */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-4 sm:h-6 bg-gradient-to-b from-[#040B16]/75 to-transparent z-0" />
        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-5 sm:h-7 bg-gradient-to-t from-[#040B16]/75 to-transparent z-0" />

        {/* Shared GPU 3D Single-Flight & Bot-Held Card Layer (LTR matching getBoundingClientRect) */}
        <div
          dir="ltr"
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
        >
          {/* Seamless opponent/bot held drawn card (connects draw flight -> throw/replace flight with zero jump) */}
          {botDrawnHold &&
            !hideBotDrawn &&
            game.phase === 'playing' &&
            game.turnStep === 'deciding-drawn' &&
            game.turnPlayerId === botDrawnHold.playerId && (
              <div
                style={{
                  transform: `translate3d(${
                    botDrawnHold.rect.x +
                    botDrawnHold.rect.w / 2 -
                    SKRU_CARD_DIMS[botDrawnHold.size].w / 2
                  }px, ${
                    botDrawnHold.rect.y +
                    botDrawnHold.rect.h / 2 -
                    SKRU_CARD_DIMS[botDrawnHold.size].h / 2
                  }px, 0px) rotate(-4deg) scale(0.92)`,
                }}
                className="pointer-events-none absolute top-0 left-0 z-20 will-change-transform"
              >
                <SkruCardView
                  faceDown
                  size={botDrawnHold.size}
                  className="shadow-[0_14px_26px_rgba(3,9,18,0.58)]"
                />
              </div>
            )}

          {flyingCards.map((item) => (
            <SingleFlightSprite
              key={item.id}
              item={item}
              onLanded={handleFlightLanded}
            />
          ))}
        </div>

        {/* ROW 1 — DEDICATED TOP DOCK (HUD corners + Evenly Spaced Top Opponents — ZERO Clipping) */}
        {layoutMetrics.isNarrowPortrait ? (
          <header
            className={`relative ${
              isPrivatePeekActive ? 'z-30' : 'z-10'
            } shrink-0 flex flex-col gap-1 px-2 pt-1.5 pb-0.5`}
          >
            <div className="flex items-center justify-between gap-2">
              {renderHudRight()}
              {renderHudLeft()}
            </div>
            {seatLayout.top.length > 0 && (
              <div className="w-full flex items-start justify-evenly gap-1.5">
                {seatLayout.top.map((oppId) => renderTopOpponent(oppId))}
              </div>
            )}
          </header>
        ) : (
          <header
            className={`relative ${
              isPrivatePeekActive ? 'z-30' : 'z-10'
            } shrink-0 grid grid-cols-[auto_1fr_auto] items-start gap-2 px-2 sm:px-3.5 pt-1.5 sm:pt-2 pb-0.5`}
          >
            <div className="justify-self-start">{renderHudRight()}</div>
            <div className="min-w-0 w-full flex items-start justify-evenly gap-2 sm:gap-5 lg:gap-8">
              {seatLayout.top.map((oppId) => renderTopOpponent(oppId))}
            </div>
            <div className="justify-self-end">{renderHudLeft()}</div>
          </header>
        )}

        {/* ROW 2 — DEDICATED MIDDLE ARENA: RIGHT RAIL + CENTER PILES + LEFT RAIL (Zero Prompt Crowding!) */}
        <main
          className={`relative ${
            isPrivatePeekActive ? 'z-20' : 'z-10'
          } min-h-0 grid grid-cols-[auto_1fr_auto] items-center gap-1.5 sm:gap-3.5 px-2 sm:px-4`}
        >
          {/* Right Edge Seat Slot */}
          <div className="shrink-0 flex items-center justify-center">
            {seatLayout.right.length > 0 &&
              renderSideOpponent(seatLayout.right[0], 'right')}
          </div>

          {/* Dedicated Center Felt Arena (Draw Pile + Deck Count + Discard Pile ONLY — Crisp Unclipped Labels) */}
          <div className="min-w-0 h-full flex flex-col items-center justify-center gap-1 sm:gap-1.5">
            {/* Skru Active Final-Turns Banner */}
            {game.skruCalledBy && game.phase === 'playing' && (
              <div className="px-2.5 py-0.5 rounded-lg bg-[#991B1B]/95 border border-[#E5C88B]/65 text-[10px] sm:text-[11px] font-black text-[#FEF3C7] flex items-center gap-1 shadow shrink-0">
                <Megaphone className="w-3 h-3 text-[#F3D89B] shrink-0" />
                <span className="truncate">
                  {getPlayerName(game.skruCalledBy)} نادى «سكرو!» — الدور الأخير
                </span>
              </div>
            )}

            {/* TWO SPACIOUS CENTER PILES */}
            <div
              className={`flex items-start justify-center shrink-0 ${
                layoutMetrics.isUltraShort
                  ? 'gap-3.5'
                  : layoutMetrics.isPortrait
                  ? 'gap-4'
                  : layoutMetrics.isShort
                  ? 'gap-5 sm:gap-8'
                  : 'gap-7 sm:gap-10 lg:gap-14'
              }`}
            >
              {/* DRAW PILE (+ Smooth 3D Flipped Drawn Card Preview & Deck Count) */}
              <div
                className={`flex items-center ${
                  layoutMetrics.isPortrait ? 'flex-col gap-0.5' : 'gap-2 sm:gap-2.5'
                }`}
              >
                <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                  <div ref={setAnchor('deck')} className="relative">
                    {/* Physical stacked deck thickness */}
                    {game.deck.length > 6 && (
                      <div className="pointer-events-none absolute top-[4px] -right-[3px] w-full h-full rounded-lg sm:rounded-xl bg-[#D8D3C8] border border-stone-500/70" />
                    )}
                    {game.deck.length > 2 && (
                      <div className="pointer-events-none absolute top-[2px] -right-[1.5px] w-full h-full rounded-lg sm:rounded-xl bg-[#ECE8DE] border border-stone-400/75" />
                    )}

                    {/* Drawn card lifts off deck and performs true 850ms 3D flip face-up */}
                    {isMyDrawnCardOnDeck && game.drawnCard && !hideDrawnOnDeck ? (
                      <div className="relative">
                        {game.deck.length > 0 && (
                          <div className="pointer-events-none absolute inset-0 opacity-90">
                            <SkruCardView
                              faceDown
                              size={layoutMetrics.centerCardSize}
                            />
                          </div>
                        )}
                        <motion.div
                          ref={setAnchor('drawn-card')}
                          key={game.drawnCard.id}
                          initial={{ y: 0, scale: 1, rotate: -2 }}
                          animate={{ y: -8, scale: 1.05, rotate: 0 }}
                          transition={{
                            duration: 0.85,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="relative z-10 will-change-transform"
                        >
                          <SkruCardView
                            card={game.drawnCard}
                            faceDown={!drawnCardFlipRevealed}
                            flipDurationMs={850}
                            size={layoutMetrics.centerCardSize}
                            selected
                            ariaLabel={`الكرت المسحوب: ${getSkruCardLabel(game.drawnCard)}`}
                          />
                        </motion.div>
                      </div>
                    ) : game.deck.length > 0 ? (
                      <div
                        className={`transition-transform duration-300 ${
                          isOtherDrawing ? '-translate-y-1.5 -rotate-3' : ''
                        }`}
                      >
                        <SkruCardView
                          faceDown
                          size={layoutMetrics.centerCardSize}
                          highlighted={canDrawFromDeck && !pickingCenterReplace}
                          disabled={!canDrawFromDeck}
                          onClick={
                            canDrawFromDeck
                              ? () => {
                                  setPickingCenterReplace(false);
                                  void runAction(() => onAction({ type: 'draw' }));
                                }
                              : undefined
                          }
                          ariaLabel="اضغط للسحب من الكومة"
                        />
                      </div>
                    ) : (
                      <div
                        className={`${EMPTY_SLOT_CLASSES[layoutMetrics.centerCardSize]} border-2 border-dashed border-white/25 flex items-center justify-center text-[10px] font-bold text-stone-300`}
                      >
                        فارغة
                      </div>
                    )}
                  </div>

                  {/* Compact Throw Action Directly Under Flipped Drawn Card */}
                  {isMyDrawnCardOnDeck && game.drawnCard && !hideDrawnOnDeck ? (
                    <button
                      type="button"
                      disabled={interactionLocked}
                      onClick={() => {
                        void runAction(() => onAction({ type: 'throw-drawn' }));
                      }}
                      title={`${getSkruCardLabel(game.drawnCard)} — ${getSkruCardShortHint(game.drawnCard)}`}
                      className="px-2 py-0.5 rounded-md bg-amber-400 hover:bg-amber-300 text-stone-950 text-[9.5px] sm:text-[11px] font-black shadow transition active:scale-95 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {isThrownSpecial ? 'ارمي وتفعيل' : 'ارمي الكرت'}
                    </button>
                  ) : (
                    <span
                      className={`text-[10px] sm:text-xs font-extrabold leading-snug pt-0.5 whitespace-nowrap shrink-0 ${
                        canDrawFromDeck && !pickingCenterReplace
                          ? 'text-[#F3D89B]'
                          : 'text-slate-100/90'
                      }`}
                    >
                      {canDrawFromDeck && !pickingCenterReplace
                        ? layoutMetrics.isPortrait
                          ? 'اسحب'
                          : 'اضغط للسحب'
                        : 'الكومة'}
                      {layoutMetrics.isPortrait ? ` (${game.deck.length})` : ''}
                    </span>
                  )}
                </div>

                {/* Deck Count Beside Draw Pile (Desktop / Landscape) */}
                {!layoutMetrics.isPortrait && (
                  <div className="flex flex-col items-center leading-tight tabular-nums text-white/95 drop-shadow shrink-0">
                    <span
                      className={`${
                        layoutMetrics.isUltraShort
                          ? 'text-xs'
                          : 'text-sm sm:text-base lg:text-lg'
                      } font-black`}
                    >
                      {game.deck.length}
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] font-bold text-slate-200/85 whitespace-nowrap">
                      متبقي
                    </span>
                  </div>
                )}
              </div>

              {/* CENTER DISCARD PILE */}
              <div className="flex flex-col items-center gap-0.5 sm:gap-1">
                <div ref={setAnchor('discard')} className="relative">
                  {game.discardPile.length > (hideTopDiscard ? 2 : 1) && (
                    <div className="pointer-events-none absolute inset-0 rounded-lg sm:rounded-xl bg-stone-200/85 border border-stone-400/70 -rotate-6 translate-y-0.5" />
                  )}
                  {visibleDiscardTop ? (
                    <SkruCardView
                      card={visibleDiscardTop}
                      size={layoutMetrics.centerCardSize}
                      selected={pickingCenterReplace || canTapCenterToThrow}
                      highlighted={canTapCenterForReplace && !pickingCenterReplace}
                      disabled={!canTapCenterForReplace && !canTapCenterToThrow}
                      onClick={
                        canTapCenterForReplace
                          ? () => {
                              sound.click();
                              setPickingCenterReplace((v) => !v);
                            }
                          : canTapCenterToThrow
                          ? () => {
                              void runAction(() =>
                                onAction({ type: 'throw-drawn' }),
                              );
                            }
                          : undefined
                      }
                      ariaLabel={
                        canTapCenterToThrow
                          ? 'اضغط هنا لرمي الكرت المسحوب'
                          : 'كرت الوسط'
                      }
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={!canTapCenterToThrow}
                      onClick={
                        canTapCenterToThrow
                          ? () => {
                              void runAction(() =>
                                onAction({ type: 'throw-drawn' }),
                              );
                            }
                          : undefined
                      }
                      className={`${EMPTY_SLOT_CLASSES[layoutMetrics.centerCardSize]} border-2 border-dashed flex items-center justify-center text-[10px] font-bold transition ${
                        canTapCenterToThrow
                          ? 'border-amber-300 bg-amber-500/20 text-amber-200 cursor-pointer hover:bg-amber-500/30'
                          : 'border-white/25 text-stone-300 cursor-default'
                      }`}
                    >
                      {canTapCenterToThrow ? 'ارمي هنا' : 'الوسط'}
                    </button>
                  )}
                </div>
                <span
                  className={`text-[10px] sm:text-xs font-extrabold leading-snug pt-0.5 whitespace-nowrap shrink-0 ${
                    canTapCenterToThrow || pickingCenterReplace
                      ? 'text-[#F3D89B]'
                      : 'text-slate-100/90'
                  }`}
                >
                  {canTapCenterToThrow
                    ? isThrownSpecial
                      ? 'ارمي وتفعيل'
                      : 'ارمي هنا'
                    : pickingCenterReplace
                    ? 'اختر من يدك'
                    : canTapCenterForReplace
                    ? layoutMetrics.isPortrait
                      ? 'تبديل'
                      : 'اضغط للتبديل'
                    : 'الوسط'}
                </span>
              </div>
            </div>
          </div>

          {/* Left Edge Seat Slot */}
          <div className="shrink-0 flex items-center justify-center">
            {seatLayout.left.length > 0 &&
              renderSideOpponent(seatLayout.left[0], 'left')}
          </div>
        </main>

        {/* ROW 3 — DEDICATED NON-OVERLAPPING CENTER PROMPT & INLINE CHOICE LANE (No redundant peek bar!) */}
        <section
          aria-live="polite"
          className="relative z-20 shrink-0 px-3 sm:px-5 py-1 flex items-center justify-center min-h-[28px]"
        >
          {isSeeSwapDeciding && game.seeSwapFirstTarget ? (
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-xl bg-[#0A182B]/95 border border-[#D4B474]/65 shadow-[0_6px_18px_rgba(3,9,18,0.55)] max-w-full">
              <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-[#F3D89B] whitespace-nowrap">
                <Eye className="w-3.5 h-3.5 text-[#D4B474] shrink-0" />
                <span>بص وبدل</span>
              </span>
              {game.seeSwapFirstTarget.ownerId !== currentPlayerId &&
                myHand.length > 0 && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      sound.click();
                      void runAction(() =>
                        onAction({ type: 'see-swap-choice', mode: 'swap-own' }),
                      );
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#E5C88B] hover:bg-[#F3D89B] text-[#0B1729] text-[10.5px] sm:text-xs font-black transition active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    تبديل مع يدك
                  </button>
                )}
              {opponents.some((pid) => {
                const hand = game.hands[pid] ?? [];
                if (pid === game.seeSwapFirstTarget?.ownerId) {
                  return hand.length > 1;
                }
                return hand.length > 0;
              }) && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    sound.click();
                    void runAction(() =>
                      onAction({ type: 'see-swap-choice', mode: 'swap-other' }),
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#16365C] hover:bg-[#1E4778] border border-sky-300/35 text-slate-100 text-[10.5px] sm:text-xs font-black transition active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  تبديل مع لاعب آخر
                </button>
              )}
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  sound.cardSlide();
                  void runAction(() =>
                    onAction({ type: 'see-swap-choice', mode: 'skip' }),
                  );
                }}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-[10.5px] sm:text-xs font-bold transition active:scale-95 cursor-pointer whitespace-nowrap"
              >
                بدون تبديل
              </button>
            </div>
          ) : isMyTurn && game.turnStep === 'action-eye-master-choice' ? (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-xl bg-[#0A182B]/95 border border-[#D4B474]/65 shadow-[0_6px_18px_rgba(3,9,18,0.55)] max-w-full">
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-black text-[#F3D89B] whitespace-nowrap">
                <Eye className="w-3.5 h-3.5 text-[#D4B474] shrink-0" />
                <span>كعب داير:</span>
              </span>
              <button
                type="button"
                disabled={isBusy || myHand.length === 0}
                onClick={() => {
                  sound.click();
                  void runAction(() =>
                    onAction({ type: 'eye-master-mode', mode: 'own2' }),
                  );
                }}
                className="px-3 py-1 rounded-lg bg-[#E5C88B] hover:bg-[#F3D89B] text-[#0B1729] text-[10.5px] sm:text-xs font-black transition active:scale-95 disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                كشف ٢ من ورقك
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  sound.click();
                  void runAction(() =>
                    onAction({ type: 'eye-master-mode', mode: 'others1' }),
                  );
                }}
                className="px-3 py-1 rounded-lg bg-[#16365C] hover:bg-[#1E4778] border border-sky-300/35 text-slate-100 text-[10.5px] sm:text-xs font-black transition active:scale-95 disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                كشف ١ من كل لاعب
              </button>
            </div>
          ) : (
            <div className="max-w-xl w-full text-center flex flex-col items-center justify-center gap-0.5 px-2">
              {guidanceText && (
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 max-w-full">
                  {isMyTurn &&
                    (game.turnStep === 'action-spy-own' ||
                      game.turnStep === 'action-spy-other') && (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B192C]/95 border border-[#D4B474]/60 text-[10px] font-black text-[#F3D89B] whitespace-nowrap">
                        <Eye className="w-3 h-3 text-[#D4B474]" />
                        {game.turnStep === 'action-spy-own'
                          ? 'بص في ورقتك'
                          : 'بص في ورقة غيرك'}
                      </span>
                    )}
                  <p
                    className={`${
                      layoutMetrics.isUltraShort
                        ? 'text-[10.5px]'
                        : 'text-[11px] sm:text-xs'
                    } font-extrabold text-[#F5DFAA] leading-snug text-center drop-shadow`}
                  >
                    {guidanceText}
                  </p>
                </div>
              )}
              {game.lastEvent &&
                !layoutMetrics.isShort &&
                !layoutMetrics.isPortrait &&
                game.phase !== 'peek-start' &&
                !isPrivatePeekViewing && (
                  <p
                    className={`text-[10px] sm:text-[11px] font-semibold leading-tight text-center ${
                      game.lastEvent.tone === 'warn'
                        ? 'text-rose-200'
                        : game.lastEvent.tone === 'good'
                        ? 'text-emerald-200'
                        : game.lastEvent.tone === 'special'
                        ? 'text-[#E5C88B]'
                        : 'text-slate-200/80'
                    }`}
                  >
                    {game.lastEvent.message}
                  </p>
                )}
            </div>
          )}
        </section>

        {/* ROW 4 — DEDICATED BOTTOM DOCK: ENLARGED LOCAL HAND + ZERO-OVERLAP NAMEPLATE & MEGAPHONE / READY */}
        <footer
          className={`relative ${
            isPrivatePeekActive ? 'z-30' : 'z-20'
          } shrink-0 px-2 sm:px-5 pb-2 sm:pb-3 pt-1`}
        >
          <div
            ref={setAnchor(`player:${currentPlayerId}`)}
            className={`w-full max-w-4xl mx-auto flex flex-col items-center ${
              layoutMetrics.isPortrait ? 'gap-2.5' : 'gap-2'
            }`}
          >
            {/* Desktop / Landscape Nameplate ABOVE hand with generous badge clearance */}
            {!layoutMetrics.isPortrait && (
              <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-slate-100 leading-none drop-shadow pb-0.5">
                {renderPlayerCircle(
                  currentPlayerId,
                  game.phase === 'peek-start' ||
                    (game.phase === 'playing' && isMyTurn),
                  layoutMetrics.isUltraShort,
                )}
                <span
                  className={`font-black truncate max-w-[140px] ${
                    isMyTurn && game.phase === 'playing'
                      ? 'text-[#F3D89B]'
                      : 'text-white'
                  }`}
                >
                  {getPlayerName(currentPlayerId)} (أنت)
                </span>
                {isMyTurn && game.phase === 'playing' && (
                  <>
                    <span aria-hidden="true" className="text-[#E5C88B]/60">
                      ·
                    </span>
                    <span className="font-black text-[#F3D89B]">دورك</span>
                  </>
                )}
                {myTeam && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className={`font-black ${TEAM_STYLES[myTeam].text}`}>
                      {TEAM_STYLES[myTeam].shortLabel}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="font-black text-[#E5C88B] tabular-nums">
                  {game.cumulativeScores[currentPlayerId] ?? 0} ن
                </span>
                {game.skruCalledBy === currentPlayerId && game.phase === 'playing' && (
                  <span
                    className={`relative inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#B91C1C] text-[9px] font-black text-white transition-all duration-300 ${
                      skruCallPulse?.callerId === currentPlayerId
                        ? 'ring-2 ring-amber-300/90 shadow-[0_0_14px_rgba(220,38,38,0.75)] scale-110'
                        : ''
                    }`}
                  >
                    {skruCallPulse?.callerId === currentPlayerId && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded bg-amber-300/45 animate-ping"
                      />
                    )}
                    <Megaphone
                      className={`w-2.5 h-2.5 relative ${
                        skruCallPulse?.callerId === currentPlayerId
                          ? 'text-amber-200 animate-bounce'
                          : ''
                      }`}
                    />
                    <span className="relative">سكرو</span>
                  </span>
                )}
              </div>
            )}

            {/* Single-Row Enlarged Local Cards (+ Warm Gold Active-Turn Hand Glow & Side Megaphone/Ready) */}
            <div className="w-full flex items-center justify-center gap-2.5 sm:gap-4 pt-2">
              <div
                dir="ltr"
                className={`flex flex-nowrap items-center justify-center rounded-2xl transition-all duration-300 ${
                  isMyTurn && game.phase === 'playing'
                    ? 'px-2.5 sm:px-3.5 py-1.5 bg-[#E5C88B]/[0.08] ring-1 ring-[#E5C88B]/60 shadow-[0_0_26px_rgba(229,200,139,0.18)] -translate-y-0.5'
                    : 'px-1.5 py-1 ring-1 ring-transparent'
                } ${
                  layoutMetrics.tightLocalOverlap
                    ? '-space-x-2'
                    : layoutMetrics.isUltraShort || layoutMetrics.isPortrait
                    ? 'gap-1.5'
                    : 'gap-2 sm:gap-3 lg:gap-3.5'
                }`}
              >
                {myHand.length === 0 &&
                pendingExtraSlot?.playerId !== currentPlayerId ? (
                  <div className="py-2 text-xs font-extrabold text-[#F3D89B]">
                    يدك فارغة (٠ نقاط)!
                  </div>
                ) : (
                  <>
                    {myHand.map((card, idx) => {
                      const isStartPeekPicked =
                        game.phase === 'peek-start' &&
                        startPeekIndices.includes(idx);
                      const isStartPeekVisible = isStartPeekPicked;
                      const peeked = getPeekedCard(currentPlayerId, idx);
                      const isRepSlot =
                        replicateReveal?.playerId === currentPlayerId &&
                        replicateReveal.cardIndex === idx;
                      const showFace = isRepSlot
                        ? replicateReveal.faceUp
                        : isStartPeekVisible || Boolean(peeked);
                      const faceCard = isRepSlot
                        ? replicateReveal.card
                        : showFace
                        ? peeked ?? card
                        : null;
                      const isHiddenInFlight = hiddenSlots.includes(
                        `hand:${currentPlayerId}:${idx}`,
                      );
                      const isSwapPicked =
                        game.turnStep === 'action-swap-other' &&
                        game.swapSelectedOwnIndex === idx;
                      const isGivePicked =
                        game.turnStep === 'action-give-target' &&
                        game.giveSelectedOwnIndex === idx;
                      const isSeeSwapFirst =
                        game.turnStep === 'action-see-swap-second' &&
                        game.seeSwapFirstTarget?.ownerId === currentPlayerId &&
                        game.seeSwapFirstTarget.cardIndex === idx;
                      const isEyeMasterPicked =
                        game.turnStep === 'action-eye-master-own' &&
                        game.eyeMasterPickedTargets.some(
                          (t) =>
                            t.ownerId === currentPlayerId && t.cardIndex === idx,
                        );
                      const isFlashing =
                        mismatchFlash?.playerId === currentPlayerId &&
                        mismatchFlash.cardIndex === idx;

                      const startPeekCardClickable =
                        canPickStartPeek && !isStartPeekPicked;
                      const playCardClickable =
                        canPickOwnCard &&
                        !isSeeSwapFirst &&
                        !(
                          game.turnStep === 'action-eye-master-own' &&
                          isEyeMasterPicked
                        );
                      const isInPlacePeeked = !isRepSlot && Boolean(peeked);
                      const cardClickable =
                        startPeekCardClickable || playCardClickable;
                      const spiedPublic = isSlotPubliclySpied(
                        currentPlayerId,
                        idx,
                      );

                      return (
                        <div
                          key={`me_${idx}_${card.id}`}
                          ref={setAnchor(`hand:${currentPlayerId}:${idx}`)}
                          className={`inline-flex shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isInPlacePeeked
                              ? '-translate-y-1.5 scale-[1.04] z-30'
                              : isStartPeekVisible || (isRepSlot && showFace)
                              ? '-translate-y-1 scale-[1.02] z-10'
                              : ''
                          } ${isHiddenInFlight ? 'opacity-0 pointer-events-none' : ''}`}
                        >
                          <SkruCardView
                            card={faceCard}
                            faceDown={!showFace}
                            flipDurationMs={
                              isRepSlot
                                ? replicateReveal.flipDurationMs
                                : 400
                            }
                            size={layoutMetrics.localCardSize}
                            memorySeen={myKnownOwnSet.has(idx)}
                            spiedPublic={spiedPublic}
                            selected={
                              isStartPeekVisible ||
                              isInPlacePeeked ||
                              (isRepSlot && showFace) ||
                              isSwapPicked ||
                              isGivePicked ||
                              isSeeSwapFirst ||
                              isEyeMasterPicked
                            }
                            highlighted={
                              startPeekCardClickable ||
                              (playCardClickable &&
                                (pickingCenterReplace ||
                                  game.turnStep !== 'choose-action'))
                            }
                            mismatchFlash={isFlashing}
                            badge={
                              isRepSlot && replicateReveal.status === 'matched'
                                ? 'مطابقة ✓'
                                : isStartPeekVisible
                                ? 'احفظه'
                                : isSwapPicked
                                ? 'للتبديل'
                                : isGivePicked
                                ? 'للزرع'
                                : isSeeSwapFirst
                                ? 'مكشوف'
                                : isEyeMasterPicked
                                ? 'تم'
                                : null
                            }
                            badgeTone={
                              isRepSlot && replicateReveal.status === 'matched'
                                ? 'good'
                                : 'gold'
                            }
                            disabled={!cardClickable}
                            onClick={
                              cardClickable
                                ? () => handleOwnCardClick(idx)
                                : undefined
                            }
                            ariaLabel={`كرتك رقم ${idx + 1}`}
                          />
                        </div>
                      );
                    })}
                    {pendingExtraSlot?.playerId === currentPlayerId && (
                      <div
                        ref={setAnchor(
                          `hand:${currentPlayerId}:${pendingExtraSlot.slotIndex}`,
                        )}
                        className={`${EMPTY_SLOT_CLASSES[layoutMetrics.localCardSize]} shrink-0 border-2 border-dashed ${
                          pendingExtraSlot.tone === 'warn'
                            ? 'border-rose-400/75 bg-rose-500/15'
                            : 'border-amber-300/75 bg-amber-400/10'
                        }`}
                      />
                    )}
                  </>
                )}
              </div>

              {/* Desktop / Landscape Side Megaphone (بوق) "SKRU" & "مستعد" Button */}
              {!layoutMetrics.isPortrait && (
                <>
                  {game.phase === 'playing' && amInGame && (
                    <div className="shrink-0">
                      {!game.skruCalledBy ? (
                        <button
                          type="button"
                          disabled={interactionLocked || !canCallSkru}
                          onClick={() => {
                            localSkruHornKeyRef.current = `${game.roundNumber}:${currentPlayerId}`;
                            sound.skruHorn();
                            triggerSkruCallerPulse(
                              `local_${game.roundNumber}_${Date.now()}`,
                              currentPlayerId,
                            );
                            void runAction(() => onAction({ type: 'call-skru' }));
                          }}
                          title={
                            canCallSkru
                              ? game.gameMode === 'thief' && myAllOwnPeeked
                                ? 'إعلان سكرو! لقد كشفت كل أوراقك — لن يستطيع الحرامي سرقة سكورك وسيأخذ +١٠ عقوبة!'
                                : 'إعلان سكرو! تتخطى دورك ويحصل كل لاعب على دور أخير'
                              : turnsUntilSkru > 0
                              ? `متاح بعد ${turnsUntilSkru} أدوار`
                              : !isMyTurn
                              ? 'يمكن إعلان سكرو في دورك فقط'
                              : 'متاح في بداية دورك فقط'
                          }
                          aria-label="إعلان سكرو"
                          className={`${
                            layoutMetrics.isUltraShort
                              ? 'w-12 py-1.5 px-1'
                              : 'w-14 sm:w-16 py-2 px-1.5'
                          } rounded-xl border flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                            canCallSkru
                              ? 'bg-[#B91C1C] hover:bg-[#DC2626] border-[#E5C88B]/85 text-white shadow-[0_4px_14px_rgba(3,9,18,0.5)] cursor-pointer'
                              : 'bg-[#0B1729]/90 border-white/15 text-slate-400 opacity-75 cursor-not-allowed'
                          }`}
                        >
                          <Megaphone
                            className={`${
                              layoutMetrics.isUltraShort
                                ? 'w-4 h-4'
                                : 'w-5 h-5 sm:w-6 sm:h-6'
                            } ${canCallSkru ? 'text-amber-200' : 'text-stone-400'}`}
                          />
                          <span className="text-[9.5px] sm:text-[10.5px] font-black leading-none tabular-nums whitespace-nowrap">
                            {turnsUntilSkru > 0
                              ? `سكرو (${turnsUntilSkru})`
                              : 'سكرو!'}
                          </span>
                        </button>
                      ) : (
                        <div
                          className={`${
                            layoutMetrics.isUltraShort
                              ? 'w-12 py-1.5 px-1'
                              : 'w-14 sm:w-16 py-2 px-1.5'
                          } rounded-xl bg-[#7F1D1D]/90 border border-amber-300/55 flex flex-col items-center justify-center gap-0.5 text-amber-100`}
                        >
                          <Megaphone className="w-4 h-4 text-amber-300" />
                          <span className="text-[9px] font-black leading-none whitespace-nowrap">
                            {game.skruCalledBy === currentPlayerId ? 'ناديت' : 'أخير'}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {game.phase === 'peek-start' &&
                    (myReady || hasPickedAllStartPeeks) && (
                      <div className="shrink-0 flex flex-col items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy || myReady}
                          onClick={() => {
                            sound.click();
                            const pickedSnapshot = [...startPeekIndices];
                            void runAction(async () => {
                              if (pickedSnapshot.length > 0) {
                                await onAction({
                                  type: 'record-start-peek',
                                  handIndices: pickedSnapshot,
                                });
                              }
                              await onReadyPeek(false);
                            });
                          }}
                          className={`inline-flex items-center justify-center gap-1 px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-black transition active:scale-95 whitespace-nowrap shadow ${
                            myReady
                              ? 'bg-emerald-700/80 border border-emerald-300/60 text-emerald-100 cursor-default'
                              : 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer ring-2 ring-amber-200/70'
                          }`}
                        >
                          {myReady ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span className="tabular-nums">
                                مستعد ({readyCount}/{game.playerOrder.length})
                              </span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 fill-current" />
                              <span>مستعد</span>
                            </>
                          )}
                        </button>
                        {isHost &&
                          myReady &&
                          readyCount < game.playerOrder.length && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void runAction(() => onReadyPeek(true))}
                              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-[9.5px] font-bold text-stone-200 transition cursor-pointer whitespace-nowrap"
                            >
                              بدء فوري
                            </button>
                          )}
                      </div>
                    )}
                </>
              )}
            </div>

            {/* Portrait Mobile Bottom Bar BELOW Hand Cards (Matches Reference Proportions & Clears Chat!) */}
            {layoutMetrics.isPortrait && (
              <div className="w-full flex items-center justify-between gap-2 px-1.5 pt-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  {renderPlayerCircle(
                    currentPlayerId,
                    game.phase === 'peek-start' ||
                      (game.phase === 'playing' && isMyTurn),
                    false,
                  )}
                  <div className="flex flex-col items-start leading-tight min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-xs font-black truncate max-w-[125px] ${
                          isMyTurn && game.phase === 'playing'
                            ? 'text-[#F3D89B]'
                            : 'text-white'
                        }`}
                      >
                        {getPlayerName(currentPlayerId)} (أنت)
                      </span>
                      {isMyTurn && game.phase === 'playing' && (
                        <span className="text-[10px] font-black text-[#F3D89B] shrink-0">
                          · دورك
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-300">
                      {myTeam && (
                        <span className={`font-black ${TEAM_STYLES[myTeam].text}`}>
                          {TEAM_STYLES[myTeam].shortLabel}
                        </span>
                      )}
                      <span className="font-black text-[#E5C88B] tabular-nums">
                        {game.cumulativeScores[currentPlayerId] ?? 0} ن
                      </span>
                    </div>
                  </div>
                </div>

                {/* Portrait Action Slot (Megaphone SKRU or Ready Gate) */}
                {game.phase === 'playing' && amInGame && (
                  <div className="shrink-0">
                    {!game.skruCalledBy ? (
                      <button
                        type="button"
                        disabled={interactionLocked || !canCallSkru}
                        onClick={() => {
                          localSkruHornKeyRef.current = `${game.roundNumber}:${currentPlayerId}`;
                          sound.skruHorn();
                          triggerSkruCallerPulse(
                            `local_${game.roundNumber}_${Date.now()}`,
                            currentPlayerId,
                          );
                          void runAction(() => onAction({ type: 'call-skru' }));
                        }}
                        aria-label="إعلان سكرو"
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-black transition active:scale-95 whitespace-nowrap ${
                          canCallSkru
                            ? 'bg-[#B91C1C] hover:bg-[#DC2626] border-[#E5C88B]/85 text-white shadow cursor-pointer'
                            : 'bg-[#0B1729]/90 border-white/15 text-slate-400 opacity-75 cursor-not-allowed'
                        }`}
                      >
                        <Megaphone
                          className={`w-4 h-4 ${
                            canCallSkru ? 'text-amber-200' : 'text-stone-400'
                          }`}
                        />
                        <span className="tabular-nums">
                          {turnsUntilSkru > 0
                            ? `سكرو (${turnsUntilSkru})`
                            : 'سكرو!'}
                        </span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#7F1D1D]/90 border border-amber-300/55 text-[10.5px] font-black text-amber-100 whitespace-nowrap">
                        <Megaphone className="w-3.5 h-3.5 text-amber-300" />
                        <span>
                          {game.skruCalledBy === currentPlayerId ? 'ناديت' : 'أخير'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {game.phase === 'peek-start' &&
                  (myReady || hasPickedAllStartPeeks) && (
                    <div className="shrink-0 flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy || myReady}
                        onClick={() => {
                          sound.click();
                          const pickedSnapshot = [...startPeekIndices];
                          void runAction(async () => {
                            if (pickedSnapshot.length > 0) {
                              await onAction({
                                type: 'record-start-peek',
                                handIndices: pickedSnapshot,
                              });
                            }
                            await onReadyPeek(false);
                          });
                        }}
                        className={`inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-black transition active:scale-95 whitespace-nowrap shadow ${
                          myReady
                            ? 'bg-emerald-700/80 border border-emerald-300/60 text-emerald-100 cursor-default'
                            : 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer ring-2 ring-amber-200/70'
                        }`}
                      >
                        {myReady ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span className="tabular-nums">
                              مستعد ({readyCount}/{game.playerOrder.length})
                            </span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>مستعد</span>
                          </>
                        )}
                      </button>
                      {isHost &&
                        myReady &&
                        readyCount < game.playerOrder.length && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void runAction(() => onReadyPeek(true))}
                            className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[10px] font-bold text-stone-200 transition cursor-pointer whitespace-nowrap"
                          >
                            بدء
                          </button>
                        )}
                    </div>
                  )}
              </div>
            )}
          </div>
        </footer>

        {/* LAMMA-STYLED "على كيفك" COMMAND PICKER MODAL (Peek & Kaab Dayer now run inline in place!) */}
        {isMyTurn && game.turnStep === 'action-ala-kefak-choice' && (
          <div className="absolute inset-0 z-30 bg-[#040B16]/65 backdrop-blur-[2px] flex items-center justify-center p-3">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl bg-[#0B192C] border border-[#D4B474]/65 px-4 py-3.5 flex flex-col items-center gap-3 shadow-2xl max-w-md w-full"
            >
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-[#F3D89B]">
                <Sparkles className="w-4 h-4 text-[#D4B474]" />
                <span>على كيفك — اختر الأمر المطلوب:</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full">
                {(
                  [
                    { id: 'spy-own', label: 'بص في ورقتك', sub: 'اكشف ١ من يدك' },
                    { id: 'spy-other', label: 'بص في ورقة غيرك', sub: 'اكشف ١ من خصمك' },
                    { id: 'swap', label: 'خد وهات', sub: 'تبديل أعمى' },
                    { id: 'kaab-dayer', label: 'كعب داير', sub: '١ من الكل أو ٢ منك' },
                    { id: 'basra', label: 'بصرة', sub: 'ارمي كرت من يدك' },
                    { id: 'see-and-swap', label: 'بص وبدل', sub: 'اكشف وبدّل أي كرتين' },
                    ...(isTeamMode
                      ? [
                          {
                            id: 'ping-pong' as SkruAlaKefakCommand,
                            label: 'بينج / بونج',
                            sub: 'مرّر الدور لصاحبك',
                          },
                        ]
                      : []),
                  ] as { id: SkruAlaKefakCommand; label: string; sub: string }[]
                ).map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      sound.click();
                      void runAction(() =>
                        onAction({ type: 'ala-kefak-select', command: cmd.id }),
                      );
                    }}
                    className="px-2.5 py-2 rounded-xl bg-[#11243E] hover:bg-[#E5C88B] border border-[#D4B474]/35 hover:border-[#F3D89B] text-right flex flex-col gap-0.5 transition active:scale-95 cursor-pointer group"
                  >
                    <span className="text-[11px] sm:text-xs font-black text-[#F5DFAA] group-hover:text-[#0B1729] leading-tight">
                      {cmd.label}
                    </span>
                    <span className="text-[9.5px] font-semibold text-slate-300 group-hover:text-[#1E334D] leading-tight">
                      {cmd.sub}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {/* Portrait & Landscape both work natively without any blocking rotation overlay */}

        {/* 4. THIEF GUESS OVERLAY (phase === 'thief-guess') */}
        {game.phase === 'thief-guess' && (
          <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-[#0D1A2D] border border-rose-500/50 p-5 shadow-2xl flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-rose-600/20 border border-rose-400/40 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    يوجد كرت «حرامي» على الطاولة!
                  </h3>
                  <p className="text-xs text-stone-300 font-semibold mt-0.5">
                    {game.skruCalledBy === currentPlayerId
                      ? 'خمّن من يحمل كرت الحرامي! إن أخطأت سيتبدّل ورقك معه ويحسب الحرامي ٠ نقاط.'
                      : `بانتظار ${getPlayerName(game.skruCalledBy ?? '')} لتخمين حامل كرت الحرامي...`}
                  </p>
                </div>
              </div>

              {game.skruCalledBy === currentPlayerId ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {game.playerOrder
                    .filter((pid) => pid !== currentPlayerId)
                    .map((pid) => {
                      const av = getAvatarById(playerMap[pid]?.avatarId ?? 'fox');
                      const tid = getPlayerTeam(pid);
                      return (
                        <button
                          key={pid}
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            sound.reveal();
                            void runAction(() =>
                              onAction({
                                type: 'guess-thief',
                                suspectPlayerId: pid,
                              }),
                            );
                          }}
                          className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-white/5 hover:bg-rose-500/20 border border-white/15 hover:border-rose-400/60 transition active:scale-95 text-right cursor-pointer"
                        >
                          <span
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 overflow-hidden ${av.bgClass} ${
                              tid ? TEAM_STYLES[tid].ring : ''
                            }`}
                          >
                            {av.imageUrl ? (
                              <img
                                src={av.imageUrl}
                                alt={av.label}
                                draggable={false}
                                decoding="async"
                                className={
                                  av.imageFit === 'cover'
                                    ? 'w-full h-full rounded-full object-cover select-none pointer-events-none'
                                    : 'w-[90%] h-[90%] object-contain select-none pointer-events-none'
                                }
                              />
                            ) : (
                              av.emoji
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-black text-white truncate">
                                {getPlayerName(pid)}
                              </span>
                              {tid && (
                                <span
                                  className={`text-[10px] font-black shrink-0 ${TEAM_STYLES[tid].text}`}
                                >
                                  {TEAM_STYLES[tid].shortLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-stone-400 font-semibold">
                              {(game.hands[pid] ?? []).length} أوراق
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              ) : (
                <div className="py-4 text-center text-xs font-bold text-amber-200">
                  جاري انتظار القرار...
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. ROUND REVEAL OVERLAY (phase === 'round-reveal') */}
        {game.phase === 'round-reveal' && game.lastRoundSummary && (
          <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
            <div className="w-full max-w-2xl max-h-[90dvh] rounded-2xl bg-[#0C1829] border border-[#D4B474]/35 shadow-2xl flex flex-col overflow-hidden">
              <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-white/10 bg-[#10223A] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-white">
                      نتائج الجولة {game.lastRoundSummary.roundNumber} من{' '}
                      {game.totalRounds}
                    </h3>
                    <p className="text-[11px] text-stone-300 font-semibold">
                      {isTeamMode
                        ? 'التيم صاحب أقل مجموع في الجولة يحصل على ٠ · الأقل إجمالياً يفوز'
                        : 'أقل مجموع يحصل على ٠ نقاط · صاحب أقل مجموع إجمالي يفوز'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(true)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>السجل</span>
                </button>
              </div>

              {isTeamMode && game.lastRoundSummary.teamBreakdown && (
                <div className="shrink-0 mx-4 mt-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    {(['A', 'B'] as SkruTeamId[]).map((tid) => {
                      const tb = game.lastRoundSummary?.teamBreakdown?.[tid];
                      if (!tb) return null;
                      const st = TEAM_STYLES[tid];
                      return (
                        <div
                          key={tid}
                          className={`rounded-xl border px-3 py-2 flex flex-col gap-1 ${st.panel} ${
                            tb.wonRound ? 'ring-1 ring-emerald-400' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`text-xs font-black inline-flex items-center gap-1.5 ${st.text}`}
                            >
                              <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                              {st.label}
                            </span>
                            <span className="text-[11px] font-black tabular-nums text-white">
                              {tb.wonRound ? 'فاز بالجولة (٠) ✓' : `+${tb.teamPoints}`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                            <span className="text-stone-300">
                              الجولة: {tb.roundSum}
                            </span>
                            <span className="text-amber-300">
                              الإجمالي: {teamScores[tid]}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {game.lastRoundSummary.skruCalledBy &&
                    typeof game.lastRoundSummary.callerTeamWasLowest ===
                      'boolean' && (
                      <div className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-amber-200 text-center">
                        {game.lastRoundSummary.callerTeamWasLowest
                          ? `تيم منادي سكرو (${getPlayerName(game.lastRoundSummary.skruCalledBy)}) حقق أقل مجموع في الجولة!`
                          : `تيم منادي سكرو (${getPlayerName(game.lastRoundSummary.skruCalledBy)}) لم يكن الأقل هذه الجولة`}
                      </div>
                    )}
                </div>
              )}

              {game.lastRoundSummary.thiefOutcome && (
                <div
                  className={`shrink-0 mx-4 mt-3 px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-2 ${
                    game.lastRoundSummary.thiefOutcome.forcedSkruNoSteal ||
                    game.lastRoundSummary.thiefOutcome.correctGuess
                      ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-200'
                      : 'bg-rose-950/60 border-rose-400/45 text-rose-200'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {game.lastRoundSummary.thiefOutcome.forcedSkruNoSteal
                      ? `كشف ${getPlayerName(game.lastRoundSummary.thiefOutcome.callerId)} كل أوراقه قبل إعلان سكرو — مُنع الحرامي من السرقة وأخذ حامله (+١٠ نقاط عقوبة)!`
                      : game.lastRoundSummary.thiefOutcome.correctGuess
                        ? `كشف ${getPlayerName(game.lastRoundSummary.thiefOutcome.callerId)} الحرامي (${getPlayerName(game.lastRoundSummary.thiefOutcome.guessedPlayerId)})! لم يتم التبديل وقيمة الحرامي ١٠ نقاط.`
                        : `أخطأ ${getPlayerName(game.lastRoundSummary.thiefOutcome.callerId)} في كشف الحرامي! سرق ${getPlayerName(game.lastRoundSummary.thiefOutcome.swappedWithId ?? '')} أوراق منادي سكرو وأصبح الحرامي = ٠ نقاط.`}
                  </span>
                </div>
              )}

              <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5">
                {[...game.playerOrder]
                  .sort(
                    (a, b) =>
                      (game.lastRoundSummary?.breakdown[a]?.roundPoints ?? 0) -
                      (game.lastRoundSummary?.breakdown[b]?.roundPoints ?? 0),
                  )
                  .map((pid) => {
                    const row = game.lastRoundSummary?.breakdown[pid];
                    if (!row) return null;
                    const av = getAvatarById(playerMap[pid]?.avatarId ?? 'fox');
                    const hand = game.hands[pid] ?? [];
                    const isCaller = game.lastRoundSummary?.skruCalledBy === pid;
                    const tid = row.teamId ?? getPlayerTeam(pid);

                    return (
                      <div
                        key={pid}
                        className={`rounded-xl p-3 border flex flex-col gap-2 ${
                          row.gotZeroLowest
                            ? 'bg-emerald-950/50 border-emerald-400/45'
                            : row.doubledPenalty
                            ? 'bg-rose-950/45 border-rose-400/45'
                            : 'bg-white/5 border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-sm shrink-0 overflow-hidden ${av.bgClass} ${
                                tid ? TEAM_STYLES[tid].ring : ''
                              }`}
                            >
                              {av.imageUrl ? (
                                <img
                                  src={av.imageUrl}
                                  alt={av.label}
                                  draggable={false}
                                  decoding="async"
                                  className={
                                    av.imageFit === 'cover'
                                      ? 'w-full h-full rounded-full object-cover select-none pointer-events-none'
                                      : 'w-[90%] h-[90%] object-contain select-none pointer-events-none'
                                  }
                                />
                              ) : (
                                av.emoji
                              )}
                            </span>
                            <span className="text-xs sm:text-sm font-black text-white truncate">
                              {getPlayerName(pid)}
                            </span>
                            {tid && (
                              <span
                                className={`text-[10px] font-black shrink-0 ${TEAM_STYLES[tid].text}`}
                              >
                                {TEAM_STYLES[tid].shortLabel}
                              </span>
                            )}
                            {isCaller && (
                              <span className="text-[10px] font-black text-amber-300">
                                · نادى سكرو
                              </span>
                            )}
                            {row.gotZeroLowest && (
                              <span className="text-[10px] font-black text-emerald-300 inline-flex items-center gap-0.5">
                                · <Crown className="w-3 h-3" /> الأقل (٠)
                              </span>
                            )}
                            {row.doubledPenalty && (
                              <span className="text-[10px] font-black text-rose-300">
                                · مضاعف ×٢
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs font-black tabular-nums">
                            <span className="text-stone-400">
                              الورق {row.rawScore}
                            </span>
                            <span
                              className={
                                row.roundPoints === 0
                                  ? 'text-emerald-300'
                                  : row.doubledPenalty
                                  ? 'text-rose-300'
                                  : 'text-white'
                              }
                            >
                              +{row.roundPoints}
                            </span>
                            <span className="text-amber-300">
                              الإجمالي {game.cumulativeScores[pid] ?? 0}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {hand.length === 0 ? (
                            <span className="text-[11px] font-bold text-emerald-300">
                              بدون أوراق (٠ نقاط)
                            </span>
                          ) : (
                            hand.map((c, idx) => (
                              <SkruCardView
                                key={`${pid}_rev_${idx}_${c.id}`}
                                card={c}
                                faceDown={!roundRevealFlipped}
                                flipDurationMs={850}
                                size="sm"
                              />
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="shrink-0 px-4 py-3 border-t border-white/10 bg-[#10223A]/80 flex items-center justify-center gap-3">
                {isHost ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      sound.click();
                      void runAction(() => onNextRound());
                    }}
                    className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-sm font-black shadow transition active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    {game.roundNumber >= game.totalRounds
                      ? 'عرض الترتيب النهائي'
                      : `الجولة التالية (${game.roundNumber + 1}/${game.totalRounds})`}
                  </button>
                ) : (
                  <p className="text-xs font-bold text-stone-300">
                    بانتظار المضيف للانتقال إلى{' '}
                    {game.roundNumber >= game.totalRounds
                      ? 'النتيجة النهائية...'
                      : 'الجولة التالية...'}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 6. PREVIOUS ROUND SCORES MODAL */}
        {showHistoryModal && (
          <RoundHistoryModal
            game={game}
            getPlayerName={getPlayerName}
            onClose={() => setShowHistoryModal(false)}
          />
        )}

        {/* 7. HOW TO PLAY MODAL */}
        {showRulesModal && (
          <HowToPlayModal onClose={() => setShowRulesModal(false)} />
        )}
      </div>
    </div>
  );
};

// ---------- SUB-MODAL: PREVIOUS ROUND SCORES ----------

interface RoundHistoryModalProps {
  game: SkruGameState;
  getPlayerName: (pid: string) => string;
  onClose: () => void;
}

const RoundHistoryModal: React.FC<RoundHistoryModalProps> = ({
  game,
  getPlayerName,
  onClose,
}) => {
  const isTeamMode = game.gameMode === 'teams';
  const teamScores = {
    A: game.teamCumulativeScores?.A ?? 0,
    B: game.teamCumulativeScores?.B ?? 0,
  };
  const rankedOrder = useMemo(
    () =>
      [...game.playerOrder].sort(
        (a, b) =>
          (game.cumulativeScores[a] ?? 0) - (game.cumulativeScores[b] ?? 0),
      ),
    [game.playerOrder, game.cumulativeScores],
  );

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85dvh] rounded-2xl bg-[#0C1829] border border-[#D4B474]/25 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 py-3 border-b border-white/10 bg-[#10223A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-sm sm:text-base font-black text-white">
                سجل نقاط الجولات — الجولة {game.roundNumber}/{game.totalRounds}
              </h3>
              <p className="text-[11px] text-stone-300 font-semibold">
                {isTeamMode
                  ? 'التيم الأقل نقاطاً يتصدر المباراة'
                  : 'الأقل نقاطاً يتصدر الترتيب'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 flex items-center justify-center text-stone-200 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {isTeamMode && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                <span>الترتيب الإجمالي للتيمات</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['A', 'B'] as SkruTeamId[]).map((tid) => {
                  const st = TEAM_STYLES[tid];
                  const otherScore = tid === 'A' ? teamScores.B : teamScores.A;
                  const leading = teamScores[tid] < otherScore;
                  return (
                    <div
                      key={tid}
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${st.panel}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} />
                        <span className={`text-xs font-black truncate ${st.text}`}>
                          {st.label}
                        </span>
                        {leading && (
                          <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <span className="text-sm font-black text-white tabular-nums shrink-0">
                        {teamScores[tid]} ن
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-xs font-black text-amber-200 mb-2 flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              <span>
                {isTeamMode ? 'مجموع نقاط اللاعبين' : 'الترتيب الإجمالي الحالي'}
              </span>
            </div>
            <div className="space-y-1.5">
              {rankedOrder.map((pid, idx) => {
                const tid = isTeamMode ? game.playerTeams?.[pid] ?? null : null;
                return (
                  <div
                    key={pid}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-black/25 text-xs font-bold"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-stone-400 font-black tabular-nums w-4">
                        {idx + 1}.
                      </span>
                      <span className="text-white truncate">{getPlayerName(pid)}</span>
                      {tid && (
                        <span
                          className={`text-[10px] font-black shrink-0 ${TEAM_STYLES[tid].text}`}
                        >
                          {TEAM_STYLES[tid].shortLabel}
                        </span>
                      )}
                    </div>
                    <span className="text-amber-300 font-black tabular-nums shrink-0">
                      {game.cumulativeScores[pid] ?? 0} نقطة
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {game.roundHistory.length === 0 ? (
            <div className="py-6 text-center text-xs font-bold text-stone-400">
              لم تكتمل أي جولة بعد — ستظهر نتائج كل جولة هنا فور انتهائها.
            </div>
          ) : (
            <div className="space-y-2.5">
              {game.roundHistory.map((round) => (
                <div
                  key={round.roundNumber}
                  className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-emerald-200">
                      الجولة {round.roundNumber}
                    </span>
                    {round.skruCalledBy && (
                      <span className="text-[11px] text-amber-300">
                        نادى سكرو: {getPlayerName(round.skruCalledBy)}
                      </span>
                    )}
                  </div>
                  {isTeamMode && round.teamBreakdown && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['A', 'B'] as SkruTeamId[]).map((tid) => {
                        const tb = round.teamBreakdown?.[tid];
                        if (!tb) return null;
                        const st = TEAM_STYLES[tid];
                        return (
                          <div
                            key={tid}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-1 ${st.panel}`}
                          >
                            <span className={`font-black ${st.text}`}>
                              {st.shortLabel} ({tb.roundSum})
                            </span>
                            <span className="font-black tabular-nums text-white">
                              {tb.wonRound ? '٠ ✓' : `+${tb.teamPoints}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {game.playerOrder.map((pid) => {
                      const b = round.breakdown[pid];
                      if (!b) return null;
                      const tid = isTeamMode
                        ? b.teamId ?? game.playerTeams?.[pid] ?? null
                        : null;
                      return (
                        <div
                          key={pid}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-1 ${
                            b.gotZeroLowest
                              ? 'bg-emerald-950/60 border-emerald-400/35 text-emerald-100'
                              : b.doubledPenalty
                              ? 'bg-rose-950/60 border-rose-400/35 text-rose-100'
                              : 'bg-black/25 border-white/10 text-stone-200'
                          }`}
                        >
                          <span className="truncate font-bold inline-flex items-center gap-1 min-w-0">
                            {tid && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${TEAM_STYLES[tid].dot}`}
                              />
                            )}
                            <span className="truncate">{getPlayerName(pid)}</span>
                          </span>
                          <span className="font-black tabular-nums shrink-0">
                            {b.gotZeroLowest
                              ? '٠ ✓'
                              : b.doubledPenalty
                              ? `+${b.roundPoints} (×٢)`
                              : `+${b.roundPoints}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ---------- SUB-MODAL: HOW TO PLAY ----------

const HowToPlayModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[86dvh] rounded-2xl bg-[#0C1829] border border-[#D4B474]/25 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 py-3 border-b border-white/10 bg-[#10223A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#E5C88B]" />
            <h3 className="text-base font-black text-white">
              كيف تلعب «سكرو»؟
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 text-xs sm:text-[13px] text-slate-200 leading-relaxed">
          <section className="rounded-xl bg-[#10223A]/80 border border-[#D4B474]/20 p-3">
            <h4 className="font-black text-amber-200 mb-1">الهدف وبداية الجولة</h4>
            <p>
              يستلم كل لاعب <strong>٤ أوراق مقلوبة</strong> ويضغط على{' '}
              <strong>أي كارتين</strong> لكشفهما وحفظهما في البداية ثم يُقلبان
              تلقائياً. تُشير النقطة الذهبية الصغيرة أسفل ورقتك للأماكن التي
              سبق لك كشفها أو وضعها. الهدف إنهاء الجولة بأقل مجموع نقاط ممكن!
            </p>
          </section>

          <section className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5">
            <h4 className="font-black text-emerald-300">٣ مودات للّعب وقوانين النقاط</h4>
            <ul className="list-disc pr-4 space-y-1">
              <li>
                <strong>كلاسيك (٢–٦ لاعبين):</strong> أقل مجموع يأخذ{' '}
                <strong>٠ نقاط</strong> والباقون يحتفظون بنقاطهم. إذا لم يكن
                منادي «سكرو» هو الأقل <strong>تتضاعف نقاطه ×٢</strong>!
              </li>
              <li>
                <strong>مود الحرامي (٢–٦ لاعبين):</strong> يُضاف كرت{' '}
                <strong>الحرامي</strong> (بدون مضاعفة ×٢ على منادي سكرو). يسرق
                الحرامي أوراق منادي سكرو (ويُحسب ٠) إلا إذا خَمّنه المنادي
                فيُحسب ١٠، أو إذا كان المنادي قد كشف كل أوراقه مسبقاً فُيمنع
                الحرامي من السرقة ويأخذ حامله <strong>+١٠ نقاط عقوبة</strong>!
              </li>
              <li>
                <strong>مود صاحب صاحبه (٢×٢ أو ٣×٣):</strong> تيم أزرق ضد تيم
                أحمر بالتناوب مع كروت <strong>بينج</strong> و<strong>بونج</strong>{' '}
                لتخطّي الخصم وتمرير الدور مباشرة لصاحبك. أقل تيم يأخذ{' '}
                <strong>٠</strong> (بدون مضاعفة ×٢).
              </li>
            </ul>
          </section>

          <section className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5">
            <h4 className="font-black text-emerald-300">خياراتك المباشرة في دورك</h4>
            <ul className="list-disc pr-4 space-y-1">
              <li>
                <strong>السحب من الكومة:</strong> اضغط الكومة ليكشف الكرت
                فوقها، ثم اضغط أحد كروتك للاستبدال أو اضغط الوسط للرمي وتفعيل
                أمر الكرت.
              </li>
              <li>
                <strong>التبديل بكرت الوسط:</strong> اضغط كرت الوسط ثم اضغط
                كرتك لاستبداله.
              </li>
              <li>
                <strong>المطابقة / الحرق:</strong> اضغط كرتك مباشرة إن كان
                يطابق الوسط للتخلص منه (الخطأ يجعلك تسحب الوسط ككرت إضافي).{' '}
                <strong>قانون الحرق:</strong> كرت <strong>سكرو ٢٥ الأحمر</strong>{' '}
                يحرق كرت <strong>سكرو درايفر ٠ الأخضر</strong> على الترابيزة!
              </li>
            </ul>
          </section>

          <section className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5">
            <h4 className="font-black text-amber-200">
              توزيع الأوراق والأوامر الخاصة (قيمة الأوامر ١٠ في اليد)
            </h4>
            <ul className="space-y-1">
              <li>
                <strong>الأرقام ١–٦ (٤ كروت من كل رقم):</strong> أوراق أرقام عادية.
              </li>
              <li>
                <strong>٧ و ٨ — بص في ورقتك (٤ من كل رقم):</strong> اكشف كرتاً من
                أوراقك سراً في مكانه.
              </li>
              <li>
                <strong>٩ و ١٠ — بص في ورقة غيرك (٤ من كل رقم):</strong> اكشف
                كرتاً من أوراق أي لاعب آخر سراً.
              </li>
              <li>
                <strong>خد وهات (٤ كروت):</strong> بدّل كرتاً من يدك مع كرت لاعب
                آخر سراً بدون كشف.
              </li>
              <li>
                <strong>كعب داير (كارتين):</strong> اكشف كرتاً من كل لاعب آخر{' '}
                <strong>أو</strong> كرتين من أوراقك.
              </li>
              <li>
                <strong>بصرة (كارتين):</strong> تخلّص من كرت واحد غير مرغوب من
                يدك مباشرة للوسط.
              </li>
              <li>
                <strong>بص وبدل (مدمج في الأوامر):</strong> اكشف أي كرت على
                الطاولة ثم قرّر تبديله مع يدك أو بين لاعبين آخرين أو الاكتفاء
                بالمعاينة.
              </li>
              <li>
                <strong>الكروت الخاصة:</strong>{' '}
                <strong>+٢٠</strong> (٤ كروت) · <strong>-١</strong> (كرت واحد
                أخضر) · <strong>سكرو ٢٥</strong> (كارتين أحمر — يحرق ٠ الأخضر) ·{' '}
                <strong>سكرو درايفر ٠</strong> (كارتين أخضر).
              </li>
              <li>
                <strong>كروت المودات الخاصة فقط:</strong>{' '}
                <strong>الحرامي</strong> في مود الحرامي فقط ·{' '}
                <strong>بينج وبونج</strong> في مود صاحب صاحبه فقط (يتخطّى الخصم
                ويمرّر الدور لصاحبك).
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

export default SkruGame;
