import type {
  BotDifficulty,
  Player,
  RoomState,
  ShayebCard,
  ShayebGameState,
  ShayebRank,
  ShayebRoundHistoryEntry,
  ShayebSuit,
  ShayebTurnStage,
} from '../types/game';

export const SHAYEB_MIN_PLAYERS = 2;
export const SHAYEB_MAX_PLAYERS = 12;
export const SHAYEB_TOTAL_ROUNDS = 5;
export const SHAYEB_INITIAL_DISCARD_SEC = 20;

/**
 * Dynamic points per placement for each round:
 * 1st place: 300, 2nd place: 150, 3rd place: 75,
 * additional safe winners (4th..(N-1)th when >4 players): stepping down smoothly above loser (65, 60, ..., min 35),
 * last place (حامل الشايب K♥): always 25.
 */
export const SHAYEB_WINNER_RANK_POINTS = [300, 150, 75] as const;
export const SHAYEB_LOSER_POINTS = 25;

export function getShayebPlacementPoints(
  rankIndex: number,
  isLoser = false,
): number {
  if (isLoser) return SHAYEB_LOSER_POINTS;
  if (rankIndex < SHAYEB_WINNER_RANK_POINTS.length) {
    return SHAYEB_WINNER_RANK_POINTS[rankIndex];
  }
  return Math.max(35, 65 - (rankIndex - SHAYEB_WINNER_RANK_POINTS.length) * 5);
}

const SUITS: ShayebSuit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const NON_KING_RANKS: ShayebRank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
];

const RANK_ORDER: Record<ShayebRank, number> = {
  A: 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
};

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function sortShayebHand(hand: ShayebCard[]): ShayebCard[] {
  return [...hand].sort((a, b) => {
    const rankDiff = RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
    if (rankDiff !== 0) return rankDiff;
    return a.suit.localeCompare(b.suit);
  });
}

/**
 * Standard 52-card deck without jokers, removing 3 Kings (Spades, Diamonds, Clubs)
 * and keeping ONLY the King of Hearts ("شيخ الكبة" / "شايب الكبة") => 49 cards.
 */
export function createShuffledShayebDeck(): ShayebCard[] {
  const deck: ShayebCard[] = [];
  for (const rank of NON_KING_RANKS) {
    for (const suit of SUITS) {
      deck.push({
        id: `sh_${rank}_${suit}`,
        suit,
        rank,
      });
    }
  }
  // Keep ONLY King of Hearts (K♥) as "شيخ الكبة"
  deck.push({
    id: 'sh_K_hearts',
    suit: 'hearts',
    rank: 'K',
    isShayeb: true,
  });
  return shuffleArray(deck);
}

/**
 * Strips all matching rank pairs (regardless of suit) from a hand, returning the
 * remaining unpaired cards in randomized order and all removed pairs (never pairing K♥).
 */
export function stripMatchingPairsFromHand(hand: ShayebCard[]): {
  remaining: ShayebCard[];
  removedPairs: [ShayebCard, ShayebCard][];
} {
  const byRank = new Map<ShayebRank, ShayebCard>();
  const remaining: ShayebCard[] = [];
  const removedPairs: [ShayebCard, ShayebCard][] = [];

  for (const card of hand) {
    if (card.isShayeb || card.rank === 'K') {
      remaining.push(card);
      continue;
    }
    const existing = byRank.get(card.rank);
    if (existing) {
      removedPairs.push([existing, card]);
      byRank.delete(card.rank);
    } else {
      byRank.set(card.rank, card);
    }
  }

  for (const unpaired of byRank.values()) {
    remaining.push(unpaired);
  }

  return {
    remaining: shuffleArray(remaining),
    removedPairs,
  };
}

/**
 * Finds all matching non-King rank pairs (any suits) currently held in a player's hand.
 */
export function findShayebPairsInHand(
  hand: ShayebCard[],
): [ShayebCard, ShayebCard][] {
  const byRank = new Map<ShayebRank, ShayebCard>();
  const pairs: [ShayebCard, ShayebCard][] = [];

  for (const card of hand) {
    if (card.isShayeb || card.rank === 'K') continue;
    const existing = byRank.get(card.rank);
    if (existing) {
      pairs.push([existing, card]);
      byRank.delete(card.rank);
    } else {
      byRank.set(card.rank, card);
    }
  }

  return pairs;
}

