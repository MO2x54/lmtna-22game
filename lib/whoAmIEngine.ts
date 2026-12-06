import {
  DEFAULT_WHO_AM_I_SETTINGS,
  normalizeWhoAmICategoryId,
  WHO_AM_I_CHARACTERS,
} from '../data/whoAmICharacters';
import type {
  BotDifficulty,
  Player,
  RoomState,
  WhoAmIAnswerValue,
  WhoAmICategoryId,
  WhoAmICharacter,
  WhoAmIGameState,
  WhoAmIGuessEntry,
  WhoAmIQuestionEntry,
  WhoAmISettings,
  WhoAmITurnSummary,
} from '../types/game';

export const WHO_AM_I_MIN_PLAYERS = 2;
export const WHO_AM_I_MAX_PLAYERS = 16;
export const WHO_AM_I_MAX_HINTS = 5;
export const WHO_AM_I_MAX_GUESSES = 3;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function normalizeWhoAmIText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingAl(word: string): string {
  return word.startsWith('ال') && word.length > 3 ? word.slice(2) : word;
}

export function isWhoAmIGuessMatch(
  guessText: string,
  character: WhoAmICharacter,
): boolean {
  const normalizedGuess = normalizeWhoAmIText(guessText);
  if (!normalizedGuess || normalizedGuess.length < 2) return false;

  const guessWithoutAl = normalizedGuess
    .split(' ')
    .map(stripLeadingAl)
    .join(' ');

  const candidates = [character.name, ...(character.aliases ?? [])];
  for (const candidate of candidates) {
    const normCand = normalizeWhoAmIText(candidate);
    if (!normCand) continue;
    const candWithoutAl = normCand
      .split(' ')
      .map(stripLeadingAl)
      .join(' ');

    if (
      normalizedGuess === normCand ||
      normalizedGuess === candWithoutAl ||
      guessWithoutAl === normCand ||
      guessWithoutAl === candWithoutAl
    ) {
      return true;
    }
  }
  return false;
}

export function pickNextWhoAmICharacter(
  category: WhoAmICategoryId,
  usedIds: string[],
): { character: WhoAmICharacter; nextUsedIds: string[] } {
  const normCategory = normalizeWhoAmICategoryId(category);
  const pool =
    normCategory === 'all'
      ? WHO_AM_I_CHARACTERS
      : WHO_AM_I_CHARACTERS.filter((c) => c.category === normCategory);

  const safePool = pool.length > 0 ? pool : WHO_AM_I_CHARACTERS;
  const usedSet = new Set(usedIds);
  let available = safePool.filter((c) => !usedSet.has(c.id));

  let baseUsed = [...usedIds];
  if (available.length === 0) {
    // Reset only characters from the current pool so other categories keep anti-repeat history
    const poolIds = new Set(safePool.map((c) => c.id));
    baseUsed = baseUsed.filter((id) => !poolIds.has(id));
    available = [...safePool];
  }

  const shuffled = shuffleArray(available);
  const chosen = shuffled[0];
  return {
    character: chosen,
    nextUsedIds: [...baseUsed, chosen.id],
  };
}

export function buildWhoAmITurnOrder(
  players: Record<string, Player>,
  _hostId: string,
  roundsPerPlayer: number,
): string[] {
  const baseIds = shuffleArray(Object.values(players)).map((p) => p.id);
  const order: string[] = [];
  for (let r = 0; r < roundsPerPlayer; r++) {
    order.push(...baseIds);
  }
  return order;
}

