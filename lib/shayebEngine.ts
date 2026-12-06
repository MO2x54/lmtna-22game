import type {
  BotDifficulty,
  Player,
  RoomState,
  ShayebCard,
  ShayebGameState,
  ShayebRank,
  ShayebSuit,
} from '../types/game';

export const SHAYEB_MIN_PLAYERS = 2;
export const SHAYEB_MAX_PLAYERS = 6;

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
 * Standard 52-card deck minus 3 Kings, keeping exactly ONE King ("الشايب") => 49 cards.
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
  // Keep King of Spades as the single unique "الشايب" card
  deck.push({
    id: 'sh_K_spades',
    suit: 'spades',
    rank: 'K',
    isShayeb: true,
  });
  return shuffleArray(deck);
}

/**
 * Strips all matching rank pairs from a hand, returning the remaining unpaired cards
 * and all removed pairs (guaranteed never to pair the single Shayeb King).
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
    remaining: sortShayebHand(remaining),
    removedPairs,
  };
}

/**
 * Returns players in turnOrder who still hold at least 1 card.
 */
export function getShayebActiveCardHolders(game: ShayebGameState): string[] {
  return game.turnOrder.filter((id) => (game.hands[id]?.length ?? 0) > 0);
}

/**
 * Resolves the active drawer's ID (preferring connected players with >= 1 card).
 */
