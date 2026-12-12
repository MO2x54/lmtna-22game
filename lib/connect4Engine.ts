import type {
  BotDifficulty,
  Connect4BestOfOption,
  Connect4Cell,
  Connect4GameState,
  Connect4Settings,
  Connect4TurnDurationOption,
  RoomState,
} from '../types/game';

export const CONNECT4_ROWS = 6 as const;
export const CONNECT4_COLS = 7 as const;
export const CONNECT4_CELL_COUNT = CONNECT4_ROWS * CONNECT4_COLS;
export const CONNECT4_MIN_PLAYERS = 1;
export const CONNECT4_MAX_PLAYERS = 2;
export const CONNECT4_ROUND_WIN_SCORE = 50;
export const CONNECT4_MATCH_WIN_BONUS = 100;

export const CONNECT4_BEST_OF_OPTIONS: {
  value: Connect4BestOfOption;
  label: string;
  hint: string;
}[] = [
  { value: 1, label: 'جولة واحدة', hint: 'فوز واحد لحسم المباراة' },
  { value: 3, label: 'أفضل من ٣', hint: 'أول من يحقق فوزين' },
  { value: 5, label: 'أفضل من ٥', hint: 'أول من يحقق ٣ انتصارات' },
];

export const CONNECT4_TURN_DURATION_OPTIONS: {
  value: Connect4TurnDurationOption;
  label: string;
}[] = [
  { value: 0, label: 'بدون مؤقت' },
  { value: 15, label: '15 ثانية' },
  { value: 20, label: '20 ثانية' },
  { value: 30, label: '30 ثانية' },
];

export const DEFAULT_CONNECT4_SETTINGS: Connect4Settings = {
  bestOf: 3,
  turnDurationSec: 20,
};

export function normalizeConnect4Settings(
  raw?: Partial<Connect4Settings> | null,
): Connect4Settings {
  const bestOf: Connect4BestOfOption =
    raw?.bestOf === 1 || raw?.bestOf === 3 || raw?.bestOf === 5
      ? raw.bestOf
      : DEFAULT_CONNECT4_SETTINGS.bestOf;
  const turnDurationSec: Connect4TurnDurationOption =
    raw?.turnDurationSec === 0 ||
    raw?.turnDurationSec === 15 ||
    raw?.turnDurationSec === 20 ||
    raw?.turnDurationSec === 30
      ? raw.turnDurationSec
      : DEFAULT_CONNECT4_SETTINGS.turnDurationSec;
  return { bestOf, turnDurationSec };
}

export function getConnect4TargetWins(bestOf: Connect4BestOfOption): number {
  return Math.floor(bestOf / 2) + 1;
}

export function createEmptyConnect4Board(): Connect4Cell[] {
  return Array.from({ length: CONNECT4_CELL_COUNT }, () => 0 as Connect4Cell);
}

export function normalizeConnect4Board(raw: unknown): Connect4Cell[] {
  const out = createEmptyConnect4Board();
  if (!raw || typeof raw !== 'object') return out;
  const entries = Array.isArray(raw)
    ? raw.map((v, i) => [i, v] as const)
    : Object.entries(raw as Record<string, unknown>).map(([k, v]) => [Number(k), v] as const);
  for (const [idx, val] of entries) {
    if (Number.isInteger(idx) && idx >= 0 && idx < CONNECT4_CELL_COUNT) {
      out[idx] = val === 1 ? 1 : val === 2 ? 2 : 0;
    }
  }
  return out;
}

export function getConnect4CellIndex(row: number, col: number): number {
  return row * CONNECT4_COLS + col;
}

export function getLowestEmptyRow(board: Connect4Cell[], col: number): number {
  if (!Number.isInteger(col) || col < 0 || col >= CONNECT4_COLS) return -1;
  for (let row = CONNECT4_ROWS - 1; row >= 0; row--) {
    if (board[row * CONNECT4_COLS + col] === 0) {
      return row;
    }
  }
  return -1;
}

