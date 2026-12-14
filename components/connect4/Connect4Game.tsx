import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowLeft,
  Bot,
  ChevronDown,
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
import {
  CONNECT4_COLS,
  CONNECT4_ROWS,
  getLowestEmptyRow,
  normalizeConnect4Board,
} from '../../lib/connect4Engine';
import { sound } from '../../lib/sound';
import { getSyncedServerNow } from '../../services/roomService';
import type {
  Connect4Cell,
  Connect4GameState,
  Player,
  RoomState,
} from '../../types/game';
import { WinnerPodium, type PodiumEntry } from '../WinnerPodium';

interface Connect4GameProps {
  room: RoomState;
  game: Connect4GameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onDropDisc: (col: number) => Promise<void> | void;
  onTimeoutTurn: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => Promise<void> | void;
}

const SLOT_STYLE = {
  1: {
    nameAr: 'الأحمر',
    discBg:
      'bg-gradient-to-br from-[#FF6B78] via-[#E12D39] to-[#9B1520] shadow-[inset_0_2px_6px_rgba(255,255,255,0.42),inset_0_-4px_8px_rgba(69,10,16,0.65),0_4px_12px_rgba(225,45,57,0.42)]',
    ring: 'border-[#FF9AA3]/40',
    glow: 'shadow-[0_0_0_2px_rgba(255,255,255,0.9),0_0_24px_rgba(244,63,94,0.85)]',
    lineColor: '#FB7185',
    cardActive:
      'border-rose-500/70 bg-rose-500/12 shadow-[0_0_22px_rgba(225,45,57,0.22)]',
    dotBg: 'bg-rose-500',
    textAccent: 'text-rose-400',
    previewRing: 'border-rose-400/55 bg-rose-500/15',
  },
  2: {
    nameAr: 'الذهبي',
    discBg:
      'bg-gradient-to-br from-[#FEF08A] via-[#F59E0B] to-[#B45309] shadow-[inset_0_2px_6px_rgba(255,255,255,0.55),inset_0_-4px_8px_rgba(120,53,15,0.65),0_4px_12px_rgba(245,158,11,0.42)]',
    ring: 'border-[#FEF08A]/55',
    glow: 'shadow-[0_0_0_2px_rgba(255,255,255,0.95),0_0_24px_rgba(251,191,36,0.85)]',
    lineColor: '#FBBF24',
    cardActive:
      'border-amber-400/75 bg-amber-500/12 shadow-[0_0_22px_rgba(245,158,11,0.22)]',
    dotBg: 'bg-amber-400',
    textAccent: 'text-amber-300',
    previewRing: 'border-amber-300/60 bg-amber-400/15',
  },
} as const;

