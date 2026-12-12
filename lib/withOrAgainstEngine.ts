import {
  DEFAULT_WITH_OR_AGAINST_SETTINGS,
  WITH_OR_AGAINST_BOLDNESS_OPTIONS,
  WITH_OR_AGAINST_CATEGORIES,
  WITH_OR_AGAINST_DURATION_OPTIONS,
  WITH_OR_AGAINST_QUESTIONS,
  WITH_OR_AGAINST_ROUNDS_OPTIONS,
} from '../data/withOrAgainstQuestions';
import type {
  BotDifficulty,
  Player,
  RoomState,
  WithOrAgainstBoldnessFilter,
  WithOrAgainstCategoryId,
  WithOrAgainstChoice,
  WithOrAgainstDurationOption,
  WithOrAgainstGameState,
  WithOrAgainstQuestion,
  WithOrAgainstRoundResult,
  WithOrAgainstRoundsOption,
  WithOrAgainstSettings,
} from '../types/game';

export const WITH_OR_AGAINST_MIN_PLAYERS = 1;
export const WITH_OR_AGAINST_MAX_PLAYERS = 16;

export function normalizeWithOrAgainstSettings(
  raw?: Partial<WithOrAgainstSettings> | null,
): WithOrAgainstSettings {
  const validCategories = new Set(WITH_OR_AGAINST_CATEGORIES.map((c) => c.id));
  const validBoldness = new Set(WITH_OR_AGAINST_BOLDNESS_OPTIONS.map((b) => b.id));

  const category: WithOrAgainstCategoryId =
    raw?.category && validCategories.has(raw.category)
      ? raw.category
      : DEFAULT_WITH_OR_AGAINST_SETTINGS.category;

  const boldness: WithOrAgainstBoldnessFilter =
    raw?.boldness && validBoldness.has(raw.boldness)
      ? raw.boldness
      : DEFAULT_WITH_OR_AGAINST_SETTINGS.boldness;

  const totalRounds: WithOrAgainstRoundsOption =
    raw?.totalRounds &&
    WITH_OR_AGAINST_ROUNDS_OPTIONS.includes(raw.totalRounds as WithOrAgainstRoundsOption)
      ? (raw.totalRounds as WithOrAgainstRoundsOption)
      : DEFAULT_WITH_OR_AGAINST_SETTINGS.totalRounds;

  const votingDurationSec: WithOrAgainstDurationOption =
    typeof raw?.votingDurationSec === 'number' &&
    WITH_OR_AGAINST_DURATION_OPTIONS.includes(
      raw.votingDurationSec as WithOrAgainstDurationOption,
    )
      ? (raw.votingDurationSec as WithOrAgainstDurationOption)
      : DEFAULT_WITH_OR_AGAINST_SETTINGS.votingDurationSec;

  return {
    category,
    boldness,
    totalRounds,
    votingDurationSec,
  };
}

export function getFilteredWithOrAgainstPool(
  category: WithOrAgainstCategoryId,
  boldness: WithOrAgainstBoldnessFilter,
): WithOrAgainstQuestion[] {
  const exact = WITH_OR_AGAINST_QUESTIONS.filter((q) => {
    const catOk = category === 'all' || q.category === category;
    const boldOk = boldness === 'all' || q.boldness === boldness;
    return catOk && boldOk;
  });
  if (exact.length > 0) return exact;

  const byCategory = WITH_OR_AGAINST_QUESTIONS.filter(
    (q) => category === 'all' || q.category === category,
  );
  if (byCategory.length > 0) return byCategory;

  return WITH_OR_AGAINST_QUESTIONS;
}

export function pickWithOrAgainstQuestion(
  category: WithOrAgainstCategoryId,
  boldness: WithOrAgainstBoldnessFilter,
  usedIds: string[] = [],
  excludeId?: string | null,
): { question: WithOrAgainstQuestion; nextUsedIds: string[] } {
  const pool = getFilteredWithOrAgainstPool(category, boldness);
  const usedSet = new Set(usedIds);
  const fresh = pool.filter(
    (q) => !usedSet.has(q.id) && (!excludeId || q.id !== excludeId),
  );

  let candidates = fresh;
  let nextUsed = [...usedIds];

  if (candidates.length === 0) {
    // Pool exhausted: recycle only ids belonging to this pool so other categories keep anti-repeat
    const poolIds = new Set(pool.map((q) => q.id));
    nextUsed = usedIds.filter((id) => !poolIds.has(id));
    candidates = pool.filter((q) => !excludeId || q.id !== excludeId);
    if (candidates.length === 0) {
      candidates = pool;
    }
  }

  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  const trimmedUsed = [...nextUsed, picked.id].slice(-600);
  return { question: picked, nextUsedIds: trimmedUsed };
}