export function getValidConnect4Columns(board: Connect4Cell[]): number[] {
  const cols: number[] = [];
  for (let col = 0; col < CONNECT4_COLS; col++) {
    if (board[col] === 0) cols.push(col);
  }
  return cols;
}

const DIRECTIONS: readonly [number, number][] = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal down-right
  [1, -1], // diagonal down-left
];

export function findConnect4WinningCells(
  board: Connect4Cell[],
  slot: 1 | 2,
): number[] {
  for (let r = 0; r < CONNECT4_ROWS; r++) {
    for (let c = 0; c < CONNECT4_COLS; c++) {
      if (board[r * CONNECT4_COLS + c] !== slot) continue;
      for (const [dr, dc] of DIRECTIONS) {
        const line: number[] = [r * CONNECT4_COLS + c];
        let nr = r + dr;
        let nc = c + dc;
        while (
          nr >= 0 &&
          nr < CONNECT4_ROWS &&
          nc >= 0 &&
          nc < CONNECT4_COLS &&
          board[nr * CONNECT4_COLS + nc] === slot
        ) {
          line.push(nr * CONNECT4_COLS + nc);
          nr += dr;
          nc += dc;
        }
        if (line.length >= 4) {
          return line;
        }
      }
    }
  }
  return [];
}

export function isConnect4BoardFull(board: Connect4Cell[]): boolean {
  for (let c = 0; c < CONNECT4_COLS; c++) {
    if (board[c] === 0) return false;
  }
  return true;
}

function buildTurnEndsAt(durationSec: number, now: number): number | null {
  return durationSec > 0 ? now + durationSec * 1000 : null;
}

