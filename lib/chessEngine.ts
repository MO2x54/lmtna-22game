import type {
  BotDifficulty,
  ChessCastlingRights,
  ChessColor,
  ChessEndReason,
  ChessGameState,
  ChessMoveRecord,
  ChessPieceType,
  ChessPromotionType,
  ChessSettings,
  ChessTimeControlMinutes,
  RoomState,
} from '../types/game';
import { sanitizeFirebaseKey } from './firebaseSanitizer';

export const CHESS_MIN_PLAYERS = 1;
export const CHESS_MAX_PLAYERS = 2;
export const CHESS_WIN_SCORE = 120;
export const CHESS_DRAW_SCORE = 40;

export const CHESS_TIME_CONTROL_OPTIONS: {
  value: ChessTimeControlMinutes;
  label: string;
  hint: string;
}[] = [
  { value: 0, label: 'بدون وقت', hint: 'لعب مفتوح بلا مؤقت' },
  { value: 3, label: '3 دقائق', hint: 'بليتز سريع' },
  { value: 5, label: '5 دقائق', hint: 'متوازن وحماسي' },
  { value: 10, label: '10 دقائق', hint: 'كلاسيكي للتفكير' },
];

export const DEFAULT_CHESS_SETTINGS: ChessSettings = {
  timeControlMin: 5,
};

export function normalizeChessSettings(
  raw?: Partial<ChessSettings> | null,
): ChessSettings {
  const timeControlMin: ChessTimeControlMinutes =
    raw?.timeControlMin === 0 ||
    raw?.timeControlMin === 3 ||
    raw?.timeControlMin === 5 ||
    raw?.timeControlMin === 10
      ? raw.timeControlMin
      : DEFAULT_CHESS_SETTINGS.timeControlMin;
  return { timeControlMin };
}

export interface ParsedChessPiece {
  token: string;
  color: ChessColor;
  type: ChessPieceType;
  id: string;
}

export function parseChessToken(token: string | undefined | null): ParsedChessPiece | null {
  if (!token || typeof token !== 'string' || token.length < 2) return null;
  const color = token[0];
  const type = token[1];
  if (color !== 'w' && color !== 'b') return null;
  if (
    type !== 'P' &&
    type !== 'N' &&
    type !== 'B' &&
    type !== 'R' &&
    type !== 'Q' &&
    type !== 'K'
  ) {
    return null;
  }
  return {
    token,
    color,
    type,
    id: token.slice(2) || '0',
  };
}

export function createInitialChessBoard(): string[] {
  const board = Array.from({ length: 64 }, () => '');
  const backRank: ChessPieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];

  // Black pieces (rank 8 = row 0, rank 7 = row 1)
  for (let c = 0; c < 8; c++) {
    board[c] = `b${backRank[c]}${c}`;
    board[8 + c] = `bP${8 + c}`;
  }
  // White pieces (rank 2 = row 6, rank 1 = row 7)
  for (let c = 0; c < 8; c++) {
    board[48 + c] = `wP${8 + c}`;
    board[56 + c] = `w${backRank[c]}${c}`;
  }
  return board;
}

export function normalizeChessBoard(raw: unknown): string[] {
  const out = Array.from({ length: 64 }, () => '');
  if (!raw || typeof raw !== 'object') return createInitialChessBoard();
  const entries = Array.isArray(raw)
    ? raw.map((v, i) => [i, v] as const)
    : Object.entries(raw as Record<string, unknown>).map(([k, v]) => [Number(k), v] as const);
  for (const [idx, val] of entries) {
    if (Number.isInteger(idx) && idx >= 0 && idx < 64 && typeof val === 'string') {
      out[idx] = parseChessToken(val) ? val : '';
    }
  }
  return out;
}

const FILES = 'abcdefgh';

export function squareToAlgebraic(sq: number): string {
  const row = Math.floor(sq / 8);
  const col = sq % 8;
  return `${FILES[col] ?? 'a'}${8 - row}`;
}

export function opponentColor(color: ChessColor): ChessColor {
  return color === 'w' ? 'b' : 'w';
}

export interface ChessLegalMove {
  from: number;
  to: number;
  piece: ChessPieceType;
  pieceToken: string;
  captured: ChessPieceType | null;
  capturedToken: string | null;
  promotion?: ChessPromotionType;
  castle?: 'K' | 'Q';
  enPassant?: boolean;
}

