import type {
  BotDifficulty,
  RoomState,
  XoBestOfOption,
  XoCell,
  XoGameState,
  XoSettings,
  XoTurnDurationOption,
} from '../types/game';

export const XO_MIN_PLAYERS = 1;
export const XO_MAX_PLAYERS = 2;
export const XO_ROUND_WIN_SCORE = 30;
export const XO_MATCH_WIN_BONUS = 75;

export const XO_WIN_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const XO_BEST_OF_OPTIONS: {
  value: XoBestOfOption;
  label: string;
  hint: string;
}[] = [
  { value: 1, label: 'جولة واحدة', hint: 'مواجهة سريعة فورية' },
  { value: 3, label: 'أفضل من ٣', hint: 'أول من يحقق فوزين' },
  { value: 5, label: 'أفضل من ٥', hint: 'أول من يحقق ٣ انتصارات' },
];

export const XO_TURN_DURATION_OPTIONS: {
  value: XoTurnDurationOption;
  label: string;
}[] = [
  { value: 0, label: 'بدون مؤقت' },
  { value: 10, label: '10 ثوانٍ' },
  { value: 15, label: '15 ثانية' },
  { value: 20, label: '20 ثانية' },
];

export const DEFAULT_XO_SETTINGS: XoSettings = {
  bestOf: 3,
  turnDurationSec: 15,
};

export function normalizeXoSettings(
  raw?: Partial<XoSettings> | null,
): XoSettings {
  const bestOf: XoBestOfOption =
    raw?.bestOf === 1 || raw?.bestOf === 3 || raw?.bestOf === 5
      ? raw.bestOf
      : DEFAULT_XO_SETTINGS.bestOf;
  const turnDurationSec: XoTurnDurationOption =
    raw?.turnDurationSec === 0 ||
    raw?.turnDurationSec === 10 ||
    raw?.turnDurationSec === 15 ||
    raw?.turnDurationSec === 20
      ? raw.turnDurationSec
      : DEFAULT_XO_SETTINGS.turnDurationSec;
  return { bestOf, turnDurationSec };
}

export function getXoTargetWins(bestOf: XoBestOfOption): number {
  return Math.floor(bestOf / 2) + 1;
}

export function createEmptyXoBoard(): XoCell[] {
  return [0, 0, 0, 0, 0, 0, 0, 0, 0];
}

export function normalizeXoBoard(raw: unknown): XoCell[] {
  const out = createEmptyXoBoard();
  if (!raw || typeof raw !== 'object') return out;
  const entries = Array.isArray(raw)
    ? raw.map((v, i) => [i, v] as const)
    : Object.entries(raw as Record<string, unknown>).map(([k, v]) => [Number(k), v] as const);
  for (const [idx, val] of entries) {
    if (Number.isInteger(idx) && idx >= 0 && idx < 9) {
      out[idx] = val === 1 ? 1 : val === 2 ? 2 : 0;
    }
  }
  return out;
}

export function findXoWinningCells(board: XoCell[], slot: 1 | 2): number[] {
  for (const [a, b, c] of XO_WIN_LINES) {
    if (board[a] === slot && board[b] === slot && board[c] === slot) {
      return [a, b, c];
    }
  }
  return [];
}

export function isXoBoardFull(board: XoCell[]): boolean {
  return board.every((cell) => cell !== 0);
}

function buildTurnEndsAt(durationSec: number, now: number): number | null {
  return durationSec > 0 ? now + durationSec * 1000 : null;
}

