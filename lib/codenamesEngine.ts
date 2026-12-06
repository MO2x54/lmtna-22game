import { pickCodenamesBoardWords } from '../data/codenamesWords';
import type {
  CodenamesAssignment,
  CodenamesCard,
  CodenamesCardColor,
  CodenamesClue,
  CodenamesGameState,
  CodenamesRole,
  CodenamesTeam,
  Player,
  RoomState,
} from '../types/game';

export const CODENAMES_MIN_PLAYERS = 2;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildBalancedAssignments(
  players: Record<string, Player>,
  randomize = false,
): Record<string, CodenamesAssignment> {
  const list = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);
  const ordered = randomize ? shuffleArray(list) : list;

  const redPlayers: Player[] = [];
  const bluePlayers: Player[] = [];

  ordered.forEach((player, idx) => {
    if (idx % 2 === 0) {
      redPlayers.push(player);
    } else {
      bluePlayers.push(player);
    }
  });

  const assignments: Record<string, CodenamesAssignment> = {};

  // Pick first real player if possible as Spymaster, else first player
  const assignTeam = (teamList: Player[], team: CodenamesTeam) => {
    const spymasterIndex = Math.max(
      0,
      teamList.findIndex((p) => !p.isDemo && !p.isBot),
    );
    teamList.forEach((p, idx) => {
      assignments[p.id] = {
        team,
        role: idx === spymasterIndex ? 'spymaster' : 'operative',
      };
    });
  };

  assignTeam(redPlayers, 'red');
  assignTeam(bluePlayers, 'blue');

  return assignments;
}

export function sanitizeAssignments(
  players: Record<string, Player>,
  existing: Record<string, CodenamesAssignment> | undefined,
): Record<string, CodenamesAssignment> {
  const valid: Record<string, CodenamesAssignment> = {};
  const playerList = Object.values(players);

  for (const player of playerList) {
    if (existing?.[player.id]) {
      valid[player.id] = { ...existing[player.id] };
    }
  }

  // Assign any newly joined player to the smaller team
  for (const player of playerList) {
    if (valid[player.id]) continue;
    const redCount = Object.values(valid).filter((a) => a.team === 'red').length;
    const blueCount = Object.values(valid).filter((a) => a.team === 'blue').length;
    const team: CodenamesTeam = redCount <= blueCount ? 'red' : 'blue';
    const hasSpymaster = Object.values(valid).some(
      (a) => a.team === team && a.role === 'spymaster',
    );
    valid[player.id] = {
      team,
      role: hasSpymaster ? 'operative' : 'spymaster',
    };
  }

  // Ensure at most one Spymaster per team and at least one if team is non-empty
  for (const team of ['red', 'blue'] as CodenamesTeam[]) {
    const members = Object.entries(valid).filter(([, a]) => a.team === team);
    const spymasters = members.filter(([, a]) => a.role === 'spymaster');

    if (spymasters.length === 0 && members.length > 0) {
      valid[members[0][0]] = { team, role: 'spymaster' };
    } else if (spymasters.length > 1) {
      spymasters.slice(1).forEach(([id]) => {
        valid[id] = { team, role: 'operative' };
      });
    }
  }

  return valid;
}

export function updatePlayerAssignment(
  players: Record<string, Player>,
  currentAssignments: Record<string, CodenamesAssignment>,
  targetPlayerId: string,
  team: CodenamesTeam,
  role: CodenamesRole,
): Record<string, CodenamesAssignment> {
  if (!players[targetPlayerId]) return currentAssignments;
  const next: Record<string, CodenamesAssignment> = {};
  for (const [id, assignment] of Object.entries(currentAssignments)) {
    next[id] = { ...assignment };
  }

  // If setting targetPlayer as Spymaster, demote previous Spymaster on that team
  if (role === 'spymaster') {
    for (const [id, assignment] of Object.entries(next)) {
      if (assignment.team === team && assignment.role === 'spymaster' && id !== targetPlayerId) {
        next[id] = { team, role: 'operative' };
      }
    }
  }

  next[targetPlayerId] = { team, role };
  return sanitizeAssignments(players, next);
}

