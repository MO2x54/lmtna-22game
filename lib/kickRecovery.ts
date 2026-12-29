import type {
  MafiaTeam,
  RoomState,
} from '../types/game';
import {
  haveAllPlayersVoted,
  resolveOutsiderGuessTransition,
  resolveVotingTransition,
} from './baraEngine';
import { sanitizeAssignments } from './codenamesEngine';
import { applyEndDrawTurn, applyNextDrawTurn } from './drawEngine';
import {
  haveAllActiveIkhdaahomBluffsSubmitted,
  haveAllActiveIkhdaahomVotesCast,
  resolveIkhdaahomRound,
  transitionIkhdaahomToVoting,
} from './ikhdaahomEngine';
import {
  finalizeLetterWritingPhase,
  haveAllActiveLetterPlayersSubmitted,
} from './letterEngine';
import {
  checkMafiaWinCondition,
  haveAllActiveNightRolesActed,
  haveAllAliveDayPlayersVoted,
  resolveMafiaDayTransition,
  resolveMafiaNightTransition,
} from './mafiaEngine';
import {
  haveAllActiveMeenElaqrabPlayersGuessed,
  resolveMeenElaqrabRound,
} from './meenElaqrabEngine';
import {
  haveAllActiveMeenPlayersVoted,
  resolveMeenRoundReveal,
} from './meenEngine';
import {
  finalizeShayebRound,
  stripMatchingPairsFromHand,
} from './shayebEngine';
import {
  finalizeCurrentTelephoneStep,
  haveAllActivePlayersSubmitted,
} from './telephoneEngine';
import {
  finalizeWhoAmITurn,
  haveAllActiveWhoAmIPlayersExhaustedGuesses,
} from './whoAmIEngine';
import { recoverBuzzerAfterPlayerRemoval } from './buzzerEngine';
import { recoverFlagsAfterPlayerRemoval } from './flagsEngine';
import { recoverMazadAfterPlayerRemoval } from './mazadEngine';
import { recoverProverbsAfterPlayerRemoval } from './proverbsEngine';
import { recoverRoyalRumbleAfterPlayerRemoval } from './royalRumbleEngine';
import { recoverReversedWordsAfterPlayerRemoval } from './reversedWordsEngine';
import { recoverTriviaAfterPlayerRemoval } from './triviaEngine';
import { recoverBilliardsAfterPlayerRemoval } from './billiardsEngine';
import { recoverMiniGolfAfterPlayerRemoval } from './miniGolfEngine';
import { applySkruPeekReady, resolveSkruRound } from './skruEngine';
import {
  haveAllActiveWyrPlayersVoted,
  resolveWyrRoundReveal,
} from './wyrEngine';
import {
  haveAllActiveWithOrAgainstVoted,
  resolveWithOrAgainstRound,
} from './withOrAgainstEngine';

/**
 * Ensures any active game progresses gracefully when a player leaves or is kicked
 * so the remaining players are never soft-locked waiting on a removed participant.
 */