/**
 * Returns players in turnOrder who still hold at least 1 card (and exist in room players when provided).
 */
export function getShayebActiveCardHolders(
  game: ShayebGameState,
  players?: Record<string, Player>,
): string[] {
  return game.turnOrder.filter(
    (id) => (game.hands[id]?.length ?? 0) > 0 && (!players || Boolean(players[id])),
  );
}

/**
 * Resolves the effective turn stage during 'playing'.
 * Strict rule: player starts every turn in 'draw', and after drawing enters 'post-draw'
 * where they may optionally discard pairs before passing the turn.
 */
export function getEffectiveShayebTurnStage(
  game: ShayebGameState,
  activeDrawerId: string | null,
): ShayebTurnStage {
  if (!activeDrawerId || game.phase !== 'playing') {
    return 'draw';
  }
  return game.turnStage === 'post-draw' ? 'post-draw' : 'draw';
}

/**
 * Resolves the active turn player's ID during 'playing'.
 */
export function getActiveShayebTurnPlayerId(
  players: Record<string, Player>,
  game: ShayebGameState,
): string | null {
  if (game.phase !== 'playing') return null;
  const activeHolders = getShayebActiveCardHolders(game, players);
  if (activeHolders.length <= 1) return null;

  if (activeHolders.includes(game.currentTurnId)) {
    return game.currentTurnId;
  }

  const startIdx = Math.max(0, game.turnOrder.indexOf(game.currentTurnId));
  for (let offset = 0; offset < game.turnOrder.length; offset++) {
    const pid = game.turnOrder[(startIdx + offset) % game.turnOrder.length];
    if (activeHolders.includes(pid)) {
      return pid;
    }
  }
  return activeHolders[0] ?? null;
}

/**
 * Finds the previous active player in the circle who still holds >= 1 card (the donor to draw from).
 */
export function getShayebDonorPlayerId(
  game: ShayebGameState,
  drawerId: string,
  players?: Record<string, Player>,
): string | null {
  const activeHolders = getShayebActiveCardHolders(game, players);
  if (activeHolders.length <= 1) return null;

  const drawerIdx = activeHolders.indexOf(drawerId);
  if (drawerIdx < 0) {
    return activeHolders[0] === drawerId ? (activeHolders[1] ?? null) : activeHolders[0];
  }
  const prevIdx = (drawerIdx - 1 + activeHolders.length) % activeHolders.length;
  const donorId = activeHolders[prevIdx];
  return donorId === drawerId ? null : donorId;
}

export function findNextShayebTurnId(
  players: Record<string, Player>,
  turnOrder: string[],
  hands: Record<string, ShayebCard[]>,
  fromPlayerId: string,
): string {
  const startIdx = Math.max(0, turnOrder.indexOf(fromPlayerId));
  for (let offset = 1; offset <= turnOrder.length; offset++) {
    const candidate = turnOrder[(startIdx + offset) % turnOrder.length];
    if ((hands[candidate]?.length ?? 0) > 0 && players[candidate]) {
      return candidate;
    }
  }
  const fallback = turnOrder.find((id) => (hands[id]?.length ?? 0) > 0);
  return fallback ?? fromPlayerId;
}

/**
 * Finds the first active card holder starting at (and including) targetId.
 */
function findFirstActiveHolderFrom(
  players: Record<string, Player>,
  turnOrder: string[],
  hands: Record<string, ShayebCard[]>,
  targetId: string,
): string {
  const startIdx = Math.max(0, turnOrder.indexOf(targetId));
  for (let offset = 0; offset < turnOrder.length; offset++) {
    const candidate = turnOrder[(startIdx + offset) % turnOrder.length];
    if ((hands[candidate]?.length ?? 0) > 0 && players[candidate]) {
      return candidate;
    }
  }
  return turnOrder.find((id) => (hands[id]?.length ?? 0) > 0) ?? targetId;
}

/**
 * Ensures that when only one holder remains at round end, any un-dropped valid pairs
 * in the loser's hand are cleanly stripped so the loser strictly ends holding "شيخ الكبة" (K♥).
 */