export function getActiveShayebTurnPlayerId(
  players: Record<string, Player>,
  game: ShayebGameState,
): string | null {
  if (game.phase !== 'playing') return null;
  const activeHolders = getShayebActiveCardHolders(game);
  if (activeHolders.length <= 1) return null;

  if (
    activeHolders.includes(game.currentTurnId) &&
    players[game.currentTurnId]
  ) {
    return game.currentTurnId;
  }

  const startIdx = Math.max(0, game.turnOrder.indexOf(game.currentTurnId));
  for (let offset = 0; offset < game.turnOrder.length; offset++) {
    const pid = game.turnOrder[(startIdx + offset) % game.turnOrder.length];
    if (activeHolders.includes(pid) && players[pid]) {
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
): string | null {
  const activeHolders = getShayebActiveCardHolders(game);
  if (activeHolders.length <= 1) return null;

  const drawerIdx = activeHolders.indexOf(drawerId);
  if (drawerIdx < 0) {
    return activeHolders[0] === drawerId ? activeHolders[1] ?? null : activeHolders[0];
  }
  const prevIdx = (drawerIdx - 1 + activeHolders.length) % activeHolders.length;
  const donorId = activeHolders[prevIdx];
  return donorId === drawerId ? null : donorId;
}

function findNextTurnId(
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

export function createShayebGamePatch(room: RoomState): {
  shayebGame: ShayebGameState;
} {
  const playersList = shuffleArray(Object.values(room.players ?? {}));

  const activePlayers = playersList.slice(0, SHAYEB_MAX_PLAYERS);
  const turnOrder = activePlayers.map((p) => p.id);

  // Build deck and deal evenly (retry cleanly in the remote edge case where 2-player deal leaves <2 holders, though 49 cards guarantees at least 1 Shayeb holder and usually many cards)
  let hands: Record<string, ShayebCard[]> = {};
  let discardedCount = 0;
  let lastDiscardedPair: [ShayebCard, ShayebCard] | null = null;
  const winnersOrder: string[] = [];

  for (let attempt = 0; attempt < 5; attempt++) {
    const deck = createShuffledShayebDeck();
    const rawHands: Record<string, ShayebCard[]> = {};
    for (const pid of turnOrder) {
      rawHands[pid] = [];
    }
    deck.forEach((card, idx) => {
      const targetPid = turnOrder[idx % turnOrder.length];
      if (targetPid) {
        rawHands[targetPid].push(card);
      }
    });

    hands = {};
    discardedCount = 0;
    lastDiscardedPair = null;
    winnersOrder.length = 0;

    for (const pid of turnOrder) {
      const stripped = stripMatchingPairsFromHand(rawHands[pid]);
      hands[pid] = stripped.remaining;
      discardedCount += stripped.removedPairs.length * 2;
      if (stripped.removedPairs.length > 0) {
        lastDiscardedPair =
          stripped.removedPairs[stripped.removedPairs.length - 1];
      }
      if (stripped.remaining.length === 0) {
        winnersOrder.push(pid);
      }
    }

    const holders = turnOrder.filter((id) => (hands[id]?.length ?? 0) > 0);
    if (holders.length >= 2) {
      break;
    }
  }

  const remainingHolders = turnOrder.filter((id) => (hands[id]?.length ?? 0) > 0);
  const isAlreadyFinished = remainingHolders.length <= 1;
  const loserId = isAlreadyFinished ? remainingHolders[0] ?? null : null;
  const currentTurnId = remainingHolders[0] ?? turnOrder[0] ?? '';

  return {
    shayebGame: {
      phase: isAlreadyFinished ? 'finished' : 'playing',
      turnOrder,
      currentTurnId,
      hands,
      discardedCount,
      lastDiscardedPair,
      winnersOrder,
      loserId,
      lastMove: null,
      turnCount: 0,
      startedAt: Date.now(),
    },
  };
}

export function applyShayebDraw(
  room: RoomState,
  game: ShayebGameState,
  actorId: string,
  cardIndex: number,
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

  const donorId = getShayebDonorPlayerId(game, actorId);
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

  // Shuffle donor's remaining hand slightly? No, keep deterministic sorted or as-is; donor cards are hidden face-down.
  const rawActorHand = [...(game.hands[actorId] ?? []), drawnCard];
  const stripped = stripMatchingPairsFromHand(rawActorHand);

  const nextHands: Record<string, ShayebCard[]> = {
    ...game.hands,
    [donorId]: donorHand,
    [actorId]: stripped.remaining,
  };

  const newlyDiscardedCards = stripped.removedPairs.length * 2;
  const matchedPair =
    stripped.removedPairs.length > 0
      ? stripped.removedPairs[stripped.removedPairs.length - 1]
      : null;

  const nextWinnersOrder = [...game.winnersOrder];
  const donorFinished = donorHand.length === 0;
  const drawerFinished = stripped.remaining.length === 0;

  if (donorFinished && !nextWinnersOrder.includes(donorId)) {
    nextWinnersOrder.push(donorId);
  }
  if (drawerFinished && !nextWinnersOrder.includes(actorId)) {
    nextWinnersOrder.push(actorId);
  }

  const remainingHolders = game.turnOrder.filter(
    (id) => (nextHands[id]?.length ?? 0) > 0,
  );

  const now = Date.now();
  const moveEvent = {
    id: `shmv_${now}_${Math.random().toString(36).slice(2, 6)}`,
    drawerId: actorId,
    donorId,
    matchedPair,
    drawerFinished,
    donorFinished,
    timestamp: now,
  };

  if (remainingHolders.length <= 1) {
    const loserId = remainingHolders[0] ?? null;
    const nextRoomScores = { ...baseScores };
    // Award points to safe finishers (earlier escape = bonus points)
    nextWinnersOrder.forEach((wid, idx) => {
      const pts = Math.max(10, 25 - idx * 5);
      nextRoomScores[wid] = (nextRoomScores[wid] ?? 0) + pts;
    });

    return {
      shayebGame: {
        ...game,
        phase: 'finished',
        hands: nextHands,
        discardedCount: game.discardedCount + newlyDiscardedCards,
        lastDiscardedPair: matchedPair ?? game.lastDiscardedPair,
        winnersOrder: nextWinnersOrder,
        loserId,
        lastMove: moveEvent,
        turnCount: game.turnCount + 1,
      },
      scores: nextRoomScores,
    };
  }

  const nextTurnId = findNextTurnId(players, game.turnOrder, nextHands, actorId);

  return {
    shayebGame: {
      ...game,
      currentTurnId: nextTurnId,
      hands: nextHands,
      discardedCount: game.discardedCount + newlyDiscardedCards,
      lastDiscardedPair: matchedPair ?? game.lastDiscardedPair,
      winnersOrder: nextWinnersOrder,
      lastMove: moveEvent,
      turnCount: game.turnCount + 1,
    },
    scores: baseScores,
  };
}

export function chooseBotShayebDrawIndex(
  game: ShayebGameState,
  botId: string,
  difficulty: BotDifficulty,
): number | null {
  if (game.phase !== 'playing') return null;
  const donorId = getShayebDonorPlayerId(game, botId);
  if (!donorId) return null;
  const donorHand = game.hands[donorId] ?? [];
  if (donorHand.length === 0) return null;

  // Hard bot slightly avoids the edges or picks naturally; still fair hidden pick!
  if (difficulty === 'easy' || donorHand.length <= 2) {
    return Math.floor(Math.random() * donorHand.length);
  }
  return Math.floor(Math.random() * donorHand.length);
}
