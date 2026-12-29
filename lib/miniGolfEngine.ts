import {
  MINI_GOLF_COURSES,
  getCourseHoles,
  getCourseStartZones,
  getMiniGolfCourseById,
  type MiniGolfCourse,
} from '../data/miniGolfCourses';
import {
  clampStartPlacementPoint,
  isValidStartPlacementPoint,
  roundGolfCoord,
  safeGolfFinite,
  simulateMiniGolfShot,
} from './miniGolfPhysics';
import {
  sampleCourseFlowAngle,
  sampleCoursePathDistance,
} from './miniGolfCourseValidator';
import type {
  BotDifficulty,
  MiniGolfActiveShot,
  MiniGolfBallState,
  MiniGolfCourseOrder,
  MiniGolfDifficultyFilter,
  MiniGolfGameState,
  MiniGolfHoleCount,
  MiniGolfHoleResult,
  MiniGolfLiveAim,
  MiniGolfRoundPoints,
  MiniGolfScoringMode,
  MiniGolfSettings,
  MiniGolfShotEventSummary,
  MiniGolfTurnDuration,
  RoomState,
} from '../types/game';

export const DEFAULT_MINIGOLF_SETTINGS: MiniGolfSettings = {
  holeCount: 9,
  courseOrder: 'random',
  difficultyFilter: 'all',
  scoringMode: 'descending',
  roundPoints: 5,
  turnDurationSec: 20,
};

export const MINIGOLF_HOLE_COUNTS: MiniGolfHoleCount[] = [3, 6, 9, 12, 18, 23];
export const MINIGOLF_DIFFICULTY_FILTERS: {
  id: MiniGolfDifficultyFilter;
  label: string;
}[] = [
  { id: 'all', label: 'الكل (٢٣)' },
  { id: 'easy', label: 'سهل' },
  { id: 'medium', label: 'متوسط' },
  { id: 'hard', label: 'صعب' },
];
export const MINIGOLF_ROUND_POINTS_OPTIONS: MiniGolfRoundPoints[] = [1, 3, 5, 10];
export const MINIGOLF_TURN_DURATIONS: MiniGolfTurnDuration[] = [20, 30, 45, 0];

/** 16 high-contrast distinct golf ball colors for unlimited-player rooms */
export const MINIGOLF_BALL_PALETTE: {
  fill: string;
  rim: string;
  accent: string;
  label: string;
}[] = [
  { fill: '#FFFFFF', rim: '#CBD5E1', accent: '#E07A82', label: 'أبيض' },
  { fill: '#FACC15', rim: '#CA8A04', accent: '#FEF08A', label: 'ذهبي' },
  { fill: '#38BDF8', rim: '#0284C7', accent: '#BAE6FD', label: 'سماوي' },
  { fill: '#FB7185', rim: '#BE123C', accent: '#FECDD3', label: 'وردي' },
  { fill: '#A78BFA', rim: '#6D28D9', accent: '#DDD6FE', label: 'بنفسجي' },
  { fill: '#34D399', rim: '#047857', accent: '#A7F3D0', label: 'زمردي' },
  { fill: '#FB923C', rim: '#C2410C', accent: '#FED7AA', label: 'برتقالي' },
  { fill: '#2DD4BF', rim: '#0F766E', accent: '#99F6E4', label: 'فيروزي' },
  { fill: '#F472B6', rim: '#BE185D', accent: '#FBCFE8', label: 'فوشي' },
  { fill: '#60A5FA', rim: '#1D4ED8', accent: '#BFDBFE', label: 'أزرق' },
  { fill: '#A3E635', rim: '#4D7C0F', accent: '#D9F99D', label: 'ليموني' },
  { fill: '#F87171', rim: '#B91C1C', accent: '#FECACA', label: 'مرجاني' },
  { fill: '#C084FC', rim: '#7E22CE', accent: '#E9D5FF', label: 'أرجواني' },
  { fill: '#22D3EE', rim: '#0E7490', accent: '#A5F3FC', label: 'سمائي' },
  { fill: '#FBBF24', rim: '#B45309', accent: '#FDE68A', label: 'كهرماني' },
  { fill: '#E2E8F0', rim: '#64748B', accent: '#F8FAFC', label: 'فضي' },
];

export function getMiniGolfBallColor(colorIndex: number) {
  const safe = Math.abs(Math.floor(colorIndex)) % MINIGOLF_BALL_PALETTE.length;
  return MINIGOLF_BALL_PALETTE[safe];
}

export function normalizeMiniGolfSettings(
  raw?: Partial<MiniGolfSettings> | null,
): MiniGolfSettings {
  const holeCount: MiniGolfHoleCount =
    raw?.holeCount === 1 ||
    raw?.holeCount === 3 ||
    raw?.holeCount === 6 ||
    raw?.holeCount === 9 ||
    raw?.holeCount === 12 ||
    raw?.holeCount === 17 ||
    raw?.holeCount === 18 ||
    raw?.holeCount === 23
      ? raw.holeCount
      : raw?.holeCount === 24
        ? 23
        : DEFAULT_MINIGOLF_SETTINGS.holeCount;
  // Always randomized without duplicates across all 23 stages
  const courseOrder: MiniGolfCourseOrder = 'random';
  const difficultyFilter: MiniGolfDifficultyFilter = 'all';
  const scoringMode: MiniGolfScoringMode =
    raw?.scoringMode === 'winner-only' ? 'winner-only' : 'descending';
  const roundPoints: MiniGolfRoundPoints =
    raw?.roundPoints === 1 ||
    raw?.roundPoints === 3 ||
    raw?.roundPoints === 5 ||
    raw?.roundPoints === 10
      ? raw.roundPoints
      : DEFAULT_MINIGOLF_SETTINGS.roundPoints;
  const turnDurationSec: MiniGolfTurnDuration =
    raw?.turnDurationSec === 0 ||
    raw?.turnDurationSec === 20 ||
    raw?.turnDurationSec === 30 ||
    raw?.turnDurationSec === 45
      ? raw.turnDurationSec
      : DEFAULT_MINIGOLF_SETTINGS.turnDurationSec;
  return {
    holeCount,
    courseOrder,
    difficultyFilter,
    scoringMode,
    roundPoints,
    turnDurationSec,
  };
}

