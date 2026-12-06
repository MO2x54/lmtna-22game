import { normalizeSharedQuizCategoryId } from '../data/quizCategories';
import {
  DEFAULT_BUZZER_SETTINGS,
  pickTriviaQuestionDeck,
  TRIVIA_QUESTIONS,
} from '../data/triviaQuestions';
import type {
  BotDifficulty,
  BuzzerAnswerDurationOption,
  BuzzerAttemptEntry,
  BuzzerGameState,
  BuzzerRoundsOption,
  BuzzerSettings,
  Player,
  RoomState,
  TriviaQuestion,
} from '../types/game';

export const BUZZER_MIN_PLAYERS = 2;
export const BUZZER_MAX_PLAYERS = 16;

export const BUZZER_OPEN_DURATION_SEC = 18;
export const BUZZER_STEAL_OPEN_DURATION_SEC = 14;

export const BUZZER_CORRECT_BASE_POINTS = 120;
export const BUZZER_STEAL_BASE_POINTS = 150;
export const BUZZER_MAX_SPEED_BONUS = 30;
export const BUZZER_WRONG_PENALTY = 35;

/** Minimum reading window (ms) before bots are allowed to slam the buzzer */
export const BUZZER_BOT_MIN_READ_MS_HARD = 1750;
export const BUZZER_BOT_MIN_READ_MS_MEDIUM = 2600;
export const BUZZER_BOT_MIN_READ_MS_EASY = 3800;

export function getActiveBuzzerPlayerIds(players: Record<string, Player>): string[] {
  return Object.values(players)
    .sort((a, b) => a.joinedAt - b.joinedAt)
    .map((p) => p.id);
}

export function getEligibleBuzzerPlayerIds(
  players: Record<string, Player>,
  lockedOutPlayerIds: Record<string, boolean>,
): string[] {
  return getActiveBuzzerPlayerIds(players).filter((id) => !lockedOutPlayerIds[id]);
}

export function createBuzzerGamePatch(room: RoomState): {
  buzzerSettings: BuzzerSettings;
  buzzerGame: BuzzerGameState;
  usedBuzzerQuestionIds: string[];
  scores: Record<string, number>;
} {
  const players = room.players ?? {};
  const playerIds = getActiveBuzzerPlayerIds(players);
  if (playerIds.length < BUZZER_MIN_PLAYERS) {
    throw new Error(`تحتاج لعبة الجرس إلى ${BUZZER_MIN_PLAYERS} لاعبين على الأقل.`);
  }

  const raw = room.buzzerSettings ?? DEFAULT_BUZZER_SETTINGS;
  const totalRounds: BuzzerRoundsOption =
    typeof raw.totalRounds === 'number' && Number.isFinite(raw.totalRounds)
      ? Math.max(5, Math.min(50, Math.round(raw.totalRounds)))
      : DEFAULT_BUZZER_SETTINGS.totalRounds;
  const answerDurationSec: BuzzerAnswerDurationOption =
    typeof raw.answerDurationSec === 'number' &&
    Number.isFinite(raw.answerDurationSec)
      ? Math.max(8, Math.min(60, Math.round(raw.answerDurationSec)))
      : DEFAULT_BUZZER_SETTINGS.answerDurationSec;
  const speedBonus = typeof raw.speedBonus === 'boolean' ? raw.speedBonus : true;
  const category = normalizeSharedQuizCategoryId(raw.category);
  const settings: BuzzerSettings = {
    totalRounds,
    answerDurationSec,
    category,
    speedBonus,
  };

  const { deck, nextUsedIds } = pickTriviaQuestionDeck(
    category,
    totalRounds,
    room.usedBuzzerQuestionIds ?? [],
  );
  const safeDeck = deck.length > 0 ? deck : [TRIVIA_QUESTIONS[0]];
  const firstQuestion = safeDeck[0];

  const now = Date.now();
  const matchScores: Record<string, number> = {};
  const correctBuzzes: Record<string, number> = {};
  const stealsCount: Record<string, number> = {};
  const scores: Record<string, number> = { ...(room.scores ?? {}) };

  for (const id of playerIds) {
    matchScores[id] = 0;
    correctBuzzes[id] = 0;
    stealsCount[id] = 0;
    if (typeof scores[id] !== 'number') scores[id] = 0;
  }

  return {
    buzzerSettings: settings,
    buzzerGame: {
      roundNumber: 1,
      totalRounds: safeDeck.length,
      answerDurationSec,
      category,
      speedBonus,
      phase: 'open-buzz',
      questionDeck: safeDeck,
      currentQuestion: firstQuestion,
      activeBuzzerId: null,
      lockedOutPlayerIds: {},
      isStealOpportunity: false,
      buzzOpenedAt: now,
      buzzEndsAt: now + BUZZER_OPEN_DURATION_SEC * 1000,
      answerStartedAt: null,
      answerEndsAt: null,
      attempts: [],
      roundSummary: null,
      matchScores,
      correctBuzzes,
      stealsCount,
      startedAt: now,
    },
    usedBuzzerQuestionIds: nextUsedIds,
    scores,
  };
}