export function createConnect4GamePatch(
  room: RoomState,
  roundNumber = 1,
  prevRoundWins?: Record<string, number>,
  prevDraws = 0,
  starterSlotOverride?: 1 | 2,
  forcedPlayerIds?: [string, string],
): { connect4Game: Connect4GameState } {
  const settings = normalizeConnect4Settings(room.connect4Settings);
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
      throw new Error('تحتاج لعبة كونكت 4 إلى لاعبين للبدء.');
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
    connect4Game: {
      phase: 'playing',
      rows: CONNECT4_ROWS,
      cols: CONNECT4_COLS,
      board: createEmptyConnect4Board(),
      playerIds: pair,
      starterSlot,
      currentTurnId,
      roundNumber,
      bestOf: settings.bestOf,
      targetWins: getConnect4TargetWins(settings.bestOf),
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

export function applyConnect4Drop(
  room: RoomState,
  game: Connect4GameState,
  actorId: string,
  col: number,
  timedOut = false,
): { connect4Game: Connect4GameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing') {
    return { connect4Game: game, scores: baseScores };
  }
  if (game.currentTurnId !== actorId) {
    return { connect4Game: game, scores: baseScores };
  }

  const slot: 1 | 2 | null =
    game.playerIds[0] === actorId ? 1 : game.playerIds[1] === actorId ? 2 : null;
  if (!slot) {
    return { connect4Game: game, scores: baseScores };
  }

  const board = normalizeConnect4Board(game.board);
  const targetRow = getLowestEmptyRow(board, col);
  if (targetRow < 0) {
    return { connect4Game: game, scores: baseScores };
  }

  const nextBoard = [...board];
  nextBoard[getConnect4CellIndex(targetRow, col)] = slot;
  const now = Date.now();

  const lastMove = {
    id: `c4_${now}_${game.turnCount + 1}`,
    playerId: actorId,
    slot,
    row: targetRow,
    col,
    timedOut: timedOut || undefined,
    timestamp: now,
  };

  const winningCells = findConnect4WinningCells(nextBoard, slot);
  if (winningCells.length >= 4) {
    const nextRoundWins = {
      ...(game.roundWins ?? {}),
      [actorId]: (game.roundWins?.[actorId] ?? 0) + 1,
    };
    const reachedTarget = nextRoundWins[actorId] >= game.targetWins;
    const scoreGain =
      CONNECT4_ROUND_WIN_SCORE + (reachedTarget ? CONNECT4_MATCH_WIN_BONUS : 0);
    baseScores[actorId] = (baseScores[actorId] ?? 0) + scoreGain;

    return {
      scores: baseScores,
      connect4Game: {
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

  if (isConnect4BoardFull(nextBoard)) {
    return {
      scores: baseScores,
      connect4Game: {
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
    connect4Game: {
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

export function applyConnect4Timeout(
  room: RoomState,
  game: Connect4GameState,
): { connect4Game: Connect4GameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing' || !game.turnEndsAt) {
    return { connect4Game: game, scores: baseScores };
  }
  const board = normalizeConnect4Board(game.board);
  const validCols = getValidConnect4Columns(board);
  if (validCols.length === 0) {
    return { connect4Game: game, scores: baseScores };
  }
  // Pick center-preferred valid column on timeout
  const ordered = [3, 2, 4, 1, 5, 0, 6].filter((c) => validCols.includes(c));
  const chosenCol = ordered[0] ?? validCols[0];
  return applyConnect4Drop(room, game, game.currentTurnId, chosenCol, true);
}

// ---------- Smart Connect 4 Bot AI (Alpha-Beta Minimax) ----------

const CENTER_ORDER = [3, 2, 4, 1, 5, 0, 6];

function scoreConnect4Window(window: Connect4Cell[], botSlot: 1 | 2): number {
  const oppSlot: 1 | 2 = botSlot === 1 ? 2 : 1;
  let botCount = 0;
  let oppCount = 0;
  let emptyCount = 0;
  for (const c of window) {
    if (c === botSlot) botCount++;
    else if (c === oppSlot) oppCount++;
    else emptyCount++;
  }
  if (botCount === 4) return 10000;
  if (botCount === 3 && emptyCount === 1) return 12;
  if (botCount === 2 && emptyCount === 2) return 3;
  if (oppCount === 3 && emptyCount === 1) return -16;
  if (oppCount === 2 && emptyCount === 2) return -2;
  return 0;
}

function evaluateConnect4Board(board: Connect4Cell[], botSlot: 1 | 2): number {
  let score = 0;
  // Center column preference
  for (let r = 0; r < CONNECT4_ROWS; r++) {
    if (board[r * CONNECT4_COLS + 3] === botSlot) score += 5;
  }
  // Horizontal
  for (let r = 0; r < CONNECT4_ROWS; r++) {
    for (let c = 0; c <= CONNECT4_COLS - 4; c++) {
      score += scoreConnect4Window(
        [
          board[r * CONNECT4_COLS + c],
          board[r * CONNECT4_COLS + c + 1],
          board[r * CONNECT4_COLS + c + 2],
          board[r * CONNECT4_COLS + c + 3],
        ],
        botSlot,
      );
    }
  }
  // Vertical
  for (let c = 0; c < CONNECT4_COLS; c++) {
    for (let r = 0; r <= CONNECT4_ROWS - 4; r++) {
      score += scoreConnect4Window(
        [
          board[r * CONNECT4_COLS + c],
          board[(r + 1) * CONNECT4_COLS + c],
          board[(r + 2) * CONNECT4_COLS + c],
          board[(r + 3) * CONNECT4_COLS + c],
        ],
        botSlot,
      );
    }
  }
  // Diagonal down-right
  for (let r = 0; r <= CONNECT4_ROWS - 4; r++) {
    for (let c = 0; c <= CONNECT4_COLS - 4; c++) {
      score += scoreConnect4Window(
        [
          board[r * CONNECT4_COLS + c],
          board[(r + 1) * CONNECT4_COLS + c + 1],
          board[(r + 2) * CONNECT4_COLS + c + 2],
          board[(r + 3) * CONNECT4_COLS + c + 3],
        ],
        botSlot,
      );
    }
  }
  // Diagonal down-left
  for (let r = 0; r <= CONNECT4_ROWS - 4; r++) {
    for (let c = 3; c < CONNECT4_COLS; c++) {
      score += scoreConnect4Window(
        [
          board[r * CONNECT4_COLS + c],
          board[(r + 1) * CONNECT4_COLS + c - 1],
          board[(r + 2) * CONNECT4_COLS + c - 2],
          board[(r + 3) * CONNECT4_COLS + c - 3],
        ],
        botSlot,
      );
    }
  }
  return score;
}

function minimaxConnect4(
  board: Connect4Cell[],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botSlot: 1 | 2,
): number {
  const oppSlot: 1 | 2 = botSlot === 1 ? 2 : 1;
  if (findConnect4WinningCells(board, botSlot).length >= 4) return 100000 + depth;
  if (findConnect4WinningCells(board, oppSlot).length >= 4) return -100000 - depth;
  const validCols = CENTER_ORDER.filter((c) => board[c] === 0);
  if (validCols.length === 0) return 0;
  if (depth === 0) return evaluateConnect4Board(board, botSlot);

  if (maximizing) {
    let best = -Infinity;
    for (const col of validCols) {
      const row = getLowestEmptyRow(board, col);
      const idx = row * CONNECT4_COLS + col;
      board[idx] = botSlot;
      const val = minimaxConnect4(board, depth - 1, alpha, beta, false, botSlot);
      board[idx] = 0;
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const col of validCols) {
      const row = getLowestEmptyRow(board, col);
      const idx = row * CONNECT4_COLS + col;
      board[idx] = oppSlot;
      const val = minimaxConnect4(board, depth - 1, alpha, beta, true, botSlot);
      board[idx] = 0;
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

export function chooseConnect4BotColumn(
  game: Connect4GameState,
  botId: string,
  difficulty: BotDifficulty = 'medium',
): number {
  const board = normalizeConnect4Board(game.board);
  const validCols = CENTER_ORDER.filter((c) => board[c] === 0);
  if (validCols.length === 0) return 0;

  const botSlot: 1 | 2 = game.playerIds[0] === botId ? 1 : 2;
  const oppSlot: 1 | 2 = botSlot === 1 ? 2 : 1;

  // 1) Immediate winning move
  for (const col of validCols) {
    const row = getLowestEmptyRow(board, col);
    board[row * CONNECT4_COLS + col] = botSlot;
    const wins = findConnect4WinningCells(board, botSlot).length >= 4;
    board[row * CONNECT4_COLS + col] = 0;
    if (wins) return col;
  }

  // 2) Immediate block
  const shouldBlock = difficulty !== 'easy' || Math.random() < 0.55;
  if (shouldBlock) {
    for (const col of validCols) {
      const row = getLowestEmptyRow(board, col);
      board[row * CONNECT4_COLS + col] = oppSlot;
      const oppWins = findConnect4WinningCells(board, oppSlot).length >= 4;
      board[row * CONNECT4_COLS + col] = 0;
      if (oppWins) return col;
    }
  }

  if (difficulty === 'easy') {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  const depth = difficulty === 'hard' ? 4 : 2;
  let bestCol = validCols[0];
  let bestScore = -Infinity;
  for (const col of validCols) {
    const row = getLowestEmptyRow(board, col);
    const idx = row * CONNECT4_COLS + col;
    board[idx] = botSlot;
    const score = minimaxConnect4(board, depth - 1, -Infinity, Infinity, false, botSlot);
    board[idx] = 0;
    const jitter = difficulty === 'medium' ? (Math.random() - 0.5) * 4 : 0;
    if (score + jitter > bestScore) {
      bestScore = score + jitter;
      bestCol = col;
    }
  }
  return bestCol;
}