export function createCodenamesTeamSetupState(room: RoomState): CodenamesGameState {
  const players = room.players || {};
  if (Object.keys(players).length < CODENAMES_MIN_PLAYERS) {
    throw new Error('تحتاج لعبة كود نيمز إلى لاعبين اثنين على الأقل للبدء.');
  }

  const assignments =
    room.codenamesGame?.assignments &&
    Object.keys(room.codenamesGame.assignments).length > 0
      ? sanitizeAssignments(players, room.codenamesGame.assignments)
      : buildBalancedAssignments(players, false);

  return {
    roundNumber: room.codenamesGame?.roundNumber ?? 0,
    phase: 'team-setup',
    assignments,
    startingTeam: 'red',
    currentTeam: 'red',
    turnStage: 'giving-clue',
    turnNumber: 1,
    board: [],
    currentClue: null,
    guessesRemaining: 0,
    clueHistory: [],
    redTotal: 9,
    blueTotal: 8,
    redRemaining: 9,
    blueRemaining: 8,
    winnerTeam: null,
    winReason: null,
    assassinWord: null,
    lastEventMessage: null,
  };
}

export function createCodenamesPlayingPatch(room: RoomState): {
  codenamesGame: CodenamesGameState;
  usedCodenamesWords: string[];
} {
  const players = room.players || {};
  const assignments = sanitizeAssignments(players, room.codenamesGame?.assignments);

  const redMembers = Object.values(assignments).filter((a) => a.team === 'red');
  const blueMembers = Object.values(assignments).filter((a) => a.team === 'blue');
  if (redMembers.length === 0 || blueMembers.length === 0) {
    throw new Error('يجب أن يحتوي كل من الفريق الأحمر والفريق الأزرق على لاعب واحد على الأقل.');
  }

  const startingTeam: CodenamesTeam = Math.random() < 0.5 ? 'red' : 'blue';
  const redTotal = startingTeam === 'red' ? 9 : 8;
  const blueTotal = startingTeam === 'blue' ? 9 : 8;

  const colors: CodenamesCardColor[] = [
    ...Array<CodenamesCardColor>(redTotal).fill('red'),
    ...Array<CodenamesCardColor>(blueTotal).fill('blue'),
    ...Array<CodenamesCardColor>(7).fill('neutral'),
    'assassin',
  ];
  const shuffledColors = shuffleArray(colors);

  const usedWords = room.usedCodenamesWords ?? [];
  const boardWords = pickCodenamesBoardWords(usedWords);

  const board: CodenamesCard[] = boardWords.map((word, index) => ({
    index,
    word,
    color: shuffledColors[index],
    revealed: false,
    revealedBy: null,
  }));

  const nextUsedWords = [...usedWords.slice(-95), ...boardWords];
  const nextRound = (room.codenamesGame?.roundNumber ?? 0) + 1;

  const startingTeamName = startingTeam === 'red' ? 'الفريق الأحمر' : 'الفريق الأزرق';

  return {
    codenamesGame: {
      roundNumber: nextRound,
      phase: 'playing',
      assignments,
      startingTeam,
      currentTeam: startingTeam,
      turnStage: 'giving-clue',
      turnNumber: 1,
      board,
      currentClue: null,
      guessesRemaining: 0,
      clueHistory: [],
      redTotal,
      blueTotal,
      redRemaining: redTotal,
      blueRemaining: blueTotal,
      winnerTeam: null,
      winReason: null,
      assassinWord: null,
      lastEventMessage: `يبدأ ${startingTeamName} أولاً (لديه ٩ كلمات). بانتظار تلميح القائد.`,
    },
    usedCodenamesWords: nextUsedWords,
  };
}

export function getOtherTeam(team: CodenamesTeam): CodenamesTeam {
  return team === 'red' ? 'blue' : 'red';
}

export function getTeamLabel(team: CodenamesTeam): string {
  return team === 'red' ? 'الفريق الأحمر' : 'الفريق الأزرق';
}