function findKingSquare(board: string[], color: ChessColor): number {
  const prefix = `${color}K`;
  for (let i = 0; i < 64; i++) {
    if (board[i].startsWith(prefix)) return i;
  }
  return -1;
}

export function isSquareAttackedBy(
  board: string[],
  sq: number,
  attackerColor: ChessColor,
): boolean {
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  // 1) Pawn attacks
  const pawnSourceRow = attackerColor === 'w' ? r + 1 : r - 1;
  if (pawnSourceRow >= 0 && pawnSourceRow < 8) {
    if (c - 1 >= 0) {
      const p = parseChessToken(board[pawnSourceRow * 8 + (c - 1)]);
      if (p && p.color === attackerColor && p.type === 'P') return true;
    }
    if (c + 1 < 8) {
      const p = parseChessToken(board[pawnSourceRow * 8 + (c + 1)]);
      if (p && p.color === attackerColor && p.type === 'P') return true;
    }
  }

  // 2) Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = parseChessToken(board[nr * 8 + nc]);
      if (p && p.color === attackerColor && p.type === 'N') return true;
    }
  }

  // 3) King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = parseChessToken(board[nr * 8 + nc]);
        if (p && p.color === attackerColor && p.type === 'K') return true;
      }
    }
  }

  // 4) Rook / Queen orthogonal rays
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const tok = board[nr * 8 + nc];
      if (tok) {
        const p = parseChessToken(tok);
        if (p && p.color === attackerColor && (p.type === 'R' || p.type === 'Q')) {
          return true;
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // 5) Bishop / Queen diagonal rays
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const tok = board[nr * 8 + nc];
      if (tok) {
        const p = parseChessToken(tok);
        if (p && p.color === attackerColor && (p.type === 'B' || p.type === 'Q')) {
          return true;
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isKingInCheck(board: string[], color: ChessColor): boolean {
  const kSq = findKingSquare(board, color);
  if (kSq < 0) return false;
  return isSquareAttackedBy(board, kSq, opponentColor(color));
}

function applyMoveOnBoardCopy(board: string[], move: ChessLegalMove): string[] {
  const next = [...board];
  const parsed = parseChessToken(move.pieceToken);
  if (!parsed) return next;

  next[move.from] = '';

  if (move.enPassant) {
    const capSq = parsed.color === 'w' ? move.to + 8 : move.to - 8;
    next[capSq] = '';
  }

  if (move.castle) {
    if (parsed.color === 'w') {
      if (move.castle === 'K') {
        next[61] = next[63];
        next[63] = '';
      } else {
        next[59] = next[56];
        next[56] = '';
      }
    } else {
      if (move.castle === 'K') {
        next[5] = next[7];
        next[7] = '';
      } else {
        next[3] = next[0];
        next[0] = '';
      }
    }
  }

  if (move.promotion) {
    next[move.to] = `${parsed.color}${move.promotion}${parsed.id}`;
  } else {
    next[move.to] = move.pieceToken;
  }

  return next;
}

function generatePseudoMoves(
  board: string[],
  turn: ChessColor,
  castling: ChessCastlingRights,
  enPassantSquare: number | null,
): ChessLegalMove[] {
  const moves: ChessLegalMove[] = [];
  const opp = opponentColor(turn);

  for (let sq = 0; sq < 64; sq++) {
    const tok = board[sq];
    if (!tok) continue;
    const p = parseChessToken(tok);
    if (!p || p.color !== turn) continue;

    const r = Math.floor(sq / 8);
    const c = sq % 8;

    if (p.type === 'P') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const promoRow = turn === 'w' ? 0 : 7;
      const oneRow = r + dir;

      if (oneRow >= 0 && oneRow < 8) {
        const oneSq = oneRow * 8 + c;
        if (!board[oneSq]) {
          if (oneRow === promoRow) {
            for (const promo of ['Q', 'R', 'B', 'N'] as const) {
              moves.push({
                from: sq,
                to: oneSq,
                piece: 'P',
                pieceToken: tok,
                captured: null,
                capturedToken: null,
                promotion: promo,
              });
            }
          } else {
            moves.push({
              from: sq,
              to: oneSq,
              piece: 'P',
              pieceToken: tok,
              captured: null,
              capturedToken: null,
            });
            // Double push from starting rank
            if (r === startRow) {
              const twoSq = (r + dir * 2) * 8 + c;
              if (!board[twoSq]) {
                moves.push({
                  from: sq,
                  to: twoSq,
                  piece: 'P',
                  pieceToken: tok,
                  captured: null,
                  capturedToken: null,
                });
              }
            }
          }
        }

        // Diagonal captures + En Passant
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc < 0 || nc >= 8) continue;
          const capSq = oneRow * 8 + nc;
          const target = parseChessToken(board[capSq]);
          if (target && target.color === opp) {
            if (oneRow === promoRow) {
              for (const promo of ['Q', 'R', 'B', 'N'] as const) {
                moves.push({
                  from: sq,
                  to: capSq,
                  piece: 'P',
                  pieceToken: tok,
                  captured: target.type,
                  capturedToken: target.token,
                  promotion: promo,
                });
              }
            } else {
              moves.push({
                from: sq,
                to: capSq,
                piece: 'P',
                pieceToken: tok,
                captured: target.type,
                capturedToken: target.token,
              });
            }
          } else if (enPassantSquare !== null && capSq === enPassantSquare) {
            const epPawnSq = turn === 'w' ? capSq + 8 : capSq - 8;
            const epTarget = parseChessToken(board[epPawnSq]);
            if (epTarget && epTarget.color === opp && epTarget.type === 'P') {
              moves.push({
                from: sq,
                to: capSq,
                piece: 'P',
                pieceToken: tok,
                captured: 'P',
                capturedToken: epTarget.token,
                enPassant: true,
              });
            }
          }
        }
      }
    } else if (p.type === 'N') {
      const offsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of offsets) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
        const to = nr * 8 + nc;
        const target = parseChessToken(board[to]);
        if (!target || target.color === opp) {
          moves.push({
            from: sq,
            to,
            piece: 'N',
            pieceToken: tok,
            captured: target ? target.type : null,
            capturedToken: target ? target.token : null,
          });
        }
      }
    } else if (p.type === 'B' || p.type === 'R' || p.type === 'Q') {
      const dirs: number[][] = [];
      if (p.type === 'B' || p.type === 'Q') {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      if (p.type === 'R' || p.type === 'Q') {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          const target = parseChessToken(board[to]);
          if (!target) {
            moves.push({
              from: sq,
              to,
              piece: p.type,
              pieceToken: tok,
              captured: null,
              capturedToken: null,
            });
          } else {
            if (target.color === opp) {
              moves.push({
                from: sq,
                to,
                piece: p.type,
                pieceToken: tok,
                captured: target.type,
                capturedToken: target.token,
              });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (p.type === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const to = nr * 8 + nc;
          const target = parseChessToken(board[to]);
          if (!target || target.color === opp) {
            moves.push({
              from: sq,
              to,
              piece: 'K',
              pieceToken: tok,
              captured: target ? target.type : null,
              capturedToken: target ? target.token : null,
            });
          }
        }
      }

      // Castling
      if (turn === 'w' && sq === 60 && !isSquareAttackedBy(board, 60, 'b')) {
        const rookK = parseChessToken(board[63]);
        if (
          castling.wK &&
          rookK &&
          rookK.color === 'w' &&
          rookK.type === 'R' &&
          !board[61] &&
          !board[62] &&
          !isSquareAttackedBy(board, 61, 'b') &&
          !isSquareAttackedBy(board, 62, 'b')
        ) {
          moves.push({
            from: 60,
            to: 62,
            piece: 'K',
            pieceToken: tok,
            captured: null,
            capturedToken: null,
            castle: 'K',
          });
        }
        const rookQ = parseChessToken(board[56]);
        if (
          castling.wQ &&
          rookQ &&
          rookQ.color === 'w' &&
          rookQ.type === 'R' &&
          !board[59] &&
          !board[58] &&
          !board[57] &&
          !isSquareAttackedBy(board, 59, 'b') &&
          !isSquareAttackedBy(board, 58, 'b')
        ) {
          moves.push({
            from: 60,
            to: 58,
            piece: 'K',
            pieceToken: tok,
            captured: null,
            capturedToken: null,
            castle: 'Q',
          });
        }
      } else if (turn === 'b' && sq === 4 && !isSquareAttackedBy(board, 4, 'w')) {
        const rookK = parseChessToken(board[7]);
        if (
          castling.bK &&
          rookK &&
          rookK.color === 'b' &&
          rookK.type === 'R' &&
          !board[5] &&
          !board[6] &&
          !isSquareAttackedBy(board, 5, 'w') &&
          !isSquareAttackedBy(board, 6, 'w')
        ) {
          moves.push({
            from: 4,
            to: 6,
            piece: 'K',
            pieceToken: tok,
            captured: null,
            capturedToken: null,
            castle: 'K',
          });
        }
        const rookQ = parseChessToken(board[0]);
        if (
          castling.bQ &&
          rookQ &&
          rookQ.color === 'b' &&
          rookQ.type === 'R' &&
          !board[3] &&
          !board[2] &&
          !board[1] &&
          !isSquareAttackedBy(board, 3, 'w') &&
          !isSquareAttackedBy(board, 2, 'w')
        ) {
          moves.push({
            from: 4,
            to: 2,
            piece: 'K',
            pieceToken: tok,
            captured: null,
            capturedToken: null,
            castle: 'Q',
          });
        }
      }
    }
  }

  return moves;
}

export function getAllLegalChessMoves(
  board: string[],
  turn: ChessColor,
  castling: ChessCastlingRights,
  enPassantSquare: number | null,
): ChessLegalMove[] {
  const pseudo = generatePseudoMoves(board, turn, castling, enPassantSquare);
  return pseudo.filter((move) => {
    const nextBoard = applyMoveOnBoardCopy(board, move);
    return !isKingInCheck(nextBoard, turn);
  });
}

export function getLegalChessMovesForSquare(
  game: ChessGameState,
  fromSquare: number,
): ChessLegalMove[] {
  const board = normalizeChessBoard(game.board);
  const all = getAllLegalChessMoves(
    board,
    game.turn,
    game.castling,
    game.enPassantSquare,
  );
  return all.filter((m) => m.from === fromSquare);
}

export function buildChessPositionKey(
  board: string[],
  turn: ChessColor,
  castling: ChessCastlingRights,
  enPassantSquare: number | null,
): string {
  // Use 'e' (empty) instead of '.' because Firebase RTDB forbids '.', '#', '$', '/', '[', ']' in keys
  const cells = board.map((t) => (t ? t.slice(0, 2) : 'e')).join('');
  const cKey =
    (castling.wK ? 'K' : '') +
    (castling.wQ ? 'Q' : '') +
    (castling.bK ? 'k' : '') +
    (castling.bQ ? 'q' : '');
  return sanitizeFirebaseKey(
    `${cells}_${turn}_${cKey || '-'}_${enPassantSquare ?? '-'}`,
    'pos',
  );
}

export function isInsufficientMaterial(board: string[]): boolean {
  const minors: { color: ChessColor; type: ChessPieceType; sq: number }[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = parseChessToken(board[sq]);
    if (!p || p.type === 'K') continue;
    if (p.type === 'P' || p.type === 'R' || p.type === 'Q') return false;
    minors.push({ color: p.color, type: p.type, sq });
  }
  if (minors.length <= 1) return true; // K vs K, K+B vs K, K+N vs K
  if (
    minors.length === 2 &&
    minors[0].type === 'B' &&
    minors[1].type === 'B' &&
    minors[0].color !== minors[1].color
  ) {
    const sqColor = (sq: number) => (Math.floor(sq / 8) + (sq % 8)) % 2;
    return sqColor(minors[0].sq) === sqColor(minors[1].sq);
  }
  return false;
}

const PIECE_VALUES: Record<ChessPieceType, number> = {
  P: 1,
  N: 3,
  B: 3,
  R: 5,
  Q: 9,
  K: 0,
};

export function computeChessMaterialDiff(board: string[]): {
  whiteScore: number;
  blackScore: number;
  diff: number;
} {
  let whiteScore = 0;
  let blackScore = 0;
  for (const tok of board) {
    const p = parseChessToken(tok);
    if (!p) continue;
    if (p.color === 'w') whiteScore += PIECE_VALUES[p.type];
    else blackScore += PIECE_VALUES[p.type];
  }
  return { whiteScore, blackScore, diff: whiteScore - blackScore };
}

export function sortCapturedPieces(pieces: ChessPieceType[]): ChessPieceType[] {
  const order: Record<ChessPieceType, number> = { Q: 0, R: 1, B: 2, N: 3, P: 4, K: 5 };
  return [...pieces].sort((a, b) => order[a] - order[b]);
}

function buildNotation(
  move: ChessLegalMove,
  givesCheck: boolean,
  givesCheckmate: boolean,
): string {
  const suffix = givesCheckmate ? '#' : givesCheck ? '+' : '';
  if (move.castle === 'K') return `O-O${suffix}`;
  if (move.castle === 'Q') return `O-O-O${suffix}`;
  const pieceLetter = move.piece === 'P' ? '' : move.piece;
  const fromFile = move.piece === 'P' && move.captured ? FILES[move.from % 8] : '';
  const cap = move.captured ? 'x' : '';
  const dest = squareToAlgebraic(move.to);
  const promo = move.promotion ? `=${move.promotion}` : '';
  return `${pieceLetter}${fromFile}${cap}${dest}${promo}${suffix}`;
}

export function createChessGamePatch(
  room: RoomState,
  swapColorsFromPrev?: ChessGameState | null,
): { chessGame: ChessGameState } {
  const settings = normalizeChessSettings(room.chessSettings);
  const ordered = Object.values(room.players ?? {}).sort((a, b) => {
    const aHuman = a.isBot && !a.isTemporaryBot ? 1 : 0;
    const bHuman = b.isBot && !b.isTemporaryBot ? 1 : 0;
    if (aHuman !== bHuman) return aHuman - bHuman;
    return (a.joinedAt ?? 0) - (b.joinedAt ?? 0);
  });

  if (ordered.length < 2) {
    throw new Error('تحتاج لعبة الشطرنج إلى لاعبين للبدء.');
  }

  let whitePlayerId = ordered[0].id;
  let blackPlayerId = ordered[1].id;
  if (
    swapColorsFromPrev &&
    room.players?.[swapColorsFromPrev.whitePlayerId] &&
    room.players?.[swapColorsFromPrev.blackPlayerId]
  ) {
    whitePlayerId = swapColorsFromPrev.blackPlayerId;
    blackPlayerId = swapColorsFromPrev.whitePlayerId;
  }

  const board = createInitialChessBoard();
  const castling: ChessCastlingRights = { wK: true, wQ: true, bK: true, bQ: true };
  const initKey = buildChessPositionKey(board, 'w', castling, null);
  const initialMs = settings.timeControlMin > 0 ? settings.timeControlMin * 60_000 : 0;
  const now = Date.now();

  return {
    chessGame: {
      phase: 'playing',
      board,
      whitePlayerId,
      blackPlayerId,
      turn: 'w',
      castling,
      enPassantSquare: null,
      halfMoveClock: 0,
      fullMoveNumber: 1,
      positionCounts: { [initKey]: 1 },
      capturedByWhite: [],
      capturedByBlack: [],
      inCheck: null,
      winnerId: null,
      winnerColor: null,
      endReason: null,
      lastMove: null,
      moveHistory: [],
      timeControlMin: settings.timeControlMin,
      whiteTimeMs: initialMs,
      blackTimeMs: initialMs,
      turnStartedAt: now,
      startedAt: now,
    },
  };
}

export function getActiveChessPlayerId(game: ChessGameState): string {
  return game.turn === 'w' ? game.whitePlayerId : game.blackPlayerId;
}

export function applyChessMove(
  room: RoomState,
  game: ChessGameState,
  actorId: string,
  from: number,
  to: number,
  promotion?: ChessPromotionType,
): { chessGame: ChessGameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing') {
    return { chessGame: game, scores: baseScores };
  }
  const activeId = getActiveChessPlayerId(game);
  if (activeId !== actorId) {
    return { chessGame: game, scores: baseScores };
  }

  const board = normalizeChessBoard(game.board);
  const legalMoves = getAllLegalChessMoves(
    board,
    game.turn,
    game.castling,
    game.enPassantSquare,
  );

  const chosen = legalMoves.find(
    (m) =>
      m.from === from &&
      m.to === to &&
      (!m.promotion || m.promotion === (promotion ?? 'Q')),
  );
  if (!chosen) {
    return { chessGame: game, scores: baseScores };
  }

  const now = Date.now();
  let whiteTimeMs = game.whiteTimeMs;
  let blackTimeMs = game.blackTimeMs;
  if (game.timeControlMin > 0) {
    const elapsed = Math.max(0, now - (game.turnStartedAt || now));
    if (game.turn === 'w') {
      whiteTimeMs = Math.max(0, whiteTimeMs - elapsed);
    } else {
      blackTimeMs = Math.max(0, blackTimeMs - elapsed);
    }
  }

  const nextBoard = applyMoveOnBoardCopy(board, chosen);
  const nextCastling: ChessCastlingRights = { ...game.castling };

  if (chosen.from === 60 || chosen.to === 60) {
    nextCastling.wK = false;
    nextCastling.wQ = false;
  }
  if (chosen.from === 4 || chosen.to === 4) {
    nextCastling.bK = false;
    nextCastling.bQ = false;
  }
  if (chosen.from === 63 || chosen.to === 63) nextCastling.wK = false;
  if (chosen.from === 56 || chosen.to === 56) nextCastling.wQ = false;
  if (chosen.from === 7 || chosen.to === 7) nextCastling.bK = false;
  if (chosen.from === 0 || chosen.to === 0) nextCastling.bQ = false;

  let nextEnPassant: number | null = null;
  if (chosen.piece === 'P' && Math.abs(chosen.to - chosen.from) === 16) {
    nextEnPassant = (chosen.from + chosen.to) / 2;
  }

  const nextTurn = opponentColor(game.turn);
  const nextHalfMove =
    chosen.piece === 'P' || chosen.captured ? 0 : (game.halfMoveClock ?? 0) + 1;
  const nextFullMove =
    game.turn === 'b' ? (game.fullMoveNumber ?? 1) + 1 : game.fullMoveNumber ?? 1;

  const nextCapturedByWhite = [...(game.capturedByWhite ?? [])];
  const nextCapturedByBlack = [...(game.capturedByBlack ?? [])];
  if (chosen.captured) {
    if (game.turn === 'w') nextCapturedByWhite.push(chosen.captured);
    else nextCapturedByBlack.push(chosen.captured);
  }

  const nextInCheck = isKingInCheck(nextBoard, nextTurn) ? nextTurn : null;
  const opponentLegalMoves = getAllLegalChessMoves(
    nextBoard,
    nextTurn,
    nextCastling,
    nextEnPassant,
  );

  const posKey = buildChessPositionKey(nextBoard, nextTurn, nextCastling, nextEnPassant);
  const nextPositionCounts: Record<string, number> = {};
  for (const [rawKey, rawCount] of Object.entries(game.positionCounts ?? {})) {
    if (typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount > 0) {
      const safeKey = sanitizeFirebaseKey(rawKey.replace(/\./g, 'e'), 'pos');
      nextPositionCounts[safeKey] = Math.max(nextPositionCounts[safeKey] ?? 0, rawCount);
    }
  }
  nextPositionCounts[posKey] = (nextPositionCounts[posKey] ?? 0) + 1;

  let phase: 'playing' | 'finished' = 'playing';
  let winnerId: string | null = null;
  let winnerColor: ChessColor | null = null;
  let endReason: ChessEndReason | null = null;

  if (opponentLegalMoves.length === 0) {
    phase = 'finished';
    if (nextInCheck) {
      endReason = 'checkmate';
      winnerColor = game.turn;
      winnerId = actorId;
      baseScores[actorId] = (baseScores[actorId] ?? 0) + CHESS_WIN_SCORE;
    } else {
      endReason = 'stalemate';
      baseScores[game.whitePlayerId] =
        (baseScores[game.whitePlayerId] ?? 0) + CHESS_DRAW_SCORE;
      baseScores[game.blackPlayerId] =
        (baseScores[game.blackPlayerId] ?? 0) + CHESS_DRAW_SCORE;
    }
  } else if (isInsufficientMaterial(nextBoard)) {
    phase = 'finished';
    endReason = 'insufficient';
    baseScores[game.whitePlayerId] =
      (baseScores[game.whitePlayerId] ?? 0) + CHESS_DRAW_SCORE;
    baseScores[game.blackPlayerId] =
      (baseScores[game.blackPlayerId] ?? 0) + CHESS_DRAW_SCORE;
  } else if (nextHalfMove >= 100) {
    phase = 'finished';
    endReason = 'fifty-move';
    baseScores[game.whitePlayerId] =
      (baseScores[game.whitePlayerId] ?? 0) + CHESS_DRAW_SCORE;
    baseScores[game.blackPlayerId] =
      (baseScores[game.blackPlayerId] ?? 0) + CHESS_DRAW_SCORE;
  } else if (nextPositionCounts[posKey] >= 3) {
    phase = 'finished';
    endReason = 'repetition';
    baseScores[game.whitePlayerId] =
      (baseScores[game.whitePlayerId] ?? 0) + CHESS_DRAW_SCORE;
    baseScores[game.blackPlayerId] =
      (baseScores[game.blackPlayerId] ?? 0) + CHESS_DRAW_SCORE;
  }

  const moveRecord: ChessMoveRecord = {
    id: `ch_${now}_${(game.moveHistory?.length ?? 0) + 1}`,
    playerId: actorId,
    color: game.turn,
    piece: chosen.piece,
    pieceToken: chosen.pieceToken,
    from: chosen.from,
    to: chosen.to,
    captured: chosen.captured,
    capturedToken: chosen.capturedToken,
    promotion: chosen.promotion ?? null,
    castle: chosen.castle ?? null,
    ...(chosen.enPassant ? { enPassant: true } : {}),
    givesCheck: Boolean(nextInCheck),
    givesCheckmate: endReason === 'checkmate',
    notation: buildNotation(chosen, Boolean(nextInCheck), endReason === 'checkmate'),
    timestamp: now,
  };

  const nextHistory = [...(game.moveHistory ?? []), moveRecord].slice(-80);

  return {
    scores: baseScores,
    chessGame: {
      ...game,
      phase,
      board: nextBoard,
      turn: nextTurn,
      castling: nextCastling,
      enPassantSquare: nextEnPassant,
      halfMoveClock: nextHalfMove,
      fullMoveNumber: nextFullMove,
      positionCounts: nextPositionCounts,
      capturedByWhite: nextCapturedByWhite,
      capturedByBlack: nextCapturedByBlack,
      inCheck: nextInCheck,
      winnerId,
      winnerColor,
      endReason,
      lastMove: moveRecord,
      moveHistory: nextHistory,
      whiteTimeMs,
      blackTimeMs,
      turnStartedAt: now,
    },
  };
}

export function applyChessResign(
  room: RoomState,
  game: ChessGameState,
  actorId: string,
): { chessGame: ChessGameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing') return { chessGame: game, scores: baseScores };
  if (actorId !== game.whitePlayerId && actorId !== game.blackPlayerId) {
    return { chessGame: game, scores: baseScores };
  }
  const winnerColor: ChessColor = actorId === game.whitePlayerId ? 'b' : 'w';
  const winnerId = winnerColor === 'w' ? game.whitePlayerId : game.blackPlayerId;
  baseScores[winnerId] = (baseScores[winnerId] ?? 0) + CHESS_WIN_SCORE;
  return {
    scores: baseScores,
    chessGame: {
      ...game,
      phase: 'finished',
      winnerId,
      winnerColor,
      endReason: 'resign',
    },
  };
}

export function applyChessTimeout(
  room: RoomState,
  game: ChessGameState,
): { chessGame: ChessGameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing' || game.timeControlMin <= 0) {
    return { chessGame: game, scores: baseScores };
  }
  const elapsed = Math.max(0, Date.now() - (game.turnStartedAt || Date.now()));
  const activeTimeLeft =
    game.turn === 'w' ? game.whiteTimeMs - elapsed : game.blackTimeMs - elapsed;
  if (activeTimeLeft > 250) {
    return { chessGame: game, scores: baseScores };
  }

  const winnerColor: ChessColor = opponentColor(game.turn);
  const winnerId = winnerColor === 'w' ? game.whitePlayerId : game.blackPlayerId;
  baseScores[winnerId] = (baseScores[winnerId] ?? 0) + CHESS_WIN_SCORE;

  return {
    scores: baseScores,
    chessGame: {
      ...game,
      phase: 'finished',
      whiteTimeMs: game.turn === 'w' ? 0 : game.whiteTimeMs,
      blackTimeMs: game.turn === 'b' ? 0 : game.blackTimeMs,
      winnerId,
      winnerColor,
      endReason: 'timeout',
    },
  };
}