export function createWhoAmIGamePatch(room: RoomState): {
  whoAmISettings: WhoAmISettings;
  whoAmIGame: WhoAmIGameState;
  usedWhoAmICharacterIds: string[];
  scores: Record<string, number>;
} {
  const raw = room.whoAmISettings;
  const roundsPerPlayer =
    typeof raw?.roundsPerPlayer === 'number' && Number.isFinite(raw.roundsPerPlayer)
      ? Math.max(1, Math.min(5, Math.round(raw.roundsPerPlayer)))
      : DEFAULT_WHO_AM_I_SETTINGS.roundsPerPlayer;
  const turnDurationSec =
    typeof raw?.turnDurationSec === 'number' && Number.isFinite(raw.turnDurationSec)
      ? Math.max(15, Math.min(120, Math.round(raw.turnDurationSec)))
      : DEFAULT_WHO_AM_I_SETTINGS.turnDurationSec;
  const speedBonus =
    typeof raw?.speedBonus === 'boolean'
      ? raw.speedBonus
      : (DEFAULT_WHO_AM_I_SETTINGS.speedBonus ?? true);

  const settings: WhoAmISettings = {
    roundsPerPlayer,
    turnDurationSec,
    category: normalizeWhoAmICategoryId(
      raw?.category ?? DEFAULT_WHO_AM_I_SETTINGS.category,
    ),
    speedBonus,
  };

  const turnOrder = buildWhoAmITurnOrder(
    room.players ?? {},
    room.hostId,
    settings.roundsPerPlayer,
  );
  const firstPlayerId = turnOrder[0] ?? room.hostId;
  const picked = pickNextWhoAmICharacter(
    settings.category,
    room.usedWhoAmICharacterIds ?? [],
  );

  const matchScores: Record<string, number> = {};
  const solvedCountByPlayer: Record<string, number> = {};
  const roomScores: Record<string, number> = { ...(room.scores ?? {}) };

  for (const playerId of Object.keys(room.players ?? {})) {
    matchScores[playerId] = 0;
    solvedCountByPlayer[playerId] = 0;
    roomScores[playerId] = roomScores[playerId] ?? 0;
  }

  const now = Date.now();
  const whoAmIGame: WhoAmIGameState = {
    phase: 'playing-turn',
    roundsPerPlayer: settings.roundsPerPlayer,
    turnDurationSec: settings.turnDurationSec,
    speedBonus: settings.speedBonus,
    category: settings.category,
    turnOrder,
    turnIndex: 0,
    activePlayerId: firstPlayerId,
    currentCharacter: picked.character,
    revealedHintsCount: 0,
    guesses: [],
    questions: [],
    turnStartedAt: now,
    turnEndsAt: now + settings.turnDurationSec * 1000,
    turnSummary: null,
    matchScores,
    solvedCountByPlayer,
    usedCharacterIds: picked.nextUsedIds,
    startedAt: now,
  };

  return {
    whoAmISettings: settings,
    whoAmIGame,
    usedWhoAmICharacterIds: picked.nextUsedIds,
    scores: roomScores,
  };
}

export function calculateWhoAmITurnPoints(params: {
  solved: boolean;
  hintsUsed: number;
  wrongGuesses: number;
  elapsedSec: number;
  turnDurationSec: number;
  speedBonus?: boolean;
}): number {
  if (!params.solved) return 0;
  const base = 140;
  const hintPenalty = Math.min(WHO_AM_I_MAX_HINTS, Math.max(0, params.hintsUsed)) * 15;
  const wrongPenalty = Math.max(0, params.wrongGuesses) * 15;
  const remainingSec = Math.max(0, params.turnDurationSec - params.elapsedSec);
  const speedBonus =
    params.speedBonus !== false && params.turnDurationSec > 0
      ? Math.round((remainingSec / params.turnDurationSec) * 40)
      : 0;
  return Math.max(50, base - hintPenalty - wrongPenalty + speedBonus);
}

export function canActorControlWhoAmITurn(
  _room: RoomState,
  game: WhoAmIGameState,
  actorId: string,
): boolean {
  return actorId === game.activePlayerId;
}

export function applyWhoAmIRevealHint(
  room: RoomState,
  game: WhoAmIGameState,
  actorId: string,
): WhoAmIGameState {
  if (game.phase !== 'playing-turn') return game;
  if (!canActorControlWhoAmITurn(room, game, actorId)) return game;
  if (game.revealedHintsCount >= WHO_AM_I_MAX_HINTS) return game;

  return {
    ...game,
    revealedHintsCount: game.revealedHintsCount + 1,
  };
}