export function getTeamSpymasterId(
  assignments: Record<string, CodenamesAssignment>,
  team: CodenamesTeam,
): string | null {
  const entry = Object.entries(assignments).find(
    ([, a]) => a.team === team && a.role === 'spymaster',
  );
  return entry?.[0] ?? null;
}

export function teamHasRealOperative(
  players: Record<string, Player>,
  assignments: Record<string, CodenamesAssignment>,
  team: CodenamesTeam,
): boolean {
  return Object.entries(assignments).some(
    ([id, a]) =>
      a.team === team &&
      a.role === 'operative' &&
      players[id] &&
      !players[id].isDemo &&
      !players[id].isBot,
  );
}

export function applyCodenamesClue(
  game: CodenamesGameState,
  players: Record<string, Player>,
  actorId: string,
  rawWord: string,
  count: number,
): CodenamesGameState {
  if (game.phase !== 'playing' || game.turnStage !== 'giving-clue') return game;

  const trimmed = rawWord.trim();
  if (!trimmed) {
    throw new Error('اكتب كلمة تلميح واحدة قبل الإرسال.');
  }
  if (/\s/.test(trimmed)) {
    throw new Error('التلميح يجب أن يكون كلمة واحدة فقط بدون مسافات.');
  }

  const normalizedInput = trimmed.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
  const collidesWithBoard = game.board.some(
    (card) =>
      !card.revealed &&
      card.word.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه') === normalizedInput,
  );
  if (collidesWithBoard) {
    throw new Error('لا يمكن استخدام كلمة موجودة بالفعل على اللوحة كتلميح!');
  }

  const safeCount = Math.max(1, Math.min(9, Math.floor(count)));
  const actor = players[actorId];
  const clue: CodenamesClue = {
    word: trimmed,
    count: safeCount,
    team: game.currentTeam,
    givenById: actorId,
    givenByName: actor?.name ?? 'القائد',
    turnNumber: game.turnNumber,
  };

  return {
    ...game,
    turnStage: 'guessing',
    currentClue: clue,
    guessesRemaining: safeCount + 1,
    clueHistory: [clue, ...(game.clueHistory ?? [])],
    lastEventMessage: `أعطى قائد ${getTeamLabel(game.currentTeam)} التلميح «${clue.word}» (${clue.count})`,
  };
}

export function applyCodenamesGuess(
  game: CodenamesGameState,
  players: Record<string, Player>,
  actorId: string,
  cardIndex: number,
): CodenamesGameState {
  if (game.phase !== 'playing' || game.turnStage !== 'guessing') return game;
  const card = game.board[cardIndex];
  if (!card || card.revealed) return game;

  const nextBoard = game.board.map((c, idx) =>
    idx === cardIndex ? { ...c, revealed: true, revealedBy: actorId } : c,
  );

  const redRemaining = nextBoard.filter((c) => c.color === 'red' && !c.revealed).length;
  const blueRemaining = nextBoard.filter((c) => c.color === 'blue' && !c.revealed).length;
  const actorName = players[actorId]?.name ?? 'لاعب';
  const activeTeam = game.currentTeam;
  const otherTeam = getOtherTeam(activeTeam);

  // 1. Assassin Card -> Immediate loss for active team
  if (card.color === 'assassin') {
    return {
      ...game,
      board: nextBoard,
      redRemaining,
      blueRemaining,
      phase: 'finished',
      winnerTeam: otherTeam,
      winReason: 'assassin',
      assassinWord: card.word,
      guessesRemaining: 0,
      lastEventMessage: `كشف ${actorName} الكلمة القاتلة «${card.word}»! فاز ${getTeamLabel(otherTeam)} فوراً.`,
    };
  }

  // 2. Check if either team found all their cards
  if (redRemaining === 0 || blueRemaining === 0) {
    const winnerTeam: CodenamesTeam = redRemaining === 0 ? 'red' : 'blue';
    return {
      ...game,
      board: nextBoard,
      redRemaining,
      blueRemaining,
      phase: 'finished',
      winnerTeam,
      winReason: 'all-found',
      guessesRemaining: 0,
      lastEventMessage: `تم كشف جميع كلمات ${getTeamLabel(winnerTeam)}!`,
    };
  }

  // 3. Correct team card!
  if (card.color === activeTeam) {
    const nextRemainingGuesses = game.guessesRemaining - 1;
    if (nextRemainingGuesses <= 0) {
      return {
        ...game,
        board: nextBoard,
        redRemaining,
        blueRemaining,
        currentTeam: otherTeam,
        turnStage: 'giving-clue',
        turnNumber: game.turnNumber + 1,
        currentClue: null,
        guessesRemaining: 0,
        lastEventMessage: `تخمين صحيح «${card.word}»! انتهت تخمينات الدور وينتقل الدور إلى ${getTeamLabel(otherTeam)}.`,
      };
    }

    return {
      ...game,
      board: nextBoard,
      redRemaining,
      blueRemaining,
      guessesRemaining: nextRemainingGuesses,
      lastEventMessage: `إجابة صحيحة من ${actorName}: «${card.word}» تابعة لـ ${getTeamLabel(activeTeam)}!`,
    };
  }

  // 4. Neutral or Opponent card -> Turn ends immediately
  const cardDesc =
    card.color === 'neutral'
      ? 'كلمة محايدة'
      : `تابعة لـ ${getTeamLabel(otherTeam)}`;

  return {
    ...game,
    board: nextBoard,
    redRemaining,
    blueRemaining,
    currentTeam: otherTeam,
    turnStage: 'giving-clue',
    turnNumber: game.turnNumber + 1,
    currentClue: null,
    guessesRemaining: 0,
    lastEventMessage: `كشف ${actorName} «${card.word}» (${cardDesc}) — انتهى الدور وانتقل إلى ${getTeamLabel(otherTeam)}.`,
  };
}