// ---------- Smart Chess Bot AI (Alpha-Beta + Piece-Square Tables) ----------

const AI_PIECE_VAL: Record<ChessPieceType, number> = {
  P: 100,
  N: 320,
  B: 335,
  R: 500,
  Q: 900,
  K: 20000,
};

// White-oriented piece-square tables (row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 27, 27, 10, 5, 5,
  0, 0, 0, 24, 24, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 12, 16, 16, 12, 0, -30,
  -30, 5, 16, 22, 22, 16, 5, -30,
  -30, 0, 16, 22, 22, 16, 0, -30,
  -30, 5, 12, 16, 16, 12, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 6, 12, 12, 6, 0, -10,
  -10, 6, 6, 12, 12, 6, 6, -10,
  -10, 0, 12, 12, 12, 12, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const KING_MID_PST = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

function evaluateChessBoard(board: string[], perspective: ChessColor): number {
  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = parseChessToken(board[sq]);
    if (!p) continue;
    const pstIdx = p.color === 'w' ? sq : (7 - Math.floor(sq / 8)) * 8 + (sq % 8);
    let bonus = 0;
    if (p.type === 'P') bonus = PAWN_PST[pstIdx];
    else if (p.type === 'N') bonus = KNIGHT_PST[pstIdx];
    else if (p.type === 'B') bonus = BISHOP_PST[pstIdx];
    else if (p.type === 'K') bonus = KING_MID_PST[pstIdx];
    const total = AI_PIECE_VAL[p.type] + bonus;
    score += p.color === perspective ? total : -total;
  }
  return score;
}