function aggregateRoundPointsDelta(
  attempts: BuzzerAttemptEntry[],
): Record<string, number> {
  const delta: Record<string, number> = {};
  for (const a of attempts) {
    delta[a.playerId] = (delta[a.playerId] ?? 0) + a.pointsDelta;
  }
  return delta;
}

function finalizeBuzzerRound(
  game: BuzzerGameState,
  attempts: BuzzerAttemptEntry[],
  matchScores: Record<string, number>,
  correctBuzzes: Record<string, number>,
  stealsCount: Record<string, number>,
  winnerId: string | null,
  wasSteal: boolean,
  reason: 'answered' | 'all-missed' | 'timeout',
): BuzzerGameState {
  const q = game.currentQuestion;
  const correctOptionText = q.options[q.correctIndex] ?? q.options[0] ?? '';

  return {
    ...game,
    phase: 'round-results',
    activeBuzzerId: null,
    buzzEndsAt: null,
    answerStartedAt: null,
    answerEndsAt: null,
    attempts,
    matchScores,
    correctBuzzes,
    stealsCount,
    roundSummary: {
      roundNumber: game.roundNumber,
      correctIndex: q.correctIndex,
      correctOptionText,
      explanation: q.explanation,
      winnerId,
      wasSteal,
      reason,
      attempts,
      pointsDelta: aggregateRoundPointsDelta(attempts),
    },
  };
}

/**
 * Atomically claims the buzzer for the first eligible player who clicks.
 */
export function applyBuzzerPress(
  room: RoomState,
  game: BuzzerGameState,
  playerId: string,
): { claimed: boolean; buzzerGame: BuzzerGameState } {
  if (game.phase !== 'open-buzz') return { claimed: false, buzzerGame: game };
  if (game.activeBuzzerId) return { claimed: false, buzzerGame: game };
  const players = room.players ?? {};
  if (!players[playerId]) return { claimed: false, buzzerGame: game };
  if (game.lockedOutPlayerIds?.[playerId]) return { claimed: false, buzzerGame: game };

  const now = Date.now();
  return {
    claimed: true,
    buzzerGame: {
      ...game,
      phase: 'answering',
      activeBuzzerId: playerId,
      buzzEndsAt: null,
      answerStartedAt: now,
      answerEndsAt: now + game.answerDurationSec * 1000,
    },
  };
}