function finalizeShayebLoserHand(
  hands: Record<string, ShayebCard[]>,
  turnOrder: string[],
  loserId: string | null,
  discardedCount: number,
  lastDiscardedPair: [ShayebCard, ShayebCard] | null,
): {
  hands: Record<string, ShayebCard[]>;
  loserId: string | null;
  discardedCount: number;
  lastDiscardedPair: [ShayebCard, ShayebCard] | null;
} {
  let resolvedLoserId = loserId;
  if (!resolvedLoserId) {
    resolvedLoserId =
      turnOrder.find((pid) =>
        (hands[pid] ?? []).some((c) => c.isShayeb || c.rank === 'K'),
      ) ?? null;
  }
  if (!resolvedLoserId) {
    return { hands, loserId: null, discardedCount, lastDiscardedPair };
  }

  const loserCards = hands[resolvedLoserId] ?? [];
  if (loserCards.length <= 1) {
    return { hands, loserId: resolvedLoserId, discardedCount, lastDiscardedPair };
  }

  const { remaining, removedPairs } = stripMatchingPairsFromHand(loserCards);
  if (removedPairs.length === 0) {
    return { hands, loserId: resolvedLoserId, discardedCount, lastDiscardedPair };
  }

  return {
    hands: {
      ...hands,
      [resolvedLoserId]: remaining,
    },
    loserId: resolvedLoserId,
    discardedCount: discardedCount + removedPairs.length * 2,
    lastDiscardedPair: removedPairs[removedPairs.length - 1] ?? lastDiscardedPair,
  };
}

/**
 * Computes round points (1st: 300, 2nd: 150, 3rd: 75, 4th/شيخ الكبة: 25)
 * and builds the finalized round-results or 5-round finished state.
 */
export function finalizeShayebRound(params: {
  room: RoomState;
  game: ShayebGameState;
  hands: Record<string, ShayebCard[]>;
  winnersOrder: string[];
  remainingLoserId: string | null;
  discardedCount: number;
  lastDiscardedPair: [ShayebCard, ShayebCard] | null;
  lastDrawnCardId: string | null;
  lastMove: ShayebGameState['lastMove'];
  turnCount: number;
}): {
  shayebGame: ShayebGameState;
  scores: Record<string, number>;
} {
  const { room, game } = params;
  const baseScores = { ...(room.scores ?? {}) };

  const finalized = finalizeShayebLoserHand(
    params.hands,
    game.turnOrder,
    params.remainingLoserId,
    params.discardedCount,
    params.lastDiscardedPair,
  );

  // Ensure every seated player other than the loser appears in winnersOrder
  const finalWinnersOrder = [...params.winnersOrder];
  for (const pid of game.turnOrder) {
    if (pid !== finalized.loserId && !finalWinnersOrder.includes(pid)) {
      finalWinnersOrder.push(pid);
    }
  }

  const roundPoints: Record<string, number> = {};
  finalWinnersOrder.forEach((wid, idx) => {
    roundPoints[wid] = getShayebPlacementPoints(idx, false);
  });
  if (finalized.loserId) {
    roundPoints[finalized.loserId] = getShayebPlacementPoints(
      finalWinnersOrder.length,
      true,
    );
  }

  const nextMatchScores: Record<string, number> = { ...(game.matchScores ?? {}) };
  const nextRoomScores: Record<string, number> = { ...baseScores };

  for (const pid of game.turnOrder) {
    const earned = roundPoints[pid] ?? 0;
    nextMatchScores[pid] = (nextMatchScores[pid] ?? 0) + earned;
    nextRoomScores[pid] = (nextRoomScores[pid] ?? 0) + earned;
  }

  const historyEntry: ShayebRoundHistoryEntry = {
    roundNumber: game.roundNumber,
    dealerId: game.dealerId,
    starterId: game.starterId,
    winnersOrder: finalWinnersOrder,
    loserId: finalized.loserId,
    roundPoints,
  };

  const nextRoundHistory = [...(game.roundHistory ?? []), historyEntry];
  const isFinalRound = game.roundNumber >= game.totalRounds;

  let matchWinnerIds: string[] | undefined;
  if (isFinalRound) {
    let bestScore = -Infinity;
    for (const pid of game.turnOrder) {
      const score = nextMatchScores[pid] ?? 0;
      if (score > bestScore) {
        bestScore = score;
      }
    }
    matchWinnerIds = game.turnOrder.filter(
      (pid) => (nextMatchScores[pid] ?? 0) === bestScore,
    );
  }

  return {
    shayebGame: {
      ...game,
      phase: isFinalRound ? 'finished' : 'round-results',
      turnStage: 'draw',
      lastDrawnCardId: params.lastDrawnCardId,
      initialDiscardEndsAt: null,
      hands: finalized.hands,
      discardedCount: finalized.discardedCount,
      lastDiscardedPair: finalized.lastDiscardedPair,
      winnersOrder: finalWinnersOrder,
      loserId: finalized.loserId,
      roundPoints,
      matchScores: nextMatchScores,
      roundHistory: nextRoundHistory,
      ...(matchWinnerIds ? { matchWinnerIds } : {}),
      lastMove: params.lastMove,
      turnCount: params.turnCount,
    },
    scores: nextRoomScores,
  };
}