function scoreMoveOrdering(m: ChessLegalMove): number {
  let s = 0;
  if (m.captured) {
    s += AI_PIECE_VAL[m.captured] * 10 - AI_PIECE_VAL[m.piece];
  }
  if (m.promotion) s += 850;
  if (m.castle) s += 60;
  return s;
}

function searchChessAlphaBeta(
  board: string[],
  turn: ChessColor,
  castling: ChessCastlingRights,
  enPassantSquare: number | null,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botColor: ChessColor,
): number {
  const moves = getAllLegalChessMoves(board, turn, castling, enPassantSquare);
  if (moves.length === 0) {
    if (isKingInCheck(board, turn)) {
      return maximizing ? -50000 - depth * 100 : 50000 + depth * 100;
    }
    return 0;
  }
  if (depth <= 0) {
    return evaluateChessBoard(board, botColor);
  }

  moves.sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));
  const nextTurn = opponentColor(turn);

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const nextBoard = applyMoveOnBoardCopy(board, move);
      const val = searchChessAlphaBeta(
        nextBoard,
        nextTurn,
        castling,
        null,
        depth - 1,
        alpha,
        beta,
        false,
        botColor,
      );
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const nextBoard = applyMoveOnBoardCopy(board, move);
      const val = searchChessAlphaBeta(
        nextBoard,
        nextTurn,
        castling,
        null,
        depth - 1,
        alpha,
        beta,
        true,
        botColor,
      );
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