export function finalizeWhoAmITurn(
  room: RoomState,
  game: WhoAmIGameState,
  reason: 'guessed' | 'out-of-guesses' | 'timeout' | 'skipped',
  overrides?: {
    guesses?: WhoAmIGuessEntry[];
  },
): {
  whoAmIGame: WhoAmIGameState;
  scores: Record<string, number>;
} {
  const guesses = overrides?.guesses ?? game.guesses;
  const solved = reason === 'guessed';
  const now = Date.now();
  const startedAt = game.turnStartedAt ?? now;
  const elapsedSec = Math.min(
    game.turnDurationSec,
    Math.max(1, Math.round((now - startedAt) / 1000)),
  );
  const wrongGuesses = guesses.filter((g) => !g.isCorrect).length;
  const pointsEarned = calculateWhoAmITurnPoints({
    solved,
    hintsUsed: game.revealedHintsCount,
    wrongGuesses,
    elapsedSec,
    turnDurationSec: game.turnDurationSec,
    speedBonus: game.speedBonus,
  });

  const summary: WhoAmITurnSummary = {
    turnNumber: game.turnIndex + 1,
    playerId: game.activePlayerId,
    characterId: game.currentCharacter.id,
    characterName: game.currentCharacter.name,
    category: game.currentCharacter.category,
    solved,
    reason,
    hintsUsed: game.revealedHintsCount,
    guessesUsed: guesses.length,
    elapsedSec,
    pointsEarned,
  };

  const matchScores: Record<string, number> = { ...game.matchScores };
  matchScores[game.activePlayerId] =
    (matchScores[game.activePlayerId] ?? 0) + pointsEarned;

  const solvedCountByPlayer: Record<string, number> = {
    ...game.solvedCountByPlayer,
  };
  if (solved) {
    solvedCountByPlayer[game.activePlayerId] =
      (solvedCountByPlayer[game.activePlayerId] ?? 0) + 1;
  }

  const nextScores: Record<string, number> = { ...(room.scores ?? {}) };
  if (pointsEarned > 0) {
    nextScores[game.activePlayerId] =
      (nextScores[game.activePlayerId] ?? 0) + pointsEarned;
  }

  return {
    whoAmIGame: {
      ...game,
      phase: 'turn-summary',
      guesses,
      turnEndsAt: null,
      turnSummary: summary,
      matchScores,
      solvedCountByPlayer,
    },
    scores: nextScores,
  };
}

export function applyWhoAmIGuess(
  room: RoomState,
  game: WhoAmIGameState,
  actorId: string,
  guessText: string,
): {
  outcome: 'correct' | 'wrong' | 'ignored';
  whoAmIGame: WhoAmIGameState;
  scores: Record<string, number>;
} {
  const roomScores = { ...(room.scores ?? {}) };
  if (game.phase !== 'playing-turn') {
    return { outcome: 'ignored', whoAmIGame: game, scores: roomScores };
  }
  if (!canActorControlWhoAmITurn(room, game, actorId)) {
    return { outcome: 'ignored', whoAmIGame: game, scores: roomScores };
  }

  const trimmed = guessText.trim();
  if (!trimmed || game.guesses.length >= WHO_AM_I_MAX_GUESSES) {
    return { outcome: 'ignored', whoAmIGame: game, scores: roomScores };
  }

  const isCorrect = isWhoAmIGuessMatch(trimmed, game.currentCharacter);
  const entry: WhoAmIGuessEntry = {
    id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    playerId: game.activePlayerId,
    text: trimmed.slice(0, 60),
    isCorrect,
    attemptNumber: game.guesses.length + 1,
    createdAt: Date.now(),
  };

  const nextGuesses = [...game.guesses, entry];

  if (isCorrect) {
    const finalized = finalizeWhoAmITurn(room, game, 'guessed', {
      guesses: nextGuesses,
    });
    return {
      outcome: 'correct',
      whoAmIGame: finalized.whoAmIGame,
      scores: finalized.scores,
    };
  }

  if (nextGuesses.length >= WHO_AM_I_MAX_GUESSES) {
    const finalized = finalizeWhoAmITurn(room, game, 'out-of-guesses', {
      guesses: nextGuesses,
    });
    return {
      outcome: 'wrong',
      whoAmIGame: finalized.whoAmIGame,
      scores: finalized.scores,
    };
  }

  return {
    outcome: 'wrong',
    whoAmIGame: {
      ...game,
      guesses: nextGuesses,
    },
    scores: roomScores,
  };
}

