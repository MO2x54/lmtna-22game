import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { isPlayerAway, isPlayerOffline } from '../../lib/playerPresence';
import { sound } from '../../lib/sound';
import {
  UNO_COLORS,
  UNO_COLOR_LABELS_AR,
  canPlayUnoCard,
  getActiveUnoTurnOrder,
  getActiveUnoTurnPlayerId,
  isValidUnoTurnDeadline,
  resolveClampedUnoTimer,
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
import { UnoFannedHand, type UnoCardOriginInfo } from './UnoFannedHand';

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
 * Distributes active opponents around Left (bottom->top), Top (left->right), and Right (top->bottom)
 * in exact geometric clockwise order starting after the current player (Bottom):
 * - 1 opponent (2p): Top
 * - 2 opponents (3p): Left + Right (balanced clockwise: Bottom -> Left -> Right -> Bottom)
 * - 3 opponents (4p): Left + Top + Right
 * - 4 opponents (5p): Left + Top[2] + Right
 * - 5 opponents (6p): Left + Top[3] + Right
 * - 6-7 opponents (7-8p): Left[2] (bottom->top) + Top[2-3] (left->right) + Right[2] (top->bottom)
 */
export function assignCompassSeats(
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
    right = [opponents[1]];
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

const DirectionRing = memo(function DirectionRing({
  direction,
  colorHex,
  reversePulseKey,
}: {
  direction: 1 | -1;
  colorHex: string;
  reversePulseKey: number;
}) {
  const isClockwise = direction === 1;
  const rotatorRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(direction * 48);
  const targetDirectionRef = useRef<1 | -1>(direction);
  targetDirectionRef.current = direction;

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const BASE_SPEED_DEG_PER_SEC = 48;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      const targetVel = targetDirectionRef.current * BASE_SPEED_DEG_PER_SEC;
      const blend = 1 - Math.exp(-8.5 * dt);
      velocityRef.current += (targetVel - velocityRef.current) * blend;
      angleRef.current = (angleRef.current + velocityRef.current * dt) % 360;

      if (rotatorRef.current) {
        rotatorRef.current.style.transform = `rotate3d(0, 0, 1, ${angleRef.current.toFixed(2)}deg)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      {/* Non-remounting reverse pulse halo */}
      <AnimatePresence>
        {reversePulseKey > 0 && (
          <motion.div
            key={reversePulseKey}
            initial={{ scale: 0.88, opacity: 0.7 }}
            animate={{ scale: 1.18, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-1 rounded-full border-[2.5px] will-change-transform"
            style={{ borderColor: colorHex }}
          />
        )}
      </AnimatePresence>

      {/* Continuous rAF GPU spin — smooth velocity easing on reverse, never freezes or jumps */}
      <div
        ref={rotatorRef}
        className="w-full h-full flex items-center justify-center will-change-transform"
      >
        <svg
          viewBox="0 0 260 260"
          className="w-full h-full"
          style={{
            transform: isClockwise ? 'scaleX(1)' : 'scaleX(-1)',
            transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          fill="none"
        >
          <defs>
            <linearGradient id="uno-ring-grad-top" x1="10%" y1="35%" x2="90%" y2="25%">
              <stop offset="0%" stopColor={colorHex} stopOpacity="0.16" />
              <stop offset="52%" stopColor={colorHex} stopOpacity="0.86" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="uno-ring-grad-bot" x1="90%" y1="65%" x2="10%" y2="75%">
              <stop offset="0%" stopColor={colorHex} stopOpacity="0.16" />
              <stop offset="52%" stopColor={colorHex} stopOpacity="0.86" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.98" />
            </linearGradient>
          </defs>

          {/* Subtle orbital guide track */}
          <circle
            cx="130"
            cy="130"
            r="114"
            stroke={colorHex}
            strokeOpacity="0.22"
            strokeWidth="2.2"
            strokeDasharray="6 8"
          />

          {/* Soft glow halos built into vector paths (zero per-frame CSS filter cost) */}
          <path
            d="M 26.7 81.8 A 114 114 0 0 1 223.4 64.6"
            stroke={colorHex}
            strokeOpacity="0.22"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M 233.3 178.2 A 114 114 0 0 1 36.6 195.4"
            stroke={colorHex}
            strokeOpacity="0.22"
            strokeWidth="13"
            strokeLinecap="round"
          />

          {/* Top clockwise sweeping arrow (r = 114, inner clearance >= 104) */}
          <path
            d="M 26.7 81.8 A 114 114 0 0 1 223.4 64.6"
            stroke="url(#uno-ring-grad-top)"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <polygon
            points="228.6,72.0 227.6,53.2 211.2,64.6"
            fill={colorHex}
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Bottom clockwise sweeping arrow (180° opposite) */}
          <path
            d="M 233.3 178.2 A 114 114 0 0 1 36.6 195.4"
            stroke="url(#uno-ring-grad-bot)"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <polygon
            points="31.4,188.0 32.4,206.8 48.8,195.4"
            fill={colorHex}
            stroke="#FFFFFF"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
});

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
  isWaitingSpectator?: boolean;
  hasUnoSafe: boolean;
  isVulnerable: boolean;
  canCatch: boolean;
  isActionBusy: boolean;
  orientation: 'top' | 'side';
  compactTop?: boolean;
  onCatch: (targetId: string) => void;
  setSeatRef: (el: HTMLDivElement | null) => void;
}

const OpponentSeatCard = memo(function OpponentSeatCard({
  playerId,
  player,
  cardCount,
  isTheirTurn,
  isWaitingSpectator = false,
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
  const isOffline = !isWaitingSpectator && Boolean(player) && isPlayerOffline(player);
  const isAway = !isWaitingSpectator && !isOffline && Boolean(player) && isPlayerAway(player);
  const visibleBacksMobile = Math.min(cardCount, isSide ? 3 : compactTop ? 4 : 5);
  const visibleBacksDesktop = Math.min(cardCount, isSide ? 5 : 7);

  return (
    <div
      ref={setSeatRef}
      dir="rtl"
      className={`rounded-2xl border transition-colors duration-200 flex flex-col min-w-0 ${
        isSide
          ? 'w-full px-1.5 sm:px-2.5 py-1.5 sm:py-2 gap-1'
          : compactTop
            ? 'w-[106px] sm:w-[158px] px-2 py-1 sm:py-1.5 gap-0.5 sm:gap-1'
            : 'w-[156px] sm:w-[196px] px-2 sm:px-3 py-1 sm:py-1.5 gap-0.5 sm:gap-1'
      } ${
        isWaitingSpectator
          ? 'bg-[#0E1320]/75 border-dashed border-sky-400/35 opacity-80'
          : isVulnerable
            ? 'bg-red-500/20 border-red-400/75 shadow-md shadow-black/25'
            : isTheirTurn
              ? 'bg-[#181E32]/95 border-amber-300/85 shadow-md shadow-amber-400/20'
              : isOffline
                ? 'bg-[#111421]/65 border-white/[0.06] opacity-70'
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
          {isSide && !isWaitingSpectator && (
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

        {!isWaitingSpectator && (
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
        )}
      </div>

      {/* Row 2: Mini Fanned "لمتنا" Card Backs (or Waiting Indicator) */}
      <div
        dir="ltr"
        className={`flex items-center justify-center ${
          isSide ? 'h-[26px] sm:h-[38px]' : 'h-[26px] sm:h-[38px]'
        }`}
      >
        {isWaitingSpectator ? (
          <span dir="rtl" className="text-[9.5px] sm:text-[10.5px] font-semibold text-sky-300/85">
            بدون كروت
          </span>
        ) : cardCount > 0 ? (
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
          <span dir="rtl" className="text-[9.5px] font-bold text-emerald-300">
            0 كروت
          </span>
        )}
      </div>

      {/* Row 3: Single Clean Status Indicator or Catch Button (Zero Truncation) */}
      {isWaitingSpectator ? (
        <div className="flex items-center justify-center gap-1 min-h-[16px]">
          <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[9px] sm:text-[10px] font-bold leading-none">
            منتظر
          </span>
        </div>
      ) : isVulnerable && canCatch ? (
        <button
          type="button"
          disabled={isActionBusy}
          onClick={() => onCatch(playerId)}
          className="w-full min-h-[24px] sm:min-h-[28px] px-1 sm:px-1.5 py-0.5 rounded-lg sm:rounded-xl bg-[#B83842] hover:bg-[#DC2626] text-white font-display font-extrabold text-[9.5px] sm:text-[11px] inline-flex items-center justify-center gap-0.5 sm:gap-1 shadow cursor-pointer"
        >
          <AlertTriangle className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
          <span>كشف +2</span>
        </button>
      ) : hasUnoSafe ? (
        <div className="flex items-center justify-center gap-1 min-h-[16px]">
          <span className="px-1.5 py-0.5 rounded-md bg-[#B83842] text-white font-display font-black text-[9px] leading-none shadow-sm">
            أونو!
          </span>
          {isTheirTurn && !isSide && (
            <span className="text-[9.5px] sm:text-[10px] font-semibold text-amber-300">
              يلعب الآن
            </span>
          )}
        </div>
      ) : isTheirTurn ? (
        <div className="flex items-center justify-center gap-1 min-h-[16px]">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0" />
          <span className="text-[9.5px] sm:text-[10px] font-bold text-amber-300 truncate">
            {isSide ? (
              <>
                <span className="sm:hidden">دوره</span>
                <span className="hidden sm:inline">يلعب الآن</span>
              </>
            ) : (
              'يلعب الآن'
            )}
          </span>
        </div>
      ) : isOffline ? (
        <div className="flex items-center justify-center gap-1 min-h-[16px]">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400/80 shrink-0" />
          <span className="text-[9px] sm:text-[10px] font-semibold text-zinc-400 truncate">
            غير متصل
          </span>
        </div>
      ) : isAway ? (
        <div className="flex items-center justify-center gap-1 min-h-[16px]">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80 shrink-0" />
          <span className="text-[9px] sm:text-[10px] font-semibold text-amber-300/85 truncate">
            في الخارج
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-center min-h-[16px]">
          <span className="text-[9.5px] sm:text-[10px] font-medium text-zinc-400 truncate">
            مشارك
          </span>
        </div>
      )}
    </div>
  );
});

interface UnoTurnDockProps {
  isParticipant: boolean;
  isMyTurn: boolean;
  isHost: boolean;
  isActivePlayerBotOrOffline: boolean;
  myAvatarId: string;
  activeTurnPlayer?: Player;
  myHandLength: number;
  playableCount: number;
  hasPlayableCard: boolean;
  pendingDrawCount: number;
  pendingDrawType: 'draw2' | 'wild4' | null;
  hasPendingDrawnCard: boolean;
  hasTurnTimer: boolean;
  turnTimerKey: string;
  turnEndsAt: number | null;
  turnExpiresAt: number | null;
  turnDurationSec: number;
  turnDurationMs: number;
  fallbackExpiresAt: number | null;
  canPressUno: boolean;
  isUnoArmed: boolean;
  isActionBusy: boolean;
  onPressUno: () => void;
  onPassAfterDraw: () => void;
  onDrawFromPile: () => void;
  onDisplayTimeout: () => void;
}

/**
 * Isolated bottom turn/timer/action dock.
 * Owns its own 250ms synced countdown tick, hard-clamped displaySec / [0, 100]% progress bar,
 * and safe auto-skip trigger when displaySec === 0 so timer updates never re-render the UNO table.
 */
const UnoTurnDock = memo(function UnoTurnDock({
  isParticipant,
  isMyTurn,
  isHost,
  isActivePlayerBotOrOffline,
  myAvatarId,
  activeTurnPlayer,
  myHandLength,
  playableCount,
  hasPlayableCard,
  pendingDrawCount,
  pendingDrawType,
  hasPendingDrawnCard,
  hasTurnTimer,
  turnTimerKey,
  turnEndsAt,
  turnExpiresAt,
  turnDurationSec,
  turnDurationMs,
  fallbackExpiresAt,
  canPressUno,
  isUnoArmed,
  isActionBusy,
  onPressUno,
  onPassAfterDraw,
  onDrawFromPile,
  onDisplayTimeout,
}: UnoTurnDockProps) {
  const [nowMs, setNowMs] = useState(() => getSyncedServerNow());
  const timeoutFiredKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hasTurnTimer) return;
    setNowMs(getSyncedServerNow());
    const id = window.setInterval(() => {
      setNowMs(getSyncedServerNow());
    }, 250);
    return () => window.clearInterval(id);
  }, [hasTurnTimer, turnTimerKey, turnExpiresAt, turnEndsAt]);

  const timerState = hasTurnTimer
    ? resolveClampedUnoTimer({
        turnExpiresAt,
        turnEndsAt,
        roomTurnDurationSec: turnDurationSec,
        turnDurationMs,
        syncedNow: nowMs,
        fallbackExpiresAt,
      })
    : null;

  const displaySec = timerState ? timerState.displaySec : null;
  const progressPct = timerState
    ? Math.min(100, Math.max(0, timerState.progressPct))
    : 0;

  // Safe Auto-Skip: trigger ONLY when displaySec === 0 for the active turn, guarded so only
  // the active player (or host as fallback for bots/away/disconnected players) dispatches once.
  useEffect(() => {
    if (!hasTurnTimer || displaySec !== 0) return;
    if (!isMyTurn && !isHost) return;
    if (timeoutFiredKeyRef.current === turnTimerKey) return;

    const graceMs = isMyTurn ? 120 : isActivePlayerBotOrOffline ? 220 : 750;
    const timerId = window.setTimeout(() => {
      if (timeoutFiredKeyRef.current === turnTimerKey) return;
      timeoutFiredKeyRef.current = turnTimerKey;
      onDisplayTimeout();
    }, graceMs);

    return () => window.clearTimeout(timerId);
  }, [
    hasTurnTimer,
    displaySec,
    isMyTurn,
    isHost,
    isActivePlayerBotOrOffline,
    turnTimerKey,
    onDisplayTimeout,
  ]);

  const isTimerUrgent = displaySec !== null && displaySec <= 5;
  const isTimerWarn =
    displaySec !== null && displaySec > 5 && displaySec <= 9;

  const displayAvatar = getAvatarById(
    isMyTurn
      ? myAvatarId
      : activeTurnPlayer?.avatarId ?? myAvatarId,
  );

  const statusText = !isParticipant
    ? `دور ${activeTurnPlayer?.name ?? 'اللاعب'}`
    : isMyTurn
      ? hasPendingDrawnCard
        ? 'العب الكرت المسحوب أو تخطّ'
        : pendingDrawCount > 0 && hasPlayableCard
          ? `تراكم +${pendingDrawCount} · دافع أو اسحب`
          : 'دورك الآن!'
      : `دور ${activeTurnPlayer?.name ?? 'اللاعب'}`;

  return (
    <div
      className={`w-full max-w-md mx-auto rounded-xl sm:rounded-2xl border px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 transition-colors duration-200 ${
        isMyTurn
          ? hasPendingDrawnCard
            ? 'bg-[#1D1B14]/95 border-amber-400/60 shadow-lg shadow-amber-500/10'
            : 'bg-[#171C2D]/95 border-emerald-400/55 shadow-lg shadow-emerald-500/10'
          : 'bg-[#111420]/90 border-white/[0.08]'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div
          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl ${displayAvatar.bgClass} border border-white/15 flex items-center justify-center text-sm sm:text-base shrink-0`}
        >
          {displayAvatar.emoji}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-1.5">
            <span
              className={`font-display font-extrabold text-[11px] sm:text-sm truncate ${
                isMyTurn
                  ? hasPendingDrawnCard
                    ? 'text-amber-200'
                    : 'text-emerald-200'
                  : 'text-white'
              }`}
            >
              {statusText}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {isParticipant && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] border border-white/10 px-1.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-zinc-200 leading-none">
                  <span className="font-mono font-extrabold text-white tabular-nums">
                    {myHandLength}
                  </span>
                  <span>{myHandLength === 1 ? 'كرت' : 'كروت'}</span>
                </span>
              )}

              {displaySec !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold leading-none ${
                    isTimerUrgent
                      ? 'bg-red-500/25 border-red-400/65 text-red-100'
                      : isTimerWarn
                        ? 'bg-amber-400/20 border-amber-300/55 text-amber-100'
                        : 'bg-white/[0.06] border-white/12 text-zinc-200'
                  }`}
                >
                  <Clock className="w-3 h-3 shrink-0" />
                  <span className="font-mono font-extrabold tabular-nums">
                    {displaySec}
                  </span>
                  <span>ث</span>
                </span>
              )}
            </div>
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
                        ? hasPendingDrawnCard
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                        : 'bg-sky-400/70'
                }`}
                style={{ width: `${progressPct.toFixed(2)}%` }}
              />
            </div>
          ) : (
            <p className="text-[10px] sm:text-[11px] text-zinc-400 truncate">
              {!isParticipant
                ? 'ستنضم تلقائياً مع بداية الجولة القادمة'
                : isMyTurn
                  ? hasPendingDrawnCard
                    ? 'اضغط على الكرت المضيء في يدك للعبه فوراً'
                    : pendingDrawCount > 0 && hasPlayableCard
                      ? `العب ${pendingDrawType === 'wild4' ? '+4' : '+2 أو +4'} أو اسحب +${pendingDrawCount}`
                      : hasPlayableCard
                        ? `لديك ${playableCount} ${playableCount === 1 ? 'كرت متاح' : 'كروت متاحة'}`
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
            onClick={onPressUno}
            className="min-h-[30px] sm:min-h-[36px] px-2.5 sm:px-3.5 rounded-lg sm:rounded-xl bg-gradient-to-l from-[#C9444F] via-[#B83842] to-[#F59E0B] hover:brightness-110 text-white font-display font-black text-[11px] sm:text-xs inline-flex items-center gap-1 shadow-md shadow-black/25 border border-amber-200/60 cursor-pointer"
          >
            <Hand className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span>أونو!</span>
          </motion.button>
        )}

        {!canPressUno && isUnoArmed && myHandLength <= 2 && isParticipant && (
          <span className="min-h-[28px] px-2 rounded-lg bg-emerald-500/18 border border-emerald-400/45 text-emerald-200 font-display font-extrabold text-[10.5px] inline-flex items-center gap-1">
            <Check className="w-3 h-3 shrink-0" />
            <span>أونو</span>
          </span>
        )}

        {isMyTurn && hasPendingDrawnCard && (
          <button
            type="button"
            disabled={isActionBusy}
            onClick={onPassAfterDraw}
            className="min-h-[30px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg sm:rounded-xl bg-white/[0.09] hover:bg-white/[0.16] border border-white/15 text-zinc-100 font-display font-bold text-[11px] sm:text-xs inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <SkipForward className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span>تخطي</span>
          </button>
        )}

        {isMyTurn && !hasPendingDrawnCard && (
          <button
            type="button"
            disabled={isActionBusy}
            onClick={onDrawFromPile}
            className={`min-h-[30px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg sm:rounded-xl font-display font-extrabold text-[11px] sm:text-xs inline-flex items-center gap-1 transition-colors cursor-pointer ${
              pendingDrawCount > 0
                ? 'bg-[#B83842] hover:bg-[#DC2626] text-white shadow'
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
  );
});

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
  const [pendingPlayedCardId, setPendingPlayedCardId] = useState<string | null>(null);
  const [isActionBusy, setIsActionBusy] = useState(false);
  const [localArmedUno, setLocalArmedUno] = useState(false);
  const [activeOverlayAction, setActiveOverlayAction] = useState<
    (UnoLastAction & { type: AnimatedUnoActionType }) | null
  >(null);
  const [reversePulseKey, setReversePulseKey] = useState(0);
  const [cardFlights, setCardFlights] = useState<UnoCardFlight[]>([]);
  const [displayedTopCard, setDisplayedTopCard] = useState<UnoCard>(game.topCard);
  const [displayedActiveColor, setDisplayedActiveColor] = useState<UnoColor>(game.activeColor);
  const [inFlightDrawnCardIds, setInFlightDrawnCardIds] = useState<Set<string>>(() => new Set());
  const [arrivingCardIds, setArrivingCardIds] = useState<Set<string>>(() => new Set());

  const seenActionIdsRef = useRef<Set<string>>(new Set());
  const seenPlayKeysRef = useRef<Set<string>>(new Set());
  const seenRoundSessionKeyRef = useRef<string | null>(null);
  const turnFallbackRef = useRef<{
    key: string;
    fallbackExpiresAt: number;
    wasCorruptedAtStart: boolean;
  } | null>(null);
  const autoForcedDrawKeyRef = useRef<string | null>(null);
  const flightTimersRef = useRef<number[]>([]);
  const overlayTimerRef = useRef<number | null>(null);
  const overlayDelayTimerRef = useRef<number | null>(null);
  const commitTopCardTimerRef = useRef<number | null>(null);
  const pendingTopCardIdRef = useRef<string | null>(null);
  const pendingPlayFlightRef = useRef<{
    flightId: string;
    card: UnoCard;
    color: UnoColor;
  } | null>(null);
  const pendingSelfDrawFlightIdRef = useRef<string | null>(null);
  const pendingDrawnSetRef = useRef<Set<string>>(new Set());
  const drawRevealTimerRef = useRef<number | null>(null);
  const drawSettleTimerRef = useRef<number | null>(null);
  const prevMyHandIdsRef = useRef<Set<string> | null>(null);
  const prevHandRoundRef = useRef<number>(game.roundNumber);
  const lastPlayedOriginRef = useRef<{
    cardId: string;
    x: number;
    y: number;
    angle: number;
    timestamp: number;
  } | null>(null);
  const optimisticSelfPlayRef = useRef<{
    cardId: string;
    flightId: string;
    at: number;
  } | null>(null);
  const pendingPlaySafetyTimerRef = useRef<number | null>(null);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const discardPileRef = useRef<HTMLDivElement | null>(null);
  const discardCardSlotRef = useRef<HTMLDivElement | null>(null);
  const drawPileRef = useRef<HTMLDivElement | null>(null);
  const drawPileCardRef = useRef<HTMLDivElement | null>(null);
  const myHandRef = useRef<HTMLDivElement | null>(null);
  const seatRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const seatRefCallbacksRef = useRef<
    Record<string, (el: HTMLDivElement | null) => void>
  >({});

  const getSeatRef = useCallback((pid: string) => {
    let cb = seatRefCallbacksRef.current[pid];
    if (!cb) {
      cb = (el: HTMLDivElement | null) => {
        seatRefs.current[pid] = el;
      };
      seatRefCallbacksRef.current[pid] = cb;
    }
    return cb;
  }, []);

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  // Strictly participating seats only (excludes spectators/waiting players & removed players)
  const activeTurnOrder = useMemo(
    () => getActiveUnoTurnOrder(playerMap, game),
    [playerMap, game],
  );
  const activeTurnPlayerId = useMemo(
    () => getActiveUnoTurnPlayerId(playerMap, game) ?? game.currentTurnId,
    [playerMap, game],
  );

  const myHand = useMemo(
    () => sortUnoHand(game.hands?.[currentPlayerId] ?? []),
    [game.hands, currentPlayerId],
  );

  const isParticipant = activeTurnOrder.includes(currentPlayerId);
  const waitingSpectatorsCount = Math.max(0, players.length - activeTurnOrder.length);
  const isMyTurn =
    game.phase === 'playing' &&
    isParticipant &&
    activeTurnPlayerId === currentPlayerId;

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

  const activeOrderSet = useMemo(() => new Set(activeTurnOrder), [activeTurnOrder]);

  const opponents = useMemo(() => {
    const myIdx = activeTurnOrder.indexOf(currentPlayerId);
    const rotatedActive =
      myIdx >= 0
        ? [...activeTurnOrder.slice(myIdx + 1), ...activeTurnOrder.slice(0, myIdx)]
        : activeTurnOrder;
    const activeOpps = rotatedActive.filter((id) => id !== currentPlayerId);
    const waitingOpps = players
      .map((p) => p.id)
      .filter((id) => id !== currentPlayerId && !activeOrderSet.has(id));
    return [...activeOpps, ...waitingOpps].slice(0, 7);
  }, [activeTurnOrder, activeOrderSet, currentPlayerId, players]);

  const compassSeats = useMemo(
    () => assignCompassSeats(opponents, currentPlayerId),
    [opponents, currentPlayerId],
  );

  // Resolve room turn duration and validate Firebase deadline against RTDB server-synced clock.
  // If a fresh turn arrives with a missing, NaN, <=0, past, or far-future (> now + duration + 5s)
  // timestamp, fall back to a clean local countdown deadline for this turn so UI never glitches.
  const roomTurnDurationSec =
    typeof game.turnDurationSec === 'number' &&
    Number.isFinite(game.turnDurationSec) &&
    game.turnDurationSec > 0
      ? Math.round(game.turnDurationSec)
      : game.turnDurationSec === 0
        ? 0
        : typeof room.unoSettings?.turnDurationSec === 'number' &&
            room.unoSettings.turnDurationSec > 0
          ? room.unoSettings.turnDurationSec
          : 0;

  const hasTurnTimer =
    game.phase === 'playing' &&
    room.timerEnabled !== false &&
    roomTurnDurationSec > 0;

  const resolvedTurnDurationMs =
    typeof game.turnDurationMs === 'number' &&
    Number.isFinite(game.turnDurationMs) &&
    game.turnDurationMs > 0
      ? Math.min((roomTurnDurationSec || 30) * 1000, game.turnDurationMs)
      : (roomTurnDurationSec || 30) * 1000;

  const turnTimerKey = `${game.startedAt ?? 0}:${game.roundNumber}:${game.turnCount}:${activeTurnPlayerId}:${game.pendingDrawnCardId ?? ''}`;
  const rawTurnDeadline =
    typeof game.turnExpiresAt === 'number'
      ? game.turnExpiresAt
      : game.turnEndsAt ?? null;

  if (hasTurnTimer) {
    const syncedNow = getSyncedServerNow();
    if (!turnFallbackRef.current || turnFallbackRef.current.key !== turnTimerKey) {
      const isFreshTurnTransition =
        turnFallbackRef.current !== null ||
        (typeof game.turnStartedAt === 'number' &&
          Number.isFinite(game.turnStartedAt) &&
          Math.abs(syncedNow - game.turnStartedAt) <= 4000);
      const validOnFreshTurn = isValidUnoTurnDeadline(
        rawTurnDeadline,
        syncedNow,
        resolvedTurnDurationMs,
        isFreshTurnTransition,
      );
      turnFallbackRef.current = {
        key: turnTimerKey,
        fallbackExpiresAt: syncedNow + resolvedTurnDurationMs,
        wasCorruptedAtStart: !validOnFreshTurn,
      };
    }
  } else if (turnFallbackRef.current) {
    turnFallbackRef.current = null;
  }

  const effectiveTurnExpiresAt =
    hasTurnTimer && turnFallbackRef.current?.wasCorruptedAtStart
      ? turnFallbackRef.current.fallbackExpiresAt
      : rawTurnDeadline;
  const fallbackTurnExpiresAt = turnFallbackRef.current?.fallbackExpiresAt ?? null;

  const handleDisplayTimeout = useCallback(() => {
    void onTimeoutTurn();
  }, [onTimeoutTurn]);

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
      if (overlayTimerRef.current !== null) {
        window.clearTimeout(overlayTimerRef.current);
        overlayTimerRef.current = null;
      }
      if (overlayDelayTimerRef.current !== null) {
        window.clearTimeout(overlayDelayTimerRef.current);
        overlayDelayTimerRef.current = null;
      }
      if (commitTopCardTimerRef.current !== null) {
        window.clearTimeout(commitTopCardTimerRef.current);
        commitTopCardTimerRef.current = null;
      }
      if (drawRevealTimerRef.current !== null) {
        window.clearTimeout(drawRevealTimerRef.current);
        drawRevealTimerRef.current = null;
      }
      if (drawSettleTimerRef.current !== null) {
        window.clearTimeout(drawSettleTimerRef.current);
        drawSettleTimerRef.current = null;
      }
      if (pendingPlaySafetyTimerRef.current !== null) {
        window.clearTimeout(pendingPlaySafetyTimerRef.current);
        pendingPlaySafetyTimerRef.current = null;
      }
    };
  }, []);

  const revealDrawnCardsNow = useCallback(() => {
    if (drawRevealTimerRef.current !== null) {
      window.clearTimeout(drawRevealTimerRef.current);
      drawRevealTimerRef.current = null;
    }
    const addedSet = pendingDrawnSetRef.current;
    if (addedSet.size === 0) return;
    pendingDrawnSetRef.current = new Set();
    setInFlightDrawnCardIds(new Set());
    setArrivingCardIds(addedSet);
    if (drawSettleTimerRef.current !== null) {
      window.clearTimeout(drawSettleTimerRef.current);
    }
    drawSettleTimerRef.current = window.setTimeout(() => {
      setArrivingCardIds(new Set());
      drawSettleTimerRef.current = null;
    }, 150);
  }, []);

  const triggerDiscardLandSettle = useCallback(() => {
    const el = discardCardSlotRef.current;
    if (!el || typeof el.animate !== 'function') return;
    el.animate(
      [
        { transform: 'rotate(-3deg) scale(1.038)' },
        { transform: 'rotate(-3deg) scale(1)' },
      ],
      {
        duration: 120,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    );
  }, []);

  const commitPlayFlightLanding = useCallback(
    (flightId: string) => {
      const pending = pendingPlayFlightRef.current;
      if (pending && pending.flightId === flightId) {
        if (commitTopCardTimerRef.current !== null) {
          window.clearTimeout(commitTopCardTimerRef.current);
          commitTopCardTimerRef.current = null;
        }
        pendingTopCardIdRef.current = null;
        pendingPlayFlightRef.current = null;
        setDisplayedTopCard(pending.card);
        setDisplayedActiveColor(pending.color);
        triggerDiscardLandSettle();
      }
      setCardFlights((prev) => prev.filter((f) => f.id !== flightId));
    },
    [triggerDiscardLandSettle],
  );

  const handleFlightComplete = useCallback(
    (flightId: string) => {
      if (pendingPlayFlightRef.current?.flightId === flightId) {
        commitPlayFlightLanding(flightId);
        return;
      }
      if (pendingSelfDrawFlightIdRef.current === flightId) {
        pendingSelfDrawFlightIdRef.current = null;
        revealDrawnCardsNow();
      }
      setCardFlights((prev) => prev.filter((f) => f.id !== flightId));
    },
    [commitPlayFlightLanding, revealDrawnCardsNow],
  );

  // Defer revealing newly drawn cards in the local player's hand until the physical card flight lands
  useEffect(() => {
    const currentIds = new Set(myHand.map((c) => c.id));
    if (game.phase !== 'playing' || prevHandRoundRef.current !== game.roundNumber) {
      prevHandRoundRef.current = game.roundNumber;
      prevMyHandIdsRef.current = currentIds;
      pendingDrawnSetRef.current = new Set();
      setInFlightDrawnCardIds(new Set());
      setArrivingCardIds(new Set());
      return;
    }

    const prevIds = prevMyHandIdsRef.current;
    prevMyHandIdsRef.current = currentIds;
    if (!prevIds || prevIds.size === 0) return;

    const addedIds: string[] = [];
    for (const id of currentIds) {
      if (!prevIds.has(id)) addedIds.push(id);
    }
    if (addedIds.length === 0) return;

    const addedSet = new Set(addedIds);
    pendingDrawnSetRef.current = addedSet;
    setInFlightDrawnCardIds(addedSet);

    if (drawRevealTimerRef.current !== null) {
      window.clearTimeout(drawRevealTimerRef.current);
    }
    // Safety fallback in case tab was backgrounded or draw flight wasn't spawned
    const fallbackMs = addedIds.length > 1 ? 460 : 350;
    drawRevealTimerRef.current = window.setTimeout(() => {
      revealDrawnCardsNow();
    }, fallbackMs);
  }, [myHand, game.phase, game.roundNumber, revealDrawnCardsNow]);

  const measurePointInArena = useCallback(
    (
      el: HTMLElement | null,
      fallbackSide: SeatSide | 'center' | 'draw',
    ): { x: number; y: number } => {
      const arena = arenaRef.current;
      if (!arena) return { x: 180, y: 200 };
      const arenaRect = arena.getBoundingClientRect();
      const w = arenaRect.width || 360;
      const h = arenaRect.height || 480;
      const clampX = (v: number) => Math.max(26, Math.min(w - 26, v));
      const clampY = (v: number) => Math.max(26, Math.min(h - 26, v));

      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          return {
            x: clampX(r.left - arenaRect.left + r.width / 2),
            y: clampY(r.top - arenaRect.top + r.height / 2),
          };
        }
      }

      if (fallbackSide === 'top') return { x: w * 0.5, y: h * 0.14 };
      if (fallbackSide === 'bottom') return { x: w * 0.5, y: h * 0.82 };
      if (fallbackSide === 'left') return { x: w * 0.11, y: h * 0.44 };
      if (fallbackSide === 'right') return { x: w * 0.89, y: h * 0.44 };
      if (fallbackSide === 'draw') return { x: w * 0.66, y: h * 0.44 };
      return { x: w * 0.44, y: h * 0.44 };
    },
    [],
  );

  // Keep latest values in refs so the action animation effect fires strictly once per unique lastAction.id
  const latestLastActionRef = useRef<UnoLastAction | null | undefined>(game.lastAction);
  latestLastActionRef.current = game.lastAction;
  const latestTopCardRef = useRef<UnoCard>(game.topCard);
  latestTopCardRef.current = game.topCard;
  const latestActiveColorRef = useRef<UnoColor>(game.activeColor);
  latestActiveColorRef.current = game.activeColor;
  const latestSideMapRef = useRef<Record<string, SeatSide>>(compassSeats.sideByPlayerId);
  latestSideMapRef.current = compassSeats.sideByPlayerId;

  const latestDiscardCountRef = useRef<number>(game.discardCount);
  latestDiscardCountRef.current = game.discardCount;
  const latestTurnCountRef = useRef<number>(game.turnCount);
  latestTurnCountRef.current = game.turnCount;
  const latestRecentActionsRef = useRef<UnoLastAction[] | undefined>(game.recentActions);
  latestRecentActionsRef.current = game.recentActions;

  const roundSessionKey = `${game.startedAt ?? 0}:${game.roundNumber}`;
  const lastActionId = game.lastAction?.id ?? null;

  // Clear pending played card lock as soon as the card leaves the player's hand or a new round starts
  useEffect(() => {
    if (pendingPlayedCardId && !myHand.some((c) => c.id === pendingPlayedCardId)) {
      setPendingPlayedCardId(null);
      if (pendingPlaySafetyTimerRef.current !== null) {
        window.clearTimeout(pendingPlaySafetyTimerRef.current);
        pendingPlaySafetyTimerRef.current = null;
      }
    }
  }, [myHand, pendingPlayedCardId]);

  useEffect(() => {
    setPendingPlayedCardId(null);
    optimisticSelfPlayRef.current = null;
    if (pendingPlaySafetyTimerRef.current !== null) {
      window.clearTimeout(pendingPlaySafetyTimerRef.current);
      pendingPlaySafetyTimerRef.current = null;
    }
  }, [roundSessionKey]);

  // Combine in-flight drawn cards + optimistically played card so played cards vanish on frame 0
  const combinedHiddenCardIds = useMemo(() => {
    if (!pendingPlayedCardId) return inFlightDrawnCardIds;
    const merged = new Set(inFlightDrawnCardIds);
    merged.add(pendingPlayedCardId);
    return merged;
  }, [inFlightDrawnCardIds, pendingPlayedCardId]);

  // Synchronized Action-Card Overlays + Solid Spatial Card Flights + Sound (strictly once per unique action)
  useEffect(() => {
    // Seed existing actions on initial mount or round reset so stale flights never replay
    if (seenRoundSessionKeyRef.current !== roundSessionKey) {
      seenRoundSessionKeyRef.current = roundSessionKey;
      seenActionIdsRef.current = new Set();
      seenPlayKeysRef.current = new Set();
      if (latestLastActionRef.current?.id) {
        seenActionIdsRef.current.add(latestLastActionRef.current.id);
      }
      for (const entry of latestRecentActionsRef.current ?? []) {
        if (entry?.id) seenActionIdsRef.current.add(entry.id);
      }
      return;
    }

    const action = latestLastActionRef.current;
    if (!action || !lastActionId) return;

    if (seenActionIdsRef.current.has(action.id)) return;
    seenActionIdsRef.current.add(action.id);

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
      const playDedupKey = `${roundSessionKey}:${action.actorId}:${action.card.id}:${latestDiscardCountRef.current}:${latestTurnCountRef.current}`;
      if (seenPlayKeysRef.current.has(playDedupKey)) return;
      seenPlayKeysRef.current.add(playDedupKey);
    }

    const optimisticMatch =
      isCardPlayAction &&
      action.card &&
      action.actorId === currentPlayerId &&
      optimisticSelfPlayRef.current &&
      optimisticSelfPlayRef.current.cardId === action.card.id &&
      Date.now() - optimisticSelfPlayRef.current.at < 5000;

    if (optimisticMatch) {
      optimisticSelfPlayRef.current = null;
    }

    if (action.type === 'uno') {
      sound.buzz();
    } else if (action.type === 'uno-penalty' || action.type === 'timeout') {
      sound.wrong();
    } else if (!optimisticMatch) {
      if (
        action.type === 'draw2' ||
        action.type === 'wild4' ||
        action.type === 'skip' ||
        action.type === 'reverse'
      ) {
        sound.reveal();
      } else if (action.type === 'play' || action.type === 'wild' || action.type === 'draw') {
        sound.click();
      }
    }

    if (action.type === 'reverse') {
      setReversePulseKey((k) => k + 1);
    }

    // Build synchronized solid card flights (Player -> Center AND Draw Pile -> Target Seat/Hand)
    const spawnedFlights: UnoCardFlight[] = [];
    const sideByPlayerId = latestSideMapRef.current;
    const isCompactTable =
      (typeof window !== 'undefined' ? window.innerWidth : 640) < 640;
    const actorSide: SeatSide =
      sideByPlayerId[action.actorId] ??
      (action.actorId === currentPlayerId ? 'bottom' : 'top');

    const playFlightDurationMs = 260;
    let playFlightId: string | null = null;
    let flushedPlayFlightId: string | null = null;

    if (isCardPlayAction && action.card && !optimisticMatch) {
      const isSelfPlay = action.actorId === currentPlayerId;
      const cachedOrigin = lastPlayedOriginRef.current;
      const useExactHandOrigin =
        isSelfPlay &&
        cachedOrigin &&
        cachedOrigin.cardId === action.card.id &&
        Date.now() - cachedOrigin.timestamp < 5000;

      const from = useExactHandOrigin
        ? { x: cachedOrigin.x, y: cachedOrigin.y }
        : isSelfPlay
          ? measurePointInArena(myHandRef.current ?? seatRefs.current[action.actorId] ?? null, 'bottom')
          : measurePointInArena(seatRefs.current[action.actorId] ?? null, actorSide);

      if (useExactHandOrigin) {
        lastPlayedOriginRef.current = null;
      }

      const to = measurePointInArena(discardPileRef.current, 'center');
      const fromRotate = useExactHandOrigin
        ? cachedOrigin.angle
        : actorSide === 'left'
          ? -24
          : actorSide === 'right'
            ? 24
            : actorSide === 'top'
              ? 14
              : -8;

      playFlightId = `fly-play-${action.id}`;
      spawnedFlights.push({
        id: playFlightId,
        kind: 'play',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        card: action.card,
        activeColor: action.chosenColor ?? latestActiveColorRef.current,
        fromRotate,
        toRotate: -3,
        fromScale: isSelfPlay ? (isCompactTable ? 0.86 : 1) : isCompactTable ? 0.52 : 0.64,
        toScale: isCompactTable ? 0.82 : 1,
        durationMs: playFlightDurationMs,
        delayMs: 0,
      });

      // Flush any previous in-flight card immediately on rapid back-to-back plays
      if (pendingPlayFlightRef.current) {
        const prevPending = pendingPlayFlightRef.current;
        flushedPlayFlightId = prevPending.flightId;
        if (commitTopCardTimerRef.current !== null) {
          window.clearTimeout(commitTopCardTimerRef.current);
          commitTopCardTimerRef.current = null;
        }
        setDisplayedTopCard(prevPending.card);
        setDisplayedActiveColor(prevPending.color);
        pendingPlayFlightRef.current = null;
      }

      // Keep previous card solid on the discard pile until PlayFlightCard calls onFlightComplete on exact landing frame
      const landedCard = latestTopCardRef.current;
      const landedColor = latestActiveColorRef.current;
      pendingTopCardIdRef.current = landedCard.id;
      pendingPlayFlightRef.current = {
        flightId: playFlightId,
        card: landedCard,
        color: landedColor,
      };
      const flightIdToFinish = playFlightId;
      // Defensive fallback only for backgrounded tabs where rAF pauses
      commitTopCardTimerRef.current = window.setTimeout(() => {
        commitPlayFlightLanding(flightIdToFinish);
      }, playFlightDurationMs + 140);
    }

    const drawSourceEl = drawPileCardRef.current ?? drawPileRef.current;
    const drawFromScale = isCompactTable ? 0.78 : 1;

    // Forced draw attached to +2 / +4 (automatic forced draw or immediate rule)
    if (action.forcedDrawTargetId && (action.forcedDrawCount ?? 0) > 0) {
      const victimId = action.forcedDrawTargetId;
      const isVictimSelf = victimId === currentPlayerId;
      const victimSide: SeatSide =
        sideByPlayerId[victimId] ?? (isVictimSelf ? 'bottom' : 'top');
      const from = measurePointInArena(drawSourceEl, 'draw');
      const to = isVictimSelf
        ? measurePointInArena(myHandRef.current ?? seatRefs.current[victimId] ?? null, 'bottom')
        : measurePointInArena(seatRefs.current[victimId] ?? null, victimSide);
      const penaltyCount = action.forcedDrawCount ?? action.count ?? 2;
      const drawFlightId = `fly-forced-${action.id}`;
      if (isVictimSelf) {
        pendingSelfDrawFlightIdRef.current = drawFlightId;
      }
      spawnedFlights.push({
        id: drawFlightId,
        kind: 'draw',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        cardCount: penaltyCount,
        badgeText: `+${penaltyCount} إجباري`,
        fromScale: drawFromScale,
        toScale: isVictimSelf ? (isCompactTable ? 0.86 : 0.96) : isCompactTable ? 0.42 : 0.48,
        toRotate: victimSide === 'left' ? -16 : victimSide === 'right' ? 16 : 0,
        isToSelf: isVictimSelf,
        durationMs: isVictimSelf ? 340 : 370,
        delayMs: isCardPlayAction ? 200 : 0,
      });
    } else if (
      action.type === 'draw' ||
      (action.type === 'timeout' && (action.count ?? 0) > 0)
    ) {
      const isActorSelf = action.actorId === currentPlayerId;
      const from = measurePointInArena(drawSourceEl, 'draw');
      const to = isActorSelf
        ? measurePointInArena(myHandRef.current ?? seatRefs.current[action.actorId] ?? null, 'bottom')
        : measurePointInArena(seatRefs.current[action.actorId] ?? null, actorSide);
      const cnt = action.count ?? 1;
      const drawFlightId = `fly-draw-${action.id}`;
      if (isActorSelf) {
        pendingSelfDrawFlightIdRef.current = drawFlightId;
      }
      spawnedFlights.push({
        id: drawFlightId,
        kind: 'draw',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        cardCount: cnt,
        badgeText: cnt > 1 ? `+${cnt}` : null,
        fromScale: drawFromScale,
        toScale: isActorSelf ? (isCompactTable ? 0.86 : 0.96) : isCompactTable ? 0.42 : 0.48,
        toRotate: actorSide === 'left' ? -16 : actorSide === 'right' ? 16 : 0,
        isToSelf: isActorSelf,
        durationMs: isActorSelf ? 320 : 360,
        delayMs: 0,
      });
    } else if (action.type === 'uno-penalty' && action.targetId) {
      const isVictimSelf = action.targetId === currentPlayerId;
      const victimSide: SeatSide =
        sideByPlayerId[action.targetId] ?? (isVictimSelf ? 'bottom' : 'top');
      const from = measurePointInArena(drawSourceEl, 'draw');
      const to = isVictimSelf
        ? measurePointInArena(myHandRef.current ?? seatRefs.current[action.targetId] ?? null, 'bottom')
        : measurePointInArena(seatRefs.current[action.targetId] ?? null, victimSide);
      const drawFlightId = `fly-penalty-${action.id}`;
      if (isVictimSelf) {
        pendingSelfDrawFlightIdRef.current = drawFlightId;
      }
      spawnedFlights.push({
        id: drawFlightId,
        kind: 'draw',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        cardCount: 2,
        badgeText: '+2 عقوبة!',
        fromScale: drawFromScale,
        toScale: isVictimSelf ? (isCompactTable ? 0.86 : 0.96) : isCompactTable ? 0.42 : 0.48,
        toRotate: victimSide === 'left' ? -16 : victimSide === 'right' ? 16 : 0,
        isToSelf: isVictimSelf,
        durationMs: isVictimSelf ? 340 : 370,
        delayMs: 0,
      });
    }

    if (spawnedFlights.length > 0) {
      const nonPlayIds = new Set(
        spawnedFlights.filter((f) => f.id !== playFlightId).map((f) => f.id),
      );
      setCardFlights((prev) => [
        ...prev.filter((f) => f.id !== flushedPlayFlightId).slice(-4),
        ...spawnedFlights,
      ]);
      // Defensive cleanup timer only in case a tab was backgrounded mid-draw
      if (nonPlayIds.size > 0) {
        const clearTimer = window.setTimeout(() => {
          setCardFlights((prev) => prev.filter((f) => !nonPlayIds.has(f.id)));
        }, 1250);
        flightTimersRef.current.push(clearTimer);
      }
    }

    if (isAnimatedUnoAction(action)) {
      if (overlayDelayTimerRef.current !== null) {
        window.clearTimeout(overlayDelayTimerRef.current);
        overlayDelayTimerRef.current = null;
      }
      if (overlayTimerRef.current !== null) {
        window.clearTimeout(overlayTimerRef.current);
        overlayTimerRef.current = null;
      }
      const actionIdToClear = action.id;
      const startDelayMs = isCardPlayAction ? (optimisticMatch ? 40 : 180) : 0;
      const triggerOverlay = () => {
        setActiveOverlayAction(action);
        overlayTimerRef.current = window.setTimeout(() => {
          setActiveOverlayAction((cur) => (cur?.id === actionIdToClear ? null : cur));
          overlayTimerRef.current = null;
        }, 950);
      };
      if (startDelayMs > 0) {
        overlayDelayTimerRef.current = window.setTimeout(() => {
          overlayDelayTimerRef.current = null;
          triggerOverlay();
        }, startDelayMs);
      } else {
        triggerOverlay();
      }
    }
  }, [
    roundSessionKey,
    lastActionId,
    currentPlayerId,
    measurePointInArena,
    commitPlayFlightLanding,
  ]);

  // Runs AFTER the action flight effect: syncs discard pile immediately on non-play transitions (e.g. new round/reset)
  useEffect(() => {
    if (pendingTopCardIdRef.current === game.topCard.id) return;
    if (commitTopCardTimerRef.current !== null) {
      window.clearTimeout(commitTopCardTimerRef.current);
      commitTopCardTimerRef.current = null;
      pendingTopCardIdRef.current = null;
      pendingPlayFlightRef.current = null;
    }
    setDisplayedTopCard(game.topCard);
    setDisplayedActiveColor(game.activeColor);
  }, [game.topCard, game.activeColor]);

  const activeTurnPlayer = playerMap[activeTurnPlayerId];

  // Compact 3-line fading action log synced via Firebase (deduplicated by ID)
  const recentLog = useMemo(() => {
    const rawList =
      game.recentActions && game.recentActions.length > 0
        ? game.recentActions
        : game.lastAction
          ? [game.lastAction]
          : [];
    const seen = new Set<string>();
    const unique: UnoLastAction[] = [];
    for (const item of rawList) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      unique.push(item);
    }
    return unique.slice(-3);
  }, [game.recentActions, game.lastAction]);

  const busyRef = useRef(isActionBusy);
  busyRef.current = isActionBusy;

  const runAction = useCallback(async (fn: () => Promise<void> | void) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setIsActionBusy(true);
    try {
      await Promise.resolve(fn());
    } finally {
      busyRef.current = false;
      setIsActionBusy(false);
    }
  }, []);

  // Zero-latency optimistic launch: card leaves hand & flies to discard pile on frame 0 before Firebase round-trip
  const launchOptimisticSelfPlay = useCallback(
    (card: UnoCard, chosenColor?: UnoColor) => {
      const effectiveColor: UnoColor =
        chosenColor ??
        (card.color === 'wild' ? latestActiveColorRef.current : card.color);

      if (
        card.value === 'draw2' ||
        card.value === 'wild4' ||
        card.value === 'skip' ||
        card.value === 'reverse'
      ) {
        sound.reveal();
      } else {
        sound.click();
      }

      const isCompactTable =
        (typeof window !== 'undefined' ? window.innerWidth : 640) < 640;
      const cachedOrigin = lastPlayedOriginRef.current;
      const useExactHandOrigin =
        cachedOrigin &&
        cachedOrigin.cardId === card.id &&
        Date.now() - cachedOrigin.timestamp < 5000;

      const from = useExactHandOrigin
        ? { x: cachedOrigin.x, y: cachedOrigin.y }
        : measurePointInArena(myHandRef.current ?? seatRefs.current[currentPlayerId] ?? null, 'bottom');

      if (useExactHandOrigin) {
        lastPlayedOriginRef.current = null;
      }

      const to = measurePointInArena(discardPileRef.current, 'center');
      const fromRotate = useExactHandOrigin ? cachedOrigin.angle : -8;
      const flightDurationMs = 205;
      const flightId = `fly-opt-${card.id}-${Date.now()}`;

      let flushedFlightId: string | null = null;
      if (pendingPlayFlightRef.current) {
        const prevPending = pendingPlayFlightRef.current;
        flushedFlightId = prevPending.flightId;
        if (commitTopCardTimerRef.current !== null) {
          window.clearTimeout(commitTopCardTimerRef.current);
          commitTopCardTimerRef.current = null;
        }
        setDisplayedTopCard(prevPending.card);
        setDisplayedActiveColor(prevPending.color);
        pendingPlayFlightRef.current = null;
      }

      pendingTopCardIdRef.current = card.id;
      pendingPlayFlightRef.current = {
        flightId,
        card,
        color: effectiveColor,
      };
      optimisticSelfPlayRef.current = {
        cardId: card.id,
        flightId,
        at: Date.now(),
      };

      const flight: UnoCardFlight = {
        id: flightId,
        kind: 'play',
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        card,
        activeColor: effectiveColor,
        fromRotate,
        toRotate: -3,
        fromScale: isCompactTable ? 0.86 : 1,
        toScale: isCompactTable ? 0.82 : 1,
        durationMs: flightDurationMs,
        delayMs: 0,
      };

      setCardFlights((prev) => [
        ...prev.filter((f) => f.id !== flushedFlightId).slice(-4),
        flight,
      ]);

      commitTopCardTimerRef.current = window.setTimeout(() => {
        commitPlayFlightLanding(flightId);
      }, flightDurationMs + 130);

      return flightId;
    },
    [currentPlayerId, measurePointInArena, commitPlayFlightLanding],
  );

  const rollbackOptimisticSelfPlay = useCallback((cardId: string, flightId: string) => {
    if (optimisticSelfPlayRef.current?.flightId === flightId) {
      optimisticSelfPlayRef.current = null;
    }
    if (pendingPlayFlightRef.current?.flightId === flightId) {
      if (commitTopCardTimerRef.current !== null) {
        window.clearTimeout(commitTopCardTimerRef.current);
        commitTopCardTimerRef.current = null;
      }
      pendingTopCardIdRef.current = null;
      pendingPlayFlightRef.current = null;
    }
    setCardFlights((prev) => prev.filter((f) => f.id !== flightId));
    setDisplayedTopCard(latestTopCardRef.current);
    setDisplayedActiveColor(latestActiveColorRef.current);
    setPendingPlayedCardId((cur) => (cur === cardId ? null : cur));
  }, []);

  const schedulePendingPlaySafetyClear = useCallback((cardId: string) => {
    if (pendingPlaySafetyTimerRef.current !== null) {
      window.clearTimeout(pendingPlaySafetyTimerRef.current);
    }
    pendingPlaySafetyTimerRef.current = window.setTimeout(() => {
      pendingPlaySafetyTimerRef.current = null;
      setPendingPlayedCardId((cur) => (cur === cardId ? null : cur));
      if (optimisticSelfPlayRef.current?.cardId === cardId) {
        optimisticSelfPlayRef.current = null;
        if (latestTopCardRef.current.id !== cardId) {
          setDisplayedTopCard(latestTopCardRef.current);
          setDisplayedActiveColor(latestActiveColorRef.current);
        }
      }
    }, 1800);
  }, []);

  const handleCardClick = useCallback(
    (card: UnoCard, origin?: UnoCardOriginInfo) => {
      if (
        !isMyTurn ||
        busyRef.current ||
        pendingPlayedCardId !== null ||
        !playableIds.has(card.id)
      ) {
        return;
      }

      // Record exact card slot coordinates inside the tabletop arena so the played card launches directly from hand
      if (origin?.element) {
        const pt = measurePointInArena(origin.element, 'bottom');
        lastPlayedOriginRef.current = {
          cardId: card.id,
          x: pt.x,
          y: pt.y,
          angle: origin.angle,
          timestamp: Date.now(),
        };
      }

      if (card.color === 'wild') {
        sound.click();
        setPendingWildCard(card);
        return;
      }

      const declareUnoNow = myHand.length === 2 && isUnoArmed;
      setPendingPlayedCardId(card.id);
      const flightId = launchOptimisticSelfPlay(card);
      schedulePendingPlaySafetyClear(card.id);

      void runAction(async () => {
        try {
          await onPlayCard(card.id, undefined, declareUnoNow);
        } catch {
          rollbackOptimisticSelfPlay(card.id, flightId);
        }
      });
    },
    [
      isMyTurn,
      pendingPlayedCardId,
      playableIds,
      myHand.length,
      isUnoArmed,
      onPlayCard,
      runAction,
      measurePointInArena,
      launchOptimisticSelfPlay,
      rollbackOptimisticSelfPlay,
      schedulePendingPlaySafetyClear,
    ],
  );

  const handleChooseWildColor = useCallback(
    (color: UnoColor) => {
      if (!pendingWildCard || busyRef.current || pendingPlayedCardId !== null) return;
      const cardToPlay = pendingWildCard;
      setPendingWildCard(null);
      const declareUnoNow = myHand.length === 2 && isUnoArmed;
      setPendingPlayedCardId(cardToPlay.id);
      const flightId = launchOptimisticSelfPlay(cardToPlay, color);
      schedulePendingPlaySafetyClear(cardToPlay.id);

      void runAction(async () => {
        try {
          await onPlayCard(cardToPlay.id, color, declareUnoNow);
        } catch {
          rollbackOptimisticSelfPlay(cardToPlay.id, flightId);
        }
      });
    },
    [
      pendingWildCard,
      pendingPlayedCardId,
      myHand.length,
      isUnoArmed,
      onPlayCard,
      runAction,
      launchOptimisticSelfPlay,
      rollbackOptimisticSelfPlay,
      schedulePendingPlaySafetyClear,
    ],
  );

  const handleDrawFromPile = useCallback(() => {
    if (!isMyTurn || busyRef.current || Boolean(game.pendingDrawnCardId)) return;
    sound.click();
    void runAction(() => onDrawCard());
  }, [isMyTurn, game.pendingDrawnCardId, onDrawCard, runAction]);

  const handlePassAfterDraw = useCallback(() => {
    if (!isMyTurn || busyRef.current || !game.pendingDrawnCardId) return;
    sound.click();
    void runAction(() => onPassAfterDraw());
  }, [isMyTurn, game.pendingDrawnCardId, onPassAfterDraw, runAction]);

  const handlePressUno = useCallback(() => {
    if (!canPressUno || busyRef.current) return;
    sound.buzz();
    if (myHand.length === 2) {
      setLocalArmedUno(true);
    }
    void runAction(() => onCallUno());
  }, [canPressUno, myHand.length, onCallUno, runAction]);

  const handleCatchPenalty = useCallback(
    (targetId: string) => {
      if (busyRef.current) return;
      sound.buzz();
      void runAction(() => onCatchUnoPenalty(targetId));
    },
    [onCatchUnoPenalty, runAction],
  );

  // Multi-round intermediate screen
  if (game.phase === 'round-end') {
    const roundWinnerId = game.roundWinnerId ?? game.winnerId;
    const roundWinner = roundWinnerId ? playerMap[roundWinnerId] : null;
    const standings = [...activeTurnOrder]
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
          className="rounded-3xl bg-[#1B1E26] border border-white/[0.08] p-5 sm:p-7 space-y-5"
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
                        ? 'bg-[#B83842]/12 border-[#C9444F]/35'
                        : 'bg-[#16191F] border-white/[0.06]'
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
                  className="min-h-[46px] px-6 rounded-2xl bg-[#B83842] hover:bg-[#DC2626] text-white font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-sm shadow-black/25 cursor-pointer"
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
                  className="min-h-[46px] px-6 rounded-2xl bg-[#16191F] border border-white/12 hover:border-white/25 text-zinc-100 font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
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
    const podiumEntries: PodiumEntry[] = activeTurnOrder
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

  const hasSideRails = compassSeats.left.length > 0 || compassSeats.right.length > 0;

  return (
    <div className="w-full max-w-5xl mx-auto flex-1 min-h-0 flex flex-col px-1.5 sm:px-5 py-1 sm:py-2 gap-1 sm:gap-2">
      {/* Slim Top Status Bar — Global Table Info Only (Turn & Timer Unified in Bottom Dock) */}
      <section className="shrink-0 rounded-xl sm:rounded-2xl bg-[#1B1E26] border border-white/[0.08] px-2 sm:px-4 py-1 sm:py-1.5 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-[#B83842]/18 border border-[#C9444F]/40 px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-display font-black text-red-200 tabular-nums shrink-0">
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
            className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-[#16191F] border border-white/10 px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-semibold text-zinc-200 shrink-0"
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
            <span className="sm:hidden">
              {game.direction === 1 ? 'مع العقارب' : 'عكس العقارب'}
            </span>
          </div>

          {pendingDrawCount > 0 && (
            <div className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-red-500/20 border border-red-400/55 px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-display font-black text-red-100 shrink-0">
              <Flame className="w-3 h-3 text-amber-300 shrink-0" />
              <span>سحب</span>
              <span dir="ltr" className="font-mono tabular-nums">
                +{pendingDrawCount}
              </span>
            </div>
          )}
        </div>

        {/* Active Players & Waiting Spectators Count (No Confusing '+' Prefix) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {waitingSpectatorsCount > 0 && (
            <div
              title={`${waitingSpectatorsCount} منتظر للجولة القادمة`}
              className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-sky-500/12 border border-sky-400/30 px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-sky-200 shrink-0"
            >
              <span>منتظر:</span>
              <span className="font-mono font-bold tabular-nums">
                {waitingSpectatorsCount}
              </span>
            </div>
          )}
          <span className="inline-flex items-center gap-1 rounded-lg sm:rounded-xl bg-[#16191F] border border-white/10 px-2 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-bold text-zinc-300 shrink-0">
            <Users className="w-3 h-3 text-zinc-400 shrink-0" />
            <span className="font-mono tabular-nums">{activeTurnOrder.length}</span>
            <span className="hidden sm:inline text-zinc-400 font-medium">مشاركين</span>
          </span>
        </div>
      </section>

      {/* Main UNO Tabletop Arena — Geometric Clockwise Compass Seating (Top / Left / Right / Bottom) */}
      <section
        ref={arenaRef}
        className="relative flex-1 min-h-0 flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-white/[0.09] overflow-hidden shadow-2xl px-1.5 sm:px-4 pt-1.5 sm:pt-3 pb-1.5 sm:pb-3 gap-1 sm:gap-2"
        style={{
          background: `radial-gradient(ellipse 72% 54% at 50% 44%, ${activeColorVisual.glowRgba} 0%, rgba(16, 20, 36, 0.96) 54%, #0A0C14 100%)`,
        }}
      >
        {/* Synchronized Card Flight Layer (Player -> Center & Draw Pile -> Target Player) */}
        <UnoCardFlightLayer
          flights={cardFlights}
          onFlightComplete={handleFlightComplete}
        />

        {/* TOP SEAT(S) — Strictly LTR left-to-right to match clockwise flow */}
        {compassSeats.top.length > 0 && (
          <div
            dir="ltr"
            className="relative z-10 shrink-0 flex items-start justify-center gap-1.5 sm:gap-2.5"
          >
            {compassSeats.top.map((pid) => {
              const opp = playerMap[pid];
              const isWaitingSeat = !activeOrderSet.has(pid);
              const cardCount = isWaitingSeat ? 0 : (game.handCounts?.[pid] ?? 0);
              return (
                <OpponentSeatCard
                  key={pid}
                  playerId={pid}
                  player={opp}
                  cardCount={cardCount}
                  isTheirTurn={!isWaitingSeat && activeTurnPlayerId === pid}
                  isWaitingSpectator={isWaitingSeat}
                  hasUnoSafe={!isWaitingSeat && cardCount === 1 && Boolean(game.unoCalledBy?.[pid])}
                  isVulnerable={
                    !isWaitingSeat &&
                    game.unoVulnerablePlayerId === pid &&
                    cardCount === 1 &&
                    !game.unoCalledBy?.[pid]
                  }
                  canCatch={isParticipant}
                  isActionBusy={isActionBusy}
                  orientation="top"
                  compactTop={compassSeats.top.length >= 2}
                  onCatch={handleCatchPenalty}
                  setSeatRef={getSeatRef(pid)}
                />
              );
            })}
          </div>
        )}

        {/* MIDDLE COMPASS ROW: Physical Left Seat(s) | Center Table + Log | Physical Right Seat(s) */}
        <div
          dir="ltr"
          className={`relative z-10 flex-1 min-h-0 grid items-center gap-1 sm:gap-3 ${
            hasSideRails
              ? 'grid-cols-[64px_minmax(0,1fr)_64px] sm:grid-cols-[136px_minmax(0,1fr)_136px] md:grid-cols-[158px_minmax(0,1fr)_158px]'
              : 'grid-cols-1'
          }`}
        >
          {/* Physical LEFT Seat Rail — flex-col-reverse so left[0] is bottom-left and left[1] is top-left (clockwise) */}
          {hasSideRails && (
            <div className="flex flex-col-reverse items-center justify-center gap-1.5 sm:gap-2.5 min-w-0">
              {compassSeats.left.map((pid) => {
                const opp = playerMap[pid];
                const isWaitingSeat = !activeOrderSet.has(pid);
                const cardCount = isWaitingSeat ? 0 : (game.handCounts?.[pid] ?? 0);
                return (
                  <OpponentSeatCard
                    key={pid}
                    playerId={pid}
                    player={opp}
                    cardCount={cardCount}
                    isTheirTurn={!isWaitingSeat && activeTurnPlayerId === pid}
                    isWaitingSpectator={isWaitingSeat}
                    hasUnoSafe={!isWaitingSeat && cardCount === 1 && Boolean(game.unoCalledBy?.[pid])}
                    isVulnerable={
                      !isWaitingSeat &&
                      game.unoVulnerablePlayerId === pid &&
                      cardCount === 1 &&
                      !game.unoCalledBy?.[pid]
                    }
                    canCatch={isParticipant}
                    isActionBusy={isActionBusy}
                    orientation="side"
                    onCatch={handleCatchPenalty}
                    setSeatRef={getSeatRef(pid)}
                  />
                );
              })}
            </div>
          )}

          {/* CENTER TABLE: Discard Card + Direction Ring + Draw Pile ("لمتنا") + 3-Line Fading Log */}
          <div
            dir="rtl"
            className="flex flex-col items-center justify-center min-w-0 gap-1.5 sm:gap-2.5 py-0.5 sm:py-1"
          >
            <div className="flex items-center justify-center gap-2 sm:gap-7 md:gap-10">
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
                  <div
                    ref={drawPileCardRef}
                    className="relative scale-[0.78] sm:scale-100 origin-center"
                  >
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

                <div className="text-center leading-none -mt-1 sm:mt-0">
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
                  <span className="text-[9px] sm:text-[10px] text-zinc-400">
                    <span className="font-mono tabular-nums">{game.drawPileCount}</span> كرت
                  </span>
                </div>
              </div>

              {/* Active Discard Pile + Clear Outer Direction Ring + Action Symbol Overlay */}
              <div className="flex flex-col items-center shrink-0">
                <div
                  ref={discardPileRef}
                  className="relative w-[130px] h-[130px] sm:w-[196px] sm:h-[196px] md:w-[218px] md:h-[218px] flex items-center justify-center shrink-0"
                >
                  <DirectionRing
                    direction={game.direction}
                    colorHex={activeColorVisual.ringColor}
                    reversePulseKey={reversePulseKey}
                  />

                  {/* Stable solid discard pile card — swaps on exact landing frame with zero remount */}
                  <div
                    ref={discardCardSlotRef}
                    className="relative z-10 flex items-center justify-center"
                    style={{ transform: 'rotate(-3deg)' }}
                  >
                    <div className="scale-[0.82] sm:scale-100 origin-center">
                      <UnoCardFace
                        card={displayedTopCard}
                        size="md"
                        activeColor={displayedActiveColor}
                      />
                    </div>
                  </div>

                  {/* Synchronized Action-Card Overlay (Skip, Reverse, +2, Wild, +4, UNO) */}
                  <UnoActionOverlay
                    action={activeOverlayAction}
                    activeColor={game.activeColor}
                  />
                </div>

                {displayedTopCard.color === 'wild' && (
                  <div
                    className={`mt-0.5 inline-flex items-center gap-1 rounded-lg sm:rounded-xl border px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[11px] font-display font-extrabold shadow-lg backdrop-blur-sm ${
                      (UNO_COLOR_VISUALS[displayedActiveColor] ?? activeColorVisual).badgeClass
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full border border-white/70 ${
                        (UNO_COLOR_VISUALS[displayedActiveColor] ?? activeColorVisual).swatchClass
                      }`}
                    />
                    <span>
                      {(UNO_COLOR_VISUALS[displayedActiveColor] ?? activeColorVisual).labelAr}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 3-Line Fading Recent Action Feed directly under the center table (Fixed height prevents vertical jitter) */}
            <div
              aria-live="polite"
              className="w-full max-w-md mx-auto text-center space-y-0.5 h-[42px] sm:h-[52px] overflow-hidden flex flex-col justify-end px-1 mt-0.5"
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
                    className={`leading-tight truncate transition-opacity duration-200 ${opacityClass} ${getActionToneClass(
                      entry,
                    )}`}
                  >
                    {entry.message}
                  </p>
                );
              })}
            </div>
          </div>

          {/* Physical RIGHT Seat Rail — flex-col so right[0] is top-right and right[1] is bottom-right (clockwise) */}
          {hasSideRails && (
            <div className="flex flex-col items-center justify-center gap-1.5 sm:gap-2.5 min-w-0">
              {compassSeats.right.map((pid) => {
                const opp = playerMap[pid];
                const isWaitingSeat = !activeOrderSet.has(pid);
                const cardCount = isWaitingSeat ? 0 : (game.handCounts?.[pid] ?? 0);
                return (
                  <OpponentSeatCard
                    key={pid}
                    playerId={pid}
                    player={opp}
                    cardCount={cardCount}
                    isTheirTurn={!isWaitingSeat && activeTurnPlayerId === pid}
                    isWaitingSpectator={isWaitingSeat}
                    hasUnoSafe={!isWaitingSeat && cardCount === 1 && Boolean(game.unoCalledBy?.[pid])}
                    isVulnerable={
                      !isWaitingSeat &&
                      game.unoVulnerablePlayerId === pid &&
                      cardCount === 1 &&
                      !game.unoCalledBy?.[pid]
                    }
                    canCatch={isParticipant}
                    isActionBusy={isActionBusy}
                    orientation="side"
                    onCatch={handleCatchPenalty}
                    setSeatRef={getSeatRef(pid)}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* BOTTOM PLAYER ZONE: Clean Fanned Arc Hand + Unified Turn/Timer/Action Dock */}
        <div
          ref={getSeatRef(currentPlayerId)}
          className="relative z-20 shrink-0 flex flex-col gap-1.5 sm:gap-2 pt-0.5"
        >
          {/* Fanned Arc Player Hand — Zero Horizontal Scrollbar */}
          <div ref={myHandRef}>
            {isParticipant ? (
              myHand.length > 0 ? (
                <UnoFannedHand
                  cards={myHand}
                  playableIds={playableIds}
                  pendingDrawnCardId={game.pendingDrawnCardId}
                  hiddenCardIds={combinedHiddenCardIds}
                  arrivingCardIds={arrivingCardIds}
                  isMyTurn={isMyTurn}
                  disabled={isActionBusy || pendingPlayedCardId !== null}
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

          {/* Unified Turn Status, Countdown & Action Controls Dock */}
          <UnoTurnDock
            isParticipant={isParticipant}
            isMyTurn={isMyTurn}
            isHost={isHost}
            isActivePlayerBotOrOffline={Boolean(
              activeTurnPlayer?.isBot ||
                (activeTurnPlayer && isPlayerOffline(activeTurnPlayer)),
            )}
            myAvatarId={playerMap[currentPlayerId]?.avatarId ?? 'fox'}
            activeTurnPlayer={activeTurnPlayer}
            myHandLength={myHand.length}
            playableCount={playableIds.size}
            hasPlayableCard={hasPlayableCard}
            pendingDrawCount={pendingDrawCount}
            pendingDrawType={pendingDrawType}
            hasPendingDrawnCard={Boolean(pendingDrawnCard)}
            hasTurnTimer={hasTurnTimer}
            turnTimerKey={turnTimerKey}
            turnEndsAt={effectiveTurnExpiresAt}
            turnExpiresAt={effectiveTurnExpiresAt}
            turnDurationSec={roomTurnDurationSec || 30}
            turnDurationMs={resolvedTurnDurationMs}
            fallbackExpiresAt={fallbackTurnExpiresAt}
            canPressUno={canPressUno}
            isUnoArmed={isUnoArmed}
            isActionBusy={isActionBusy}
            onPressUno={handlePressUno}
            onPassAfterDraw={handlePassAfterDraw}
            onDrawFromPile={handleDrawFromPile}
            onDisplayTimeout={handleDisplayTimeout}
          />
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