function toStringArray(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw as Record<string, unknown>)
      : [];
  return list.filter((s): s is string => typeof s === 'string' && s.length > 0);
}

function toSafeNumberRecord(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = v;
    }
  }
  return out;
}

function toSafeBoolRecord(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    out[k] = Boolean(v);
  }
  return out;
}

function coerceActiveShot(raw: unknown): MiniGolfActiveShot | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<MiniGolfActiveShot>;
  if (typeof s.id !== 'string' || !s.id || typeof s.shooterId !== 'string' || !s.shooterId) {
    return null;
  }
  let otherBalls: Record<string, { x: number; y: number }> | undefined;
  if (s.otherBalls && typeof s.otherBalls === 'object' && !Array.isArray(s.otherBalls)) {
    const cleaned: Record<string, { x: number; y: number }> = {};
    for (const [pid, pos] of Object.entries(s.otherBalls)) {
      if (
        pos &&
        typeof pos === 'object' &&
        typeof pos.x === 'number' &&
        Number.isFinite(pos.x) &&
        typeof pos.y === 'number' &&
        Number.isFinite(pos.y)
      ) {
        cleaned[pid] = {
          x: roundGolfCoord(pos.x),
          y: roundGolfCoord(pos.y),
        };
      }
    }
    if (Object.keys(cleaned).length > 0) {
      otherBalls = cleaned;
    }
  }
  return {
    id: s.id,
    shooterId: s.shooterId,
    angle: safeGolfFinite(s.angle, 0),
    power: Math.max(0.04, Math.min(1, safeGolfFinite(s.power, 0.4))),
    startX: roundGolfCoord(safeGolfFinite(s.startX, 120)),
    startY: roundGolfCoord(safeGolfFinite(s.startY, 280)),
    clockStartSec: safeGolfFinite(s.clockStartSec, 0),
    firedAt: safeGolfFinite(s.firedAt, Date.now()),
    simDurationMs: Math.max(360, Math.min(12000, safeGolfFinite(s.simDurationMs, 2000))),
    ...(otherBalls ? { otherBalls } : {}),
  };
}

function coerceLiveAim(raw: unknown): MiniGolfLiveAim | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Partial<MiniGolfLiveAim>;
  if (typeof a.playerId !== 'string' || !a.playerId) return null;
  if (typeof a.angle !== 'number' || !Number.isFinite(a.angle)) return null;
  return {
    playerId: a.playerId,
    angle: a.angle,
    power: Math.max(0, Math.min(1, safeGolfFinite(a.power, 0))),
    updatedAt: safeGolfFinite(a.updatedAt, Date.now()),
  };
}

function coerceBalls(
  rawBalls: unknown,
  playerOrder: string[],
  course: MiniGolfCourse,
): Record<string, MiniGolfBallState> {
  const out: Record<string, MiniGolfBallState> = {};
  const src =
    rawBalls && typeof rawBalls === 'object' && !Array.isArray(rawBalls)
      ? (rawBalls as Record<string, Partial<MiniGolfBallState>>)
      : {};

  playerOrder.forEach((pid, idx) => {
    const item = src[pid];
    const strokes = Math.max(0, Math.floor(safeGolfFinite(item?.strokes, 0)));
    const placed =
      typeof item?.placed === 'boolean'
        ? item.placed
        : strokes > 0 || !course.allowStartPlacement;
    out[pid] = {
      playerId: pid,
      x: roundGolfCoord(safeGolfFinite(item?.x, course.tee.x)),
      y: roundGolfCoord(safeGolfFinite(item?.y, course.tee.y)),
      lastSafeX: roundGolfCoord(safeGolfFinite(item?.lastSafeX, course.tee.x)),
      lastSafeY: roundGolfCoord(safeGolfFinite(item?.lastSafeY, course.tee.y)),
      placed,
      strokes,
      finished: Boolean(item?.finished),
      sunk: Boolean(item?.sunk),
      gaveUp: Boolean(item?.gaveUp),
      finishRank:
        typeof item?.finishRank === 'number' && Number.isFinite(item.finishRank)
          ? item.finishRank
          : null,
      colorIndex:
        typeof item?.colorIndex === 'number' && Number.isFinite(item.colorIndex)
          ? item.colorIndex
          : idx,
    };
  });

  return out;
}

function coerceHoleHistory(raw: unknown): MiniGolfHoleResult[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw as Record<string, unknown>)
      : [];
  const res: MiniGolfHoleResult[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const h = item as Partial<MiniGolfHoleResult>;
    if (typeof h.courseId !== 'string') continue;
    res.push({
      holeIndex: Math.max(0, Math.floor(safeGolfFinite(h.holeIndex, res.length))),
      courseId: h.courseId,
      courseName: typeof h.courseName === 'string' ? h.courseName : 'مرحلة',
      par: Math.max(1, Math.floor(safeGolfFinite(h.par, 3))),
      finishOrder: toStringArray(h.finishOrder),
      strokesByPlayer: toSafeNumberRecord(h.strokesByPlayer),
      pointsAwarded: toSafeNumberRecord(h.pointsAwarded),
      sunkByPlayer: toSafeBoolRecord(h.sunkByPlayer),
    });
  }
  return res;
}

