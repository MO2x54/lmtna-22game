import type {
  BotDifficulty,
  Player,
  RoomState,
  UnoCard,
  UnoCardValue,
  UnoColor,
  UnoGameState,
  UnoLastAction,
  UnoSettings,
  UnoTotalRoundsOption,
  UnoTurnDurationOption,
} from '../types/game';
import { getConnectedOrBotPlayerIds, isPlayerOffline } from './playerPresence';
import { getServerNow } from './serverTime';

export const UNO_MIN_PLAYERS = 1;
export const UNO_MAX_PLAYERS = 8;
export const UNO_INITIAL_HAND_SIZE = 7;

export const DEFAULT_UNO_SETTINGS: UnoSettings = {
  turnDurationSec: 20,
  allowStacking: true,
  totalRounds: 1,
};

export const UNO_TURN_DURATION_OPTIONS: {
  value: UnoTurnDurationOption;
  label: string;
}[] = [
  { value: 0, label: 'بدون مؤقت' },
  { value: 15, label: '15 ثانية' },
  { value: 20, label: '20 ثانية' },
  { value: 30, label: '30 ثانية' },
];

export const UNO_TOTAL_ROUNDS_OPTIONS: {
  value: UnoTotalRoundsOption;
  label: string;
}[] = [
  { value: 1, label: 'جولة واحدة' },
  { value: 3, label: '3 جولات' },
  { value: 5, label: '5 جولات' },
];

export function normalizeUnoSettings(
  raw?: Partial<UnoSettings> | null,
): UnoSettings {
  const validDurations: UnoTurnDurationOption[] = [0, 15, 20, 30];
  const validRounds: UnoTotalRoundsOption[] = [1, 3, 5];
  const turnDurationSec = validDurations.includes(
    raw?.turnDurationSec as UnoTurnDurationOption,
  )
    ? (raw!.turnDurationSec as UnoTurnDurationOption)
    : DEFAULT_UNO_SETTINGS.turnDurationSec;
  const totalRounds = validRounds.includes(
    raw?.totalRounds as UnoTotalRoundsOption,
  )
    ? (raw!.totalRounds as UnoTotalRoundsOption)
    : DEFAULT_UNO_SETTINGS.totalRounds;
  const allowStacking =
    typeof raw?.allowStacking === 'boolean'
      ? raw.allowStacking
      : DEFAULT_UNO_SETTINGS.allowStacking;
  return {
    turnDurationSec,
    allowStacking,
    totalRounds,
  };
}

export const UNO_COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];

export const UNO_COLOR_LABELS_AR: Record<UnoColor, string> = {
  red: 'أحمر',
  yellow: 'أصفر',
  green: 'أخضر',
  blue: 'أزرق',
};

const UNO_NUMBER_VALUES: UnoCardValue[] = [
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
];

const UNO_ACTION_VALUES: UnoCardValue[] = ['skip', 'reverse', 'draw2'];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const UNO_TURN_DEADLINE_DRIFT_TOLERANCE_MS = 5000;

export interface UnoTurnDeadlinePatch {
  turnDurationSec: number;
  turnDurationMs: number;
  turnEndsAt: number | null;
  turnExpiresAt: number | null;
}

export function buildUnoTurnDeadline(
  now: number,
  turnDurationSec: number,
): UnoTurnDeadlinePatch {
  const safeSec =
    typeof turnDurationSec === 'number' &&
    Number.isFinite(turnDurationSec) &&
    turnDurationSec > 0
      ? Math.round(turnDurationSec)
      : 0;
  const turnDurationMs = safeSec * 1000;
  const safeNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const expiresAt = turnDurationMs > 0 ? safeNow + turnDurationMs : null;
  return {
    turnDurationSec: safeSec,
    turnDurationMs,
    turnEndsAt: expiresAt,
    turnExpiresAt: expiresAt,
  };
}

export function isValidUnoTurnDeadline(
  expiresAt: number | null | undefined,
  syncedNow: number,
  turnDurationMs: number,
  isFreshTurn = false,
): expiresAt is number {
  if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt) || expiresAt <= 0) {
    return false;
  }
  if (expiresAt > syncedNow + turnDurationMs + UNO_TURN_DEADLINE_DRIFT_TOLERANCE_MS) {
    return false;
  }
  if (isFreshTurn && expiresAt <= syncedNow) {
    return false;
  }
  return true;
}

export interface ClampedUnoTimerResult {
  maxSec: number;
  turnDurationMs: number;
  effectiveExpiresAt: number;
  rawSec: number;
  displaySec: number;
  remainingMs: number;
  progressPct: number;
  isCorrupted: boolean;
}

/**
 * Guaranteed hard-clamped UNO turn timer calculation.
 * Never returns values outside [0, maxSec] or progress outside [0, 100]%,
 * even if stale or corrupted Firebase timestamps arrive.
 */
export function resolveClampedUnoTimer(params: {
  turnExpiresAt?: number | null;
  turnEndsAt?: number | null;
  roomTurnDurationSec?: number | null;
  turnDurationMs?: number | null;
  syncedNow: number;
  fallbackExpiresAt?: number | null;
  isFreshTurn?: boolean;
}): ClampedUnoTimerResult {
  const {
    turnExpiresAt,
    turnEndsAt,
    roomTurnDurationSec,
    turnDurationMs: rawDurationMs,
    syncedNow,
    fallbackExpiresAt,
    isFreshTurn = false,
  } = params;

  const maxSec =
    typeof roomTurnDurationSec === 'number' &&
    Number.isFinite(roomTurnDurationSec) &&
    roomTurnDurationSec > 0
      ? Math.round(roomTurnDurationSec)
      : 30;

  const turnDurationMs =
    typeof rawDurationMs === 'number' &&
    Number.isFinite(rawDurationMs) &&
    rawDurationMs > 0
      ? Math.min(maxSec * 1000, rawDurationMs)
      : maxSec * 1000;

  const candidateExpiresAt =
    typeof turnExpiresAt === 'number' ? turnExpiresAt : turnEndsAt;

  const isValid = isValidUnoTurnDeadline(
    candidateExpiresAt,
    syncedNow,
    turnDurationMs,
    isFreshTurn,
  );

  const effectiveExpiresAt = isValid
    ? candidateExpiresAt
    : typeof fallbackExpiresAt === 'number' && Number.isFinite(fallbackExpiresAt) && fallbackExpiresAt > 0
      ? fallbackExpiresAt
      : syncedNow + turnDurationMs;

  const rawSec = Math.ceil((effectiveExpiresAt - syncedNow) / 1000);
  const displaySec = Number.isFinite(rawSec)
    ? Math.min(maxSec, Math.max(0, rawSec))
    : maxSec;

  const rawRemainingMs = effectiveExpiresAt - syncedNow;
  const remainingMs = Number.isFinite(rawRemainingMs)
    ? Math.min(turnDurationMs, Math.max(0, rawRemainingMs))
    : turnDurationMs;

  const rawProgressPct =
    turnDurationMs > 0 ? (remainingMs / turnDurationMs) * 100 : 0;
  const progressPct = Number.isFinite(rawProgressPct)
    ? Math.min(100, Math.max(0, rawProgressPct))
    : 0;

  return {
    maxSec,
    turnDurationMs,
    effectiveExpiresAt,
    rawSec,
    displaySec,
    remainingMs,
    progressPct,
    isCorrupted: !isValid,
  };
}