export function applyWhoAmIAskQuestion(
  room: RoomState,
  game: WhoAmIGameState,
  actorId: string,
  questionText: string,
): WhoAmIGameState {
  if (game.phase !== 'playing-turn') return game;
  if (!canActorControlWhoAmITurn(room, game, actorId)) return game;
  const trimmed = questionText.trim();
  if (!trimmed) return game;
  if (game.questions.length >= 12) return game;

  const entry: WhoAmIQuestionEntry = {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    askedById: game.activePlayerId,
    text: trimmed.slice(0, 90),
    replies: {},
    createdAt: Date.now(),
  };

  return {
    ...game,
    questions: [...game.questions, entry],
  };
}

export function applyWhoAmIAnswerQuestion(
  room: RoomState,
  game: WhoAmIGameState,
  responderId: string,
  questionId: string,
  answer: WhoAmIAnswerValue,
): WhoAmIGameState {
  if (game.phase !== 'playing-turn') return game;
  if (!room.players?.[responderId] || responderId === game.activePlayerId) {
    return game;
  }

  const qIndex = game.questions.findIndex((q) => q.id === questionId);
  if (qIndex === -1) return game;

  const target = game.questions[qIndex];
  const nextQuestions = [...game.questions];
  nextQuestions[qIndex] = {
    ...target,
    replies: {
      ...(target.replies ?? {}),
      [responderId]: answer,
    },
  };

  return {
    ...game,
    questions: nextQuestions,
  };
}

export function advanceWhoAmITurn(
  room: RoomState,
  game: WhoAmIGameState,
): {
  whoAmIGame: WhoAmIGameState;
  usedWhoAmICharacterIds: string[];
} {
  if (game.phase !== 'turn-summary') {
    return {
      whoAmIGame: game,
      usedWhoAmICharacterIds: game.usedCharacterIds,
    };
  }

  const players = room.players ?? {};
  // Find next turn index whose player is still in the room (disconnect-safe)
  let nextIndex = game.turnIndex + 1;
  while (
    nextIndex < game.turnOrder.length &&
    !players[game.turnOrder[nextIndex]]
  ) {
    nextIndex++;
  }

  if (nextIndex >= game.turnOrder.length || Object.keys(players).length === 0) {
    return {
      whoAmIGame: {
        ...game,
        phase: 'final-results',
        turnEndsAt: null,
      },
      usedWhoAmICharacterIds: game.usedCharacterIds,
    };
  }

  const nextActivePlayerId = game.turnOrder[nextIndex];
  const picked = pickNextWhoAmICharacter(game.category, game.usedCharacterIds);
  const now = Date.now();

  return {
    whoAmIGame: {
      ...game,
      phase: 'playing-turn',
      turnIndex: nextIndex,
      activePlayerId: nextActivePlayerId,
      currentCharacter: picked.character,
      revealedHintsCount: 0,
      guesses: [],
      questions: [],
      turnStartedAt: now,
      turnEndsAt: now + game.turnDurationSec * 1000,
      turnSummary: null,
      usedCharacterIds: picked.nextUsedIds,
    },
    usedWhoAmICharacterIds: picked.nextUsedIds,
  };
}

// ============================================================================
// Bot AI Helpers for "من أنا؟"
// ============================================================================

