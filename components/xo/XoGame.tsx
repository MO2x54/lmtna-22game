import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Clock,
  Crown,
  Equal,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { normalizeXoBoard } from '../../lib/xoEngine';
import { sound } from '../../lib/sound';
import { getSyncedServerNow } from '../../services/roomService';
import type {
  Player,
  RoomState,
  XoCell,
  XoGameState,
} from '../../types/game';
import { WinnerPodium, type PodiumEntry } from '../WinnerPodium';

interface XoGameProps {
  room: RoomState;
  game: XoGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onPlaceMark: (cellIndex: number) => Promise<void> | void;
  onTimeoutTurn: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => Promise<void> | void;
}

const XO_SLOT_STYLE = {
  1: {
    symbol: 'X' as const,
    stroke: '#FB7185',
    glowColor: 'rgba(244,63,94,0.65)',
    cardActive:
      'border-rose-500/70 bg-rose-500/12 shadow-[0_0_22px_rgba(225,45,57,0.22)]',
    cellWin:
      'border-rose-400/75 bg-rose-500/15 shadow-[0_0_24px_rgba(244,63,94,0.28)]',
    dotBg: 'bg-rose-500',
    textAccent: 'text-rose-400',
    badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
  2: {
    symbol: 'O' as const,
    stroke: '#FBBF24',
    glowColor: 'rgba(251,191,36,0.65)',
    cardActive:
      'border-amber-400/75 bg-amber-500/12 shadow-[0_0_22px_rgba(245,158,11,0.22)]',
    cellWin:
      'border-amber-300/80 bg-amber-400/15 shadow-[0_0_24px_rgba(251,191,36,0.28)]',
    dotBg: 'bg-amber-400',
    textAccent: 'text-amber-300',
    badgeBg: 'bg-amber-400/20 text-amber-200 border-amber-400/40',
  },
} as const;

function AnimatedXMark({ ghost = false }: { ghost?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`h-[62%] w-[62%] overflow-visible ${ghost ? 'opacity-28' : ''}`}
      aria-hidden="true"
    >
      <motion.line
        x1="20"
        y1="20"
        x2="80"
        y2="80"
        stroke="#F43F5E"
        strokeWidth="14"
        strokeLinecap="round"
        initial={ghost ? false : { pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      />
      <motion.line
        x1="80"
        y1="20"
        x2="20"
        y2="80"
        stroke="#FB7185"
        strokeWidth="14"
        strokeLinecap="round"
        initial={ghost ? false : { pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.22, delay: 0.08, ease: 'easeOut' }}
      />
    </svg>
  );
}

function AnimatedOMark({ ghost = false }: { ghost?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`h-[64%] w-[64%] overflow-visible ${ghost ? 'opacity-28' : ''}`}
      aria-hidden="true"
    >
      <motion.circle
        cx="50"
        cy="50"
        r="31"
        fill="none"
        stroke="#FBBF24"
        strokeWidth="14"
        strokeLinecap="round"
        initial={ghost ? false : { pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      />
    </svg>
  );
}

export function XoGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onPlaceMark,
  onTimeoutTurn,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: XoGameProps) {
  const [hoveredCell, setHoveredCell] = useState<number | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [showBoardOnFinish, setShowBoardOnFinish] = useState(false);
  const lastMoveIdRef = useRef<string | null>(null);
  const lastPhaseRef = useRef<string>(game.phase);
  const timeoutFiredKeyRef = useRef<string | null>(null);

  const board = useMemo(() => normalizeXoBoard(game.board), [game.board]);
  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const p1Id = game.playerIds[0];
  const p2Id = game.playerIds[1];
  const p1 = playerMap[p1Id];
  const p2 = playerMap[p2Id];

  const mySlot: 1 | 2 | null =
    currentPlayerId === p1Id ? 1 : currentPlayerId === p2Id ? 2 : null;
  const activeSlot: 1 | 2 = game.currentTurnId === p1Id ? 1 : 2;
  const isMyTurn =
    game.phase === 'playing' &&
    mySlot !== null &&
    game.currentTurnId === currentPlayerId;
  const isSpectator = mySlot === null;

  const winningSet = useMemo(
    () => new Set<number>(game.winningCells ?? []),
    [game.winningCells],
  );

  useEffect(() => {
    if (game.phase !== 'finished') {
      setShowBoardOnFinish(false);
    }
  }, [game.phase, game.roundNumber]);

  useEffect(() => {
    const moveId = game.lastMove?.id ?? null;
    if (moveId && moveId !== lastMoveIdRef.current) {
      lastMoveIdRef.current = moveId;
      sound.click();
    }
  }, [game.lastMove?.id]);

  useEffect(() => {
    if (game.phase !== lastPhaseRef.current) {
      if (game.phase === 'round-end') {
        if (game.isDraw) {
          sound.reveal();
        } else {
          sound.victory();
        }
      }
      lastPhaseRef.current = game.phase;
    }
  }, [game.phase, game.isDraw]);

  // Turn countdown timer
  useEffect(() => {
    if (game.phase !== 'playing' || !game.turnEndsAt || game.turnDurationSec <= 0) {
      setRemainingMs(null);
      return;
    }

    const turnKey = `${game.roundNumber}:${game.turnCount}:${game.turnEndsAt}`;
    const tick = () => {
      const left = Math.max(0, (game.turnEndsAt ?? 0) - getSyncedServerNow());
      setRemainingMs(left);
      if (
        left <= 0 &&
        timeoutFiredKeyRef.current !== turnKey &&
        (isHost || isMyTurn)
      ) {
        timeoutFiredKeyRef.current = turnKey;
        void onTimeoutTurn();
      }
    };

    tick();
    const id = window.setInterval(tick, 180);
    return () => window.clearInterval(id);
  }, [
    game.phase,
    game.turnEndsAt,
    game.turnDurationSec,
    game.roundNumber,
    game.turnCount,
    isHost,
    isMyTurn,
    onTimeoutTurn,
  ]);

  const handleCellClick = useCallback(
    async (cellIndex: number) => {
      if (!isMyTurn || isBusy) return;
      if (board[cellIndex] !== 0) return;

      setIsBusy(true);
      try {
        await onPlaceMark(cellIndex);
      } finally {
        setIsBusy(false);
      }
    },
    [board, isBusy, isMyTurn, onPlaceMark],
  );

  // SVG winning strike-through coordinates in a 300x300 viewBox
  const winningLineCoords = useMemo(() => {
    if (!game.winningCells || game.winningCells.length !== 3) return null;
    const first = game.winningCells[0];
    const last = game.winningCells[2];
    const r1 = Math.floor(first / 3);
    const c1 = first % 3;
    const r2 = Math.floor(last / 3);
    const c2 = last % 3;
    return {
      x1: c1 * 100 + 50,
      y1: r1 * 100 + 50,
      x2: c2 * 100 + 50,
      y2: r2 * 100 + 50,
      slot: (board[first] === 2 ? 2 : 1) as 1 | 2,
    };
  }, [board, game.winningCells]);

  const timerPct =
    game.turnDurationSec > 0 && remainingMs !== null
      ? Math.max(0, Math.min(100, (remainingMs / (game.turnDurationSec * 1000)) * 100))
      : null;
  const timerSec = remainingMs !== null ? Math.ceil(remainingMs / 1000) : null;
  const isTimerUrgent = timerSec !== null && timerSec <= 4;

  // Match finished -> WinnerPodium
  if (game.phase === 'finished' && !showBoardOnFinish) {
    const winnerPlayer = game.winnerId ? playerMap[game.winnerId] : null;
    const entries: PodiumEntry[] = [p1Id, p2Id]
      .filter(Boolean)
      .map((pid) => {
        const p = playerMap[pid];
        const wins = game.roundWins?.[pid] ?? 0;
        const symbol = pid === p1Id ? 'X' : 'O';
        return {
          id: pid,
          name: p?.name ?? 'لاعب',
          avatarId: p?.avatarId,
          isBot: p?.isBot,
          score: wins,
          scoreText: `${wins} ${wins === 1 ? 'جولة' : 'جولات'}`,
          subtitle: `رمز ${symbol} • رصيد الغرفة: ${room.scores?.[pid] ?? 0}`,
        };
      });

    return (
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <WinnerPodium
          title={
            winnerPlayer
              ? `فاز ${winnerPlayer.name} في إكس أو (XO)!`
              : 'انتهت مباراة إكس أو (XO)'
          }
          subtitle={`أفضل من ${game.bestOf} • ${game.roundWins?.[p1Id] ?? 0} - ${game.roundWins?.[p2Id] ?? 0}${game.draws > 0 ? ` • ${game.draws} تعادل` : ''}`}
          entries={entries}
          scoreUnit="جولات"
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          playAgainLabel="مباراة جديدة"
          lobbyLabel="العودة للّوبي"
          onPlayAgain={onRestartGame}
          onReturnToLobby={onReturnToLobby}
          extraContent={
            <button
              type="button"
              onClick={() => setShowBoardOnFinish(true)}
              className="mx-auto inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#1B1E28] px-4 py-2 text-xs font-bold text-zinc-200 transition hover:bg-[#232735]"
            >
              معاينة الشبكة النهائية
            </button>
          }
        />
      </div>
    );
  }

  const activePlayer = playerMap[game.currentTurnId];
  const roundWinner = game.roundWinnerId ? playerMap[game.roundWinnerId] : null;
  const p1Wins = game.roundWins?.[p1Id] ?? 0;
  const p2Wins = game.roundWins?.[p2Id] ?? 0;

  const renderPlayerCard = (player: Player | undefined, pid: string, slot: 1 | 2) => {
    const avatar = getAvatarById(player?.avatarId ?? 'fox');
    const style = XO_SLOT_STYLE[slot];
    const wins = game.roundWins?.[pid] ?? 0;
    const isActive = game.phase === 'playing' && game.currentTurnId === pid;
    const isRoundWin =
      (game.phase === 'round-end' || game.phase === 'finished') &&
      game.roundWinnerId === pid;
    const isSelf = pid === currentPlayerId;

    return (
      <div
        className={`relative flex min-w-0 flex-1 items-center gap-2 rounded-2xl border px-2.5 py-2 transition-all sm:gap-3 sm:px-3.5 sm:py-2.5 ${
          isActive || isRoundWin
            ? style.cardActive
            : 'border-white/10 bg-[#151822]/90'
        }`}
      >
        <div className="relative shrink-0">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg sm:h-10 sm:w-10 sm:text-xl ${avatar.bgClass}`}
          >
            {avatar.emoji}
          </div>
          <span
            className={`absolute -bottom-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-md border text-[11px] font-black leading-none ${style.badgeBg}`}
          >
            {style.symbol}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate text-xs font-black text-white sm:text-sm">
              {player?.name ?? 'لاعب'}
            </span>
            {player?.isBot && (
              <Bot className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            )}
            {isSelf && (
              <span className="shrink-0 text-[10px] font-bold text-zinc-400">
                (أنت)
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            {Array.from({ length: game.targetWins }).map((_, i) => (
              <span
                key={i}
                className={`h-2 w-4 rounded-full transition-all ${
                  i < wins ? style.dotBg : 'bg-white/12'
                }`}
              />
            ))}
            <span className={`text-[11px] font-black tabular-nums ${style.textAccent}`}>
              {wins}/{game.targetWins}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col items-center justify-center gap-3 sm:gap-4">
      {/* Compact Top Duel HUD */}
      <div className="flex w-full items-stretch gap-2 sm:gap-3">
        {renderPlayerCard(p1, p1Id, 1)}

        <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#141720]/95 px-2.5 py-1.5 text-center sm:px-3.5">
          <span className="text-[10px] font-bold text-zinc-400">
            جولة {game.roundNumber}
          </span>
          <span className="text-sm font-black tabular-nums text-white sm:text-base">
            {p1Wins} : {p2Wins}
          </span>
          {timerSec !== null && game.phase === 'playing' ? (
            <span
              className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-black tabular-nums ${
                isTimerUrgent ? 'text-rose-400 animate-pulse' : 'text-zinc-300'
              }`}
            >
              <Clock className="h-3 w-3" />
              {timerSec}ث
            </span>
          ) : (
            <span className="mt-0.5 text-[10px] font-bold text-zinc-500">
              أفضل من {game.bestOf}
            </span>
          )}
        </div>

        {renderPlayerCard(p2, p2Id, 2)}
      </div>

      {/* Status & Turn Timer Strip */}
      <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-[#141721]/90">
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-bold">
          {game.phase === 'playing' ? (
            <div className="flex items-center gap-2">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-md border text-[11px] font-black ${XO_SLOT_STYLE[activeSlot].badgeBg}`}
              >
                {XO_SLOT_STYLE[activeSlot].symbol}
              </span>
              <span className="text-zinc-100">
                {isMyTurn
                  ? `دورك الآن — ضع علامة ${XO_SLOT_STYLE[mySlot].symbol}`
                  : isSpectator
                    ? `دور ${activePlayer?.name ?? 'اللاعب'} (وضع المشاهدة)`
                    : `دور ${activePlayer?.name ?? 'المنافس'}...`}
              </span>
            </div>
          ) : game.isDraw ? (
            <div className="flex items-center gap-2 text-amber-300">
              <Equal className="h-4 w-4" />
              <span>تعادل! لا فائز في هذه الجولة</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-300">
              <Crown className="h-4 w-4 text-amber-400" />
              <span>
                {roundWinner
                  ? `فاز ${roundWinner.name} بالجولة ${game.roundNumber}!`
                  : 'انتهت الجولة!'}
              </span>
            </div>
          )}

          {game.draws > 0 && (
            <span className="shrink-0 text-[10px] font-bold text-zinc-400">
              تعادل: {game.draws}
            </span>
          )}
        </div>

        {timerPct !== null && game.phase === 'playing' && (
          <div className="h-1 w-full bg-white/5">
            <div
              className={`h-full transition-[width] duration-200 ${
                isTimerUrgent
                  ? 'bg-rose-500'
                  : activeSlot === 1
                    ? 'bg-rose-400'
                    : 'bg-amber-400'
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        )}
      </div>

      {/* 3x3 Sculpted XO Arena */}
      <div className="relative mx-auto aspect-square w-full max-w-[330px] rounded-[26px] border border-white/12 bg-gradient-to-b from-[#171B27] to-[#10131C] p-3 shadow-[0_22px_50px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.12)] sm:max-w-[370px] sm:p-4">
        <div
          dir="ltr"
          className="relative grid h-full w-full grid-cols-3 grid-rows-3 gap-2.5 sm:gap-3"
        >
          {board.map((cell: XoCell, idx: number) => {
            const isEmpty = cell === 0;
            const canClick = isMyTurn && isEmpty && !isBusy;
            const isWinningCell = winningSet.has(idx);
            const hasWinner = winningSet.size === 3;
            const isHovered = canClick && hoveredCell === idx;

            return (
              <motion.button
                key={idx}
                type="button"
                disabled={!canClick}
                whileTap={canClick ? { scale: 0.94 } : undefined}
                onMouseEnter={() => canClick && setHoveredCell(idx)}
                onMouseLeave={() =>
                  setHoveredCell((prev) => (prev === idx ? null : prev))
                }
                onClick={() => void handleCellClick(idx)}
                aria-label={`الخانة ${idx + 1}`}
                className={`relative flex items-center justify-center rounded-2xl border transition-all duration-150 focus:outline-none ${
                  isWinningCell && cell !== 0
                    ? XO_SLOT_STYLE[cell].cellWin
                    : canClick
                      ? 'cursor-pointer border-white/10 bg-[#1B2030] hover:border-white/25 hover:bg-[#22283B] active:bg-[#262D42]'
                      : 'cursor-default border-white/8 bg-[#151925]'
                } ${hasWinner && !isWinningCell ? 'opacity-40' : 'opacity-100'}`}
              >
                {cell === 1 && <AnimatedXMark />}
                {cell === 2 && <AnimatedOMark />}
                {isHovered && mySlot === 1 && <AnimatedXMark ghost />}
                {isHovered && mySlot === 2 && <AnimatedOMark ghost />}
              </motion.button>
            );
          })}

          {/* Animated SVG Winning Strike-Through Line */}
          {winningLineCoords && (
            <svg
              viewBox="0 0 300 300"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
            >
              <defs>
                <filter id="xo-win-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <motion.line
                x1={winningLineCoords.x1}
                y1={winningLineCoords.y1}
                x2={winningLineCoords.x2}
                y2={winningLineCoords.y2}
                stroke="#FFFFFF"
                strokeWidth="10"
                strokeLinecap="round"
                filter="url(#xo-win-glow)"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.95 }}
                transition={{ duration: 0.36, ease: 'easeOut' }}
              />
              <motion.line
                x1={winningLineCoords.x1}
                y1={winningLineCoords.y1}
                x2={winningLineCoords.x2}
                y2={winningLineCoords.y2}
                stroke={XO_SLOT_STYLE[winningLineCoords.slot].stroke}
                strokeWidth="5"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.36, delay: 0.04, ease: 'easeOut' }}
              />
            </svg>
          )}
        </div>
      </div>

      {/* Round-End or Finished Board Preview Action Bar */}
      <AnimatePresence>
        {(game.phase === 'round-end' ||
          (game.phase === 'finished' && showBoardOnFinish)) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="flex w-full flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/12 bg-[#161924]/95 px-4 py-3 shadow-xl"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                {game.isDraw ? (
                  <Equal className="h-5 w-5" />
                ) : (
                  <Trophy className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-sm font-black text-white">
                  {game.isDraw
                    ? 'تعادل في هذه الجولة!'
                    : roundWinner
                      ? `فاز ${roundWinner.name} بالجولة ${game.roundNumber}`
                      : 'انتهت الجولة'}
                </p>
                <p className="text-[11px] font-semibold text-zinc-400">
                  {game.phase === 'finished'
                    ? 'يمكنك العودة لمنصة التتويج أو بدء مباراة جديدة'
                    : isHost
                      ? 'الجولة التالية تبدّل البادئ تلقائياً'
                      : 'بانتظار صاحب الغرفة لبدء الجولة التالية...'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {game.phase === 'finished' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowBoardOnFinish(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-[#0B0C10] transition hover:bg-amber-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    منصة التتويج
                  </button>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => void onRestartGame()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/8 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/14"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      مباراة جديدة
                    </button>
                  )}
                </>
              ) : isHost ? (
                <button
                  type="button"
                  onClick={() => void onNextRound()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E12D39] px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-[#E12D39]/25 transition hover:bg-[#F03E4A]"
                >
                  الجولة التالية
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isSpectator && game.phase === 'playing' && (
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
          <Users className="h-3.5 w-3.5" />
          <span>أنت تشاهد المواجهة المباشرة بين {p1?.name ?? 'لاعب ١'} و{p2?.name ?? 'لاعب ٢'}</span>
        </div>
      )}
    </div>
  );
}