export function sanitizeActiveGamesAfterPlayerRemoval(
  roomAfterRemoval: RoomState,
  removedPlayerId: string,
): Partial<RoomState> {
  if (roomAfterRemoval.status !== 'playing') return {};

  const players = roomAfterRemoval.players ?? {};
  const activeIds = Object.keys(players);
  if (activeIds.length === 0) return {};

  const patch: Partial<RoomState> = {};
  let currentScores = roomAfterRemoval.scores
    ? { ...roomAfterRemoval.scores }
    : undefined;

  // 1) Bara El Salfa
  if (roomAfterRemoval.selectedGameId === 'bara-elsalfa' && roomAfterRemoval.baraGame) {
    const game = roomAfterRemoval.baraGame;
    if (game.outsiderId === removedPlayerId && game.phase !== 'results') {
      if (game.phase === 'outsider-guess') {
        const res = resolveOutsiderGuessTransition(roomAfterRemoval, game, '');
        patch.baraGame = {
          ...res.baraGame,
          outsiderGuess: null,
        };
        currentScores = res.scores;
      } else {
        patch.baraGame = {
          ...game,
          phase: 'results',
          discussionEndsAt: null,
          result: {
            outsiderCaught: true,
            outsiderGuessedCorrectly: false,
            topVotedIds: [removedPlayerId],
            voteCounts: {},
            pointsAwarded: {},
          },
        };
      }
    } else if (
      game.phase === 'role-reveal' &&
      activeIds.every((id) => Boolean(game.readyPlayerIds?.[id]))
    ) {
      patch.baraGame = {
        ...game,
        phase: 'discussion',
        discussionEndsAt:
          roomAfterRemoval.timerEnabled !== false && game.timerEnabled !== false
            ? Date.now() + game.discussionMinutes * 60_000
            : null,
      };
    } else if (
      game.phase === 'voting' &&
      haveAllPlayersVoted(players, game.votes ?? {})
    ) {
      const res = resolveVotingTransition(roomAfterRemoval, game, game.votes ?? {});
      patch.baraGame = res.baraGame;
      currentScores = res.scores;
    }
  }

  // 2) Meen Feena
  if (roomAfterRemoval.selectedGameId === 'meen-feena' && roomAfterRemoval.meenGame) {
    const game = roomAfterRemoval.meenGame;
    if (
      game.phase === 'voting' &&
      haveAllActiveMeenPlayersVoted(players, game.votes ?? {})
    ) {
      const res = resolveMeenRoundReveal(roomAfterRemoval, game);
      patch.meenGame = res.meenGame;
      currentScores = res.scores;
    }
  }

  // 3) Codenames
  if (roomAfterRemoval.selectedGameId === 'codenames' && roomAfterRemoval.codenamesGame) {
    const game = roomAfterRemoval.codenamesGame;
    patch.codenamesGame = {
      ...game,
      assignments: sanitizeAssignments(players, game.assignments),
    };
  }

  // 4) Draw & Guess
  if (roomAfterRemoval.selectedGameId === 'draw-guess' && roomAfterRemoval.drawGame) {
    const game = roomAfterRemoval.drawGame;
    if (game.phase === 'choosing-word' || game.phase === 'drawing') {
      if (activeIds.length < 2) {
        patch.drawGame = {
          ...game,
          phase: 'final-results',
          turnEndsAt: null,
        };
      } else if (game.drawerId === removedPlayerId) {
        patch.drawGame = applyNextDrawTurn(roomAfterRemoval, {
          ...game,
          phase: 'turn-summary',
        });
      } else if (game.phase === 'drawing') {
        const guesserIds = activeIds.filter((id) => id !== game.drawerId);
        if (
          guesserIds.length > 0 &&
          guesserIds.every((id) => Boolean(game.guessedPlayerIds?.[id]))
        ) {
          patch.drawGame = applyEndDrawTurn(game);
        }
      }
    }
  }

  // 5) Telephone
  if (roomAfterRemoval.selectedGameId === 'telephone' && roomAfterRemoval.telephoneGame) {
    const game = roomAfterRemoval.telephoneGame;
    if (
      game.phase === 'playing-step' &&
      haveAllActivePlayersSubmitted(players, game)
    ) {
      const res = finalizeCurrentTelephoneStep(roomAfterRemoval, game);
      patch.telephoneGame = res.telephoneGame;
      patch.usedTelephonePrompts = res.usedTelephonePrompts;
    }
  }

  // 6) Would You Rather
  if (roomAfterRemoval.selectedGameId === 'would-you-rather' && roomAfterRemoval.wyrGame) {
    const game = roomAfterRemoval.wyrGame;
    if (
      game.phase === 'voting' &&
      haveAllActiveWyrPlayersVoted(players, game.votes ?? {})
    ) {
      const res = resolveWyrRoundReveal(roomAfterRemoval, game);
      patch.wyrGame = res.wyrGame;
      currentScores = res.scores;
    }
  }

  // 7) Letter Challenge
  if (roomAfterRemoval.selectedGameId === 'letter-challenge' && roomAfterRemoval.letterGame) {
    const game = roomAfterRemoval.letterGame;
    if (
      game.phase === 'writing' &&
      haveAllActiveLetterPlayersSubmitted(players, game.submittedPlayerIds ?? {})
    ) {
      patch.letterGame = finalizeLetterWritingPhase(game);
    }
  }

  // 8) Ikhdaahom
  if (roomAfterRemoval.selectedGameId === 'ikhdaahom' && roomAfterRemoval.ikhdaahomGame) {
    const game = roomAfterRemoval.ikhdaahomGame;
    if (
      game.phase === 'writing-bluff' &&
      haveAllActiveIkhdaahomBluffsSubmitted(players, game)
    ) {
      patch.ikhdaahomGame = transitionIkhdaahomToVoting(game);
    } else if (
      game.phase === 'voting' &&
      haveAllActiveIkhdaahomVotesCast(players, game)
    ) {
      const res = resolveIkhdaahomRound(roomAfterRemoval, game);
      patch.ikhdaahomGame = res.ikhdaahomGame;
      currentScores = res.scores;
    }
  }

  // 9) Mafia
  if (roomAfterRemoval.selectedGameId === 'mafia' && roomAfterRemoval.mafiaGame) {
    const game = roomAfterRemoval.mafiaGame;
    if (game.phase !== 'finished') {
      const nextAlive = game.aliveIds[removedPlayerId]
        ? { ...game.aliveIds, [removedPlayerId]: false }
        : game.aliveIds;
      const updatedGame = { ...game, aliveIds: nextAlive };
      const winner: MafiaTeam | null = checkMafiaWinCondition(players, updatedGame);
      if (winner) {
        const pointsAwarded: Record<string, number> = {};
        const nextScores: Record<string, number> = {
          ...(currentScores ?? roomAfterRemoval.scores ?? {}),
        };
        for (const id of updatedGame.turnOrder) {
          const isMafia = updatedGame.roles[id] === 'mafia';
          const won =
            (winner === 'mafia' && isMafia) || (winner === 'town' && !isMafia);
          if (won) {
            pointsAwarded[id] = 100;
            nextScores[id] = (nextScores[id] ?? 0) + 100;
          } else {
            pointsAwarded[id] = 0;
          }
        }
        patch.mafiaGame = {
          ...updatedGame,
          phase: 'finished',
          phaseEndsAt: null,
          winnerTeam: winner,
          pointsAwarded,
        };
        currentScores = nextScores;
      } else if (
        updatedGame.phase === 'night' &&
        haveAllActiveNightRolesActed(players, updatedGame)
      ) {
        const res = resolveMafiaNightTransition(roomAfterRemoval, updatedGame);
        patch.mafiaGame = res.mafiaGame;
        currentScores = res.scores;
      } else if (
        updatedGame.phase === 'day' &&
        haveAllAliveDayPlayersVoted(players, updatedGame)
      ) {
        const res = resolveMafiaDayTransition(roomAfterRemoval, updatedGame);
        patch.mafiaGame = res.mafiaGame;
        currentScores = res.scores;
      } else if (nextAlive !== game.aliveIds) {
        patch.mafiaGame = updatedGame;
      }
    }
  }

  // 10) Meen El-Aqrab
  if (
    roomAfterRemoval.selectedGameId === 'meen-elaqrab' &&
    roomAfterRemoval.meenElaqrabGame
  ) {
    const game = roomAfterRemoval.meenElaqrabGame;
    if (
      game.phase === 'guessing' &&
      haveAllActiveMeenElaqrabPlayersGuessed(players, game.guesses ?? {})
    ) {
      const res = resolveMeenElaqrabRound(roomAfterRemoval, game);
      patch.meenElaqrabGame = res.meenElaqrabGame;
      currentScores = res.scores;
    }
  }

  // 11) Who Am I
  if (roomAfterRemoval.selectedGameId === 'who-am-i' && roomAfterRemoval.whoAmIGame) {
    const game = roomAfterRemoval.whoAmIGame;
    if (
      game.phase === 'playing-turn' &&
      haveAllActiveWhoAmIPlayersExhaustedGuesses(roomAfterRemoval, game)
    ) {
      const res = finalizeWhoAmITurn(roomAfterRemoval, game, 'out-of-guesses', null);
      patch.whoAmIGame = res.whoAmIGame;
      currentScores = res.scores;
    }
  }

  // 11b) Mazad
  if (roomAfterRemoval.selectedGameId === 'mazad' && roomAfterRemoval.mazadGame) {
    const res = recoverMazadAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.mazadGame,
      removedPlayerId,
    );
    if (res) {
      patch.mazadGame = res.mazadGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11c) Trivia (معلومات عامة)
  if (roomAfterRemoval.selectedGameId === 'trivia' && roomAfterRemoval.triviaGame) {
    const res = recoverTriviaAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.triviaGame,
    );
    if (res) {
      patch.triviaGame = res.triviaGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11d) Buzzer (الجرس)
  if (roomAfterRemoval.selectedGameId === 'buzzer' && roomAfterRemoval.buzzerGame) {
    const res = recoverBuzzerAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.buzzerGame,
      removedPlayerId,
    );
    if (res) {
      patch.buzzerGame = res.buzzerGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11e) Flags (أعلام)
  if (roomAfterRemoval.selectedGameId === 'flags' && roomAfterRemoval.flagsGame) {
    const res = recoverFlagsAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.flagsGame,
    );
    if (res) {
      patch.flagsGame = res.flagsGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11f) Proverbs (أكمل المثل)
  if (roomAfterRemoval.selectedGameId === 'proverbs' && roomAfterRemoval.proverbsGame) {
    const res = recoverProverbsAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.proverbsGame,
    );
    if (res) {
      patch.proverbsGame = res.proverbsGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11g) Royal Rumble (الرويال رامبل)
  if (
    roomAfterRemoval.selectedGameId === 'royal-rumble' &&
    roomAfterRemoval.royalRumbleGame
  ) {
    const res = recoverRoyalRumbleAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.royalRumbleGame,
    );
    if (res) {
      patch.royalRumbleGame = res.royalRumbleGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11h) Reversed Words (الكلمات المعكوسة)
  if (
    roomAfterRemoval.selectedGameId === 'reversed-words' &&
    roomAfterRemoval.reversedWordsGame
  ) {
    const res = recoverReversedWordsAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.reversedWordsGame,
    );
    if (res) {
      patch.reversedWordsGame = res.reversedWordsGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11i) Billiards (بلياردو)
  if (
    roomAfterRemoval.selectedGameId === 'billiards' &&
    roomAfterRemoval.billiardsGame
  ) {
    const res = recoverBilliardsAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.billiardsGame,
      removedPlayerId,
    );
    if (res) {
      patch.billiardsGame = res.billiardsGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11j) Mini Golf (ميني جولف)
  if (
    roomAfterRemoval.selectedGameId === 'minigolf' &&
    roomAfterRemoval.miniGolfGame
  ) {
    const res = recoverMiniGolfAfterPlayerRemoval(
      roomAfterRemoval,
      roomAfterRemoval.miniGolfGame,
      removedPlayerId,
    );
    if (res) {
      patch.miniGolfGame = res.miniGolfGame;
      if (res.scores) {
        currentScores = res.scores;
      }
    }
  }

  // 11k) SKRU (سكرو)
  if (
    roomAfterRemoval.selectedGameId === 'skru' &&
    roomAfterRemoval.skruGame &&
    roomAfterRemoval.skruGame.phase !== 'finished'
  ) {
    const game = roomAfterRemoval.skruGame;
    if (game.playerOrder.includes(removedPlayerId)) {
      const nextOrder = game.playerOrder.filter(
        (id) => id !== removedPlayerId && Boolean(players[id]),
      );
      const nextHands = { ...game.hands };
      delete nextHands[removedPlayerId];
      const nextPeekReady = { ...game.peekReadyIds };
      delete nextPeekReady[removedPlayerId];
      const nextRemaining = game.remainingFinalTurns.filter(
        (id) => id !== removedPlayerId,
      );
      const nextThiefHolders = game.thiefHolderIds.filter(
        (id) => id !== removedPlayerId,
      );

      if (nextOrder.length <= 1) {
        const winnerId = nextOrder[0] ?? null;
        patch.skruGame = {
          ...game,
          phase: 'finished',
          playerOrder: nextOrder,
          hands: nextHands,
          peekReadyIds: nextPeekReady,
          remainingFinalTurns: [],
          drawnCard: null,
          activePeek: null,
          turnExpiresAt: null,
          winnerId,
        };
      } else {
        const nextIdx = Math.min(game.turnIndex, nextOrder.length - 1);
        const nextTurnPlayerId =
          game.turnPlayerId === removedPlayerId
            ? nextOrder[nextIdx]
            : game.turnPlayerId;
        const turnDurMs =
          game.settings.turnDurationSec > 0
            ? game.settings.turnDurationSec * 1000
            : 0;
        const now = Date.now();
        let recovered = {
          ...game,
          playerOrder: nextOrder,
          hands: nextHands,
          peekReadyIds: nextPeekReady,
          remainingFinalTurns: nextRemaining,
          thiefHolderIds: nextThiefHolders,
          turnIndex: Math.max(0, nextOrder.indexOf(nextTurnPlayerId)),
          turnPlayerId: nextTurnPlayerId,
          turnStep:
            game.turnPlayerId === removedPlayerId
              ? ('choose-action' as const)
              : game.turnStep,
          drawnCard:
            game.turnPlayerId === removedPlayerId ? null : game.drawnCard,
          activePeek:
            game.activePeek?.viewerId === removedPlayerId ? null : game.activePeek,
          turnStartedAt: now,
          turnDurationMs: turnDurMs,
          turnExpiresAt: turnDurMs > 0 ? now + turnDurMs : null,
        };
        if (recovered.phase === 'peek-start') {
          recovered = applySkruPeekReady(recovered, nextOrder[0], true, false, now);
        } else if (
          recovered.phase === 'thief-guess' &&
          (recovered.skruCalledBy === removedPlayerId ||
            recovered.thiefHolderIds.length === 0)
        ) {
          recovered = resolveSkruRound(recovered, players, null, now);
        } else if (
          recovered.phase === 'playing' &&
          recovered.skruCalledBy &&
          recovered.remainingFinalTurns.length === 0
        ) {
          recovered = resolveSkruRound(recovered, players, null, now);
        }
        patch.skruGame = recovered;
      }
    }
  }

  // 12) Connect 4
  if (
    roomAfterRemoval.selectedGameId === 'connect4' &&
    roomAfterRemoval.connect4Game
  ) {
    const game = roomAfterRemoval.connect4Game;
    if (game.phase !== 'finished' && game.playerIds.includes(removedPlayerId)) {
      const remainingId = game.playerIds.find((id) => id !== removedPlayerId && Boolean(players[id])) ?? null;
      patch.connect4Game = {
        ...game,
        phase: 'finished',
        turnEndsAt: null,
        winnerId: remainingId,
        roundWinnerId: remainingId,
      };
    }
  }

  // 13) XO
  if (roomAfterRemoval.selectedGameId === 'xo' && roomAfterRemoval.xoGame) {
    const game = roomAfterRemoval.xoGame;
    if (game.phase !== 'finished' && game.playerIds.includes(removedPlayerId)) {
      const remainingId = game.playerIds.find((id) => id !== removedPlayerId && Boolean(players[id])) ?? null;
      patch.xoGame = {
        ...game,
        phase: 'finished',
        turnEndsAt: null,
        winnerId: remainingId,
        roundWinnerId: remainingId,
      };
    }
  }

  // 13b) Chess
  if (roomAfterRemoval.selectedGameId === 'chess' && roomAfterRemoval.chessGame) {
    const game = roomAfterRemoval.chessGame;
    if (
      game.phase !== 'finished' &&
      (game.whitePlayerId === removedPlayerId || game.blackPlayerId === removedPlayerId)
    ) {
      const whiteRemoved = game.whitePlayerId === removedPlayerId;
      const winnerColor = whiteRemoved ? 'b' : 'w';
      const remainingId = whiteRemoved ? game.blackPlayerId : game.whitePlayerId;
      const validWinnerId = players[remainingId] ? remainingId : null;
      patch.chessGame = {
        ...game,
        phase: 'finished',
        winnerId: validWinnerId,
        winnerColor: validWinnerId ? winnerColor : null,
        endReason: 'forfeit',
      };
    }
  }

  // 13c) With or Against
  if (
    roomAfterRemoval.selectedGameId === 'with-or-against' &&
    roomAfterRemoval.withOrAgainstGame
  ) {
    const game = roomAfterRemoval.withOrAgainstGame;
    if (
      game.phase === 'voting' &&
      haveAllActiveWithOrAgainstVoted(players, game.votes ?? {})
    ) {
      const res = resolveWithOrAgainstRound(roomAfterRemoval, game);
      patch.withOrAgainstGame = res.withOrAgainstGame;
      currentScores = res.scores;
    }
  }

  // 14) Shayeb
  if (roomAfterRemoval.selectedGameId === 'shayeb' && roomAfterRemoval.shayebGame) {
    const game = roomAfterRemoval.shayebGame;
    if (game.phase === 'initial-discard' || game.phase === 'playing') {
      const nextHands = { ...game.hands };
      const removedHand = nextHands[removedPlayerId] ?? [];
      let nextDiscarded = game.discardedCount;
      let nextLastPair = game.lastDiscardedPair;
      const nextWinners = [...game.winnersOrder];

      const connectedOrder = game.turnOrder.filter((id) => Boolean(players[id]));
      if (removedHand.length > 0 && connectedOrder.length > 0) {
        const receivers = connectedOrder.filter(
          (id) => (nextHands[id]?.length ?? 0) > 0,
        );
        const targetPool = receivers.length > 0 ? receivers : connectedOrder;
        nextHands[removedPlayerId] = [];
        removedHand.forEach((card, idx) => {
          const tid = targetPool[idx % targetPool.length];
          nextHands[tid] = [...(nextHands[tid] ?? []), card];
        });
        for (const tid of targetPool) {
          const stripped = stripMatchingPairsFromHand(nextHands[tid] ?? []);
          nextHands[tid] = stripped.remaining;
          nextDiscarded += stripped.removedPairs.length * 2;
          if (stripped.removedPairs.length > 0) {
            nextLastPair = stripped.removedPairs[stripped.removedPairs.length - 1];
          }
          if (stripped.remaining.length === 0 && !nextWinners.includes(tid)) {
            nextWinners.push(tid);
          }
        }
      }

      const remainingHolders = connectedOrder.filter(
        (id) => (nextHands[id]?.length ?? 0) > 0,
      );
      if (remainingHolders.length <= 1) {
        const finalized = finalizeShayebRound({
          room: roomAfterRemoval,
          game,
          hands: nextHands,
          winnersOrder: nextWinners,
          remainingLoserId: remainingHolders[0] ?? null,
          discardedCount: nextDiscarded,
          lastDiscardedPair: nextLastPair,
          lastDrawnCardId: null,
          lastMove: game.lastMove,
          turnCount: game.turnCount,
        });
        patch.shayebGame = finalized.shayebGame;
        currentScores = finalized.scores;
      } else if (
        removedHand.length > 0 ||
        game.currentTurnId === removedPlayerId
      ) {
        const nextTurnId = remainingHolders.includes(game.currentTurnId)
          ? game.currentTurnId
          : remainingHolders[0];
        const nextTurnStage =
          game.phase === 'playing' &&
          nextTurnId === game.currentTurnId &&
          game.turnStage === 'post-draw'
            ? 'post-draw'
            : 'draw';
        patch.shayebGame = {
          ...game,
          hands: nextHands,
          discardedCount: nextDiscarded,
          lastDiscardedPair: nextLastPair,
          winnersOrder: nextWinners,
          currentTurnId: nextTurnId,
          turnStage: nextTurnStage,
        };
      }
    }
  }

  // 14b) UNO
  if (roomAfterRemoval.selectedGameId === 'uno' && roomAfterRemoval.unoGame) {
    const game = roomAfterRemoval.unoGame;
    if (game.phase === 'playing') {
      const nextOrder = game.turnOrder.filter((id) => Boolean(players[id]));
      const removedCards = game.hands[removedPlayerId] ?? [];
      const nextHands = { ...game.hands };
      delete nextHands[removedPlayerId];
      const nextDrawPile = [...game.drawPile, ...removedCards];
      const nextHandCounts: Record<string, number> = {};
      for (const pid of nextOrder) {
        nextHandCounts[pid] = nextHands[pid]?.length ?? 0;
      }
      const nextUnoCalledBy = { ...(game.unoCalledBy ?? {}) };
      delete nextUnoCalledBy[removedPlayerId];

      if (nextOrder.length <= 1) {
        const winnerId = nextOrder[0] ?? null;
        patch.unoGame = {
          ...game,
          phase: 'finished',
          turnOrder: nextOrder,
          hands: nextHands,
          handCounts: nextHandCounts,
          drawPile: nextDrawPile,
          drawPileCount: nextDrawPile.length,
          unoCalledBy: nextUnoCalledBy,
          unoVulnerablePlayerId: null,
          pendingDrawnCardId: null,
          winnerId,
        };
      } else {
        const removedWasCurrent = game.currentTurnId === removedPlayerId;
        let nextTurnId = game.currentTurnId;
        if (!nextOrder.includes(nextTurnId)) {
          const oldOrder = game.turnOrder ?? [];
          const oldIdx = oldOrder.indexOf(
            removedWasCurrent ? removedPlayerId : game.currentTurnId,
          );
          if (oldIdx >= 0 && oldOrder.length > 0) {
            const step = game.direction === -1 ? -1 : 1;
            let resolved: string | null = null;
            for (let offset = 1; offset <= oldOrder.length; offset += 1) {
              const cand =
                oldOrder[(((oldIdx + step * offset) % oldOrder.length) + oldOrder.length) % oldOrder.length];
              if (nextOrder.includes(cand)) {
                resolved = cand;
                break;
              }
            }
            nextTurnId = resolved ?? nextOrder[0];
          } else {
            nextTurnId = nextOrder[0];
          }
        }
        const now = Date.now();
        patch.unoGame = {
          ...game,
          turnOrder: nextOrder,
          currentTurnId: nextTurnId,
          hands: nextHands,
          handCounts: nextHandCounts,
          drawPile: nextDrawPile,
          drawPileCount: nextDrawPile.length,
          unoCalledBy: nextUnoCalledBy,
          unoVulnerablePlayerId:
            game.unoVulnerablePlayerId === removedPlayerId
              ? null
              : game.unoVulnerablePlayerId,
          pendingDrawnCardId: removedWasCurrent ? null : game.pendingDrawnCardId,
          pendingDrawCount: removedWasCurrent ? 0 : game.pendingDrawCount ?? 0,
          pendingDrawType: removedWasCurrent ? null : game.pendingDrawType ?? null,
          turnEndsAt:
            removedWasCurrent && (game.turnDurationSec ?? 0) > 0
              ? now + (game.turnDurationSec ?? 0) * 1000
              : game.turnEndsAt ?? null,
        };
      }
    }
  }

  // 15) Domino
  if (roomAfterRemoval.selectedGameId === 'domino' && roomAfterRemoval.dominoGame) {
    const game = roomAfterRemoval.dominoGame;
    if (game.phase === 'playing') {
      const activeOrder = game.turnOrder.filter((id) => Boolean(players[id]));
      if (game.mode === 'solo' && activeOrder.length === 1) {
        patch.dominoGame = {
          ...game,
          phase: 'finished',
          winnerId: activeOrder[0],
        };
      } else if (
        game.turnOrder.length > 0 &&
        game.turnOrder[game.currentTurnIndex % game.turnOrder.length] ===
          removedPlayerId
      ) {
        let nextIdx = game.currentTurnIndex % game.turnOrder.length;
        for (let offset = 1; offset <= game.turnOrder.length; offset++) {
          const candidateIdx = (game.currentTurnIndex + offset) % game.turnOrder.length;
          if (players[game.turnOrder[candidateIdx]]) {
            nextIdx = candidateIdx;
            break;
          }
        }
        patch.dominoGame = {
          ...game,
          currentTurnIndex: nextIdx,
        };
      }
    }
  }



  if (currentScores) {
    patch.scores = currentScores;
  }

  return patch;
}
