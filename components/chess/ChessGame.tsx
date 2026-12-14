import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Clock,
  Crown,
  Eye,
  Flag,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { getAvatarById } from '../../data/avatars';
import {
  computeChessMaterialDiff,
  getActiveChessPlayerId,
  getLegalChessMovesForSquare,
  parseChessToken,
  sortCapturedPieces,
  type ChessLegalMove,
} from '../../lib/chessEngine';
import { getServerNow } from '../../lib/serverTime';
import { sound } from '../../lib/sound';
import type {
  ChessColor,
  ChessEndReason,
  ChessGameState,
  ChessPieceType,
  ChessPromotionType,
  Player,
  RoomState,
} from '../../types/game';
import { WinnerPodium } from '../WinnerPodium';

interface ChessGameProps {
  room: RoomState;
  game: ChessGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onMakeMove: (
    from: number,
    to: number,
    promotion?: ChessPromotionType,
  ) => Promise<void> | void;
  onResign: () => Promise<void> | void;
  onTimeout: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => Promise<void> | void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const PROMOTION_CHOICES: { type: ChessPromotionType; label: string }[] = [
  { type: 'Q', label: 'وزير' },
  { type: 'R', label: 'رخ' },
  { type: 'B', label: 'فيل' },
  { type: 'N', label: 'حصان' },
];

function formatClock(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSec = Math.ceil(safeMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getEndReasonArabic(reason: ChessEndReason | null, isDraw: boolean): string {
  switch (reason) {
    case 'checkmate':
      return 'كش مات!';
    case 'stalemate':
      return 'تعادل — شاه ميت (لا توجد نقلات متاحة)';
    case 'insufficient':
      return 'تعادل — قطع غير كافية للكش مات';
    case 'fifty-move':
      return 'تعادل — قاعدة الـ ٥٠ نقلة';
    case 'repetition':
      return 'تعادل — تكرار الموضع ٣ مرات';
    case 'resign':
      return 'فوز بالانسحاب';
    case 'timeout':
      return 'فوز بنفاد وقت الخصم';
    case 'forfeit':
      return 'فوز لمغادرة الخصم';
    default:
      return isDraw ? 'انتهت المباراة بالتعادل' : 'انتهت المباراة';
  }
}

/** Crisp high-contrast Staunton SVG chess pieces */
function ChessPieceSvg({
  color,
  type,
  className = 'w-full h-full',
}: {
  color: ChessColor;
  type: ChessPieceType;
  className?: string;
}) {
  const isWhite = color === 'w';
  const fill = isWhite ? '#FFFDF8' : '#161921';
  const stroke = isWhite ? '#161310' : '#F3EEE3';
  const detail = isWhite ? '#29231E' : '#E3DBCC';
  const accent = isWhite ? '#FFFFFF' : '#404859';
  const shadowClass = isWhite
    ? 'drop-shadow-[0_2.5px_3.5px_rgba(0,0,0,0.46)]'
    : 'drop-shadow-[0_2.5px_4px_rgba(0,0,0,0.58)]';

  return (
    <svg
      viewBox="3 4 39 38"
      className={`${className} ${shadowClass} select-none`}
      aria-hidden="true"
    >
      {type === 'P' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" />
          <path d="M12.5 36.5h20" stroke={detail} strokeWidth="1.35" fill="none" />
        </g>
      )}

      {type === 'R' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <path d="M14 17h17M14 29.5h17" stroke={detail} strokeWidth="1.2" fill="none" />
        </g>
      )}

      {type === 'N' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="15" cy="15.5" r="1.2" fill={detail} stroke="none" />
          <path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z" fill={detail} />
          <path d="M24.5 10.5c2 2.5 5 8 5.5 16" stroke={accent} strokeWidth="1.2" fill="none" opacity="0.55" />
        </g>
      )}

      {type === 'B' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.5" />
          <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" stroke={detail} strokeWidth="1.4" fill="none" />
        </g>
      )}