export function Connect4Game({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onDropDisc,
  onTimeoutTurn,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: Connect4GameProps) {
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const [touchCol, setTouchCol] = useState<number | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [showBoardOnFinish, setShowBoardOnFinish] = useState(true);
  const boardGridRef = useRef<HTMLDivElement | null>(null);
  const touchPointerIdRef = useRef<number | null>(null);
  const lastTouchDropAtRef = useRef<number>(0);
  const lastMoveIdRef = useRef<string | null>(null);
  const lastPhaseRef = useRef<string>(game.phase);
  const timeoutFiredKeyRef = useRef<string | null>(null);

  const board = useMemo(() => normalizeConnect4Board(game.board), [game.board]);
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

  // Keep board visible first when a match ends so players see the decisive winning disc & line
  useEffect(() => {
    if (game.phase !== 'finished') {
      setShowBoardOnFinish(true);
    }
  }, [game.phase, game.roundNumber]);

  // Sound feedback on synced moves and round outcomes
  useEffect(() => {
    const moveId = game.lastMove?.id ?? null;
    if (moveId && moveId !== lastMoveIdRef.current) {
      lastMoveIdRef.current = moveId;
      sound.click();
    }
  }, [game.lastMove?.id]);

  useEffect(() => {
    if (game.phase !== lastPhaseRef.current) {
      if (game.phase === 'round-end' || game.phase === 'finished') {
        if (game.isDraw) {
          sound.reveal();
        } else {
          sound.victory();
        }
      }
      lastPhaseRef.current = game.phase;
    }
  }, [game.phase, game.isDraw]);

  // Turn countdown timer synced with server offset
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

  // Always clear column highlights when turn changes, move lands, or phase leaves playing
  useEffect(() => {
    setTouchCol(null);
    touchPointerIdRef.current = null;
    if (!isMyTurn || game.phase !== 'playing') {
      setHoveredCol(null);
    }
  }, [isMyTurn, game.phase, game.lastMove?.id]);

  const handleColumnSelect = useCallback(
    async (col: number) => {
      if (!isMyTurn || isBusy) return;
      const targetRow = getLowestEmptyRow(board, col);
      if (targetRow < 0) return;

      setTouchCol(null);
      setIsBusy(true);
      try {
        await onDropDisc(col);
      } finally {
        setIsBusy(false);
      }
    },
    [board, isBusy, isMyTurn, onDropDisc],
  );

  const getBoardColFromPoint = useCallback(
    (clientX: number, clientY: number, allowVerticalSlack = true): number | null => {
      const grid = boardGridRef.current;
      if (!grid) return null;
      const rect = grid.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const verticalSlack = allowVerticalSlack ? 72 : 12;
      if (
        clientY < rect.top - verticalSlack ||
        clientY > rect.bottom + verticalSlack
      ) {
        return null;
      }

      const horizontalSlack = 20;
      if (
        clientX < rect.left - horizontalSlack ||
        clientX > rect.right + horizontalSlack
      ) {
        return null;
      }

      const clampedX = Math.max(rect.left, Math.min(rect.right - 0.01, clientX));
      const col = Math.floor(((clampedX - rect.left) / rect.width) * CONNECT4_COLS);
      return Math.max(0, Math.min(CONNECT4_COLS - 1, col));
    },
    [],
  );

  const handleBoardPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' || !isMyTurn || isBusy) return;
      const col = getBoardColFromPoint(e.clientX, e.clientY, true);
      if (col === null) return;
      touchPointerIdRef.current = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
      setHoveredCol(null);
      setTouchCol(getLowestEmptyRow(board, col) >= 0 ? col : null);
    },
    [board, getBoardColFromPoint, isBusy, isMyTurn],
  );

  const handleBoardPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' || touchPointerIdRef.current !== e.pointerId) {
        return;
      }
      const col = getBoardColFromPoint(e.clientX, e.clientY, true);
      if (col === null || getLowestEmptyRow(board, col) < 0) {
        setTouchCol(null);
        return;
      }
      setTouchCol(col);
    },
    [board, getBoardColFromPoint],
  );

  const handleBoardPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse' || touchPointerIdRef.current !== e.pointerId) {
        return;
      }
      touchPointerIdRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release errors
      }
      const col = getBoardColFromPoint(e.clientX, e.clientY, true);
      setTouchCol(null);
      setHoveredCol(null);
      if (col !== null && getLowestEmptyRow(board, col) >= 0) {
        lastTouchDropAtRef.current = Date.now();
        void handleColumnSelect(col);
      }
    },
    [board, getBoardColFromPoint, handleColumnSelect],
  );

  const handleBoardPointerCancel = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (touchPointerIdRef.current === e.pointerId) {
        touchPointerIdRef.current = null;
      }
      setTouchCol(null);
      setHoveredCol(null);
    },
    [],
  );

  // Keyboard support (1-7 or ArrowLeft/ArrowRight + Enter/Space)
  useEffect(() => {
    if (!isMyTurn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key >= '1' && e.key <= '7') {
        const col = Number(e.key) - 1;
        setHoveredCol(col);
        void handleColumnSelect(col);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setHoveredCol((prev) => (prev === null ? 3 : Math.max(0, prev - 1)));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setHoveredCol((prev) =>
          prev === null ? 3 : Math.min(CONNECT4_COLS - 1, prev + 1),
        );
      } else if ((e.key === 'Enter' || e.key === ' ') && hoveredCol !== null) {
        e.preventDefault();
        void handleColumnSelect(hoveredCol);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleColumnSelect, hoveredCol, isMyTurn]);

  const activeCol = touchCol !== null ? touchCol : hoveredCol;
  const previewCol =
    isMyTurn && activeCol !== null && getLowestEmptyRow(board, activeCol) >= 0
      ? activeCol
      : null;
  const previewRow =
    previewCol !== null ? getLowestEmptyRow(board, previewCol) : -1;

  // Gap-aware SVG winning line endpoints across the 7x6 coordinate space (viewBox 700x600, ~10-unit gap)
  const winningLineCoords = useMemo(() => {
    if (!game.winningCells || game.winningCells.length < 4) return null;
    const first = game.winningCells[0];
    const last = game.winningCells[game.winningCells.length - 1];
    const r1 = Math.floor(first / CONNECT4_COLS);
    const c1 = first % CONNECT4_COLS;
    const r2 = Math.floor(last / CONNECT4_COLS);
    const c2 = last % CONNECT4_COLS;
    const gap = 10;
    const cellW = (700 - gap * (CONNECT4_COLS - 1)) / CONNECT4_COLS;
    const cellH = (600 - gap * (CONNECT4_ROWS - 1)) / CONNECT4_ROWS;
    return {
      x1: c1 * (cellW + gap) + cellW / 2,
      y1: r1 * (cellH + gap) + cellH / 2,
      x2: c2 * (cellW + gap) + cellW / 2,
      y2: r2 * (cellH + gap) + cellH / 2,
      slot: (board[first] === 2 ? 2 : 1) as 1 | 2,
    };
  }, [board, game.winningCells]);

  const timerPct =
    game.turnDurationSec > 0 && remainingMs !== null
      ? Math.max(0, Math.min(100, (remainingMs / (game.turnDurationSec * 1000)) * 100))
      : null;
  const timerSec = remainingMs !== null ? Math.ceil(remainingMs / 1000) : null;
  const isTimerUrgent = timerSec !== null && timerSec <= 5;

  // Match finished -> WinnerPodium (with toggle to inspect final board)
  if (game.phase === 'finished' && !showBoardOnFinish) {
    const winnerPlayer = game.winnerId ? playerMap[game.winnerId] : null;
    const entries: PodiumEntry[] = [p1Id, p2Id]
      .filter(Boolean)
      .map((pid) => {
        const p = playerMap[pid];
        const wins = game.roundWins?.[pid] ?? 0;
        const slotNum = pid === p1Id ? 1 : 2;
        return {
          id: pid,
          name: p?.name ?? 'لاعب',
          avatarId: p?.avatarId,
          isBot: p?.isBot,
          score: wins,
          scoreText: `${wins} ${wins === 1 ? 'جولة' : 'جولات'}`,
          subtitle: `القرص ${SLOT_STYLE[slotNum].nameAr} • رصيد الغرفة: ${room.scores?.[pid] ?? 0}`,
        };
      });

    return (
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <WinnerPodium
          title={
            winnerPlayer
              ? `فاز ${winnerPlayer.name} في كونكت 4!`
              : 'انتهت مباراة كونكت 4'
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
              معاينة اللوحة النهائية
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
    const style = SLOT_STYLE[slot];
    const wins = game.roundWins?.[pid] ?? 0;
    const isActive = game.phase === 'playing' && game.currentTurnId === pid;
    const isRoundWin =
      (game.phase === 'round-end' || game.phase === 'finished') &&
      game.roundWinnerId === pid;
    const isSelf = pid === currentPlayerId;

    return (
      <div
        className={`relative flex min-w-0 items-center gap-2 rounded-2xl border px-2.5 py-2 transition-all sm:gap-2.5 sm:px-3 sm:py-2.5 ${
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
            className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-[#12141C] ${style.discBg}`}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate text-xs font-black text-white leading-snug sm:text-sm">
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
          <div className="mt-1.5 flex items-center gap-1">
            <div className="flex items-center gap-1">
              {Array.from({ length: game.targetWins }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-3.5 rounded-full transition-all sm:h-2 sm:w-4 ${
                    i < wins ? style.dotBg : 'bg-white/12'
                  }`}
                />
              ))}
            </div>
            <span
              className={`mr-0.5 text-[11px] font-black leading-none tabular-nums ${style.textAccent}`}
            >
              <bdi dir="ltr">
                {wins}/{game.targetWins}
              </bdi>
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col items-center justify-center gap-2 sm:gap-3">
      {/* Compact Symmetric Top Duel HUD */}
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-1.5 sm:gap-2.5">
        {renderPlayerCard(p1, p1Id, 1)}

        <div className="flex min-w-[74px] shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#141720]/95 px-2 py-1.5 text-center sm:min-w-[88px] sm:px-3">
          <span className="text-[10px] font-bold leading-tight text-zinc-400 tabular-nums whitespace-nowrap">
            جولة {game.roundNumber}
          </span>
          <div className="my-0.5 flex items-center justify-center gap-1.5 text-sm font-black leading-none tabular-nums sm:text-base">
            <span className={SLOT_STYLE[1].textAccent}>{p1Wins}</span>
            <span className="text-zinc-500">:</span>
            <span className={SLOT_STYLE[2].textAccent}>{p2Wins}</span>
          </div>
          {timerSec !== null && game.phase === 'playing' ? (
            <span
              className={`inline-flex items-center gap-0.5 text-[10.5px] font-black leading-tight tabular-nums whitespace-nowrap ${
                isTimerUrgent ? 'text-rose-400 animate-pulse' : 'text-zinc-300'
              }`}
            >
              <Clock className="h-3 w-3 shrink-0" />
              <span>{timerSec}ث</span>
            </span>
          ) : (
            <span className="text-[10px] font-bold leading-tight text-zinc-500 tabular-nums whitespace-nowrap">
              أفضل من {game.bestOf}
            </span>
          )}
        </div>

        {renderPlayerCard(p2, p2Id, 2)}
      </div>

      {/* Turn Status & Synced Timer Progress Bar */}
      <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-[#141721]/90">
        <div className="flex min-h-[36px] items-center justify-between gap-2 px-3 py-1.5 text-xs font-bold">
          {game.phase === 'playing' ? (
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${SLOT_STYLE[activeSlot].dotBg} ${
                  isMyTurn ? 'animate-pulse' : ''
                }`}
              />
              <span className="text-zinc-100">
                {isMyTurn
                  ? 'دورك الآن — اختر عموداً لإسقاط القرص'
                  : isSpectator
                    ? `دور ${activePlayer?.name ?? 'اللاعب'} (وضع المشاهدة)`
                    : `دور ${activePlayer?.name ?? 'المنافس'}...`}
              </span>
            </div>
          ) : game.isDraw ? (
            <div className="flex items-center gap-2 text-amber-300">
              <Equal className="h-4 w-4" />
              <span>تعادل! امتلأت اللوحة بالكامل</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-300">
              <Crown className="h-4 w-4 text-amber-400" />
              <span>
                {roundWinner
                  ? `أحرز ${roundWinner.name} أربعة متتالية وفاز بالجولة!`
                  : 'انتهت الجولة!'}
              </span>
            </div>
          )}

          {game.lastMove?.timedOut && game.phase === 'playing' && (
            <span className="shrink-0 text-[10px] font-bold text-amber-400">
              إسقاط تلقائي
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

      {/* Interactive Connect 4 Board */}
      <div className="mx-auto w-full max-w-[min(94vw,48dvh,490px)] select-none sm:max-w-[520px]">
        {/* Top Floating Preview Disc Rail */}
        <div
          dir="ltr"
          className="mb-1 grid grid-cols-7 gap-1.5 px-2.5 sm:mb-1.5 sm:gap-2 sm:px-3.5"
        >
          {Array.from({ length: CONNECT4_COLS }).map((_, col) => {
            const canDropHere = isMyTurn && getLowestEmptyRow(board, col) >= 0;
            const isHighlighted = previewCol === col;
            const myColor = mySlot ? SLOT_STYLE[mySlot] : SLOT_STYLE[1];

            return (
              <button
                key={col}
                type="button"
                disabled={!canDropHere || isBusy}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse' && canDropHere) {
                    setHoveredCol(col);
                  }
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === 'mouse') {
                    setHoveredCol((prev) => (prev === col ? null : prev));
                  }
                }}
                onClick={() => {
                  if (Date.now() - lastTouchDropAtRef.current < 350) return;
                  setHoveredCol(null);
                  setTouchCol(null);
                  void handleColumnSelect(col);
                }}
                aria-label={`إسقاط القرص في العمود ${col + 1}`}
                className={`relative flex h-7 items-center justify-center rounded-lg transition sm:h-9 ${
                  canDropHere ? 'cursor-pointer active:scale-95' : 'cursor-default opacity-35'
                }`}
              >
                <AnimatePresence>
                  {isHighlighted && mySlot && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.7 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.7 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                      className="relative flex items-center justify-center"
                    >
                      <div
                        className={`h-6 w-6 rounded-full border sm:h-8 sm:w-8 ${myColor.discBg} ${myColor.ring}`}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
                {!isHighlighted && canDropHere && (
                  <ChevronDown className="h-4 w-4 text-zinc-500/70 transition [@media(hover:hover)]:hover:text-zinc-300" />
                )}
              </button>
            );
          })}
        </div>

        {/* Sculpted Deep Navy Board Chassis — Inner aspect-[7/6] + absolute grid prevents iOS Safari stretch */}
        <div
          onPointerDown={handleBoardPointerDown}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={handleBoardPointerUp}
          onPointerCancel={handleBoardPointerCancel}
          className={`relative mx-auto w-full rounded-[22px] border border-blue-400/25 bg-gradient-to-b from-[#1A2C5E] via-[#13224B] to-[#0D1838] p-2 shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.2)] sm:rounded-[26px] sm:p-3 ${
            isMyTurn ? 'touch-none' : ''
          }`}
        >
          <div dir="ltr" className="relative aspect-[7/6] w-full">
            <div
              ref={boardGridRef}
              className="absolute inset-0 grid grid-cols-7 grid-rows-6 gap-1.5 sm:gap-2"
            >
            {/* Full-height column hit areas — mouse-only hover on desktop; live touch aim on mobile */}
            {Array.from({ length: CONNECT4_COLS }).map((_, col) => {
              const colPlayable = isMyTurn && getLowestEmptyRow(board, col) >= 0;
              const isColActive = previewCol === col;

              return (
                <button
                  key={`col-hit-${col}`}
                  type="button"
                  disabled={!colPlayable || isBusy}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && colPlayable) {
                      setHoveredCol(col);
                    }
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') {
                      setHoveredCol((prev) => (prev === col ? null : prev));
                    }
                  }}
                  onClick={() => {
                    if (Date.now() - lastTouchDropAtRef.current < 350) return;
                    void handleColumnSelect(col);
                  }}
                  aria-label={`العمود ${col + 1}`}
                  style={{
                    gridColumn: col + 1,
                    gridRow: '1 / -1',
                  }}
                  className={`z-20 h-full w-full rounded-xl transition-colors focus:outline-none ${
                    colPlayable ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    isColActive
                      ? 'bg-white/[0.06] ring-1 ring-inset ring-white/15'
                      : 'bg-transparent [@media(hover:hover)]:hover:bg-white/[0.03]'
                  }`}
                />
              );
            })}

            {/* 42 Board Slots & Animated Falling Discs */}
            {Array.from({ length: CONNECT4_ROWS }).map((_, row) =>
              Array.from({ length: CONNECT4_COLS }).map((__, col) => {
                const idx = row * CONNECT4_COLS + col;
                const cell: Connect4Cell = board[idx] ?? 0;
                const isWinningCell = winningSet.has(idx);
                const hasWinner = winningSet.size >= 4;
                const isLastMove =
                  game.lastMove?.row === row && game.lastMove?.col === col;
                const isPreviewLanding =
                  previewCol === col && previewRow === row && cell === 0;

                return (
                  <div
                    key={`cell-${row}-${col}`}
                    style={{
                      gridColumn: col + 1,
                      gridRow: row + 1,
                    }}
                    className="pointer-events-none relative z-10 flex items-center justify-center p-0.5 sm:p-1"
                  >
                    {/* Recessed Dark Hole */}
                    <div
                      className={`relative flex h-full w-full items-center justify-center rounded-full bg-[#090D18] shadow-[inset_0_3px_8px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.12)] transition-all ${
                        isPreviewLanding && mySlot
                          ? `border-2 border-dashed ${SLOT_STYLE[mySlot].previewRing}`
                          : ''
                      }`}
                    >
                      {cell !== 0 && (
                        <motion.div
                          key={`disc-${row}-${col}-${cell}`}
                          initial={{
                            y: `-${(row + 1.45) * 100}%`,
                            scale: 0.94,
                          }}
                          animate={{
                            y: '0%',
                            scale: isWinningCell ? [1, 1.07, 1] : 1,
                            opacity: hasWinner && !isWinningCell ? 0.42 : 1,
                          }}
                          transition={{
                            y: {
                              type: 'spring',
                              stiffness: Math.max(190, 295 - row * 18),
                              damping: 19,
                              mass: 0.85,
                            },
                            scale: isWinningCell
                              ? {
                                  repeat: Infinity,
                                  duration: 1.25,
                                  ease: 'easeInOut',
                                }
                              : { duration: 0.18 },
                          }}
                          className={`relative flex h-[92%] w-[92%] items-center justify-center rounded-full border ${
                            SLOT_STYLE[cell].discBg
                          } ${SLOT_STYLE[cell].ring} ${
                            isWinningCell ? SLOT_STYLE[cell].glow : ''
                          }`}
                        >
                          {/* Engraved Inner Ring + Subtle Non-Hue Shape Emblem */}
                          <span className="pointer-events-none flex h-[64%] w-[64%] items-center justify-center rounded-full border border-white/25 bg-black/10">
                            {cell === 1 ? (
                              <span className="h-2 w-2 rotate-45 rounded-[2px] bg-white/30" />
                            ) : (
                              <span className="h-2.5 w-2.5 rounded-full border-2 border-white/40" />
                            )}
                          </span>

                          {/* Subtle marker on most recent dropped disc */}
                          {isLastMove && !hasWinner && (
                            <span className="absolute inset-0 rounded-full ring-2 ring-white/75" />
                          )}
                        </motion.div>
                      )}
                    </div>
                  </div>
                );
              }),
            )}

            </div>

            {/* Animated SVG Winning 4-in-a-Row Connector Line */}
            {winningLineCoords && (
              <svg
                viewBox="0 0 700 600"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <filter id="c4-win-glow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="7" result="blur" />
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
                  strokeWidth="12"
                  strokeLinecap="round"
                  filter="url(#c4-win-glow)"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.9 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
                <motion.line
                  x1={winningLineCoords.x1}
                  y1={winningLineCoords.y1}
                  x2={winningLineCoords.x2}
                  y2={winningLineCoords.y2}
                  stroke={SLOT_STYLE[winningLineCoords.slot].lineColor}
                  strokeWidth="6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: 'easeOut', delay: 0.05 }}
                />
              </svg>
            )}
          </div>
        </div>

        {/* Sculpted Board Stand Base */}
        <div className="mx-auto flex w-[92%] items-center justify-between px-2">
          <div className="h-2.5 w-10 rounded-b-xl bg-gradient-to-b from-[#172859] to-[#0B132B] border-x border-b border-blue-400/20" />
          <div className="h-1.5 flex-1 mx-3 rounded-b-lg bg-white/[0.04]" />
          <div className="h-2.5 w-10 rounded-b-xl bg-gradient-to-b from-[#172859] to-[#0B132B] border-x border-b border-blue-400/20" />
        </div>
      </div>

      {/* Round-End or Finished Preview Action Strip */}
      <AnimatePresence>
        {(game.phase === 'round-end' ||
          (game.phase === 'finished' && showBoardOnFinish)) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-white/12 bg-[#161924]/95 px-3 py-2.5 shadow-xl sm:px-4 sm:py-3"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 sm:h-9 sm:w-9">
                {game.isDraw ? (
                  <Equal className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : (
                  <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-black text-white leading-snug sm:text-sm">
                  {game.phase === 'finished'
                    ? game.winnerId && playerMap[game.winnerId]
                      ? `فاز ${playerMap[game.winnerId].name} بالمباراة!`
                      : 'انتهت المباراة!'
                    : game.isDraw
                      ? 'جولة متعادلة!'
                      : roundWinner
                        ? `فاز ${roundWinner.name} بالجولة ${game.roundNumber}`
                        : 'انتهت الجولة'}
                </p>
                <p className="truncate text-[11px] font-semibold text-zinc-400 leading-snug">
                  {game.phase === 'finished'
                    ? 'النقلة الحاسمة واضحة على اللوحة — افتح النتائج عند الجاهزية'
                    : isHost
                      ? 'الجولة التالية تبدّل البادئ تلقائياً'
                      : 'بانتظار صاحب الغرفة لبدء الجولة التالية...'}
                </p>
              </div>
            </div>

            {(game.phase === 'finished' || isHost) && (
              <div className="flex shrink-0 items-center gap-1.5">
                {game.phase === 'finished' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowBoardOnFinish(false)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-[#0B0C10] whitespace-nowrap transition hover:bg-amber-300 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>عرض النتائج</span>
                    </button>
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => void onRestartGame()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/12 bg-white/8 px-3 py-2 text-xs font-bold text-white whitespace-nowrap transition hover:bg-white/14 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                        <span>جديدة</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onNextRound()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#E12D39] px-3.5 py-2 text-xs font-black text-white whitespace-nowrap shadow-lg shadow-[#E12D39]/25 transition hover:bg-[#F03E4A] cursor-pointer"
                  >
                    <span>الجولة التالية</span>
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Spectator Badge */}
      {isSpectator && game.phase === 'playing' && (
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
          <Users className="h-3.5 w-3.5" />
          <span>أنت تشاهد المواجهة المباشرة بين {p1?.name ?? 'لاعب ١'} و{p2?.name ?? 'لاعب ٢'}</span>
        </div>
      )}
    </div>
  );
}