export function normalizeMiniGolfGame(
  raw: Partial<MiniGolfGameState> | null | undefined,
): MiniGolfGameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const settings = normalizeMiniGolfSettings(raw.settings);
  const courseIds = toStringArray(raw.courseIds);
  const effectiveCourseIds =
    courseIds.length > 0
      ? courseIds
      : MINI_GOLF_COURSES.slice(0, settings.holeCount).map((c) => c.id);
  const currentHoleIndex = Math.max(
    0,
    Math.min(
      effectiveCourseIds.length - 1,
      Math.floor(safeGolfFinite(raw.currentHoleIndex, 0)),
    ),
  );
  const course = getMiniGolfCourseById(effectiveCourseIds[currentHoleIndex]);
  const playerOrder = toStringArray(raw.playerOrder);
  const phase =
    raw.phase === 'hole-summary' || raw.phase === 'finished'
      ? raw.phase
      : 'playing';

  return {
    settings,
    phase,
    courseIds: effectiveCourseIds,
    currentHoleIndex,
    totalHoles: effectiveCourseIds.length,
    maxStrokesForHole: Math.max(
      course.maxStrokes,
      Math.floor(safeGolfFinite(raw.maxStrokesForHole, getMaxStrokesForCourse(course))),
    ),
    playerOrder,
    turnPlayerId: typeof raw.turnPlayerId === 'string' ? raw.turnPlayerId : '',
    turnStartedAt:
      typeof raw.turnStartedAt === 'number' && Number.isFinite(raw.turnStartedAt)
        ? raw.turnStartedAt
        : null,
    turnEndsAt:
      typeof raw.turnEndsAt === 'number' && Number.isFinite(raw.turnEndsAt)
        ? raw.turnEndsAt
        : null,
    holeStartedAt: safeGolfFinite(raw.holeStartedAt, Date.now()),
    holeSummaryEndsAt:
      typeof raw.holeSummaryEndsAt === 'number' && Number.isFinite(raw.holeSummaryEndsAt)
        ? raw.holeSummaryEndsAt
        : null,
    balls: coerceBalls(raw.balls, playerOrder, course),
    finishOrder: toStringArray(raw.finishOrder),
    totalPoints: toSafeNumberRecord(raw.totalPoints),
    totalStrokes: toSafeNumberRecord(raw.totalStrokes),
    holeHistory: coerceHoleHistory(raw.holeHistory),
    activeShot: coerceActiveShot(raw.activeShot),
    liveAim: coerceLiveAim(raw.liveAim),
    lastEvent:
      raw.lastEvent && typeof raw.lastEvent === 'object'
        ? (raw.lastEvent as MiniGolfShotEventSummary)
        : null,
    winnerIds: toStringArray(raw.winnerIds),
    isTie: Boolean(raw.isTie),
    winReason: typeof raw.winReason === 'string' ? raw.winReason : null,
    shotCount: Math.max(0, Math.floor(safeGolfFinite(raw.shotCount, 0))),
    startedAt: safeGolfFinite(raw.startedAt, Date.now()),
  };
}

export function getMaxStrokesForCourse(course: MiniGolfCourse): number {
  return Math.max(3, Math.min(10, course.maxStrokes || course.par + 3));
}

export function getArabicGolfScoreLabel(strokes: number, par: number): string {
  if (strokes === 1) return 'ضربة في الحفرة!';
  const diff = strokes - par;
  if (diff <= -2) return 'إيجل (-2)';
  if (diff === -1) return 'بيردي (-1)';
  if (diff === 0) return 'بار';
  if (diff === 1) return 'بوجي (+1)';
  if (diff === 2) return 'دبل بوجي (+2)';
  return `+${diff}`;
}

/**
 * Plato-inspired round points:
 * - First player to sink the ball always earns the full roundPoints.
 * - In 'descending' mode, subsequent finishers who sink the ball earn descending points.
 * - In 'winner-only' mode, only the 1st finisher earns roundPoints.
 */