/**
 * Prioritizes the room host and connected human players before bots if a room
 * ever exceeds SHAYEB_MAX_PLAYERS, then shuffles the seating order.
 */
function selectSeatedShayebPlayers(room: RoomState): Player[] {
  const all = Object.values(room.players ?? {});
  const prioritized = [...all].sort((a, b) => {
    const aHost = a.id === room.hostId ? 0 : 1;
    const bHost = b.id === room.hostId ? 0 : 1;
    if (aHost !== bHost) return aHost - bHost;
    const aBot = a.isBot ? 1 : 0;
    const bBot = b.isBot ? 1 : 0;
    if (aBot !== bBot) return aBot - bBot;
    return a.joinedAt - b.joinedAt;
  });
  return shuffleArray(prioritized.slice(0, SHAYEB_MAX_PLAYERS));
}

export interface ShayebContinuationOptions {
  roundNumber: number;
  totalRounds: number;
  turnOrder: string[];
  prevDealerId: string;
  matchScores: Record<string, number>;
  roundHistory: ShayebRoundHistoryEntry[];
}

export function createShayebGamePatch(
  room: RoomState,
  continuation?: ShayebContinuationOptions,
  nowMs = Date.now(),
): {
  shayebGame: ShayebGameState;
} {
  const players = room.players ?? {};
  let turnOrder: string[];
  let roundNumber: number;
  let totalRounds: number;
  let dealerIdx: number;
  let matchScores: Record<string, number>;
  let roundHistory: ShayebRoundHistoryEntry[];

  if (continuation) {
    // Keep only players still in the room, preserving original seating circle
    const presentOrder = continuation.turnOrder.filter((id) => Boolean(players[id]));
    turnOrder =
      presentOrder.length >= SHAYEB_MIN_PLAYERS
        ? presentOrder
        : selectSeatedShayebPlayers(room).map((p) => p.id);
    roundNumber = continuation.roundNumber;
    totalRounds = continuation.totalRounds;
    const prevDealerIdx = turnOrder.indexOf(continuation.prevDealerId);
    dealerIdx =
      turnOrder.length > 0
        ? prevDealerIdx >= 0
          ? (prevDealerIdx + 1) % turnOrder.length
          : 0
        : 0;
    matchScores = { ...continuation.matchScores };
    for (const pid of turnOrder) {
      if (typeof matchScores[pid] !== 'number') {
        matchScores[pid] = 0;
      }
    }
    roundHistory = [...continuation.roundHistory];
  } else {
    const activePlayers = selectSeatedShayebPlayers(room);
    turnOrder = activePlayers.map((p) => p.id);
    roundNumber = 1;
    totalRounds = SHAYEB_TOTAL_ROUNDS;
    // Dealer is the last seat so the player to the right of the dealer is seat 0
    dealerIdx = turnOrder.length > 0 ? turnOrder.length - 1 : 0;
    matchScores = {};
    for (const pid of turnOrder) {
      matchScores[pid] = 0;
    }
    roundHistory = [];
  }

  const dealerId = turnOrder[dealerIdx] ?? turnOrder[0] ?? '';
  // Player to the right of the dealer starts first and receives the extra card when 49 is not evenly divisible
  const starterIdx = turnOrder.length > 0 ? (dealerIdx + 1) % turnOrder.length : 0;
  const starterId = turnOrder[starterIdx] ?? turnOrder[0] ?? '';

  const deck = createShuffledShayebDeck();
  const hands: Record<string, ShayebCard[]> = {};
  for (const pid of turnOrder) {
    hands[pid] = [];
  }

  // Deal all 49 cards round-robin starting with starterIdx (right of dealer):
  // Works dynamically for any player count (e.g. 4 players: 13/12/12/12; 5 players: 10/10/10/10/9; 6 players: 9/8/8/8/8/8).
  // No pairs are auto-stripped; players discard initial pairs during the initial-discard grace period.
  if (turnOrder.length > 0) {
    deck.forEach((card, idx) => {
      const targetPid = turnOrder[(starterIdx + idx) % turnOrder.length];
      if (targetPid) {
        hands[targetPid].push(card);
      }
    });
    for (const pid of turnOrder) {
      hands[pid] = shuffleArray(hands[pid]);
    }
  }

  const remainingHolders = turnOrder.filter((id) => (hands[id]?.length ?? 0) > 0);
  const isAlreadyFinished = remainingHolders.length <= 1;
  const loserId = isAlreadyFinished ? (remainingHolders[0] ?? null) : null;

  return {
    shayebGame: {
      phase: isAlreadyFinished ? 'finished' : 'initial-discard',
      roundNumber,
      totalRounds,
      turnOrder,
      dealerId,
      starterId,
      currentTurnId: starterId,
      turnStage: 'draw',
      lastDrawnCardId: null,
      initialDiscardDurationSec: SHAYEB_INITIAL_DISCARD_SEC,
      initialDiscardEndsAt: isAlreadyFinished
        ? null
        : nowMs + SHAYEB_INITIAL_DISCARD_SEC * 1000,
      initialReadyIds: [],
      hands,
      discardedCount: 0,
      lastDiscardedPair: null,
      winnersOrder: [],
      loserId,
      roundPoints: {},
      matchScores,
      roundHistory,
      lastMove: null,
      turnCount: 0,
      startedAt: nowMs,
    },
  };
}