export function createXoGamePatch(
  room: RoomState,
  roundNumber = 1,
  prevRoundWins?: Record<string, number>,
  prevDraws = 0,
  starterSlotOverride?: 1 | 2,
  forcedPlayerIds?: [string, string],
): { xoGame: XoGameState } {
  const settings = normalizeXoSettings(room.xoSettings);
  const ordered = Object.values(room.players ?? {}).sort((a, b) => {
    const aHuman = a.isBot && !a.isTemporaryBot ? 1 : 0;
    const bHuman = b.isBot && !b.isTemporaryBot ? 1 : 0;
    if (aHuman !== bHuman) return aHuman - bHuman;
    return (a.joinedAt ?? 0) - (b.joinedAt ?? 0);
  });

  let pair: [string, string];
  if (
    forcedPlayerIds &&
    room.players?.[forcedPlayerIds[0]] &&
    room.players?.[forcedPlayerIds[1]]
  ) {
    pair = [forcedPlayerIds[0], forcedPlayerIds[1]];
  } else {
    if (ordered.length < 2) {
      throw new Error('تحتاج لعبة إكس أو (XO) إلى لاعبين للبدء.');
    }
    pair = [ordered[0].id, ordered[1].id];
  }

  const starterSlot: 1 | 2 = starterSlotOverride ?? (roundNumber % 2 === 1 ? 1 : 2);
  const currentTurnId = starterSlot === 1 ? pair[0] : pair[1];
  const now = Date.now();

  const roundWins: Record<string, number> = {
    [pair[0]]: prevRoundWins?.[pair[0]] ?? 0,
    [pair[1]]: prevRoundWins?.[pair[1]] ?? 0,
  };

  return {
    xoGame: {
      phase: 'playing',
      board: createEmptyXoBoard(),
      playerIds: pair,
      starterSlot,
      currentTurnId,
      roundNumber,
      bestOf: settings.bestOf,
      targetWins: getXoTargetWins(settings.bestOf),
      turnDurationSec: settings.turnDurationSec,
      turnEndsAt: buildTurnEndsAt(settings.turnDurationSec, now),
      roundWins,
      draws: prevDraws,
      winningCells: [],
      roundWinnerId: null,
      isDraw: false,
      winnerId: null,
      lastMove: null,
      turnCount: 0,
      startedAt: now,
      turnStartedAt: now,
    },
  };
}

export function applyXoMove(
  room: RoomState,
  game: XoGameState,
  actorId: string,
  cellIndex: number,
  timedOut = false,
): { xoGame: XoGameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing') {
    return { xoGame: game, scores: baseScores };
  }
  if (game.currentTurnId !== actorId) {
    return { xoGame: game, scores: baseScores };
  }
  if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex > 8) {
    return { xoGame: game, scores: baseScores };
  }

  const slot: 1 | 2 | null =
    game.playerIds[0] === actorId ? 1 : game.playerIds[1] === actorId ? 2 : null;
  if (!slot) {
    return { xoGame: game, scores: baseScores };
  }

  const board = normalizeXoBoard(game.board);
  if (board[cellIndex] !== 0) {
    return { xoGame: game, scores: baseScores };
  }

  const nextBoard = [...board];
  nextBoard[cellIndex] = slot;
  const now = Date.now();

  const lastMove = {
    id: `xo_${now}_${game.turnCount + 1}`,
    playerId: actorId,
    slot,
    cellIndex,
    timedOut: timedOut || undefined,
    timestamp: now,
  };

  const winningCells = findXoWinningCells(nextBoard, slot);
  if (winningCells.length === 3) {
    const nextRoundWins = {
      ...(game.roundWins ?? {}),
      [actorId]: (game.roundWins?.[actorId] ?? 0) + 1,
    };
    const reachedTarget = nextRoundWins[actorId] >= game.targetWins;
    const scoreGain =
      XO_ROUND_WIN_SCORE + (reachedTarget ? XO_MATCH_WIN_BONUS : 0);
    baseScores[actorId] = (baseScores[actorId] ?? 0) + scoreGain;

    return {
      scores: baseScores,
      xoGame: {
        ...game,
        phase: reachedTarget ? 'finished' : 'round-end',
        board: nextBoard,
        turnEndsAt: null,
        roundWins: nextRoundWins,
        winningCells,
        roundWinnerId: actorId,
        isDraw: false,
        winnerId: reachedTarget ? actorId : null,
        lastMove,
        turnCount: game.turnCount + 1,
      },
    };
  }

  if (isXoBoardFull(nextBoard)) {
    return {
      scores: baseScores,
      xoGame: {
        ...game,
        phase: 'round-end',
        board: nextBoard,
        turnEndsAt: null,
        draws: (game.draws ?? 0) + 1,
        winningCells: [],
        roundWinnerId: null,
        isDraw: true,
        winnerId: null,
        lastMove,
        turnCount: game.turnCount + 1,
      },
    };
  }

  const nextTurnId = slot === 1 ? game.playerIds[1] : game.playerIds[0];
  return {
    scores: baseScores,
    xoGame: {
      ...game,
      board: nextBoard,
      currentTurnId: nextTurnId,
      turnEndsAt: buildTurnEndsAt(game.turnDurationSec, now),
      lastMove,
      turnCount: game.turnCount + 1,
      turnStartedAt: now,
    },
  };
}