export function createWithOrAgainstGamePatch(
  room: RoomState,
): {
  withOrAgainstGame: WithOrAgainstGameState;
  usedWithOrAgainstIds: string[];
} {
  const settings = normalizeWithOrAgainstSettings(room.withOrAgainstSettings);
  const now = Date.now();
  const { question, nextUsedIds } = pickWithOrAgainstQuestion(
    settings.category,
    settings.boldness,
    room.usedWithOrAgainstIds ?? [],
  );

  const roundScores: Record<string, number> = {};
  for (const pid of Object.keys(room.players ?? {})) {
    roundScores[pid] = 0;
  }

  const timerEnabled = room.timerEnabled !== false && settings.votingDurationSec > 0;
  const votingEndsAt = timerEnabled ? now + settings.votingDurationSec * 1000 : null;

  return {
    withOrAgainstGame: {
      phase: 'voting',
      roundNumber: 1,
      totalRounds: settings.totalRounds,
      category: settings.category,
      boldness: settings.boldness,
      votingDurationSec: settings.votingDurationSec,
      currentQuestion: question,
      votes: {},
      votingEndsAt,
      roundScores,
      lastResult: null,
      skipsUsed: 0,
      startedAt: now,
      roundStartedAt: now,
    },
    usedWithOrAgainstIds: nextUsedIds,
  };
}

export function haveAllActiveWithOrAgainstVoted(
  players: Record<string, Player>,
  votes: Record<string, WithOrAgainstChoice>,
): boolean {
  const ids = Object.keys(players);
  if (ids.length === 0) return false;
  return ids.every((id) => votes[id] === 'with' || votes[id] === 'against');
}

export function resolveWithOrAgainstRound(
  room: RoomState,
  game: WithOrAgainstGameState,
): {
  withOrAgainstGame: WithOrAgainstGameState;
  scores: Record<string, number>;
} {
  const players = room.players ?? {};
  const activeIds = Object.keys(players);
  const votes = game.votes ?? {};

  const withVoters: string[] = [];
  const againstVoters: string[] = [];

  for (const id of activeIds) {
    const choice = votes[id];
    if (choice === 'with') withVoters.push(id);
    else if (choice === 'against') againstVoters.push(id);
  }

  const withCount = withVoters.length;
  const againstCount = againstVoters.length;
  const totalVotes = withCount + againstCount;

  const majorityChoice: WithOrAgainstChoice | 'tie' =
    withCount > againstCount
      ? 'with'
      : againstCount > withCount
        ? 'against'
        : 'tie';

  // Highlight a lone bold dissenter when someone stands alone against at least 2 others
  let boldVoicePlayerId: string | null = null;
  if (withCount === 1 && againstCount >= 2) {
    boldVoicePlayerId = withVoters[0];
  } else if (againstCount === 1 && withCount >= 2) {
    boldVoicePlayerId = againstVoters[0];
  }

  const pointsAwarded: Record<string, number> = {};
  const nextRoundScores: Record<string, number> = { ...(game.roundScores ?? {}) };
  const nextRoomScores: Record<string, number> = { ...(room.scores ?? {}) };

  for (const id of activeIds) {
    const choice = votes[id];
    let pts = 0;
    if (choice) {
      // Everyone who participates gets +10; matching majority or tie gets +15 bonus; lone bold voice gets +20 bold bonus!
      pts = 10;
      if (majorityChoice === 'tie' || choice === majorityChoice) {
        pts += 15;
      } else if (id === boldVoicePlayerId) {
        pts += 20;
      }
    }
    pointsAwarded[id] = pts;
    nextRoundScores[id] = (nextRoundScores[id] ?? 0) + pts;
    if (pts > 0) {
      nextRoomScores[id] = (nextRoomScores[id] ?? 0) + pts;
    }
  }

  const lastResult: WithOrAgainstRoundResult = {
    withCount,
    againstCount,
    totalVotes,
    majorityChoice,
    boldVoicePlayerId,
    pointsAwarded,
  };

  return {
    withOrAgainstGame: {
      ...game,
      phase: 'reveal',
      votingEndsAt: null,
      roundScores: nextRoundScores,
      lastResult,
    },
    scores: nextRoomScores,
  };
}