export function answerWhoAmIQuestionByBot(
  character: WhoAmICharacter,
  questionText: string,
): WhoAmIAnswerValue {
  const q = normalizeWhoAmIText(questionText);
  const traits = character.traits ?? {};

  if (q.includes('انسان') || q.includes('بشر') || q.includes('شخص')) {
    if (typeof traits.isHuman === 'boolean') return traits.isHuman ? 'yes' : 'no';
  }
  if (q.includes('حقيقي') || q.includes('واقعي')) {
    if (typeof traits.isReal === 'boolean') return traits.isReal ? 'yes' : 'no';
  }
  if (q.includes('حياه') || q.includes('عايش') || q.includes('حي')) {
    if (traits.isReal === false) return 'no';
    if (typeof traits.isLiving === 'boolean') return traits.isLiving ? 'yes' : 'no';
  }
  if (q.includes('عربي') || q.includes('العرب')) {
    if (typeof traits.isArab === 'boolean') return traits.isArab ? 'yes' : 'no';
  }
  if (q.includes('خيال') || q.includes('كرتون') || q.includes('انمي') || q.includes('العاب')) {
    if (typeof traits.isFictional === 'boolean') {
      return traits.isFictional ? 'yes' : 'no';
    }
    return character.category === 'games-characters' ? 'yes' : 'no';
  }
  if (q.includes('رياضي') || q.includes('كره') || q.includes('لاعب')) {
    if (typeof traits.isAthlete === 'boolean') return traits.isAthlete ? 'yes' : 'no';
    return character.category === 'sports' ? 'yes' : 'no';
  }
  if (q.includes('عالم') || q.includes('علوم') || q.includes('مخترع')) {
    if (typeof traits.isScientist === 'boolean') {
      return traits.isScientist ? 'yes' : 'no';
    }
  }
  if (q.includes('فنان') || q.includes('مطرب') || q.includes('مغني')) {
    if (typeof traits.isArtist === 'boolean') return traits.isArtist ? 'yes' : 'no';
  }
  if (q.includes('حيوان') || q.includes('طائر') || q.includes('بحري')) {
    if (typeof traits.isAnimal === 'boolean') return traits.isAnimal ? 'yes' : 'no';
    return character.category === 'nature-animals' ? 'yes' : 'no';
  }
  if (q.includes('جماد') || q.includes('مكان') || q.includes('معلم') || q.includes('شي')) {
    if (typeof traits.isObjectOrPlace === 'boolean') {
      return traits.isObjectOrPlace ? 'yes' : 'no';
    }
    return character.category === 'geography-places' ||
      character.category === 'culture-oddities'
      ? 'yes'
      : 'no';
  }
  if (q.includes('رجل') || q.includes('ذكر')) {
    if (typeof traits.isMale === 'boolean') return traits.isMale ? 'yes' : 'no';
  }

  return 'maybe';
}

export function chooseWhoAmIBotStep(
  game: WhoAmIGameState,
  difficulty: BotDifficulty,
):
  | { type: 'reveal-hint' }
  | { type: 'guess'; text: string } {
  const hintsCount = game.revealedHintsCount;
  const guessesCount = game.guesses.length;

  // Minimum hints a bot likes to read before its first guess
  const minHintsBeforeGuess =
    difficulty === 'hard' ? 1 : difficulty === 'medium' ? 2 : 3;

  if (
    hintsCount < minHintsBeforeGuess &&
    hintsCount < WHO_AM_I_MAX_HINTS
  ) {
    return { type: 'reveal-hint' };
  }

  // Decide whether to reveal one more hint or attempt a guess
  const guessProbability =
    difficulty === 'hard' ? 0.72 : difficulty === 'medium' ? 0.56 : 0.42;

  if (
    hintsCount < WHO_AM_I_MAX_HINTS &&
    guessesCount === 0 &&
    Math.random() > guessProbability
  ) {
    return { type: 'reveal-hint' };
  }

  // Determine if the guess is accurate based on difficulty + how many hints are revealed
  const baseAccuracy =
    difficulty === 'hard'
      ? 0.72 + hintsCount * 0.06
      : difficulty === 'medium'
        ? 0.44 + hintsCount * 0.1
        : 0.22 + hintsCount * 0.08;

  const hitChance = Math.min(0.96, baseAccuracy);
  if (Math.random() <= hitChance) {
    return { type: 'guess', text: game.currentCharacter.name };
  }

  // Pick a plausible wrong guess from the same category that hasn't been guessed yet
  const alreadyGuessed = new Set(
    game.guesses.map((g) => normalizeWhoAmIText(g.text)),
  );
  const decoys = WHO_AM_I_CHARACTERS.filter(
    (c) =>
      c.id !== game.currentCharacter.id &&
      c.category === game.currentCharacter.category &&
      !alreadyGuessed.has(normalizeWhoAmIText(c.name)),
  );
  const fallbackDecoys =
    decoys.length > 0
      ? decoys
      : WHO_AM_I_CHARACTERS.filter(
          (c) =>
            c.id !== game.currentCharacter.id &&
            !alreadyGuessed.has(normalizeWhoAmIText(c.name)),
        );

  if (fallbackDecoys.length > 0) {
    const decoy =
      fallbackDecoys[Math.floor(Math.random() * fallbackDecoys.length)];
    return { type: 'guess', text: decoy.name };
  }

  return { type: 'guess', text: game.currentCharacter.name };
}