export function chooseChessBotMove(
  game: ChessGameState,
  difficulty: BotDifficulty = 'medium',
): ChessLegalMove | null {
  const board = normalizeChessBoard(game.board);
  const legal = getAllLegalChessMoves(
    board,
    game.turn,
    game.castling,
    game.enPassantSquare,
  );
  if (legal.length === 0) return null;

  // Prefer Queen promotions only during AI search to keep branching fast
  const filtered = legal.filter((m) => !m.promotion || m.promotion === 'Q');
  const candidates = filtered.length > 0 ? filtered : legal;

  if (difficulty === 'easy') {
    // 45% random legal move, 55% greedy depth-1
    if (Math.random() < 0.45) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  const depth = difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;
  const botColor = game.turn;
  const opp = opponentColor(botColor);

  candidates.sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));

  let bestMove = candidates[0];
  let bestScore = -Infinity;

  for (const move of candidates) {
    const nextBoard = applyMoveOnBoardCopy(board, move);
    const val = searchChessAlphaBeta(
      nextBoard,
      opp,
      game.castling,
      null,
      depth - 1,
      -Infinity,
      Infinity,
      false,
      botColor,
    );
    const jitter =
      difficulty === 'medium'
        ? (Math.random() - 0.5) * 26
        : difficulty === 'easy'
          ? (Math.random() - 0.5) * 90
          : (Math.random() - 0.5) * 4;
    if (val + jitter > bestScore) {
      bestScore = val + jitter;
      bestMove = move;
    }
  }

  return bestMove;
}