export function applyWithOrAgainstVote(
  room: RoomState,
  game: WithOrAgainstGameState,
  playerId: string,
  choice: WithOrAgainstChoice,
): {
  withOrAgainstGame: WithOrAgainstGameState;
  scores: Record<string, number>;
} {
  if (game.phase !== 'voting') {
    return { withOrAgainstGame: game, scores: room.scores ?? {} };
  }
  if (!room.players?.[playerId]) {
    return { withOrAgainstGame: game, scores: room.scores ?? {} };
  }

  const nextVotes: Record<string, WithOrAgainstChoice> = {
    ...(game.votes ?? {}),
    [playerId]: choice,
  };

  const updatedGame: WithOrAgainstGameState = {
    ...game,
    votes: nextVotes,
  };

  if (haveAllActiveWithOrAgainstVoted(room.players ?? {}, nextVotes)) {
    return resolveWithOrAgainstRound(room, updatedGame);
  }

  return {
    withOrAgainstGame: updatedGame,
    scores: room.scores ?? {},
  };
}

export function applyWithOrAgainstSkip(
  room: RoomState,
  game: WithOrAgainstGameState,
): {
  withOrAgainstGame: WithOrAgainstGameState;
  usedWithOrAgainstIds: string[];
} {
  if (game.phase === 'finished') {
    return {
      withOrAgainstGame: game,
      usedWithOrAgainstIds: room.usedWithOrAgainstIds ?? [],
    };
  }
  const now = Date.now();
  const { question, nextUsedIds } = pickWithOrAgainstQuestion(
    game.category,
    game.boldness,
    room.usedWithOrAgainstIds ?? [],
    game.currentQuestion?.id,
  );
  const timerEnabled = room.timerEnabled !== false && game.votingDurationSec > 0;
  return {
    withOrAgainstGame: {
      ...game,
      phase: 'voting',
      currentQuestion: question,
      votes: {},
      lastResult: null,
      votingEndsAt: timerEnabled ? now + game.votingDurationSec * 1000 : null,
      skipsUsed: (game.skipsUsed ?? 0) + 1,
      roundStartedAt: now,
    },
    usedWithOrAgainstIds: nextUsedIds,
  };
}

export function applyWithOrAgainstNextRound(
  room: RoomState,
  game: WithOrAgainstGameState,
): {
  withOrAgainstGame: WithOrAgainstGameState;
  usedWithOrAgainstIds: string[];
} {
  if (game.phase === 'finished') {
    return {
      withOrAgainstGame: game,
      usedWithOrAgainstIds: room.usedWithOrAgainstIds ?? [],
    };
  }

  if (game.roundNumber >= game.totalRounds) {
    return {
      withOrAgainstGame: {
        ...game,
        phase: 'finished',
        votingEndsAt: null,
      },
      usedWithOrAgainstIds: room.usedWithOrAgainstIds ?? [],
    };
  }

  const now = Date.now();
  const { question, nextUsedIds } = pickWithOrAgainstQuestion(
    game.category,
    game.boldness,
    room.usedWithOrAgainstIds ?? [],
    game.currentQuestion?.id,
  );
  const timerEnabled = room.timerEnabled !== false && game.votingDurationSec > 0;

  return {
    withOrAgainstGame: {
      ...game,
      phase: 'voting',
      roundNumber: game.roundNumber + 1,
      currentQuestion: question,
      votes: {},
      lastResult: null,
      votingEndsAt: timerEnabled ? now + game.votingDurationSec * 1000 : null,
      roundStartedAt: now,
    },
    usedWithOrAgainstIds: nextUsedIds,
  };
}

export function chooseWithOrAgainstBotChoice(
  question: WithOrAgainstQuestion,
  botId: string,
  difficulty: BotDifficulty,
): WithOrAgainstChoice {
  // Deterministic personality skew + light randomness so bots create fun lively debates
  let hash = 0;
  const seed = `${botId}:${question.id}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const baseWithProb =
    question.boldness === 'spicy'
      ? 0.44
      : question.boldness === 'bold'
        ? 0.5
        : 0.56;
  const skew =
    difficulty === 'hard' ? 0.08 : difficulty === 'easy' ? -0.05 : 0;
  const roll = ((hash % 100) / 100) * 0.65 + Math.random() * 0.35;
  return roll < baseWithProb + skew ? 'with' : 'against';
}