/**
 * Transitions from 'initial-discard' grace period into active 'playing' turns,
 * starting with starterId (the player to the right of the dealer).
 */
export function applyFinishShayebInitialDiscard(
  room: RoomState,
  game: ShayebGameState,
  nowMs = Date.now(),
): {
  shayebGame: ShayebGameState;
  scores: Record<string, number>;
} {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'initial-discard') {
    return { shayebGame: game, scores: baseScores };
  }

  const players = room.players ?? {};
  const remainingHolders = getShayebActiveCardHolders(game, players);

  if (remainingHolders.length <= 1) {
    return finalizeShayebRound({
      room,
      game,
      hands: game.hands,
      winnersOrder: game.winnersOrder,
      remainingLoserId: remainingHolders[0] ?? null,
      discardedCount: game.discardedCount,
      lastDiscardedPair: game.lastDiscardedPair,
      lastDrawnCardId: null,
      lastMove: game.lastMove,
      turnCount: game.turnCount,
    });
  }

  const firstTurnId = findFirstActiveHolderFrom(
    players,
    game.turnOrder,
    game.hands,
    game.starterId || game.turnOrder[0] || '',
  );

  return {
    shayebGame: {
      ...game,
      phase: 'playing',
      currentTurnId: firstTurnId,
      turnStage: 'draw',
      lastDrawnCardId: null,
      initialDiscardEndsAt: null,
      startedAt: game.startedAt || nowMs,
    },
    scores: baseScores,
  };
}

/**
 * Marks a seated player as ready to start turns during 'initial-discard'.
 * If every connected seated player is ready, transitions immediately into 'playing'.
 */