export function applyBuzzerAnswer(
  room: RoomState,
  game: BuzzerGameState,
  playerId: string,
  optionIndex: number,
): { buzzerGame: BuzzerGameState; scores: Record<string, number> } {
  const players = room.players ?? {};
  const roomScores: Record<string, number> = { ...(room.scores ?? {}) };

  if (game.phase !== 'answering' || game.activeBuzzerId !== playerId) {
    return { buzzerGame: game, scores: roomScores };
  }
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) {
    return { buzzerGame: game, scores: roomScores };
  }

  const now = Date.now();
  const isCorrect = optionIndex === game.currentQuestion.correctIndex;
  const isSteal = Boolean(game.isStealOpportunity);

  const nextMatchScores: Record<string, number> = { ...(game.matchScores ?? {}) };
  const nextCorrectBuzzes: Record<string, number> = { ...(game.correctBuzzes ?? {}) };
  const nextStealsCount: Record<string, number> = { ...(game.stealsCount ?? {}) };

  if (isCorrect) {
    const durationMs = Math.max(1000, game.answerDurationSec * 1000);
    const elapsedMs = game.answerStartedAt
      ? Math.max(200, Math.min(durationMs, now - game.answerStartedAt))
      : durationMs * 0.5;
    const speedBonus =
      game.speedBonus !== false
        ? Math.round(
            Math.max(0, 1 - elapsedMs / durationMs) * BUZZER_MAX_SPEED_BONUS,
          )
        : 0;
    const pointsGain =
      (isSteal ? BUZZER_STEAL_BASE_POINTS : BUZZER_CORRECT_BASE_POINTS) + speedBonus;

    nextMatchScores[playerId] = (nextMatchScores[playerId] ?? 0) + pointsGain;
    roomScores[playerId] = (roomScores[playerId] ?? 0) + pointsGain;
    nextCorrectBuzzes[playerId] = (nextCorrectBuzzes[playerId] ?? 0) + 1;
    if (isSteal) {
      nextStealsCount[playerId] = (nextStealsCount[playerId] ?? 0) + 1;
    }

    const attempt: BuzzerAttemptEntry = {
      id: `bz_${now}_${Math.random().toString(36).slice(2, 6)}`,
      playerId,
      optionIndex,
      outcome: 'correct',
      isSteal,
      pointsDelta: pointsGain,
      createdAt: now,
    };

    const nextAttempts = [...(game.attempts ?? []), attempt];
    return {
      buzzerGame: finalizeBuzzerRound(
        game,
        nextAttempts,
        nextMatchScores,
        nextCorrectBuzzes,
        nextStealsCount,
        playerId,
        isSteal,
        'answered',
      ),
      scores: roomScores,
    };
  }

  // Wrong answer -> penalty, lock out this player, reopen buzzer if others remain
  const penalty = BUZZER_WRONG_PENALTY;
  nextMatchScores[playerId] = (nextMatchScores[playerId] ?? 0) - penalty;
  roomScores[playerId] = Math.max(0, (roomScores[playerId] ?? 0) - penalty);

  const attempt: BuzzerAttemptEntry = {
    id: `bz_${now}_${Math.random().toString(36).slice(2, 6)}`,
    playerId,
    optionIndex,
    outcome: 'wrong',
    isSteal,
    pointsDelta: -penalty,
    createdAt: now,
  };
  const nextAttempts = [...(game.attempts ?? []), attempt];
  const nextLockedOut: Record<string, boolean> = {
    ...(game.lockedOutPlayerIds ?? {}),
    [playerId]: true,
  };

  const remainingEligible = getEligibleBuzzerPlayerIds(players, nextLockedOut);
  if (remainingEligible.length === 0) {
    return {
      buzzerGame: finalizeBuzzerRound(
        { ...game, lockedOutPlayerIds: nextLockedOut },
        nextAttempts,
        nextMatchScores,
        nextCorrectBuzzes,
        nextStealsCount,
        null,
        false,
        'all-missed',
      ),
      scores: roomScores,
    };
  }

  // Reopen buzzer for steal!
  return {
    buzzerGame: {
      ...game,
      phase: 'open-buzz',
      activeBuzzerId: null,
      lockedOutPlayerIds: nextLockedOut,
      isStealOpportunity: true,
      buzzOpenedAt: now,
      buzzEndsAt: now + BUZZER_STEAL_OPEN_DURATION_SEC * 1000,
      answerStartedAt: null,
      answerEndsAt: null,
      attempts: nextAttempts,
      matchScores: nextMatchScores,
      correctBuzzes: nextCorrectBuzzes,
      stealsCount: nextStealsCount,
    },
    scores: roomScores,
  };
}

/**
 * Handles timeout either during 'open-buzz' (nobody buzzed in time)
 * OR during 'answering' (the buzzer holder ran out of time).
 */