export function createUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 0;

  for (const color of UNO_COLORS) {
    // One 0 per color
    deck.push({ id: `u_${color}_0_${seq++}`, color, value: '0' });
    // Two of each 1..9
    for (const num of UNO_NUMBER_VALUES.slice(1)) {
      deck.push({ id: `u_${color}_${num}_${seq++}`, color, value: num });
      deck.push({ id: `u_${color}_${num}_${seq++}`, color, value: num });
    }
    // Two of each action card (Skip, Reverse, +2)
    for (const action of UNO_ACTION_VALUES) {
      deck.push({ id: `u_${color}_${action}_${seq++}`, color, value: action });
      deck.push({ id: `u_${color}_${action}_${seq++}`, color, value: action });
    }
  }

  // Four Wild and Four Wild Draw Four
  for (let i = 0; i < 4; i += 1) {
    deck.push({ id: `u_wild_${seq++}`, color: 'wild', value: 'wild' });
    deck.push({ id: `u_wild4_${seq++}`, color: 'wild', value: 'wild4' });
  }

  return shuffleArray(deck);
}

export function getUnoCardPointValue(card: UnoCard): number {
  if (card.value === 'wild' || card.value === 'wild4') return 50;
  if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') {
    return 20;
  }
  const num = Number.parseInt(card.value, 10);
  return Number.isFinite(num) ? num : 0;
}

export function getUnoCardLabelAr(card: UnoCard): string {
  const colorLabel =
    card.color === 'wild' ? 'متعدد الألوان' : UNO_COLOR_LABELS_AR[card.color];
  switch (card.value) {
    case 'skip':
      return `منع الدور (${colorLabel})`;
    case 'reverse':
      return `عكس الاتجاه (${colorLabel})`;
    case 'draw2':
      return `سحب +2 (${colorLabel})`;
    case 'wild':
      return 'تغيير اللون';
    case 'wild4':
      return 'سحب +4 وتغيير اللون';
    default:
      return `${card.value} ${colorLabel}`;
  }
}

export function canPlayUnoCard(
  card: UnoCard,
  topCard: UnoCard,
  activeColor: UnoColor,
  pendingDrawCount = 0,
  pendingDrawType: 'draw2' | 'wild4' | null = null,
): boolean {
  if (pendingDrawCount > 0) {
    if (pendingDrawType === 'wild4') {
      return card.value === 'wild4';
    }
    if (pendingDrawType === 'draw2') {
      return card.value === 'draw2' || card.value === 'wild4';
    }
    return false;
  }
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

export function sortUnoHand(hand: UnoCard[]): UnoCard[] {
  const colorOrder: Record<UnoCard['color'], number> = {
    red: 0,
    yellow: 1,
    green: 2,
    blue: 3,
    wild: 4,
  };
  const valueOrder: Record<UnoCardValue, number> = {
    '0': 0,
    '1': 1,
    '2': 2,
    '3': 3,
    '4': 4,
    '5': 5,
    '6': 6,
    '7': 7,
    '8': 8,
    '9': 9,
    skip: 10,
    reverse: 11,
    draw2: 12,
    wild: 13,
    wild4: 14,
  };
  return [...hand].sort((a, b) => {
    const cDiff = colorOrder[a.color] - colorOrder[b.color];
    if (cDiff !== 0) return cDiff;
    const vDiff = valueOrder[a.value] - valueOrder[b.value];
    if (vDiff !== 0) return vDiff;
    return a.id.localeCompare(b.id);
  });
}

function computeHandCounts(
  turnOrder: string[],
  hands: Record<string, UnoCard[]>,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const pid of turnOrder) {
    counts[pid] = hands[pid]?.length ?? 0;
  }
  return counts;
}

function getNextTurnPlayerId(
  turnOrder: string[],
  currentId: string,
  direction: 1 | -1,
  steps = 1,
  players?: Record<string, Player>,
): string {
  if (turnOrder.length === 0) return currentId;
  const idx = turnOrder.indexOf(currentId);
  const start = idx >= 0 ? idx : 0;
  const len = turnOrder.length;

  // Smoothly skip offline/inactive seats when at least 2 active (online/away/bot) seats remain
  if (players) {
    const activeOnlineCount = turnOrder.filter(
      (pid) => Boolean(players[pid]) && !isPlayerOffline(players[pid]),
    ).length;
    if (activeOnlineCount >= 2) {
      let cursor = start;
      let taken = 0;
      let safety = 0;
      while (taken < steps && safety < len * (steps + 2)) {
        cursor = (((cursor + direction) % len) + len) % len;
        safety += 1;
        const cand = turnOrder[cursor];
        if (cand && players[cand] && !isPlayerOffline(players[cand])) {
          taken += 1;
        }
      }
      if (taken === steps) {
        return turnOrder[cursor];
      }
    }
  }

  const nextIdx = (((start + direction * steps) % len) + len) % len;
  return turnOrder[nextIdx];
}

function drawCardsFromDeck(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  topCard: UnoCard,
  count: number,
): { drawn: UnoCard[]; nextDrawPile: UnoCard[]; nextDiscardPile: UnoCard[] } {
  let pool = [...drawPile];
  let discard = [...discardPile];
  const drawn: UnoCard[] = [];

  for (let i = 0; i < count; i += 1) {
    if (pool.length === 0) {
      const recyclable = discard.filter((c) => c.id !== topCard.id);
      if (recyclable.length > 0) {
        pool = shuffleArray(recyclable);
        discard = [topCard];
      } else {
        const fresh = createUnoDeck().map((c, idx) => ({
          ...c,
          id: `${c.id}_r${Date.now()}_${idx}`,
        }));
        pool = fresh;
      }
    }
    const next = pool.pop();
    if (next) {
      drawn.push(next);
    }
  }

  return { drawn, nextDrawPile: pool, nextDiscardPile: discard };
}