export function applyShayebInitialReady(
  room: RoomState,
  game: ShayebGameState,
  actorId: string,
  nowMs = Date.now(),
): {
  shayebGame: ShayebGameState;
  scores: Record<string, number>;
} {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'initial-discard' || !game.turnOrder.includes(actorId)) {
    return { shayebGame: game, scores: baseScores };
  }

  const existingReady = game.initialReadyIds ?? [];
  const nextReadyIds = existingReady.includes(actorId)
    ? existingReady
    : [...existingReady, actorId];

  const players = room.players ?? {};
  const activeSeated = game.turnOrder.filter((id) => Boolean(players[id]));
  const allReady =
    activeSeated.length > 0 &&
    activeSeated.every(
      (id) => nextReadyIds.includes(id) || (game.hands[id]?.length ?? 0) === 0,
    );

  const updatedGame: ShayebGameState = {
    ...game,
    initialReadyIds: nextReadyIds,
  };

  if (allReady) {
    return applyFinishShayebInitialDiscard(room, updatedGame, nowMs);
  }

  if (nextReadyIds === existingReady) {
    return { shayebGame: game, scores: baseScores };
  }

  return {
    shayebGame: updatedGame,
    scores: baseScores,
  };
}

/**
 * Active player draws 1 card from the previous active player (donor).
 * Strict rule: must draw first before being allowed to drop any pair or pass turn.
 * After drawing, transitions to turnStage: 'post-draw' (without forcing pair drop or auto-passing).
 */