export function applyCodenamesEndTurn(game: CodenamesGameState): CodenamesGameState {
  if (game.phase !== 'playing' || game.turnStage !== 'guessing') return game;
  const otherTeam = getOtherTeam(game.currentTeam);
  return {
    ...game,
    currentTeam: otherTeam,
    turnStage: 'giving-clue',
    turnNumber: game.turnNumber + 1,
    currentClue: null,
    guessesRemaining: 0,
    lastEventMessage: `أنهى ${getTeamLabel(game.currentTeam)} دوره — الدور الآن لـ ${getTeamLabel(otherTeam)}.`,
  };
}

const DEMO_CLUE_WORDS = [
  'طبيعة',
  'مغامرة',
  'سفر',
  'تاريخ',
  'حياة',
  'قوة',
  'ليل',
  'ضوء',
  'حركة',
  'مكان',
];

export function pickDemoClueForTeam(game: CodenamesGameState): {
  word: string;
  count: number;
} {
  const boardWordSet = new Set(game.board.map((c) => c.word));
  const usedClues = new Set((game.clueHistory ?? []).map((c) => c.word));
  const candidate =
    DEMO_CLUE_WORDS.find((w) => !boardWordSet.has(w) && !usedClues.has(w)) ?? 'مفتاح';

  const remainingForTeam = game.board.filter(
    (c) => c.color === game.currentTeam && !c.revealed,
  ).length;
  const count = Math.min(remainingForTeam, Math.random() < 0.5 ? 2 : 3);
  return { word: candidate, count: Math.max(1, count) };
}

export function pickDemoGuessCardIndex(game: CodenamesGameState): number | null {
  const unrevealed = game.board.filter((c) => !c.revealed);
  if (unrevealed.length === 0) return null;

  const teamCards = unrevealed.filter((c) => c.color === game.currentTeam);
  const safeOthers = unrevealed.filter(
    (c) => c.color !== game.currentTeam && c.color !== 'assassin',
  );

  // Demo operatives guess a team card ~72% of the time for realistic matches
  if (teamCards.length > 0 && Math.random() < 0.72) {
    return teamCards[Math.floor(Math.random() * teamCards.length)].index;
  }
  if (safeOthers.length > 0 && Math.random() < 0.88) {
    return safeOthers[Math.floor(Math.random() * safeOthers.length)].index;
  }
  return unrevealed[Math.floor(Math.random() * unrevealed.length)].index;
}