export function makeUnoActionId(): string {
  return `ua_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function makeActionId(forcedActionId?: string): string {
  return forcedActionId || makeUnoActionId();
}

function pushRecentAction(
  prev: UnoLastAction[] | undefined,
  action: UnoLastAction,
): UnoLastAction[] {
  const list = Array.isArray(prev) ? prev : [];
  const deduped = list.filter((entry) => entry.id !== action.id);
  return [...deduped.slice(-3), action];
}

function getPlayerName(players: Record<string, Player>, id: string): string {
  return players[id]?.name ?? 'لاعب';
}

/**
 * Returns the deduplicated, strictly participating turn order for the current UNO round.
 * Excludes spectators (not in turnOrder), players removed from room.players, and
 * (during 'playing') any seat with 0 cards that cannot actively play.
 */
export function getActiveUnoTurnOrder(
  players: Record<string, Player>,
  game: UnoGameState,
): string[] {
  const seen = new Set<string>();
  const existingInOrder: string[] = [];
  for (const pid of game.turnOrder ?? []) {
    if (!pid || seen.has(pid)) continue;
    if (!players[pid]) continue;
    seen.add(pid);
    existingInOrder.push(pid);
  }
  if (game.phase !== 'playing') {
    return existingInOrder;
  }
  // Important: client UI masks opponents' `hands[pid]` to `[]` for privacy while keeping `handCounts[pid]` accurate.
  // Always check the max of `handCounts[pid]` and `hands[pid].length` so masked opponents are never dropped!
  const withCards = existingInOrder.filter((pid) => {
    const handLen = Array.isArray(game.hands?.[pid]) ? game.hands[pid].length : 0;
    const countVal =
      typeof game.handCounts?.[pid] === 'number' ? game.handCounts[pid] : handLen;
    return Math.max(handLen, countVal) > 0;
  });
  return withCards.length > 0 ? withCards : existingInOrder;
}

export function getActiveUnoTurnPlayerId(
  players: Record<string, Player>,
  game: UnoGameState,
): string | null {
  if (game.phase !== 'playing') return null;
  const activeOrder = getActiveUnoTurnOrder(players, game);
  if (activeOrder.length === 0) return null;
  if (game.currentTurnId && activeOrder.includes(game.currentTurnId)) {
    return game.currentTurnId;
  }
  const firstOnline = activeOrder.find((pid) => !isPlayerOffline(players[pid]));
  return firstOnline ?? activeOrder[0];
}

export function createUnoGamePatch(
  room: RoomState,
  roundNumber = 1,
  previousMatchScores?: Record<string, number>,
  now = getServerNow(),
): { unoGame: UnoGameState } {
  const settings = normalizeUnoSettings(room.unoSettings);
  const effectiveTurnDurationSec =
    room.timerEnabled === false ? 0 : settings.turnDurationSec;

  const connectedIds = new Set(getConnectedOrBotPlayerIds(room.players));
  const orderedPlayers = Object.values(room.players)
    .filter((p) => Boolean(p) && connectedIds.has(p.id))
    .sort((a, b) => a.joinedAt - b.joinedAt)
    .slice(0, UNO_MAX_PLAYERS);

  const fallbackPlayers =
    orderedPlayers.length >= 2
      ? orderedPlayers
      : Object.values(room.players)
          .sort((a, b) => a.joinedAt - b.joinedAt)
          .slice(0, UNO_MAX_PLAYERS);

  const turnOrder = fallbackPlayers.map((p) => p.id);
  const deck = createUnoDeck();

  const hands: Record<string, UnoCard[]> = {};
  const unoCalledBy: Record<string, boolean> = {};
  const matchScores: Record<string, number> = {};
  for (const pid of turnOrder) {
    hands[pid] = [];
    unoCalledBy[pid] = false;
    matchScores[pid] = previousMatchScores?.[pid] ?? 0;
  }

  for (let round = 0; round < UNO_INITIAL_HAND_SIZE; round += 1) {
    for (const pid of turnOrder) {
      const card = deck.pop();
      if (card) {
        hands[pid].push(card);
      }
    }
  }

  for (const pid of turnOrder) {
    hands[pid] = sortUnoHand(hands[pid]);
  }

  let openingIdx = deck.findIndex(
    (c) => c.color !== 'wild' && UNO_NUMBER_VALUES.includes(c.value),
  );
  if (openingIdx < 0) {
    openingIdx = deck.findIndex((c) => c.color !== 'wild');
  }
  const topCard: UnoCard =
    openingIdx >= 0
      ? deck.splice(openingIdx, 1)[0]
      : { id: 'u_open_fallback', color: 'red', value: '5' };

  const activeColor: UnoColor =
    topCard.color === 'wild' ? UNO_COLORS[0] : topCard.color;

  const firstPlayerId =
    turnOrder[Math.floor(Math.random() * Math.max(1, turnOrder.length))] ??
    turnOrder[0] ??
    '';

  const syncedNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const handCounts = computeHandCounts(turnOrder, hands);
  const deadlinePatch = buildUnoTurnDeadline(syncedNow, effectiveTurnDurationSec);

  const openingAction: UnoLastAction = {
    id: makeActionId(),
    type: 'play',
    actorId: firstPlayerId,
    card: topCard,
    chosenColor: activeColor,
    message: `بدأت الجولة ${roundNumber} · الكرت الافتتاحي ${getUnoCardLabelAr(topCard)}`,
    timestamp: syncedNow,
  };

  const unoGame: UnoGameState = {
    phase: 'playing',
    roundNumber,
    totalRounds: settings.totalRounds,
    allowStacking: settings.allowStacking,
    ...deadlinePatch,
    turnOrder,
    currentTurnId: firstPlayerId,
    direction: 1,
    topCard,
    activeColor,
    hands,
    handCounts,
    drawPile: deck,
    drawPileCount: deck.length,
    discardPile: [topCard],
    discardCount: 1,
    pendingDrawnCardId: null,
    pendingDrawCount: 0,
    pendingDrawType: null,
    unoCalledBy,
    unoVulnerablePlayerId: null,
    lastAction: openingAction,
    recentActions: [openingAction],
    roundWinnerId: null,
    winnerId: null,
    roundScoreAwarded: 0,
    matchScores,
    turnCount: 0,
    startedAt: syncedNow,
    turnStartedAt: syncedNow,
  };

  return { unoGame };
}

export function applyUnoPlayCard(
  room: RoomState,
  game: UnoGameState,
  actorId: string,
  cardId: string,
  chosenColor?: UnoColor,
  declareUno?: boolean,
  forcedActionId?: string,
  now = getServerNow(),
): { unoGame: UnoGameState; scores: Record<string, number> } {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing') {
    return { unoGame: game, scores: baseScores };
  }
  const activeOrder = getActiveUnoTurnOrder(room.players, game);
  if (activeOrder.length === 0 || !activeOrder.includes(actorId)) {
    return { unoGame: game, scores: baseScores };
  }
  const effectiveCurrentTurnId = activeOrder.includes(game.currentTurnId)
    ? game.currentTurnId
    : activeOrder[0];
  if (effectiveCurrentTurnId !== actorId) {
    return { unoGame: game, scores: baseScores };
  }

  const actorHand = game.hands[actorId] ?? [];
  const cardIndex = actorHand.findIndex((c) => c.id === cardId);
  if (cardIndex < 0) {
    return { unoGame: game, scores: baseScores };
  }

  if (game.pendingDrawnCardId && game.pendingDrawnCardId !== cardId) {
    return { unoGame: game, scores: baseScores };
  }

  const card = actorHand[cardIndex];
  const pendingDrawCount = game.pendingDrawCount ?? 0;
  const pendingDrawType = game.pendingDrawType ?? null;
  if (
    !canPlayUnoCard(
      card,
      game.topCard,
      game.activeColor,
      pendingDrawCount,
      pendingDrawType,
    )
  ) {
    return { unoGame: game, scores: baseScores };
  }

  const nextColor: UnoColor =
    card.color === 'wild'
      ? chosenColor && UNO_COLORS.includes(chosenColor)
        ? chosenColor
        : game.activeColor
      : card.color;

  const remainingHand = actorHand.filter((c) => c.id !== cardId);
  const nextHands: Record<string, UnoCard[]> = {
    ...game.hands,
    [actorId]: remainingHand,
  };
  let nextDrawPile = [...game.drawPile];
  let nextDiscardPile = [...game.discardPile, card];
  let nextDirection: 1 | -1 = game.direction;

  const actorName = getPlayerName(room.players, actorId);
  const syncedNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const nextUnoCalledBy: Record<string, boolean> = {
    ...(game.unoCalledBy ?? {}),
  };

  // Win check immediately when last card is played
  if (remainingHand.length === 0) {
    let pointsWon = 0;
    for (const pid of activeOrder) {
      if (pid === actorId) continue;
      for (const c of nextHands[pid] ?? []) {
        pointsWon += getUnoCardPointValue(c);
      }
    }
    const awarded = Math.max(50, pointsWon);
    baseScores[actorId] = (baseScores[actorId] ?? 0) + awarded;

    const nextMatchScores: Record<string, number> = {
      ...(game.matchScores ?? {}),
    };
    for (const pid of activeOrder) {
      nextMatchScores[pid] = nextMatchScores[pid] ?? 0;
    }
    nextMatchScores[actorId] = (nextMatchScores[actorId] ?? 0) + awarded;

    const totalRounds = Math.max(1, game.totalRounds ?? 1);
    const isFinalRound = game.roundNumber >= totalRounds;
    let overallWinnerId = actorId;
    if (isFinalRound && totalRounds > 1) {
      overallWinnerId = [...activeOrder].sort(
        (a, b) => (nextMatchScores[b] ?? 0) - (nextMatchScores[a] ?? 0),
      )[0] ?? actorId;
    }

    const handCounts = computeHandCounts(activeOrder, nextHands);
    const resolvedActionId = makeActionId(forcedActionId);
    const winAction: UnoLastAction = {
      id: resolvedActionId,
      type: 'win',
      actorId,
      card,
      chosenColor: nextColor,
      message: `فاز ${actorName} بالجولة ${game.roundNumber} (+${awarded} نقطة)!`,
      timestamp: syncedNow,
    };
    return {
      unoGame: {
        ...game,
        phase: isFinalRound ? 'finished' : 'round-end',
        turnOrder: activeOrder,
        turnEndsAt: null,
        turnExpiresAt: null,
        topCard: card,
        activeColor: nextColor,
        hands: nextHands,
        handCounts,
        drawPile: nextDrawPile,
        drawPileCount: nextDrawPile.length,
        discardPile: nextDiscardPile,
        discardCount: nextDiscardPile.length,
        pendingDrawnCardId: null,
        pendingDrawCount: 0,
        pendingDrawType: null,
        unoCalledBy: nextUnoCalledBy,
        unoVulnerablePlayerId: null,
        roundWinnerId: actorId,
        winnerId: overallWinnerId,
        roundScoreAwarded: awarded,
        matchScores: nextMatchScores,
        turnCount: game.turnCount + 1,
        turnStartedAt: syncedNow,
        lastAction: winAction,
        recentActions: pushRecentAction(game.recentActions, winAction),
      },
      scores: baseScores,
    };
  }

  // Handle UNO state when actor plays down to 1 card
  let nextVulnerableId: string | null = null;
  if (remainingHand.length === 1) {
    const calledAlready = Boolean(nextUnoCalledBy[actorId] || declareUno);
    nextUnoCalledBy[actorId] = calledAlready;
    if (!calledAlready) {
      nextVulnerableId = actorId;
    }
  } else {
    nextUnoCalledBy[actorId] = false;
  }

  const resolvedActionId = makeActionId(forcedActionId);
  let steps = 1;
  let targetId: string | null = null;
  let nextPendingDrawCount = 0;
  let nextPendingDrawType: 'draw2' | 'wild4' | null = null;
  let forcedDrawTargetId: string | null = null;
  let forcedDrawCount: number | undefined = undefined;
  let extraRecentActions: UnoLastAction[] = [];
  let actionType: UnoLastAction['type'] = 'play';
  let message = `${actorName} لعب ${getUnoCardLabelAr(card)}`;

  if (card.value === 'reverse') {
    actionType = 'reverse';
    nextDirection = game.direction === 1 ? -1 : 1;
    if (activeOrder.length === 2) {
      steps = 2;
      targetId = getNextTurnPlayerId(activeOrder, actorId, nextDirection, 1, room.players);
      message = `${actorName} عكس الاتجاه واستمر دوره!`;
    } else {
      steps = 1;
      message = `${actorName} عكس اتجاه اللعب!`;
    }
  } else if (card.value === 'skip') {
    actionType = 'skip';
    targetId = getNextTurnPlayerId(activeOrder, actorId, nextDirection, 1, room.players);
    steps = 2;
    message = `${actorName} منع دور ${getPlayerName(room.players, targetId)}!`;
  } else if (card.value === 'draw2') {
    actionType = 'draw2';
    targetId = getNextTurnPlayerId(activeOrder, actorId, nextDirection, 1, room.players);
    const targetName = getPlayerName(room.players, targetId);
    const totalPenalty = game.allowStacking ? pendingDrawCount + 2 : 2;
    const targetHand = nextHands[targetId] ?? [];
    const targetCanDefend =
      game.allowStacking &&
      targetHand.some((c) =>
        canPlayUnoCard(c, card, nextColor, totalPenalty, 'draw2'),
      );

    if (targetCanDefend) {
      nextPendingDrawCount = totalPenalty;
      nextPendingDrawType = 'draw2';
      steps = 1;
      message = `${actorName} رمى +2! التراكم الآن +${nextPendingDrawCount} على ${targetName}`;
    } else {
      const drawRes = drawCardsFromDeck(
        nextDrawPile,
        nextDiscardPile,
        card,
        totalPenalty,
      );
      nextDrawPile = drawRes.nextDrawPile;
      nextDiscardPile = drawRes.nextDiscardPile;
      nextHands[targetId] = sortUnoHand([...targetHand, ...drawRes.drawn]);
      nextUnoCalledBy[targetId] = false;
      forcedDrawTargetId = targetId;
      forcedDrawCount = totalPenalty;
      steps = 2;
      message = `${actorName} رمى +2!`;
      extraRecentActions.push({
        id: `${resolvedActionId}_fd`,
        type: 'draw',
        actorId: targetId,
        count: totalPenalty,
        message: game.allowStacking
          ? `سحب ${targetName} ${totalPenalty} كروت إجبارياً لعدم امتلاكه كارت دفاع`
          : `سحب ${targetName} ${totalPenalty} كروت إجبارياً وخسر دوره`,
        timestamp: syncedNow + 1,
      });
    }
  } else if (card.value === 'wild') {
    actionType = 'wild';
    steps = 1;
    message = `${actorName} غيّر اللون إلى ${UNO_COLOR_LABELS_AR[nextColor]}`;
  } else if (card.value === 'wild4') {
    actionType = 'wild4';
    targetId = getNextTurnPlayerId(activeOrder, actorId, nextDirection, 1, room.players);
    const targetName = getPlayerName(room.players, targetId);
    const totalPenalty = game.allowStacking ? pendingDrawCount + 4 : 4;
    const targetHand = nextHands[targetId] ?? [];
    const targetCanDefend =
      game.allowStacking &&
      targetHand.some((c) =>
        canPlayUnoCard(c, card, nextColor, totalPenalty, 'wild4'),
      );

    if (targetCanDefend) {
      nextPendingDrawCount = totalPenalty;
      nextPendingDrawType = 'wild4';
      steps = 1;
      message = `${actorName} رمى +4 واختار ${UNO_COLOR_LABELS_AR[nextColor]}! التراكم الآن +${nextPendingDrawCount} على ${targetName}`;
    } else {
      const drawRes = drawCardsFromDeck(
        nextDrawPile,
        nextDiscardPile,
        card,
        totalPenalty,
      );
      nextDrawPile = drawRes.nextDrawPile;
      nextDiscardPile = drawRes.nextDiscardPile;
      nextHands[targetId] = sortUnoHand([...targetHand, ...drawRes.drawn]);
      nextUnoCalledBy[targetId] = false;
      forcedDrawTargetId = targetId;
      forcedDrawCount = totalPenalty;
      steps = 2;
      message = `${actorName} رمى +4 واختار ${UNO_COLOR_LABELS_AR[nextColor]}!`;
      extraRecentActions.push({
        id: `${resolvedActionId}_fd`,
        type: 'draw',
        actorId: targetId,
        count: totalPenalty,
        message: game.allowStacking
          ? `سحب ${targetName} ${totalPenalty} كروت إجبارياً لعدم امتلاكه كارت دفاع`
          : `سحب ${targetName} ${totalPenalty} كروت إجبارياً وخسر دوره`,
        timestamp: syncedNow + 1,
      });
    }
  }

  if (remainingHand.length === 1 && nextUnoCalledBy[actorId]) {
    message = `${message} — أونو!`;
  }

  const nextTurnId = getNextTurnPlayerId(
    activeOrder,
    actorId,
    nextDirection,
    steps,
    room.players,
  );
  const handCounts = computeHandCounts(activeOrder, nextHands);

  const resolvedActionCount =
    forcedDrawCount ??
    (nextPendingDrawCount > 0
      ? nextPendingDrawCount
      : card.value === 'draw2'
        ? 2
        : card.value === 'wild4'
          ? 4
          : undefined);

  const playAction: UnoLastAction = {
    id: resolvedActionId,
    type: actionType,
    actorId,
    targetId,
    card,
    chosenColor: nextColor,
    ...(resolvedActionCount !== undefined ? { count: resolvedActionCount } : {}),
    forcedDrawTargetId,
    ...(forcedDrawCount !== undefined ? { forcedDrawCount } : {}),
    message,
    timestamp: syncedNow,
  };

  let nextRecent = pushRecentAction(game.recentActions, playAction);
  for (const extra of extraRecentActions) {
    nextRecent = pushRecentAction(nextRecent, extra);
  }

  return {
    unoGame: {
      ...game,
      turnOrder: activeOrder,
      currentTurnId: nextTurnId,
      direction: nextDirection,
      topCard: card,
      activeColor: nextColor,
      hands: nextHands,
      handCounts,
      drawPile: nextDrawPile,
      drawPileCount: nextDrawPile.length,
      discardPile: nextDiscardPile,
      discardCount: nextDiscardPile.length,
      pendingDrawnCardId: null,
      pendingDrawCount: nextPendingDrawCount,
      pendingDrawType: nextPendingDrawType,
      unoCalledBy: nextUnoCalledBy,
      unoVulnerablePlayerId: nextVulnerableId,
      turnCount: game.turnCount + 1,
      turnStartedAt: syncedNow,
      ...buildUnoTurnDeadline(syncedNow, game.turnDurationSec ?? 0),
      lastAction: playAction,
      recentActions: nextRecent,
    },
    scores: baseScores,
  };
}

export function applyUnoDrawCard(
  room: RoomState,
  game: UnoGameState,
  actorId: string,
  forcedActionId?: string,
  now = getServerNow(),
): UnoGameState {
  if (game.phase !== 'playing') return game;
  const activeOrder = getActiveUnoTurnOrder(room.players, game);
  if (activeOrder.length === 0 || !activeOrder.includes(actorId)) return game;
  const effectiveCurrentTurnId = activeOrder.includes(game.currentTurnId)
    ? game.currentTurnId
    : activeOrder[0];
  if (effectiveCurrentTurnId !== actorId) return game;
  if (game.pendingDrawnCardId) return game;

  const syncedNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const actorName = getPlayerName(room.players, actorId);
  const pendingDrawCount = game.pendingDrawCount ?? 0;

  // Accepting stacked +2 / +4 penalty (or automatic fallback when no defense card)
  if (pendingDrawCount > 0) {
    const actorHand = game.hands[actorId] ?? [];
    const hadDefense = actorHand.some((c) =>
      canPlayUnoCard(
        c,
        game.topCard,
        game.activeColor,
        pendingDrawCount,
        game.pendingDrawType ?? null,
      ),
    );
    const drawRes = drawCardsFromDeck(
      game.drawPile,
      game.discardPile,
      game.topCard,
      pendingDrawCount,
    );
    const nextActorHand = sortUnoHand([
      ...actorHand,
      ...drawRes.drawn,
    ]);
    const nextHands: Record<string, UnoCard[]> = {
      ...game.hands,
      [actorId]: nextActorHand,
    };
    const handCounts = computeHandCounts(activeOrder, nextHands);
    const nextTurnId = getNextTurnPlayerId(
      activeOrder,
      actorId,
      game.direction,
      1,
      room.players,
    );
    const stackDrawAction: UnoLastAction = {
      id: makeActionId(forcedActionId),
      type: 'draw',
      actorId,
      count: pendingDrawCount,
      forcedDrawTargetId: actorId,
      forcedDrawCount: pendingDrawCount,
      message: hadDefense
        ? `${actorName} سحب ${pendingDrawCount} كروت من التراكم`
        : `سحب ${actorName} ${pendingDrawCount} كروت إجبارياً لعدم امتلاكه كارت دفاع`,
      timestamp: syncedNow,
    };
    return {
      ...game,
      turnOrder: activeOrder,
      currentTurnId: nextTurnId,
      hands: nextHands,
      handCounts,
      drawPile: drawRes.nextDrawPile,
      drawPileCount: drawRes.nextDrawPile.length,
      discardPile: drawRes.nextDiscardPile,
      discardCount: drawRes.nextDiscardPile.length,
      pendingDrawnCardId: null,
      pendingDrawCount: 0,
      pendingDrawType: null,
      unoCalledBy: {
        ...(game.unoCalledBy ?? {}),
        [actorId]: false,
      },
      unoVulnerablePlayerId: null,
      turnCount: game.turnCount + 1,
      turnStartedAt: syncedNow,
      ...buildUnoTurnDeadline(syncedNow, game.turnDurationSec ?? 0),
      lastAction: stackDrawAction,
      recentActions: pushRecentAction(game.recentActions, stackDrawAction),
    };
  }

  // Standard 1-card draw
  const drawRes = drawCardsFromDeck(
    game.drawPile,
    game.discardPile,
    game.topCard,
    1,
  );
  const drawnCard = drawRes.drawn[0];
  if (!drawnCard) return game;

  const nextActorHand = sortUnoHand([
    ...(game.hands[actorId] ?? []),
    drawnCard,
  ]);
  const nextHands: Record<string, UnoCard[]> = {
    ...game.hands,
    [actorId]: nextActorHand,
  };
  const nextUnoCalledBy: Record<string, boolean> = {
    ...(game.unoCalledBy ?? {}),
    [actorId]: false,
  };

  const handCounts = computeHandCounts(activeOrder, nextHands);
  const playableImmediately = canPlayUnoCard(
    drawnCard,
    game.topCard,
    game.activeColor,
    0,
    null,
  );

  if (playableImmediately) {
    const drawPlayableAction: UnoLastAction = {
      id: makeActionId(forcedActionId),
      type: 'draw',
      actorId,
      count: 1,
      message: `${actorName} سحب كرتاً (قابل للعب الآن)`,
      timestamp: syncedNow,
    };
    return {
      ...game,
      turnOrder: activeOrder,
      currentTurnId: actorId,
      hands: nextHands,
      handCounts,
      drawPile: drawRes.nextDrawPile,
      drawPileCount: drawRes.nextDrawPile.length,
      discardPile: drawRes.nextDiscardPile,
      discardCount: drawRes.nextDiscardPile.length,
      pendingDrawnCardId: drawnCard.id,
      unoCalledBy: nextUnoCalledBy,
      unoVulnerablePlayerId: null,
      turnStartedAt: syncedNow,
      ...buildUnoTurnDeadline(syncedNow, game.turnDurationSec ?? 0),
      lastAction: drawPlayableAction,
      recentActions: pushRecentAction(game.recentActions, drawPlayableAction),
    };
  }

  const nextTurnId = getNextTurnPlayerId(
    activeOrder,
    actorId,
    game.direction,
    1,
    room.players,
  );

  const drawPassAction: UnoLastAction = {
    id: makeActionId(forcedActionId),
    type: 'draw',
    actorId,
    count: 1,
    message: `${actorName} سحب كرتاً من الكومة`,
    timestamp: syncedNow,
  };

  return {
    ...game,
    turnOrder: activeOrder,
    currentTurnId: nextTurnId,
    hands: nextHands,
    handCounts,
    drawPile: drawRes.nextDrawPile,
    drawPileCount: drawRes.nextDrawPile.length,
    discardPile: drawRes.nextDiscardPile,
    discardCount: drawRes.nextDiscardPile.length,
    pendingDrawnCardId: null,
    unoCalledBy: nextUnoCalledBy,
    unoVulnerablePlayerId: null,
    turnCount: game.turnCount + 1,
    turnStartedAt: syncedNow,
    ...buildUnoTurnDeadline(syncedNow, game.turnDurationSec ?? 0),
    lastAction: drawPassAction,
    recentActions: pushRecentAction(game.recentActions, drawPassAction),
  };
}

export function applyUnoPassAfterDraw(
  room: RoomState,
  game: UnoGameState,
  actorId: string,
  forcedActionId?: string,
  now = getServerNow(),
): UnoGameState {
  if (game.phase !== 'playing') return game;
  const activeOrder = getActiveUnoTurnOrder(room.players, game);
  if (activeOrder.length === 0 || !activeOrder.includes(actorId)) return game;
  const effectiveCurrentTurnId = activeOrder.includes(game.currentTurnId)
    ? game.currentTurnId
    : activeOrder[0];
  if (effectiveCurrentTurnId !== actorId) return game;
  if (!game.pendingDrawnCardId) return game;

  const syncedNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const nextTurnId = getNextTurnPlayerId(
    activeOrder,
    actorId,
    game.direction,
    1,
    room.players,
  );
  const passAction: UnoLastAction = {
    id: makeActionId(forcedActionId),
    type: 'pass',
    actorId,
    message: `${getPlayerName(room.players, actorId)} احتفظ بالكرت وتخطى الدور`,
    timestamp: syncedNow,
  };
  return {
    ...game,
    turnOrder: activeOrder,
    currentTurnId: nextTurnId,
    pendingDrawnCardId: null,
    turnCount: game.turnCount + 1,
    turnStartedAt: syncedNow,
    ...buildUnoTurnDeadline(syncedNow, game.turnDurationSec ?? 0),
    lastAction: passAction,
    recentActions: pushRecentAction(game.recentActions, passAction),
  };
}

export function applyUnoTimeoutTurn(
  room: RoomState,
  game: UnoGameState,
  now = getServerNow(),
  forcedActionId?: string,
): UnoGameState {
  if (game.phase !== 'playing') return game;

  const syncedNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const durationSec =
    typeof game.turnDurationSec === 'number' && Number.isFinite(game.turnDurationSec)
      ? game.turnDurationSec
      : 0;
  const durationMs =
    typeof game.turnDurationMs === 'number' &&
    Number.isFinite(game.turnDurationMs) &&
    game.turnDurationMs > 0
      ? game.turnDurationMs
      : durationSec * 1000;
  if (durationMs <= 0) return game;

  const rawExpiresAt =
    typeof game.turnExpiresAt === 'number' ? game.turnExpiresAt : game.turnEndsAt;
  const hasValidDeadline = isValidUnoTurnDeadline(
    rawExpiresAt,
    syncedNow,
    durationMs,
    false,
  );

  if (hasValidDeadline) {
    if (syncedNow < rawExpiresAt - 250) return game;
  } else {
    // Corrupted / far-future / NaN deadline: guard using turnStartedAt if sane, otherwise allow recovery
    const startedAt = game.turnStartedAt;
    if (
      typeof startedAt === 'number' &&
      Number.isFinite(startedAt) &&
      startedAt > 0 &&
      startedAt <= syncedNow + UNO_TURN_DEADLINE_DRIFT_TOLERANCE_MS
    ) {
      if (syncedNow < startedAt + durationMs - 250) return game;
    }
  }

  const activeOrder = getActiveUnoTurnOrder(room.players, game);
  if (activeOrder.length === 0) return game;

  const actorId = activeOrder.includes(game.currentTurnId)
    ? game.currentTurnId
    : activeOrder[0];
  const actorName = getPlayerName(room.players, actorId);
  const nextTurnId = getNextTurnPlayerId(
    activeOrder,
    actorId,
    game.direction,
    1,
    room.players,
  );

  if (game.pendingDrawnCardId) {
    const timeoutPassAction: UnoLastAction = {
      id: makeActionId(forcedActionId),
      type: 'timeout',
      actorId,
      message: `انتهى وقت ${actorName}! تم تمرير الدور تلقائياً`,
      timestamp: syncedNow,
    };
    return {
      ...game,
      turnOrder: activeOrder,
      currentTurnId: nextTurnId,
      pendingDrawnCardId: null,
      turnCount: game.turnCount + 1,
      turnStartedAt: syncedNow,
      ...buildUnoTurnDeadline(syncedNow, durationSec),
      lastAction: timeoutPassAction,
      recentActions: pushRecentAction(game.recentActions, timeoutPassAction),
    };
  }

  const drawCount = (game.pendingDrawCount ?? 0) > 0 ? game.pendingDrawCount : 1;
  const drawRes = drawCardsFromDeck(
    game.drawPile,
    game.discardPile,
    game.topCard,
    drawCount,
  );
  const nextActorHand = sortUnoHand([
    ...(game.hands[actorId] ?? []),
    ...drawRes.drawn,
  ]);
  const nextHands: Record<string, UnoCard[]> = {
    ...game.hands,
    [actorId]: nextActorHand,
  };
  const handCounts = computeHandCounts(activeOrder, nextHands);

  const timeoutDrawAction: UnoLastAction = {
    id: makeActionId(forcedActionId),
    type: 'timeout',
    actorId,
    count: drawCount,
    message:
      drawCount > 1
        ? `انتهى وقت ${actorName}! سحب ${drawCount} بطاقات`
        : `انتهى وقت ${actorName}! سحب كرتاً ومرّ الدور`,
    timestamp: syncedNow,
  };

  return {
    ...game,
    turnOrder: activeOrder,
    currentTurnId: nextTurnId,
    hands: nextHands,
    handCounts,
    drawPile: drawRes.nextDrawPile,
    drawPileCount: drawRes.nextDrawPile.length,
    discardPile: drawRes.nextDiscardPile,
    discardCount: drawRes.nextDiscardPile.length,
    pendingDrawnCardId: null,
    pendingDrawCount: 0,
    pendingDrawType: null,
    unoCalledBy: {
      ...(game.unoCalledBy ?? {}),
      [actorId]: false,
    },
    unoVulnerablePlayerId: null,
    turnCount: game.turnCount + 1,
    turnStartedAt: syncedNow,
    ...buildUnoTurnDeadline(syncedNow, durationSec),
    lastAction: timeoutDrawAction,
    recentActions: pushRecentAction(game.recentActions, timeoutDrawAction),
  };
}

export function applyUnoCall(
  room: RoomState,
  game: UnoGameState,
  actorId: string,
  forcedActionId?: string,
  now = getServerNow(),
): UnoGameState {
  if (game.phase !== 'playing') return game;
  const activeOrder = getActiveUnoTurnOrder(room.players, game);
  if (!activeOrder.includes(actorId)) return game;
  const hand = game.hands[actorId] ?? [];
  const canArmWithTwo =
    hand.length === 2 &&
    game.currentTurnId === actorId &&
    hand.some((c) =>
      canPlayUnoCard(
        c,
        game.topCard,
        game.activeColor,
        game.pendingDrawCount ?? 0,
        game.pendingDrawType ?? null,
      ),
    );
  const canCallWithOne = hand.length === 1 && !game.unoCalledBy?.[actorId];

  if (!canArmWithTwo && !canCallWithOne) {
    return game;
  }

  const syncedNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const unoAction: UnoLastAction = {
    id: makeActionId(forcedActionId),
    type: 'uno',
    actorId,
    message: `${getPlayerName(room.players, actorId)} صاح: أونو!`,
    timestamp: syncedNow,
  };
  return {
    ...game,
    unoCalledBy: {
      ...(game.unoCalledBy ?? {}),
      [actorId]: true,
    },
    unoVulnerablePlayerId:
      game.unoVulnerablePlayerId === actorId ? null : game.unoVulnerablePlayerId,
    lastAction: unoAction,
    recentActions: pushRecentAction(game.recentActions, unoAction),
  };
}

export function applyUnoCatchPenalty(
  room: RoomState,
  game: UnoGameState,
  catcherId: string,
  targetId?: string,
  forcedActionId?: string,
  now = getServerNow(),
): UnoGameState {
  if (game.phase !== 'playing') return game;
  const activeOrder = getActiveUnoTurnOrder(room.players, game);
  const vulnerableId = targetId ?? game.unoVulnerablePlayerId;
  if (!vulnerableId || vulnerableId !== game.unoVulnerablePlayerId) {
    return game;
  }
  if (catcherId === vulnerableId) return game;
  if (!activeOrder.includes(catcherId) || !activeOrder.includes(vulnerableId)) return game;

  const targetHand = game.hands[vulnerableId] ?? [];
  if (targetHand.length !== 1 || game.unoCalledBy?.[vulnerableId]) {
    return {
      ...game,
      unoVulnerablePlayerId: null,
    };
  }

  const drawRes = drawCardsFromDeck(
    game.drawPile,
    game.discardPile,
    game.topCard,
    2,
  );
  const nextHands: Record<string, UnoCard[]> = {
    ...game.hands,
    [vulnerableId]: sortUnoHand([...targetHand, ...drawRes.drawn]),
  };
  const handCounts = computeHandCounts(activeOrder, nextHands);
  const syncedNow = Number.isFinite(now) && now > 0 ? now : getServerNow();
  const catchAction: UnoLastAction = {
    id: makeActionId(forcedActionId),
    type: 'uno-penalty',
    actorId: catcherId,
    targetId: vulnerableId,
    count: 2,
    message: `${getPlayerName(room.players, catcherId)} كشف ${getPlayerName(room.players, vulnerableId)} بدون أونو (+2)!`,
    timestamp: syncedNow,
  };

  return {
    ...game,
    turnOrder: activeOrder,
    hands: nextHands,
    handCounts,
    drawPile: drawRes.nextDrawPile,
    drawPileCount: drawRes.nextDrawPile.length,
    discardPile: drawRes.nextDiscardPile,
    discardCount: drawRes.nextDiscardPile.length,
    unoCalledBy: {
      ...(game.unoCalledBy ?? {}),
      [vulnerableId]: false,
    },
    unoVulnerablePlayerId: null,
    lastAction: catchAction,
    recentActions: pushRecentAction(game.recentActions, catchAction),
  };
}

export function chooseUnoBotColor(hand: UnoCard[], difficulty: BotDifficulty): UnoColor {
  if (difficulty === 'easy') {
    return UNO_COLORS[Math.floor(Math.random() * UNO_COLORS.length)];
  }
  const counts: Record<UnoColor, number> = {
    red: 0,
    yellow: 0,
    green: 0,
    blue: 0,
  };
  for (const c of hand) {
    if (c.color !== 'wild') {
      counts[c.color] += 1;
    }
  }
  let bestColor: UnoColor = UNO_COLORS[0];
  let bestScore = -1;
  for (const color of UNO_COLORS) {
    if (counts[color] > bestScore) {
      bestScore = counts[color];
      bestColor = color;
    }
  }
  return bestScore > 0
    ? bestColor
    : UNO_COLORS[Math.floor(Math.random() * UNO_COLORS.length)];
}

export function chooseUnoBotMove(
  game: UnoGameState,
  botId: string,
  difficulty: BotDifficulty,
):
  | { type: 'play'; cardId: string; chosenColor?: UnoColor; declareUno: boolean }
  | { type: 'draw' }
  | { type: 'pass' } {
  const hand = game.hands[botId] ?? [];
  const pendingDrawCount = game.pendingDrawCount ?? 0;
  const pendingDrawType = game.pendingDrawType ?? null;

  if (game.pendingDrawnCardId) {
    const drawnCard = hand.find((c) => c.id === game.pendingDrawnCardId);
    if (
      drawnCard &&
      canPlayUnoCard(
        drawnCard,
        game.topCard,
        game.activeColor,
        pendingDrawCount,
        pendingDrawType,
      )
    ) {
      const rest = hand.filter((c) => c.id !== drawnCard.id);
      return {
        type: 'play',
        cardId: drawnCard.id,
        chosenColor:
          drawnCard.color === 'wild'
            ? chooseUnoBotColor(rest, difficulty)
            : undefined,
        declareUno:
          rest.length === 1 &&
          Math.random() <
            (difficulty === 'hard' ? 0.95 : difficulty === 'medium' ? 0.75 : 0.45),
      };
    }
    return { type: 'pass' };
  }

  const playable = hand.filter((c) =>
    canPlayUnoCard(
      c,
      game.topCard,
      game.activeColor,
      pendingDrawCount,
      pendingDrawType,
    ),
  );
  if (playable.length === 0) {
    return { type: 'draw' };
  }

  const shouldDeclareUno =
    hand.length === 2 &&
    Math.random() <
      (difficulty === 'hard' ? 0.94 : difficulty === 'medium' ? 0.72 : 0.45);

  if (difficulty === 'easy') {
    const picked = playable[Math.floor(Math.random() * playable.length)];
    const rest = hand.filter((c) => c.id !== picked.id);
    return {
      type: 'play',
      cardId: picked.id,
      chosenColor:
        picked.color === 'wild' ? chooseUnoBotColor(rest, difficulty) : undefined,
      declareUno: shouldDeclareUno,
    };
  }

  const nextId = getNextTurnPlayerId(game.turnOrder, botId, game.direction, 1);
  const nextCount = game.handCounts[nextId] ?? game.hands[nextId]?.length ?? 7;

  const nonWild = playable.filter((c) => c.color !== 'wild');
  const attackCards = playable.filter(
    (c) => c.value === 'wild4' || c.value === 'draw2' || c.value === 'skip',
  );

  let chosen: UnoCard;
  if (difficulty === 'hard' && nextCount <= 2 && attackCards.length > 0) {
    chosen =
      attackCards.find((c) => c.value === 'wild4') ??
      attackCards.find((c) => c.value === 'draw2') ??
      attackCards[0];
  } else if (nonWild.length > 0) {
    const colorCounts: Record<UnoColor, number> = {
      red: 0,
      yellow: 0,
      green: 0,
      blue: 0,
    };
    for (const c of hand) {
      if (c.color !== 'wild') colorCounts[c.color] += 1;
    }
    chosen = [...nonWild].sort((a, b) => {
      const aPoints = getUnoCardPointValue(a);
      const bPoints = getUnoCardPointValue(b);
      if (difficulty === 'hard') {
        const aColorCnt = a.color !== 'wild' ? colorCounts[a.color] : 0;
        const bColorCnt = b.color !== 'wild' ? colorCounts[b.color] : 0;
        if (bColorCnt !== aColorCnt) return bColorCnt - aColorCnt;
      }
      return bPoints - aPoints;
    })[0];
  } else {
    chosen = playable.find((c) => c.value === 'wild') ?? playable[0];
  }

  const rest = hand.filter((c) => c.id !== chosen.id);
  return {
    type: 'play',
    cardId: chosen.id,
    chosenColor:
      chosen.color === 'wild' ? chooseUnoBotColor(rest, difficulty) : undefined,
    declareUno: shouldDeclareUno,
  };
}