export function applyShayebDraw(
  room: RoomState,
  game: ShayebGameState,
  actorId: string,
  cardIndex: number,
  nowMs = Date.now(),
): {
  shayebGame: ShayebGameState;
  scores: Record<string, number>;
} {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing') {
    return { shayebGame: game, scores: baseScores };
  }

  const players = room.players ?? {};
  const activeDrawerId = getActiveShayebTurnPlayerId(players, game);
  if (!activeDrawerId || activeDrawerId !== actorId) {
    return { shayebGame: game, scores: baseScores };
  }

  const effectiveStage = getEffectiveShayebTurnStage(game, activeDrawerId);
  if (effectiveStage !== 'draw') {
    return { shayebGame: game, scores: baseScores };
  }

  const donorId = getShayebDonorPlayerId(game, actorId, players);
  if (!donorId) {
    return { shayebGame: game, scores: baseScores };
  }

  const donorHand = [...(game.hands[donorId] ?? [])];
  if (donorHand.length === 0) {
    return { shayebGame: game, scores: baseScores };
  }

  const safeIdx = Math.max(0, Math.min(donorHand.length - 1, Math.floor(cardIndex)));
  const [drawnCard] = donorHand.splice(safeIdx, 1);
  if (!drawnCard) {
    return { shayebGame: game, scores: baseScores };
  }

  // Keep hands shuffled in state so future draws from this player stay unpredictable
  const nextActorHand = shuffleArray([...(game.hands[actorId] ?? []), drawnCard]);

  const nextHands: Record<string, ShayebCard[]> = {
    ...game.hands,
    [donorId]: donorHand,
    [actorId]: nextActorHand,
  };

  const nextWinnersOrder = [...game.winnersOrder];
  const donorFinished = donorHand.length === 0;

  if (donorFinished && !nextWinnersOrder.includes(donorId)) {
    nextWinnersOrder.push(donorId);
  }

  const remainingHolders = game.turnOrder.filter(
    (id) => (nextHands[id]?.length ?? 0) > 0 && Boolean(players[id]),
  );

  const moveEvent = {
    id: `shmv_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'draw' as const,
    drawerId: actorId,
    donorId,
    matchedPair: null,
    drawerFinished: false,
    donorFinished,
    timestamp: nowMs,
  };

  if (remainingHolders.length <= 1) {
    return finalizeShayebRound({
      room,
      game,
      hands: nextHands,
      winnersOrder: nextWinnersOrder,
      remainingLoserId: remainingHolders[0] ?? null,
      discardedCount: game.discardedCount,
      lastDiscardedPair: game.lastDiscardedPair,
      lastDrawnCardId: drawnCard.id,
      lastMove: moveEvent,
      turnCount: game.turnCount + 1,
    });
  }

  // Always enter 'post-draw' so the active player has their single turn opportunity
  // to check their hand, optionally drop available pairs, and pass the turn themselves.
  return {
    shayebGame: {
      ...game,
      currentTurnId: actorId,
      turnStage: 'post-draw',
      lastDrawnCardId: drawnCard.id,
      hands: nextHands,
      winnersOrder: nextWinnersOrder,
      lastMove: moveEvent,
    },
    scores: baseScores,
  };
}

/**
 * Drops a matching-rank pair (any suits, never K♥).
 * Allowed ONLY in:
 *  1) phase === 'initial-discard' (any seated player)
 *  2) phase === 'playing' AND actorId === activeDrawerId AND turnStage === 'post-draw'
 */
export function applyShayebDropPair(
  room: RoomState,
  game: ShayebGameState,
  actorId: string,
  cardIds: [string, string],
  nowMs = Date.now(),
): {
  shayebGame: ShayebGameState;
  scores: Record<string, number>;
} {
  const baseScores = { ...(room.scores ?? {}) };
  if (
    (game.phase !== 'initial-discard' && game.phase !== 'playing') ||
    !game.turnOrder.includes(actorId)
  ) {
    return { shayebGame: game, scores: baseScores };
  }

  const players = room.players ?? {};

  // During 'playing', strictly enforce: only active turn player AFTER drawing ('post-draw')
  if (game.phase === 'playing') {
    const activeDrawerId = getActiveShayebTurnPlayerId(players, game);
    if (
      !activeDrawerId ||
      activeDrawerId !== actorId ||
      getEffectiveShayebTurnStage(game, activeDrawerId) !== 'post-draw'
    ) {
      return { shayebGame: game, scores: baseScores };
    }
  }

  const [id1, id2] = cardIds;
  if (!id1 || !id2 || id1 === id2) {
    return { shayebGame: game, scores: baseScores };
  }

  const actorHand = [...(game.hands[actorId] ?? [])];
  const card1 = actorHand.find((c) => c.id === id1);
  const card2 = actorHand.find((c) => c.id === id2);
  if (
    !card1 ||
    !card2 ||
    card1.isShayeb ||
    card2.isShayeb ||
    card1.rank === 'K' ||
    card1.rank !== card2.rank
  ) {
    return { shayebGame: game, scores: baseScores };
  }

  const nextActorHand = shuffleArray(
    actorHand.filter((c) => c.id !== id1 && c.id !== id2),
  );

  const nextHands: Record<string, ShayebCard[]> = {
    ...game.hands,
    [actorId]: nextActorHand,
  };

  const nextWinnersOrder = [...game.winnersOrder];
  const drawerFinished = nextActorHand.length === 0;
  if (drawerFinished && !nextWinnersOrder.includes(actorId)) {
    nextWinnersOrder.push(actorId);
  }

  const remainingHolders = game.turnOrder.filter(
    (id) => (nextHands[id]?.length ?? 0) > 0 && Boolean(players[id]),
  );

  const matchedPair: [ShayebCard, ShayebCard] = [card1, card2];
  const moveEvent = {
    id: `shmv_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    kind: (game.phase === 'initial-discard' ? 'initial-drop' : 'drop-pair') as
      | 'initial-drop'
      | 'drop-pair',
    drawerId: actorId,
    donorId: actorId,
    matchedPair,
    drawerFinished,
    donorFinished: false,
    timestamp: nowMs,
  };

  const nextLastDrawnCardId =
    game.lastDrawnCardId === id1 || game.lastDrawnCardId === id2
      ? null
      : (game.lastDrawnCardId ?? null);

  if (remainingHolders.length <= 1) {
    return finalizeShayebRound({
      room,
      game,
      hands: nextHands,
      winnersOrder: nextWinnersOrder,
      remainingLoserId: remainingHolders[0] ?? null,
      discardedCount: game.discardedCount + 2,
      lastDiscardedPair: matchedPair,
      lastDrawnCardId: nextLastDrawnCardId,
      lastMove: moveEvent,
      turnCount: game.turnCount + 1,
    });
  }

  if (game.phase === 'initial-discard') {
    const nextReadyIds =
      drawerFinished && !(game.initialReadyIds ?? []).includes(actorId)
        ? [...(game.initialReadyIds ?? []), actorId]
        : (game.initialReadyIds ?? []);

    return {
      shayebGame: {
        ...game,
        hands: nextHands,
        discardedCount: game.discardedCount + 2,
        lastDiscardedPair: matchedPair,
        winnersOrder: nextWinnersOrder,
        initialReadyIds: nextReadyIds,
        lastMove: moveEvent,
      },
      scores: baseScores,
    };
  }

  // During 'playing' ('post-draw'):
  // If the active player emptied their hand, they win their rank & turn advances automatically.
  // Otherwise, STAY in 'post-draw' so they can optionally drop more pairs or click Pass
  // (never revealing via auto-pass whether any hidden pairs remain in hand!).
  if (drawerFinished) {
    const nextTurnId = findNextShayebTurnId(players, game.turnOrder, nextHands, actorId);
    return {
      shayebGame: {
        ...game,
        currentTurnId: nextTurnId,
        turnStage: 'draw',
        lastDrawnCardId: null,
        hands: nextHands,
        discardedCount: game.discardedCount + 2,
        lastDiscardedPair: matchedPair,
        winnersOrder: nextWinnersOrder,
        lastMove: moveEvent,
        turnCount: game.turnCount + 1,
      },
      scores: baseScores,
    };
  }

  return {
    shayebGame: {
      ...game,
      currentTurnId: actorId,
      turnStage: 'post-draw',
      lastDrawnCardId: null,
      hands: nextHands,
      discardedCount: game.discardedCount + 2,
      lastDiscardedPair: matchedPair,
      winnersOrder: nextWinnersOrder,
      lastMove: moveEvent,
    },
    scores: baseScores,
  };
}