export function applyXoTimeout(
  room: RoomState,
  game: XoGameState,
): { xoGame: XoGameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing' || !game.turnEndsAt) {
    return { xoGame: game, scores: baseScores };
  }
  const board = normalizeXoBoard(game.board);
  const preferredOrder = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  const cellIndex = preferredOrder.find((idx) => board[idx] === 0);
  if (cellIndex === undefined) {
    return { xoGame: game, scores: baseScores };
  }
  return applyXoMove(room, game, game.currentTurnId, cellIndex, true);
}

// ---------- Smart XO Bot AI (Minimax) ----------

function minimaxXo(
  board: XoCell[],
  depth: number,
  maximizing: boolean,
  botSlot: 1 | 2,
): number {
  const oppSlot: 1 | 2 = botSlot === 1 ? 2 : 1;
  if (findXoWinningCells(board, botSlot).length === 3) return 10 - depth;
  if (findXoWinningCells(board, oppSlot).length === 3) return depth - 10;
  if (isXoBoardFull(board)) return 0;

  if (maximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== 0) continue;
      board[i] = botSlot;
      const val = minimaxXo(board, depth + 1, false, botSlot);
      board[i] = 0;
      if (val > best) best = val;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== 0) continue;
      board[i] = oppSlot;
      const val = minimaxXo(board, depth + 1, true, botSlot);
      board[i] = 0;
      if (val < best) best = val;
    }
    return best;
  }
}

export function chooseXoBotCell(
  game: XoGameState,
  botId: string,
  difficulty: BotDifficulty = 'medium',
): number {
  const board = normalizeXoBoard(game.board);
  const emptyIndices = board
    .map((v, i) => (v === 0 ? i : -1))
    .filter((i) => i >= 0);
  if (emptyIndices.length === 0) return 0;

  const botSlot: 1 | 2 = game.playerIds[0] === botId ? 1 : 2;
  const oppSlot: 1 | 2 = botSlot === 1 ? 2 : 1;

  // Immediate win check
  for (const idx of emptyIndices) {
    board[idx] = botSlot;
    const wins = findXoWinningCells(board, botSlot).length === 3;
    board[idx] = 0;
    if (wins) return idx;
  }

  // Immediate block check
  if (difficulty !== 'easy' || Math.random() < 0.45) {
    for (const idx of emptyIndices) {
      board[idx] = oppSlot;
      const oppWins = findXoWinningCells(board, oppSlot).length === 3;
      board[idx] = 0;
      if (oppWins) return idx;
    }
  }

  if (difficulty === 'easy') {
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  if (difficulty === 'medium' && Math.random() < 0.3) {
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  // Optimal Minimax with center/corner tie-breaking
  let bestScore = -Infinity;
  const bestMoves: number[] = [];
  for (const idx of emptyIndices) {
    board[idx] = botSlot;
    const score = minimaxXo(board, 0, false, botSlot);
    board[idx] = 0;
    if (score > bestScore) {
      bestScore = score;
      bestMoves.length = 0;
      bestMoves.push(idx);
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }
  if (bestMoves.includes(4)) return 4;
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}