      {type === 'Q' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="14" cy="9" r="2.2" />
          <circle cx="22.5" cy="8" r="2.2" />
          <circle cx="31" cy="9" r="2.2" />
          <circle cx="39" cy="12" r="2.2" />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" stroke={detail} strokeWidth="1.3" fill="none" />
        </g>
      )}

      {type === 'K' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22.5 11.63V6M20 8h5" stroke={stroke} strokeWidth="1.9" fill="none" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" stroke={detail} strokeWidth="1.3" fill="none" />
        </g>
      )}
    </svg>
  );
}

export const ChessGame: React.FC<ChessGameProps> = ({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onMakeMove,
  onResign,
  onTimeout,
  onRestartGame,
  onReturnToLobby,
}) => {
  const isWhitePlayer = currentPlayerId === game.whitePlayerId;
  const isBlackPlayer = currentPlayerId === game.blackPlayerId;
  const myColor: ChessColor | null = isWhitePlayer ? 'w' : isBlackPlayer ? 'b' : null;
  const activePlayerId = getActiveChessPlayerId(game);
  const isMyTurn = game.phase === 'playing' && activePlayerId === currentPlayerId;

  const [manualFlip, setManualFlip] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: number;
    to: number;
  } | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const [showBoardAfterFinish, setShowBoardAfterFinish] = useState(true);
  const [nowMs, setNowMs] = useState<number>(() => getServerNow());

  const lastMoveIdRef = useRef<string | null>(game.lastMove?.id ?? null);
  const timeoutSentRef = useRef<number | null>(null);

  const isFlipped = (isBlackPlayer && !manualFlip) || (!isBlackPlayer && manualFlip);

  // Clear selection/promotion state whenever turn or game resets
  useEffect(() => {
    setSelectedSquare(null);
    setPendingPromotion(null);
    setConfirmResign(false);
    if (game.phase === 'playing') {
      setShowBoardAfterFinish(true);
    }
  }, [game.turn, game.phase, game.startedAt]);

  // Sound cues on move, capture, check, finish
  useEffect(() => {
    const move = game.lastMove;
    if (!move || move.id === lastMoveIdRef.current) return;
    lastMoveIdRef.current = move.id;

    if (game.phase === 'finished') {
      if (game.winnerId === currentPlayerId) {
        sound.victory();
      } else {
        sound.reveal();
      }
      return;
    }

    if (move.givesCheck) {
      sound.countdown(true);
    } else if (move.captured) {
      sound.reveal();
    } else {
      sound.click();
    }
  }, [game.lastMove, game.phase, game.winnerId, currentPlayerId]);

  // Live chess clock ticker + timeout trigger
  useEffect(() => {
    if (game.phase !== 'playing' || game.timeControlMin <= 0) return;
    const interval = window.setInterval(() => {
      setNowMs(getServerNow());
    }, 250);
    return () => window.clearInterval(interval);
  }, [game.phase, game.timeControlMin]);

  const elapsedTurnMs =
    game.phase === 'playing' && game.timeControlMin > 0
      ? Math.max(0, nowMs - game.turnStartedAt)
      : 0;

  const displayWhiteMs =
    game.timeControlMin > 0
      ? Math.max(0, game.whiteTimeMs - (game.turn === 'w' ? elapsedTurnMs : 0))
      : 0;
  const displayBlackMs =
    game.timeControlMin > 0
      ? Math.max(0, game.blackTimeMs - (game.turn === 'b' ? elapsedTurnMs : 0))
      : 0;

  useEffect(() => {
    if (game.phase !== 'playing' || game.timeControlMin <= 0) return;
    const activeRemaining = game.turn === 'w' ? displayWhiteMs : displayBlackMs;
    if (activeRemaining <= 0 && timeoutSentRef.current !== game.turnStartedAt) {
      timeoutSentRef.current = game.turnStartedAt;
      void onTimeout();
    }
  }, [
    displayWhiteMs,
    displayBlackMs,
    game.phase,
    game.timeControlMin,
    game.turn,
    game.turnStartedAt,
    onTimeout,
  ]);

  // Legal moves for the currently selected square
  const legalMovesForSelected: ChessLegalMove[] = useMemo(() => {
    if (selectedSquare === null || !isMyTurn || !myColor) return [];
    const piece = parseChessToken(game.board[selectedSquare]);
    if (!piece || piece.color !== myColor) return [];
    return getLegalChessMovesForSquare(game, selectedSquare);
  }, [game, selectedSquare, isMyTurn, myColor]);

  const legalTargetsMap = useMemo(() => {
    const map = new Map<number, ChessLegalMove[]>();
    for (const move of legalMovesForSelected) {
      const list = map.get(move.to) ?? [];
      list.push(move);
      map.set(move.to, list);
    }
    return map;
  }, [legalMovesForSelected]);

  // Find king square in check for pulsing danger highlight
  const checkedKingSquare = useMemo(() => {
    if (!game.inCheck) return null;
    for (let sq = 0; sq < 64; sq++) {
      const p = parseChessToken(game.board[sq]);
      if (p && p.color === game.inCheck && p.type === 'K') return sq;
    }
    return null;
  }, [game.board, game.inCheck]);

  // Parse all active pieces with stable React keys (`${color}-${id}`) for smooth Framer Motion glide
  const renderedPieces = useMemo(() => {
    const list: {
      stableKey: string;
      sq: number;
      color: ChessColor;
      type: ChessPieceType;
      displayRow: number;
      displayCol: number;
    }[] = [];
    for (let sq = 0; sq < 64; sq++) {
      const p = parseChessToken(game.board[sq]);
      if (!p) continue;
      const r = Math.floor(sq / 8);
      const c = sq % 8;
      const displayRow = isFlipped ? 7 - r : r;
      const displayCol = isFlipped ? 7 - c : c;
      list.push({
        stableKey: `${p.color}-${p.id}`,
        sq,
        color: p.color,
        type: p.type,
        displayRow,
        displayCol,
      });
    }
    return list;
  }, [game.board, isFlipped]);

  const material = useMemo(() => computeChessMaterialDiff(game.board), [game.board]);
  const capturedByWhiteSorted = useMemo(
    () => sortCapturedPieces(game.capturedByWhite),
    [game.capturedByWhite],
  );
  const capturedByBlackSorted = useMemo(
    () => sortCapturedPieces(game.capturedByBlack),
    [game.capturedByBlack],
  );

  const whitePlayer = room.players?.[game.whitePlayerId];
  const blackPlayer = room.players?.[game.blackPlayerId];

  const topColor: ChessColor = isFlipped ? 'w' : 'b';
  const bottomColor: ChessColor = isFlipped ? 'b' : 'w';

  const handleSquareClick = (sq: number) => {
    if (game.phase !== 'playing' || !isMyTurn || !myColor || pendingPromotion) return;

    const targetMoves = legalTargetsMap.get(sq);
    if (selectedSquare !== null && targetMoves && targetMoves.length > 0) {
      const isPromotionMove = targetMoves.some((m) => Boolean(m.promotion));
      if (isPromotionMove) {
        setPendingPromotion({ from: selectedSquare, to: sq });
        return;
      }
      const chosen = targetMoves[0];
      setSelectedSquare(null);
      void onMakeMove(chosen.from, chosen.to);
      return;
    }

    const clickedPiece = parseChessToken(game.board[sq]);
    if (clickedPiece && clickedPiece.color === myColor) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
      } else {
        sound.click();
        setSelectedSquare(sq);
      }
      return;
    }

    setSelectedSquare(null);
  };

  const handleSelectPromotion = (promo: ChessPromotionType) => {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    setPendingPromotion(null);
    setSelectedSquare(null);
    void onMakeMove(from, to, promo);
  };

  const renderPlayerStrip = (color: ChessColor) => {
    const player = color === 'w' ? whitePlayer : blackPlayer;
    const playerId = color === 'w' ? game.whitePlayerId : game.blackPlayerId;
    const avatar = getAvatarById(player?.avatarId ?? 'fox');
    const isActiveTurn = game.phase === 'playing' && game.turn === color;
    const isWinner = game.phase === 'finished' && game.winnerColor === color;
    const isChecked = game.inCheck === color;
    const captured = color === 'w' ? capturedByWhiteSorted : capturedByBlackSorted;
    const adv = color === 'w' ? Math.max(0, material.diff) : Math.max(0, -material.diff);
    const timeMs = color === 'w' ? displayWhiteMs : displayBlackMs;
    const isLowTime = game.timeControlMin > 0 && timeMs <= 30_000;

    return (
      <div
        className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-1.5 transition-all ${
          isWinner
            ? 'border-amber-400/70 bg-amber-500/15 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
            : isActiveTurn
              ? 'border-emerald-400/70 bg-[#151c27] shadow-[0_0_16px_rgba(16,185,129,0.14)]'
              : 'border-white/10 bg-[#12161f]/90'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-lg ${avatar.bgClass} ${
              isActiveTurn ? 'border-emerald-400/70' : 'border-white/15'
            }`}
          >
            <span>{avatar.emoji}</span>
            <span
              className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#12161f] ${
                color === 'w' ? 'bg-[#FAF5E8]' : 'bg-[#1F242D]'
              }`}
              title={color === 'w' ? 'الأبيض' : 'الأسود'}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-extrabold text-white sm:text-sm">
                {player?.name ?? (color === 'w' ? 'الأبيض' : 'الأسود')}
                {playerId === currentPlayerId ? ' (أنت)' : ''}
              </span>
              {isWinner && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
              {isChecked && game.phase === 'playing' && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-red-500/25 px-1.5 py-0.5 text-[10px] font-black text-red-200 animate-pulse">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  كش!
                </span>
              )}
            </div>

            {/* Captured pieces strip */}
            <div className="mt-0.5 flex min-h-[16px] flex-wrap items-center gap-0.5">
              {captured.length === 0 ? (
                <span className="text-[10px] font-medium text-slate-400">
                  {color === 'w' ? 'القطع البيضاء' : 'القطع السوداء'}
                </span>
              ) : (
                <>
                  {captured.slice(0, 12).map((pieceType, idx) => (
                    <span
                      key={`${pieceType}-${idx}`}
                      className="inline-block h-4 w-4 sm:h-[18px] sm:w-[18px]"
                    >
                      <ChessPieceSvg
                        color={color === 'w' ? 'b' : 'w'}
                        type={pieceType}
                        className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                      />
                    </span>
                  ))}
                  {adv > 0 && (
                    <bdi
                      dir="ltr"
                      className="mr-1 text-[11px] font-black text-emerald-300 tabular-nums"
                    >
                      +{adv}
                    </bdi>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Turn badge or live chess clock */}
        <div className="flex shrink-0 items-center gap-1.5">
          {game.timeControlMin > 0 ? (
            <div
              dir="ltr"
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 font-mono text-xs font-black tabular-nums whitespace-nowrap sm:text-sm ${
                isActiveTurn
                  ? isLowTime
                    ? 'border-red-400/70 bg-red-500/20 text-red-200 animate-pulse'
                    : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/10 bg-black/30 text-slate-300'
              }`}
            >
              <Clock className="h-3.5 w-3.5 opacity-80 shrink-0" />
              <span>{formatClock(timeMs)}</span>
            </div>
          ) : (
            <span
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                isActiveTurn
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : 'bg-white/5 text-slate-400'
              }`}
            >
              {isActiveTurn ? 'دوره الآن' : 'منتظر'}
            </span>
          )}
        </div>
      </div>
    );
  };

  if (game.phase === 'finished' && !showBoardAfterFinish) {
    const isDraw = !game.winnerId;
    const winnerPlayer = game.winnerId ? room.players?.[game.winnerId] : null;
    const subtitle = getEndReasonArabic(game.endReason, isDraw);
    const matchScores: Record<string, number> = {
      [game.whitePlayerId]: game.winnerId === game.whitePlayerId ? 120 : isDraw ? 40 : 0,
      [game.blackPlayerId]: game.winnerId === game.blackPlayerId ? 120 : isDraw ? 40 : 0,
    };
    const chessPlayers = players.filter(
      (p) => p.id === game.whitePlayerId || p.id === game.blackPlayerId,
    );
    const podiumEntries = (chessPlayers.length >= 2 ? chessPlayers : players)
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        isBot: p.isBot,
        score: matchScores[p.id] ?? 0,
        subtitle:
          p.id === game.whitePlayerId
            ? 'القطع البيضاء'
            : p.id === game.blackPlayerId
              ? 'القطع السوداء'
              : undefined,
      }))
      .sort((a, b) => b.score - a.score);

    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
        <WinnerPodium
          entries={podiumEntries}
          currentPlayerId={currentPlayerId}
          title={
            isDraw
              ? 'تعادل في الشطرنج!'
              : `فاز ${winnerPlayer?.name ?? 'البطل'} بالمباراة!`
          }
          subtitle={`${subtitle} • ${game.moveHistory.length} نقلة`}
          isHost={isHost}
          onPlayAgain={() => void onRestartGame()}
          onReturnToLobby={() => void onReturnToLobby()}
          playAgainLabel="مباراة جديدة (تبديل الألوان)"
        />
        <button
          type="button"
          onClick={() => setShowBoardAfterFinish(true)}
          className="mx-auto inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
        >
          <Eye className="h-4 w-4" />
          معاينة الرقعة النهائية
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-2">
      {/* Top Player (Opponent) */}
      {renderPlayerStrip(topColor)}

      {/* Finished Banner when viewing final board (shown first so players see the decisive checkmate/move) */}
      {game.phase === 'finished' && (() => {
        const winnerPlayer = game.winnerId ? room.players?.[game.winnerId] : null;
        const isDraw = !game.winnerId;
        const reasonText = getEndReasonArabic(game.endReason, isDraw);
        return (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/50 bg-gradient-to-l from-amber-500/20 via-[#1b1918] to-amber-500/10 px-3 py-2 shadow-lg shadow-amber-500/10"
          >
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                <Crown className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-black text-amber-100 sm:text-sm">
                  {isDraw
                    ? 'تعادل في المباراة!'
                    : `فاز ${winnerPlayer?.name ?? 'البطل'} بالمباراة!`}
                </p>
                <p className="truncate text-[10.5px] font-bold text-amber-200/80">
                  {reasonText} • النقلة الأخيرة واضحة على الرقعة
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowBoardAfterFinish(false)}
                className="min-h-[34px] rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 whitespace-nowrap transition hover:bg-amber-300 cursor-pointer"
              >
                عرض النتائج
              </button>
              {isHost && (
                <button
                  type="button"
                  onClick={() => void onRestartGame()}
                  className="min-h-[34px] rounded-xl border border-white/15 bg-black/35 px-2.5 py-1.5 text-xs font-bold text-white whitespace-nowrap transition hover:bg-black/55 cursor-pointer"
                >
                  جولة جديدة
                </button>
              )}
            </div>
          </motion.div>
        );
      })()}

      {/* Chessboard Container — Centered square sized to always fit mobile viewport cleanly */}
      <div className="relative mx-auto aspect-square w-full max-w-[min(94vw,53dvh)] sm:max-w-[min(88vw,58dvh)] overflow-hidden rounded-2xl border-2 border-[#3a2f26] bg-[#2a211b] shadow-[0_14px_36px_rgba(0,0,0,0.55)]">
        {/* 8x8 Interactive Squares Grid */}
        <div dir="ltr" className="absolute inset-0 grid grid-cols-8 grid-rows-8">
          {Array.from({ length: 64 }, (_, visualIdx) => {
            const vRow = Math.floor(visualIdx / 8);
            const vCol = visualIdx % 8;
            const boardRow = isFlipped ? 7 - vRow : vRow;
            const boardCol = isFlipped ? 7 - vCol : vCol;
            const sq = boardRow * 8 + boardCol;

            const isLight = (boardRow + boardCol) % 2 === 0;
            const isSelected = selectedSquare === sq;
            const isLastFrom = game.lastMove?.from === sq;
            const isLastTo = game.lastMove?.to === sq;
            const isKingCheckedSq = checkedKingSquare === sq;
            const targetMoves = legalTargetsMap.get(sq);
            const isLegalTarget = Boolean(targetMoves && targetMoves.length > 0);
            const isCaptureTarget = Boolean(
              targetMoves &&
                targetMoves.some(
                  (m) => Boolean(game.board[sq]) || Boolean(m.enPassant),
                ),
            );

            return (
              <button
                key={sq}
                type="button"
                onClick={() => handleSquareClick(sq)}
                aria-label={`مربع ${FILES[boardCol]}${RANKS[boardRow]}`}
                className={`relative flex h-full w-full min-h-0 min-w-0 items-center justify-center p-0 transition-colors focus:outline-none ${
                  isLight ? 'bg-[#E8D8BE]' : 'bg-[#6D513C]'
                }`}
              >
                {/* Last move warm amber highlight */}
                {(isLastFrom || isLastTo) && (
                  <span
                    className={`pointer-events-none absolute inset-0 ${
                      isLastTo ? 'bg-amber-400/40' : 'bg-amber-400/25'
                    }`}
                  />
                )}

                {/* Selected square emerald highlight */}
                {isSelected && (
                  <span className="pointer-events-none absolute inset-0 bg-emerald-400/45 ring-2 ring-inset ring-emerald-300" />
                )}

                {/* Checked King crimson danger glow */}
                {isKingCheckedSq && (
                  <span className="pointer-events-none absolute inset-0 bg-red-600/55 ring-2 ring-inset ring-red-400 animate-pulse" />
                )}

                {/* Coordinates subtly on bottom row & left column */}
                {vCol === 0 && (
                  <span
                    className={`pointer-events-none absolute top-0.5 left-0.5 text-[9px] font-black leading-none select-none ${
                      isLight ? 'text-[#6D513C]/85' : 'text-[#E8D8BE]/85'
                    }`}
                  >
                    {RANKS[boardRow]}
                  </span>
                )}
                {vRow === 7 && (
                  <span
                    className={`pointer-events-none absolute right-0.5 bottom-0.5 text-[9px] font-black leading-none select-none ${
                      isLight ? 'text-[#6D513C]/85' : 'text-[#E8D8BE]/85'
                    }`}
                  >
                    {FILES[boardCol]}
                  </span>
                )}

                {/* Legal target indicators */}
                {isLegalTarget && !isCaptureTarget && (
                  <span className="pointer-events-none z-10 h-[30%] w-[30%] rounded-full bg-emerald-950/45 ring-2 ring-emerald-300/60" />
                )}
                {isLegalTarget && isCaptureTarget && (
                  <span className="pointer-events-none z-10 h-[86%] w-[86%] rounded-full border-[3.5px] border-red-500/85 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                )}
              </button>
            );
          })}
        </div>

        {/* GPU-Composited Animated Pieces Layer (slides smoothly across squares including castling & promotion) */}
        <div dir="ltr" className="pointer-events-none absolute inset-0 z-20">
          <AnimatePresence initial={false}>
            {renderedPieces.map((piece) => {
              const isSelected = selectedSquare === piece.sq;
              const isLastMoved = game.lastMove?.to === piece.sq;
              return (
                <motion.div
                  key={piece.stableKey}
                  initial={{
                    x: `${piece.displayCol * 100}%`,
                    y: `${piece.displayRow * 100}%`,
                    scale: 0.88,
                    opacity: 0,
                  }}
                  animate={{
                    x: `${piece.displayCol * 100}%`,
                    y: `${piece.displayRow * 100}%`,
                    scale: isSelected ? 1.09 : 1,
                    opacity: 1,
                  }}
                  exit={{
                    scale: 0.52,
                    opacity: 0,
                    transition: { duration: 0.16, ease: 'easeOut' },
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 490,
                    damping: 36,
                    mass: 0.62,
                  }}
                  style={{ zIndex: isLastMoved ? 26 : isSelected ? 25 : 20 }}
                  className="absolute top-0 left-0 flex h-[12.5%] w-[12.5%] items-center justify-center will-change-transform"
                >
                  <ChessPieceSvg
                    color={piece.color}
                    type={piece.type}
                    className="h-[88%] w-[88%]"
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Promotion Choice Overlay */}
        <AnimatePresence>
          {pendingPromotion && myColor && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                className="w-full max-w-[300px] rounded-2xl border border-amber-400/40 bg-[#151923] p-4 text-center shadow-2xl"
              >
                <p className="mb-3 text-sm font-black text-amber-200">
                  اختر قطعة الترقية
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {PROMOTION_CHOICES.map((opt) => (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => handleSelectPromotion(opt.type)}
                      className="flex flex-col items-center gap-1 rounded-xl border border-white/15 bg-white/5 p-2 transition hover:border-amber-400/60 hover:bg-amber-400/15 active:scale-95"
                    >
                      <div className="h-10 w-10">
                        <ChessPieceSvg color={myColor} type={opt.type} />
                      </div>
                      <span className="text-[11px] font-bold text-slate-200">
                        {opt.label}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setPendingPromotion(null)}
                  className="mt-3 w-full rounded-xl border border-white/10 bg-white/5 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10"
                >
                  إلغاء
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Player (Self) */}
      {renderPlayerStrip(bottomColor)}

      {/* Compact Control & Status Bar */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#12161f]/90 px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-slate-300">
          {game.inCheck && game.phase === 'playing' ? (
            <span className="inline-flex items-center gap-1 text-red-300 font-black whitespace-nowrap">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              {game.inCheck === myColor ? 'ملكك في كش!' : 'كش على ملك الخصم!'}
            </span>
          ) : game.lastMove ? (
            <span className="truncate">
              آخر نقلة:{' '}
              <bdi dir="ltr" className="font-mono font-black text-amber-300 tabular-nums">
                {game.lastMove.notation}
              </bdi>
            </span>
          ) : (
            <span className="truncate">الأبيض يبدأ النقلة الأولى</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.click();
              setManualFlip((v) => !v);
            }}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-200 whitespace-nowrap transition hover:bg-white/10 cursor-pointer"
            title="قلب الرقعة"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>قلب</span>
          </button>

          {game.phase === 'playing' && myColor && (
            <button
              type="button"
              onClick={() => {
                if (!confirmResign) {
                  setConfirmResign(true);
                  return;
                }
                setConfirmResign(false);
                void onResign();
              }}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                confirmResign
                  ? 'border-red-400/70 bg-red-500/25 text-red-100'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-red-400/40 hover:text-red-200'
              }`}
            >
              <Flag className="h-3.5 w-3.5 shrink-0" />
              <span>{confirmResign ? 'تأكيد؟' : 'انسحاب'}</span>
            </button>
          )}

          {isHost && game.phase === 'playing' && (
            <button
              type="button"
              onClick={() => void onRestartGame()}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-bold text-slate-300 transition hover:bg-white/10"
              title="إعادة المباراة"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