export function computeMiniGolfRankPoints(
  rankIndex: number,
  roundPoints: MiniGolfRoundPoints,
  scoringMode: MiniGolfScoringMode,
): number {
  if (rankIndex < 0) return 0;
  if (scoringMode === 'winner-only') {
    return rankIndex === 0 ? roundPoints : 0;
  }
  if (roundPoints === 1) {
    return rankIndex === 0 ? 1 : 0;
  }
  if (roundPoints === 3) {
    const ladder = [3, 2, 1];
    return ladder[rankIndex] ?? 0;
  }
  if (roundPoints === 5) {
    const ladder = [5, 4, 3, 2, 1];
    return ladder[rankIndex] ?? 1;
  }
  // roundPoints === 10
  const ladder = [10, 8, 6, 4, 3, 2, 1];
  return ladder[rankIndex] ?? 1;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getFilteredMiniGolfCourses(
  filter: MiniGolfDifficultyFilter,
): MiniGolfCourse[] {
  if (filter === 'test') {
    const tests = MINI_GOLF_COURSES.filter((c) => c.isTestHole);
    return tests.length > 0 ? tests : [MINI_GOLF_COURSES[0]];
  }
  if (filter === 'easy' || filter === 'medium' || filter === 'hard') {
    return MINI_GOLF_COURSES.filter((c) => c.difficulty === filter && !c.isTestHole);
  }
  if (filter === 'featured') {
    const tests = MINI_GOLF_COURSES.filter((c) => c.isTestHole);
    const refs = MINI_GOLF_COURSES.filter((c) => c.isReference && !c.isTestHole);
    const rest = MINI_GOLF_COURSES.filter((c) => !c.isReference && !c.isTestHole);
    return [...tests, ...refs, ...rest];
  }
  return [...MINI_GOLF_COURSES];
}

function selectCourseIds(settings: MiniGolfSettings): string[] {
  const targetCount = Math.max(1, Math.min(settings.holeCount, MINI_GOLF_COURSES.length));
  // Always shuffle all 17 validated stages without duplicates
  return shuffleArray([...MINI_GOLF_COURSES])
    .slice(0, targetCount)
    .map((c) => c.id);
}

function createInitialBallsForHole(
  playerOrder: string[],
  course: MiniGolfCourse,
  existingColorMap?: Record<string, number>,
): Record<string, MiniGolfBallState> {
  const balls: Record<string, MiniGolfBallState> = {};
  const needsPlacement = Boolean(course.allowStartPlacement);
  playerOrder.forEach((pid, idx) => {
    balls[pid] = {
      playerId: pid,
      x: roundGolfCoord(course.tee.x),
      y: roundGolfCoord(course.tee.y),
      lastSafeX: roundGolfCoord(course.tee.x),
      lastSafeY: roundGolfCoord(course.tee.y),
      placed: !needsPlacement,
      strokes: 0,
      finished: false,
      sunk: false,
      gaveUp: false,
      finishRank: null,
      colorIndex: existingColorMap?.[pid] ?? idx,
    };
  });
  return balls;
}

function pickNextUnfinishedPlayer(
  playerOrder: string[],
  balls: Record<string, MiniGolfBallState>,
  afterPlayerId: string,
  activeRoomPlayers?: Record<string, unknown>,
): string | null {
  const active = playerOrder.filter((id) => {
    if (activeRoomPlayers && !activeRoomPlayers[id]) return false;
    return !balls[id]?.finished;
  });
  if (active.length === 0) return null;
  const fullIdx = playerOrder.indexOf(afterPlayerId);
  if (fullIdx === -1) return active[0];
  for (let step = 1; step <= playerOrder.length; step++) {
    const candidate = playerOrder[(fullIdx + step) % playerOrder.length];
    if (active.includes(candidate)) return candidate;
  }
  return active[0];
}

export function createMiniGolfGamePatch(
  room: RoomState,
  nowMs = Date.now(),
): {
  miniGolfSettings: MiniGolfSettings;
  miniGolfGame: MiniGolfGameState;
} {
  const settings = normalizeMiniGolfSettings(room.miniGolfSettings);
  // Unlimited players — include ALL players currently in the room!
  const allPlayers = Object.values(room.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt,
  );
  const playerOrder = allPlayers.map((p) => p.id);
  const courseIds = selectCourseIds(settings);
  const firstCourse = getMiniGolfCourseById(courseIds[0]);

  const totalPoints: Record<string, number> = {};
  const totalStrokes: Record<string, number> = {};
  for (const pid of playerOrder) {
    totalPoints[pid] = 0;
    totalStrokes[pid] = 0;
  }

  const hasTimer =
    room.timerEnabled !== false &&
    settings.turnDurationSec > 0 &&
    playerOrder.length > 1;

  const game: MiniGolfGameState = {
    settings,
    phase: 'playing',
    courseIds,
    currentHoleIndex: 0,
    totalHoles: courseIds.length,
    maxStrokesForHole: getMaxStrokesForCourse(firstCourse),
    playerOrder,
    turnPlayerId: playerOrder[0] ?? room.hostId,
    turnStartedAt: hasTimer ? nowMs : null,
    turnEndsAt: hasTimer ? nowMs + settings.turnDurationSec * 1000 : null,
    holeStartedAt: nowMs,
    holeSummaryEndsAt: null,
    balls: createInitialBallsForHole(playerOrder, firstCourse),
    finishOrder: [],
    totalPoints,
    totalStrokes,
    holeHistory: [],
    activeShot: null,
    liveAim: null,
    lastEvent: null,
    winnerIds: [],
    isTie: false,
    winReason: null,
    shotCount: 0,
    startedAt: nowMs,
  };

  return {
    miniGolfSettings: settings,
    miniGolfGame: game,
  };
}

export function applyMiniGolfBallPlacement(
  room: RoomState,
  game: MiniGolfGameState,
  playerId: string,
  rawX: number,
  rawY: number,
): MiniGolfGameState {
  if (game.phase !== 'playing' || game.activeShot) return game;
  if (game.turnPlayerId !== playerId) return game;
  if (!room.players?.[playerId]) return game;

  const ball = game.balls[playerId];
  if (!ball || ball.finished || ball.strokes > 0) return game;

  const course = getMiniGolfCourseById(game.courseIds[game.currentHoleIndex]);
  if (!course.allowStartPlacement) return game;

  const clamped = clampStartPlacementPoint(
    course,
    safeGolfFinite(rawX, course.tee.x),
    safeGolfFinite(rawY, course.tee.y),
  );
  if (!isValidStartPlacementPoint(course, clamped.x, clamped.y)) {
    return game;
  }

  return {
    ...game,
    balls: {
      ...game.balls,
      [playerId]: {
        ...ball,
        x: roundGolfCoord(clamped.x),
        y: roundGolfCoord(clamped.y),
        lastSafeX: roundGolfCoord(clamped.x),
        lastSafeY: roundGolfCoord(clamped.y),
        placed: true,
      },
    },
    liveAim: null,
  };
}

export function applyMiniGolfShotStart(
  room: RoomState,
  game: MiniGolfGameState,
  playerId: string,
  payload: { angle: number; power: number; clockStartSec: number },
  nowMs = Date.now(),
): MiniGolfGameState {
  if (game.phase !== 'playing' || game.activeShot) return game;
  if (game.turnPlayerId !== playerId) return game;
  if (!room.players?.[playerId]) return game;

  const ball = game.balls[playerId];
  if (!ball || ball.finished) return game;

  const course = getMiniGolfCourseById(game.courseIds[game.currentHoleIndex]);
  const angle = safeGolfFinite(payload.angle, 0);
  const power = Math.max(0.04, Math.min(1, safeGolfFinite(payload.power, 0.4)));
  const clockStartSec = Math.round(safeGolfFinite(payload.clockStartSec, 0) * 1000) / 1000;

  const otherBalls: Record<string, { x: number; y: number }> = {};
  for (const pid of game.playerOrder) {
    if (pid === playerId) continue;
    if (!room.players?.[pid]) continue;
    const ob = game.balls[pid];
    if (!ob || ob.sunk || ob.finished) continue;
    if (course.allowStartPlacement && !ob.placed) continue;
    otherBalls[pid] = {
      x: roundGolfCoord(ob.x),
      y: roundGolfCoord(ob.y),
    };
  }
  const hasOtherBalls = Object.keys(otherBalls).length > 0;

  const sim = simulateMiniGolfShot(course, {
    startX: ball.x,
    startY: ball.y,
    angle,
    power,
    clockStartSec,
    otherBalls: hasOtherBalls ? otherBalls : undefined,
  });

  const activeShot: MiniGolfActiveShot = {
    id: `golf_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    shooterId: playerId,
    angle: Math.round(angle * 10000) / 10000,
    power: Math.round(power * 1000) / 1000,
    startX: roundGolfCoord(ball.x),
    startY: roundGolfCoord(ball.y),
    clockStartSec,
    firedAt: nowMs,
    simDurationMs: sim.simDurationMs,
    ...(hasOtherBalls ? { otherBalls } : {}),
  };

  return {
    ...game,
    balls: {
      ...game.balls,
      [playerId]: {
        ...ball,
        placed: true,
      },
    },
    activeShot,
    liveAim: null,
  };
}

function finalizeCurrentHole(
  room: RoomState,
  game: MiniGolfGameState,
  balls: Record<string, MiniGolfBallState>,
  finishOrder: string[],
  lastEvent: MiniGolfShotEventSummary | null,
  nowMs: number,
): {
  miniGolfGame: MiniGolfGameState;
  scores?: Record<string, number>;
} {
  const course = getMiniGolfCourseById(game.courseIds[game.currentHoleIndex]);
  const pointsAwarded: Record<string, number> = {};
  const strokesByPlayer: Record<string, number> = {};
  const sunkByPlayer: Record<string, boolean> = {};

  for (const pid of game.playerOrder) {
    const b = balls[pid];
    strokesByPlayer[pid] = b?.strokes ?? 0;
    sunkByPlayer[pid] = Boolean(b?.sunk);
    pointsAwarded[pid] = 0;
  }

  finishOrder.forEach((pid, rankIdx) => {
    pointsAwarded[pid] = computeMiniGolfRankPoints(
      rankIdx,
      game.settings.roundPoints,
      game.settings.scoringMode,
    );
  });

  const nextTotalPoints: Record<string, number> = { ...game.totalPoints };
  const nextTotalStrokes: Record<string, number> = { ...game.totalStrokes };
  const nextRoomScores: Record<string, number> = { ...(room.scores ?? {}) };

  for (const pid of game.playerOrder) {
    const pts = pointsAwarded[pid] ?? 0;
    nextTotalPoints[pid] = (nextTotalPoints[pid] ?? 0) + pts;
    nextTotalStrokes[pid] = (nextTotalStrokes[pid] ?? 0) + (strokesByPlayer[pid] ?? 0);
    if (pts > 0) {
      nextRoomScores[pid] = (nextRoomScores[pid] ?? 0) + pts;
    }
  }

  const holeResult: MiniGolfHoleResult = {
    holeIndex: game.currentHoleIndex,
    courseId: course.id,
    courseName: course.name,
    par: course.par,
    finishOrder: [...finishOrder],
    strokesByPlayer,
    pointsAwarded,
    sunkByPlayer,
  };

  const nextHistory = [...game.holeHistory, holeResult];
  const isFinalHole = game.currentHoleIndex + 1 >= game.totalHoles;

  if (isFinalHole) {
    // Determine match winner(s) with explicit tie handling
    const activeOrder = game.playerOrder.filter((id) => Boolean(room.players?.[id]));
    const candidates = activeOrder.length > 0 ? activeOrder : game.playerOrder;

    let maxPts = -1;
    for (const pid of candidates) {
      const p = nextTotalPoints[pid] ?? 0;
      if (p > maxPts) maxPts = p;
    }
    const topByPoints = candidates.filter(
      (pid) => (nextTotalPoints[pid] ?? 0) === maxPts,
    );

    let winnerIds = topByPoints;
    let isTie = topByPoints.length > 1;
    let winReason: string;

    if (topByPoints.length === 1) {
      const wName = room.players?.[topByPoints[0]]?.name ?? 'البطل';
      winReason = `فاز ${wName} بالبطولة برصيد ${maxPts} نقطة!`;
    } else {
      // Check if total strokes breaks tie cleanly or remains a true tie
      let minStrokes = Number.POSITIVE_INFINITY;
      for (const pid of topByPoints) {
        const s = nextTotalStrokes[pid] ?? 999;
        if (s < minStrokes) minStrokes = s;
      }
      const tiedOnBoth = topByPoints.filter(
        (pid) => (nextTotalStrokes[pid] ?? 999) === minStrokes,
      );
      if (tiedOnBoth.length === 1) {
        winnerIds = tiedOnBoth;
        isTie = false;
        const wName = room.players?.[tiedOnBoth[0]]?.name ?? 'البطل';
        winReason = `تساوى النقاط (${maxPts}) وحسم ${wName} اللقب بأقل ضربات (${minStrokes})!`;
      } else {
        winnerIds = tiedOnBoth;
        isTie = true;
        const names = tiedOnBoth
          .map((id) => room.players?.[id]?.name ?? 'لاعب')
          .join(' و ');
        winReason = `تعادل مشترك في الصدارة بين ${names} برصيد ${maxPts} نقطة!`;
      }
    }

    return {
      miniGolfGame: {
        ...game,
        phase: 'finished',
        balls,
        finishOrder,
        totalPoints: nextTotalPoints,
        totalStrokes: nextTotalStrokes,
        holeHistory: nextHistory,
        activeShot: null,
        liveAim: null,
        turnStartedAt: null,
        turnEndsAt: null,
        holeSummaryEndsAt: null,
        lastEvent,
        winnerIds,
        isTie,
        winReason,
        shotCount: game.shotCount + 1,
      },
      scores: nextRoomScores,
    };
  }

  return {
    miniGolfGame: {
      ...game,
      phase: 'hole-summary',
      balls,
      finishOrder,
      totalPoints: nextTotalPoints,
      totalStrokes: nextTotalStrokes,
      holeHistory: nextHistory,
      activeShot: null,
      liveAim: null,
      turnStartedAt: null,
      turnEndsAt: null,
      holeSummaryEndsAt: nowMs + 7500,
      lastEvent,
      shotCount: game.shotCount + 1,
    },
    scores: nextRoomScores,
  };
}

export function applyMiniGolfShotCommit(
  room: RoomState,
  game: MiniGolfGameState,
  shotId: string,
  nowMs = Date.now(),
): {
  miniGolfGame: MiniGolfGameState;
  scores?: Record<string, number>;
} {
  if (game.phase !== 'playing' || !game.activeShot) {
    return { miniGolfGame: game };
  }
  if (game.activeShot.id !== shotId) {
    return { miniGolfGame: game };
  }

  const shot = game.activeShot;
  const shooterId = shot.shooterId;
  const shooterName = room.players?.[shooterId]?.name ?? 'لاعب';
  const course = getMiniGolfCourseById(game.courseIds[game.currentHoleIndex]);
  const prevBall = game.balls[shooterId];

  if (!prevBall) {
    return { miniGolfGame: { ...game, activeShot: null } };
  }

  const sim = simulateMiniGolfShot(course, {
    startX: shot.startX,
    startY: shot.startY,
    angle: shot.angle,
    power: shot.power,
    clockStartSec: shot.clockStartSec,
    otherBalls: shot.otherBalls,
  });

  // Water hazard adds +1 penalty stroke on top of the shot taken
  const strokeIncrement = sim.waterHazard ? 2 : 1;
  const strokesAfter = prevBall.strokes + strokeIncrement;
  const sunk = sim.sunk;
  const holeInOne = sunk && strokesAfter === 1;
  const reachedMaxStrokes = !sunk && strokesAfter >= game.maxStrokesForHole;
  const finishedNow = sunk || reachedMaxStrokes;

  const nextFinishOrder = [...game.finishOrder];
  let finishRank: number | null = prevBall.finishRank ?? null;
  let pointsEarnedNow = 0;

  if (sunk && !nextFinishOrder.includes(shooterId)) {
    nextFinishOrder.push(shooterId);
    finishRank = nextFinishOrder.length;
    pointsEarnedNow = computeMiniGolfRankPoints(
      finishRank - 1,
      game.settings.roundPoints,
      game.settings.scoringMode,
    );
  }

  const nextBall: MiniGolfBallState = {
    ...prevBall,
    x: sim.waterHazard ? prevBall.lastSafeX : sim.finalX,
    y: sim.waterHazard ? prevBall.lastSafeY : sim.finalY,
    lastSafeX: sim.waterHazard ? prevBall.lastSafeX : sim.finalX,
    lastSafeY: sim.waterHazard ? prevBall.lastSafeY : sim.finalY,
    strokes: strokesAfter,
    finished: finishedNow,
    sunk,
    gaveUp: reachedMaxStrokes,
    finishRank,
  };

  const nextBalls: Record<string, MiniGolfBallState> = {
    ...game.balls,
    [shooterId]: nextBall,
  };

  // Apply deterministic ball-to-ball collision displacements to pushed bystander balls
  const sunkBystanderNames: string[] = [];
  for (const [otherId, outcome] of Object.entries(sim.otherBallsFinal)) {
    const prevOther = nextBalls[otherId];
    if (!prevOther || prevOther.finished || prevOther.sunk) continue;
    if (!outcome.moved && !outcome.sunk && !outcome.waterHazard) continue;

    if (outcome.waterHazard) {
      // Bystander pushed into water resets safely without an extra penalty stroke
      nextBalls[otherId] = {
        ...prevOther,
        x: prevOther.lastSafeX,
        y: prevOther.lastSafeY,
      };
    } else if (outcome.sunk) {
      let otherRank = prevOther.finishRank ?? null;
      if (!nextFinishOrder.includes(otherId)) {
        nextFinishOrder.push(otherId);
        otherRank = nextFinishOrder.length;
      }
      nextBalls[otherId] = {
        ...prevOther,
        x: roundGolfCoord(course.hole.x),
        y: roundGolfCoord(course.hole.y),
        lastSafeX: roundGolfCoord(course.hole.x),
        lastSafeY: roundGolfCoord(course.hole.y),
        sunk: true,
        finished: true,
        finishRank: otherRank,
      };
      sunkBystanderNames.push(room.players?.[otherId]?.name ?? 'منافس');
    } else {
      nextBalls[otherId] = {
        ...prevOther,
        x: outcome.x,
        y: outcome.y,
        lastSafeX: outcome.x,
        lastSafeY: outcome.y,
      };
    }
  }

  let message: string;
  if (holeInOne) {
    message =
      pointsEarnedNow > 0
        ? `ضربة في الحفرة من المرة الأولى لـ ${shooterName}! (+${pointsEarnedNow} نقاط)`
        : `ضربة في الحفرة من المرة الأولى لـ ${shooterName}!`;
  } else if (sunk) {
    const scoreTag = getArabicGolfScoreLabel(strokesAfter, course.par);
    message =
      pointsEarnedNow > 0
        ? `أدخل ${shooterName} الكرة (${scoreTag}) — المركز ${finishRank} (+${pointsEarnedNow} نقطة)`
        : `أدخل ${shooterName} الكرة (${scoreTag}) في ${strokesAfter} ضربات`;
  } else if (sim.waterHazard) {
    message = `سقطت كرة ${shooterName} في الماء! إعادة لآخر نقطة آمنة (+1 ضربة جزاء)`;
  } else if (reachedMaxStrokes) {
    message = `وصل ${shooterName} للحد الأقصى للضربات (${game.maxStrokesForHole}) في هذه المرحلة`;
  } else if (sunkBystanderNames.length > 0) {
    message = `دفع ${shooterName} كرة ${sunkBystanderNames.join(' و ')} داخل الحفرة!`;
  } else if (sim.ballCollisions > 0) {
    message = `سدد ${shooterName} الضربة رقم ${strokesAfter} واصطدمت بكرة منافس!`;
  } else {
    message = `سدد ${shooterName} الضربة رقم ${strokesAfter}`;
  }

  const lastEvent: MiniGolfShotEventSummary = {
    id: shot.id,
    shooterId,
    shooterName,
    sunk,
    holeInOne,
    waterHazard: sim.waterHazard,
    reachedMaxStrokes,
    strokesAfter,
    pointsEarnedNow,
    message,
    at: nowMs,
  };

  const nextTurnId = pickNextUnfinishedPlayer(
    game.playerOrder,
    nextBalls,
    shooterId,
    room.players,
  );

  if (!nextTurnId) {
    return finalizeCurrentHole(
      room,
      game,
      nextBalls,
      nextFinishOrder,
      lastEvent,
      nowMs,
    );
  }

  // Keep the 20s turn timer active in all multiplayer rooms (2+ active players) so an AFK player can never stall the hole
  const activeRoomPlayersCount = game.playerOrder.filter((id) =>
    Boolean(room.players?.[id]),
  ).length;
  const hasTimer =
    room.timerEnabled !== false &&
    game.settings.turnDurationSec > 0 &&
    activeRoomPlayersCount > 1;

  return {
    miniGolfGame: {
      ...game,
      balls: nextBalls,
      finishOrder: nextFinishOrder,
      turnPlayerId: nextTurnId,
      turnStartedAt: hasTimer ? nowMs : null,
      turnEndsAt: hasTimer ? nowMs + game.settings.turnDurationSec * 1000 : null,
      activeShot: null,
      liveAim: null,
      lastEvent,
      shotCount: game.shotCount + 1,
    },
  };
}

export function applyMiniGolfTurnTimeout(
  room: RoomState,
  game: MiniGolfGameState,
  nowMs = Date.now(),
): {
  miniGolfGame: MiniGolfGameState;
  scores?: Record<string, number>;
} {
  if (game.phase !== 'playing' || game.activeShot) {
    return { miniGolfGame: game };
  }
  if (
    game.settings.turnDurationSec <= 0 ||
    typeof game.turnEndsAt !== 'number' ||
    nowMs < game.turnEndsAt
  ) {
    return { miniGolfGame: game };
  }

  const timedOutId = game.turnPlayerId;
  const timedOutName = room.players?.[timedOutId]?.name ?? 'اللاعب';
  const prevBall = game.balls[timedOutId];
  const nextBalls = { ...game.balls };

  if (prevBall && !prevBall.finished) {
    const strokesAfter = prevBall.strokes + 1;
    const gaveUp = strokesAfter >= game.maxStrokesForHole;
    nextBalls[timedOutId] = {
      ...prevBall,
      strokes: strokesAfter,
      finished: gaveUp,
      gaveUp,
    };
  }

  const nextTurnId = pickNextUnfinishedPlayer(
    game.playerOrder,
    nextBalls,
    timedOutId,
    room.players,
  );
  const nextTurnName = nextTurnId
    ? (room.players?.[nextTurnId]?.name ?? 'اللاعب التالي')
    : '';

  const lastEvent: MiniGolfShotEventSummary = {
    id: `timeout_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    shooterId: timedOutId,
    shooterName: timedOutName,
    sunk: false,
    holeInOne: false,
    waterHazard: false,
    reachedMaxStrokes: Boolean(nextBalls[timedOutId]?.gaveUp),
    timedOut: true,
    strokesAfter: nextBalls[timedOutId]?.strokes ?? 0,
    message: nextTurnId
      ? `انتهى وقت ${timedOutName} (+1) — انتقل الدور إلى ${nextTurnName}`
      : `انتهى وقت ${timedOutName} واكتملت المرحلة`,
    at: nowMs,
  };

  if (!nextTurnId) {
    return finalizeCurrentHole(
      room,
      game,
      nextBalls,
      game.finishOrder,
      lastEvent,
      nowMs,
    );
  }

  return {
    miniGolfGame: {
      ...game,
      balls: nextBalls,
      turnPlayerId: nextTurnId,
      turnStartedAt: nowMs,
      turnEndsAt: nowMs + game.settings.turnDurationSec * 1000,
      liveAim: null,
      lastEvent,
      shotCount: game.shotCount + 1,
    },
  };
}

export function applyNextMiniGolfHole(
  room: RoomState,
  game: MiniGolfGameState,
  nowMs = Date.now(),
): MiniGolfGameState {
  if (game.phase !== 'hole-summary') return game;
  const nextIndex = game.currentHoleIndex + 1;
  if (nextIndex >= game.totalHoles) return game;

  const activeOrder = game.playerOrder.filter((id) => Boolean(room.players?.[id]));
  const effectiveOrder = activeOrder.length > 0 ? activeOrder : game.playerOrder;
  const nextCourse = getMiniGolfCourseById(game.courseIds[nextIndex]);

  const colorMap: Record<string, number> = {};
  for (const [pid, b] of Object.entries(game.balls)) {
    colorMap[pid] = b.colorIndex;
  }

  // Rotate starting tee-off player each hole for fairness across all players
  const firstTurnPlayerId =
    effectiveOrder[nextIndex % effectiveOrder.length] ?? effectiveOrder[0] ?? room.hostId;

  const hasTimer =
    room.timerEnabled !== false &&
    game.settings.turnDurationSec > 0 &&
    effectiveOrder.length > 1;

  return {
    ...game,
    phase: 'playing',
    currentHoleIndex: nextIndex,
    maxStrokesForHole: getMaxStrokesForCourse(nextCourse),
    playerOrder: effectiveOrder,
    turnPlayerId: firstTurnPlayerId,
    turnStartedAt: hasTimer ? nowMs : null,
    turnEndsAt: hasTimer ? nowMs + game.settings.turnDurationSec * 1000 : null,
    holeStartedAt: nowMs,
    holeSummaryEndsAt: null,
    balls: createInitialBallsForHole(effectiveOrder, nextCourse, colorMap),
    finishOrder: [],
    activeShot: null,
    liveAim: null,
    lastEvent: null,
  };
}

/**
 * Protects the match against race conditions or soft-locks when any player leaves or is kicked.
 */
export function recoverMiniGolfAfterPlayerRemoval(
  roomAfterRemoval: RoomState,
  game: MiniGolfGameState,
  removedPlayerId: string,
  nowMs = Date.now(),
): { miniGolfGame: MiniGolfGameState; scores?: Record<string, number> } | null {
  if (game.phase === 'finished') return null;

  const activeOrder = game.playerOrder.filter(
    (id) => id !== removedPlayerId && Boolean(roomAfterRemoval.players?.[id]),
  );

  if (activeOrder.length === 0) {
    return null;
  }

  const nextBalls: Record<string, MiniGolfBallState> = {};
  for (const pid of activeOrder) {
    if (game.balls[pid]) {
      nextBalls[pid] = game.balls[pid];
    }
  }

  const nextFinishOrder = game.finishOrder.filter((id) => activeOrder.includes(id));

  if (game.phase === 'hole-summary') {
    return {
      miniGolfGame: {
        ...game,
        playerOrder: activeOrder,
        balls: nextBalls,
        finishOrder: nextFinishOrder,
      },
    };
  }

  const removedWasShooting =
    game.activeShot?.shooterId === removedPlayerId ||
    game.turnPlayerId === removedPlayerId;

  const remainingUnfinished = activeOrder.filter((id) => !nextBalls[id]?.finished);
  if (remainingUnfinished.length === 0) {
    return finalizeCurrentHole(
      roomAfterRemoval,
      {
        ...game,
        playerOrder: activeOrder,
        activeShot: null,
      },
      nextBalls,
      nextFinishOrder,
      game.lastEvent,
      nowMs,
    );
  }

  const nextTurnId =
    !removedWasShooting && remainingUnfinished.includes(game.turnPlayerId)
      ? game.turnPlayerId
      : (pickNextUnfinishedPlayer(
          game.playerOrder,
          nextBalls,
          game.turnPlayerId,
          roomAfterRemoval.players,
        ) ?? remainingUnfinished[0]);

  const hasTimer =
    roomAfterRemoval.timerEnabled !== false &&
    game.settings.turnDurationSec > 0 &&
    activeOrder.length > 1;

  return {
    miniGolfGame: {
      ...game,
      playerOrder: activeOrder,
      balls: nextBalls,
      finishOrder: nextFinishOrder,
      turnPlayerId: nextTurnId,
      turnStartedAt: removedWasShooting && hasTimer ? nowMs : game.turnStartedAt,
      turnEndsAt:
        removedWasShooting && hasTimer
          ? nowMs + game.settings.turnDurationSec * 1000
          : game.turnEndsAt,
      activeShot: game.activeShot?.shooterId === removedPlayerId ? null : game.activeShot,
      liveAim: game.liveAim?.playerId === removedPlayerId ? null : game.liveAim,
    },
  };
}

/**
 * Picks a smart valid start position inside course.startZone for bots on placement stages.
 */
export function computeMiniGolfBotPlacement(
  game: MiniGolfGameState,
): { x: number; y: number } {
  const course = getMiniGolfCourseById(game.courseIds[game.currentHoleIndex]);
  const zones = getCourseStartZones(course);
  const sz = zones[Math.floor(Math.random() * zones.length)] ?? course.startZone;
  const rx = sz.x + 14 + Math.random() * Math.max(4, sz.w - 28);
  const ry = sz.y + 14 + Math.random() * Math.max(4, sz.h - 28);
  return clampStartPlacementPoint(course, rx, ry);
}

/**
 * Smart Mini Golf Bot shot planner:
 * Simulates candidate angles & powers using the real deterministic physics engine
 * and targets the nearest cup on twin-cup stages!
 */
export function computeMiniGolfBotShot(
  game: MiniGolfGameState,
  botId: string,
  difficulty: BotDifficulty = 'medium',
  clockStartSec = 0,
): { angle: number; power: number; clockStartSec: number } {
  const course = getMiniGolfCourseById(game.courseIds[game.currentHoleIndex]);
  const ball = game.balls[botId];
  const startX = ball?.x ?? course.tee.x;
  const startY = ball?.y ?? course.tee.y;

  const holes = getCourseHoles(course);
  let targetHole = holes[0];
  let directDist = Infinity;
  for (const h of holes) {
    const d = Math.hypot(h.x - startX, h.y - startY);
    if (d < directDist) {
      directDist = d;
      targetHole = h;
    }
  }
  const directAngle = Math.atan2(targetHole.y - startY, targetHole.x - startX);
  const flowAngle = sampleCourseFlowAngle(course, startX, startY) ?? directAngle;
  const startPathDist = sampleCoursePathDistance(course, startX, startY);

  // Combine maze-corridor heading (flowAngle) + direct cup heading + bank-shot offsets
  const angleCandidates: number[] = [];
  const baseOffsets = [0, -0.14, 0.14, -0.32, 0.32, -0.58, 0.58, -0.92, 0.92, -1.35, 1.35];
  for (const off of baseOffsets) {
    angleCandidates.push(flowAngle + off);
  }
  if (Math.abs(Math.atan2(Math.sin(directAngle - flowAngle), Math.cos(directAngle - flowAngle))) > 0.2) {
    for (const off of [0, -0.18, 0.18, -0.42, 0.42]) {
      angleCandidates.push(directAngle + off);
    }
  }

  const effectiveDist = Number.isFinite(startPathDist) ? Math.min(startPathDist, 720) : directDist;
  const basePower = Math.max(0.24, Math.min(0.94, effectiveDist / 520));
  const powerCandidates = Array.from(
    new Set([
      Math.max(0.16, basePower * 0.68),
      basePower,
      Math.min(0.96, basePower * 1.25),
      0.88,
    ]),
  );

  let bestScore = Number.POSITIVE_INFINITY;
  let bestAngle = flowAngle;
  let bestPower = basePower;

  const otherBalls: Record<string, { x: number; y: number }> = {};
  for (const pid of game.playerOrder) {
    if (pid === botId) continue;
    const ob = game.balls[pid];
    if (!ob || ob.sunk || ob.finished) continue;
    if (course.allowStartPlacement && !ob.placed) continue;
    otherBalls[pid] = { x: ob.x, y: ob.y };
  }
  const hasOtherBalls = Object.keys(otherBalls).length > 0;

  for (const angle of angleCandidates) {
    for (const power of powerCandidates) {
      const sim = simulateMiniGolfShot(course, {
        startX,
        startY,
        angle,
        power,
        clockStartSec,
        otherBalls: hasOtherBalls ? otherBalls : undefined,
      });

      let score: number;
      if (sim.sunk) {
        score = -1000 + sim.simDurationMs * 0.01;
      } else if (sim.waterHazard) {
        score = 5000 + effectiveDist;
      } else {
        // Score by maze-aware walkable BFS path distance so bots navigate around walls cleanly!
        const pathDist = sampleCoursePathDistance(course, sim.finalX, sim.finalY);
        let minCupDist = Infinity;
        for (const h of holes) {
          const d = Math.hypot(h.x - sim.finalX, h.y - sim.finalY);
          if (d < minCupDist) minCupDist = d;
        }
        score = Number.isFinite(pathDist) ? pathDist + minCupDist * 0.08 : minCupDist + 1500;
        // Penalize shots that barely move (prevents getting stuck banging into a wall!)
        const moved = Math.hypot(sim.finalX - startX, sim.finalY - startY);
        if (moved < 18) score += 260;
        if (sim.usedPortal) score -= 45;
      }

      if (score < bestScore) {
        bestScore = score;
        bestAngle = angle;
        bestPower = power;
      }
    }
  }

  // Apply realistic human jitter by difficulty
  const angleJitter =
    difficulty === 'hard' ? 0.028 : difficulty === 'medium' ? 0.075 : 0.14;
  const powerJitter =
    difficulty === 'hard' ? 0.03 : difficulty === 'medium' ? 0.08 : 0.14;

  return {
    angle: bestAngle + (Math.random() - 0.5) * 2 * angleJitter,
    power: Math.max(
      0.12,
      Math.min(0.98, bestPower + (Math.random() - 0.5) * 2 * powerJitter),
    ),
    clockStartSec,
  };
}