export function applyBuzzerTimeout(
  room: RoomState,
  game: BuzzerGameState,
  forceOpenTimeout = false,
): { buzzerGame: BuzzerGameState; scores: Record<string, number> } {
  const players = room.players ?? {};
  const roomScores: Record<string, number> = { ...(room.scores ?? {}) };
  const now = Date.now();

  if (game.phase === 'open-buzz') {
    if (!forceOpenTimeout && game.buzzEndsAt && now + 350 < game.buzzEndsAt) {
      return { buzzerGame: game, scores: roomScores };
    }
    return {
      buzzerGame: finalizeBuzzerRound(
        game,
        game.attempts ?? [],
        { ...(game.matchScores ?? {}) },
        { ...(game.correctBuzzes ?? {}) },
        { ...(game.stealsCount ?? {}) },
        null,
        false,
        'timeout',
      ),
      scores: roomScores,
    };
  }

  if (game.phase === 'answering' && game.activeBuzzerId) {
    if (!forceOpenTimeout && game.answerEndsAt && now + 350 < game.answerEndsAt) {
      return { buzzerGame: game, scores: roomScores };
    }
    const playerId = game.activeBuzzerId;
    const isSteal = Boolean(game.isStealOpportunity);
    const penalty = BUZZER_WRONG_PENALTY;

    const nextMatchScores: Record<string, number> = { ...(game.matchScores ?? {}) };
    nextMatchScores[playerId] = (nextMatchScores[playerId] ?? 0) - penalty;
    roomScores[playerId] = Math.max(0, (roomScores[playerId] ?? 0) - penalty);

    const attempt: BuzzerAttemptEntry = {
      id: `bz_${now}_${Math.random().toString(36).slice(2, 6)}`,
      playerId,
      optionIndex: null,
      outcome: 'timeout',
      isSteal,
      pointsDelta: -penalty,
      createdAt: now,
    };
    const nextAttempts = [...(game.attempts ?? []), attempt];
    const nextLockedOut: Record<string, boolean> = {
      ...(game.lockedOutPlayerIds ?? {}),
      [playerId]: true,
    };

    const remainingEligible = getEligibleBuzzerPlayerIds(players, nextLockedOut);
    if (remainingEligible.length === 0) {
      return {
        buzzerGame: finalizeBuzzerRound(
          { ...game, lockedOutPlayerIds: nextLockedOut },
          nextAttempts,
          nextMatchScores,
          { ...(game.correctBuzzes ?? {}) },
          { ...(game.stealsCount ?? {}) },
          null,
          false,
          'all-missed',
        ),
        scores: roomScores,
      };
    }

    return {
      buzzerGame: {
        ...game,
        phase: 'open-buzz',
        activeBuzzerId: null,
        lockedOutPlayerIds: nextLockedOut,
        isStealOpportunity: true,
        buzzOpenedAt: now,
        buzzEndsAt: now + BUZZER_STEAL_OPEN_DURATION_SEC * 1000,
        answerStartedAt: null,
        answerEndsAt: null,
        attempts: nextAttempts,
        matchScores: nextMatchScores,
      },
      scores: roomScores,
    };
  }

  return { buzzerGame: game, scores: roomScores };
}

export function applyNextBuzzerRound(game: BuzzerGameState): BuzzerGameState {
  if (game.phase !== 'round-results') return game;

  const nextRoundNum = game.roundNumber + 1;
  if (nextRoundNum > game.totalRounds || !game.questionDeck[nextRoundNum - 1]) {
    return {
      ...game,
      phase: 'final-results',
      activeBuzzerId: null,
      buzzEndsAt: null,
      answerStartedAt: null,
      answerEndsAt: null,
    };
  }

  const nextQuestion = game.questionDeck[nextRoundNum - 1];
  const now = Date.now();

  return {
    ...game,
    roundNumber: nextRoundNum,
    phase: 'open-buzz',
    currentQuestion: nextQuestion,
    activeBuzzerId: null,
    lockedOutPlayerIds: {},
    isStealOpportunity: false,
    buzzOpenedAt: now,
    buzzEndsAt: now + BUZZER_OPEN_DURATION_SEC * 1000,
    answerStartedAt: null,
    answerEndsAt: null,
    attempts: [],
    roundSummary: null,
  };
}

