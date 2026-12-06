import {
  buildMeenQuestionDeck,
  DEFAULT_MEEN_SETTINGS,
  MEEN_VOTING_SECONDS,
} from '../data/meenQuestions';
import type {
  MeenGameState,
  MeenRoundResult,
  MeenSettings,
  Player,
  RoomState,
} from '../types/game';

export const MEEN_MIN_PLAYERS = 2;
export const MEEN_POINTS_PER_VOTE = 50;

export function getEffectiveMeenSettings(room: RoomState): MeenSettings {
  return {
    totalRounds: room.meenSettings?.totalRounds ?? DEFAULT_MEEN_SETTINGS.totalRounds,
    category: room.meenSettings?.category ?? DEFAULT_MEEN_SETTINGS.category,
  };
}

export function createMeenGamePatch(room: RoomState): {
  meenGame: MeenGameState;
  usedMeenQuestionIds: string[];
  scores: Record<string, number>;
} {
  const players = Object.values(room.players || {});
  if (players.length < MEEN_MIN_PLAYERS) {
    throw new Error('تحتاج لعبة مين فينا إلى لاعبين اثنين على الأقل للبدء.');
  }

  const settings = getEffectiveMeenSettings(room);
  const usedIds = room.usedMeenQuestionIds ?? [];
  const deck = buildMeenQuestionDeck(settings.category, settings.totalRounds, usedIds);

  const matchScores: Record<string, number> = {};
  const totalVotesReceived: Record<string, number> = {};
  const roomScores: Record<string, number> = { ...(room.scores ?? {}) };

  for (const player of players) {
    matchScores[player.id] = 0;
    totalVotesReceived[player.id] = 0;
    if (typeof roomScores[player.id] !== 'number') {
      roomScores[player.id] = 0;
    }
  }

  const now = Date.now();
  const meenGame: MeenGameState = {
    roundNumber: 1,
    totalRounds: settings.totalRounds,
    phase: 'voting',
    category: settings.category,
    questionDeck: deck,
    currentQuestion: deck[0],
    votingDurationSec: MEEN_VOTING_SECONDS,
    votingEndsAt: now + MEEN_VOTING_SECONDS * 1000,
    votes: {},
    roundResult: null,
    matchScores,
    totalVotesReceived,
  };

  const nextUsedIds = [...usedIds.slice(-60), ...deck.map((q) => q.id)];

  return {
    meenGame,
    usedMeenQuestionIds: nextUsedIds,
    scores: roomScores,
  };
}

export function resolveMeenRoundReveal(
  room: RoomState,
  game: MeenGameState,
): { meenGame: MeenGameState; scores: Record<string, number> } {
  const players: Record<string, Player> = room.players || {};
  const votes = game.votes || {};

  const voteCounts: Record<string, number> = {};
  for (const id of Object.keys(players)) {
    voteCounts[id] = 0;
  }

  let totalVotesCast = 0;
  for (const [voterId, targetId] of Object.entries(votes)) {
    if (players[voterId] && players[targetId]) {
      voteCounts[targetId] = (voteCounts[targetId] ?? 0) + 1;
      totalVotesCast += 1;
    }
  }

  let maxVotes = 0;
  for (const count of Object.values(voteCounts)) {
    if (count > maxVotes) maxVotes = count;
  }

  const winnerIds =
    maxVotes > 0
      ? Object.entries(voteCounts)
          .filter(([, count]) => count === maxVotes)
          .map(([id]) => id)
      : [];

  const pointsAwarded: Record<string, number> = {};
  const nextMatchScores: Record<string, number> = { ...(game.matchScores ?? {}) };
  const nextTotalVotesReceived: Record<string, number> = {
    ...(game.totalVotesReceived ?? {}),
  };
  const nextRoomScores: Record<string, number> = { ...(room.scores ?? {}) };

  for (const id of Object.keys(players)) {
    const received = voteCounts[id] ?? 0;
    const pts = received * MEEN_POINTS_PER_VOTE;
    pointsAwarded[id] = pts;
    nextMatchScores[id] = (nextMatchScores[id] ?? 0) + pts;
    nextTotalVotesReceived[id] = (nextTotalVotesReceived[id] ?? 0) + received;
    nextRoomScores[id] = (nextRoomScores[id] ?? 0) + pts;
  }

  const roundResult: MeenRoundResult = {
    voteCounts,
    totalVotesCast,
    winnerIds,
    maxVotes,
    pointsAwarded,
  };

  return {
    meenGame: {
      ...game,
      phase: 'round-results',
      votingEndsAt: null,
      roundResult,
      matchScores: nextMatchScores,
      totalVotesReceived: nextTotalVotesReceived,
    },
    scores: nextRoomScores,
  };
}

export function haveAllActiveMeenPlayersVoted(
  players: Record<string, Player>,
  votes: Record<string, string>,
): boolean {
  const ids = Object.keys(players);
  if (ids.length === 0) return false;
  return ids.every((id) => {
    const targetId = votes[id];
    return Boolean(targetId && players[targetId]);
  });
}

export function advanceMeenRoundState(game: MeenGameState): MeenGameState {
  if (game.roundNumber >= game.totalRounds) {
    return {
      ...game,
      phase: 'final-results',
      votingEndsAt: null,
    };
  }

  const nextRoundNumber = game.roundNumber + 1;
  const nextQuestion =
    game.questionDeck[nextRoundNumber - 1] ?? game.currentQuestion;
  const now = Date.now();

  return {
    ...game,
    roundNumber: nextRoundNumber,
    phase: 'voting',
    currentQuestion: nextQuestion,
    votingEndsAt: now + game.votingDurationSec * 1000,
    votes: {},
    roundResult: null,
  };
}