/**
 * Active player passes their turn AFTER drawing ('post-draw').
 * Intentionally does NOT block passing if the player still holds pairs —
 * checking for pairs before passing is the player's responsibility!
 */
export function applyShayebPassTurn(
  room: RoomState,
  game: ShayebGameState,
  actorId: string,
  nowMs = Date.now(),
): {
  shayebGame: ShayebGameState;
  scores: Record<string, number>;
} {
  const baseScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing') {
    return { shayebGame: game, scores: baseScores };
  }

  const players = room.players ?? {};
  const activeDrawerId = getActiveShayebTurnPlayerId(players, game);
  if (
    !activeDrawerId ||
    activeDrawerId !== actorId ||
    getEffectiveShayebTurnStage(game, activeDrawerId) !== 'post-draw'
  ) {
    return { shayebGame: game, scores: baseScores };
  }

  const nextTurnId = findNextShayebTurnId(players, game.turnOrder, game.hands, actorId);
  const moveEvent = {
    id: `shmv_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'pass' as const,
    drawerId: actorId,
    donorId: actorId,
    matchedPair: null,
    drawerFinished: false,
    donorFinished: false,
    timestamp: nowMs,
  };

  return {
    shayebGame: {
      ...game,
      currentTurnId: nextTurnId,
      turnStage: 'draw',
      lastDrawnCardId: null,
      lastMove: moveEvent,
      turnCount: game.turnCount + 1,
    },
    scores: baseScores,
  };
}

/**
 * Starts the next round (rounds 2..5) after 'round-results', preserving cumulative matchScores
 * and rotating the dealer one seat forward.
 */
export function applyStartNextShayebRound(
  room: RoomState,
  game: ShayebGameState,
  nowMs = Date.now(),
): {
  shayebGame: ShayebGameState;
} {
  if (game.phase !== 'round-results' || game.roundNumber >= game.totalRounds) {
    return { shayebGame: game };
  }

  return createShayebGamePatch(
    room,
    {
      roundNumber: game.roundNumber + 1,
      totalRounds: game.totalRounds,
      turnOrder: game.turnOrder,
      prevDealerId: game.dealerId,
      matchScores: game.matchScores,
      roundHistory: game.roundHistory,
    },
    nowMs,
  );
}

export function chooseBotShayebDrawIndex(
  game: ShayebGameState,
  botId: string,
  difficulty: BotDifficulty,
  players?: Record<string, Player>,
): number | null {
  if (game.phase !== 'playing') return null;
  const donorId = getShayebDonorPlayerId(game, botId, players);
  if (!donorId) return null;
  const donorHand = game.hands[donorId] ?? [];
  if (donorHand.length === 0) return null;

  if (difficulty === 'easy' || donorHand.length <= 2) {
    return Math.floor(Math.random() * donorHand.length);
  }
  return Math.floor(Math.random() * donorHand.length);
}