export function recoverBuzzerAfterPlayerRemoval(
  roomAfterRemoval: RoomState,
  game: BuzzerGameState,
  removedPlayerId: string,
): { buzzerGame: BuzzerGameState; scores?: Record<string, number> } | null {
  const players = roomAfterRemoval.players ?? {};
  const activeIds = Object.keys(players);
  if (activeIds.length === 0) return null;

  if (game.phase === 'answering' && game.activeBuzzerId === removedPlayerId) {
    const now = Date.now();
    const attempt: BuzzerAttemptEntry = {
      id: `bz_${now}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: removedPlayerId,
      optionIndex: null,
      outcome: 'left',
      isSteal: Boolean(game.isStealOpportunity),
      pointsDelta: 0,
      createdAt: now,
    };
    const nextAttempts = [...(game.attempts ?? []), attempt];
    const nextLockedOut: Record<string, boolean> = {
      ...(game.lockedOutPlayerIds ?? {}),
      [removedPlayerId]: true,
    };
    const remainingEligible = getEligibleBuzzerPlayerIds(players, nextLockedOut);
    if (remainingEligible.length === 0) {
      return {
        buzzerGame: finalizeBuzzerRound(
          { ...game, lockedOutPlayerIds: nextLockedOut },
          nextAttempts,
          { ...(game.matchScores ?? {}) },
          { ...(game.correctBuzzes ?? {}) },
          { ...(game.stealsCount ?? {}) },
          null,
          false,
          'all-missed',
        ),
      };
    }
    return {
      buzzerGame: {
        ...game,
        phase: 'open-buzz',
        activeBuzzerId: null,
        lockedOutPlayerIds: nextLockedOut,
        buzzOpenedAt: now,
        buzzEndsAt: now + BUZZER_STEAL_OPEN_DURATION_SEC * 1000,
        answerStartedAt: null,
        answerEndsAt: null,
        attempts: nextAttempts,
      },
    };
  }

  if (game.phase === 'open-buzz') {
    const remainingEligible = getEligibleBuzzerPlayerIds(
      players,
      game.lockedOutPlayerIds ?? {},
    );
    if (remainingEligible.length === 0) {
      return {
        buzzerGame: finalizeBuzzerRound(
          game,
          game.attempts ?? [],
          { ...(game.matchScores ?? {}) },
          { ...(game.correctBuzzes ?? {}) },
          { ...(game.stealsCount ?? {}) },
          null,
          false,
          'all-missed',
        ),
      };
    }
  }

  return null;
}

/**
 * Decides whether a bot should buzz right now during 'open-buzz'.
 * Respects a natural reading window so human players have a fair chance to read and react!
 */
export function shouldBuzzerBotPressNow(
  game: BuzzerGameState,
  difficulty: BotDifficulty,
  now = Date.now(),
): boolean {
  if (game.phase !== 'open-buzz') return false;
  const openedAt = game.buzzOpenedAt ?? game.startedAt;
  const elapsedMs = now - openedAt;

  // Shorter wait on steal opportunities since everyone already read the question!
  const stealFactor = game.isStealOpportunity ? 0.55 : 1;
  const minReadMs =
    (difficulty === 'hard'
      ? BUZZER_BOT_MIN_READ_MS_HARD
      : difficulty === 'medium'
        ? BUZZER_BOT_MIN_READ_MS_MEDIUM
        : BUZZER_BOT_MIN_READ_MS_EASY) * stealFactor;

  if (elapsedMs < minReadMs) {
    return false;
  }

  // Escalate buzz probability gently as time passes so rounds feel lively and never drag
  const timeProgress = Math.min(1, (elapsedMs - minReadMs) / 7000);
  const baseChance =
    difficulty === 'hard' ? 0.52 : difficulty === 'medium' ? 0.34 : 0.2;
  const buzzChance = Math.min(0.92, baseChance + timeProgress * 0.45);
  return Math.random() < buzzChance;
}

export function chooseBuzzerBotAnswer(
  question: TriviaQuestion,
  difficulty: BotDifficulty,
): number {
  const baseAccuracy =
    difficulty === 'hard' ? 0.84 : difficulty === 'medium' ? 0.62 : 0.38;
  const questionMod =
    question.difficulty === 'easy'
      ? 0.06
      : question.difficulty === 'hard'
        ? -0.08
        : 0;
  const finalAccuracy = Math.max(0.2, Math.min(0.92, baseAccuracy + questionMod));

  if (Math.random() < finalAccuracy) {
    return question.correctIndex;
  }

  const wrongIndices = [0, 1, 2, 3].filter((idx) => idx !== question.correctIndex);
  return wrongIndices[Math.floor(Math.random() * wrongIndices.length)] ?? 0;
}
