import { pickCodenamesBoardWords } from '../data/codenamesWords';
import type {
  CodenamesAssignment,
  CodenamesCard,
  CodenamesCardColor,
  CodenamesClue,
  CodenamesGameState,
  CodenamesLogEntry,
  CodenamesRole,
  CodenamesSettings,
  CodenamesTeam,
  CodenamesTurnBanner,
  Player,
  RoomState,
} from '../types/game';

export const CODENAMES_MIN_PLAYERS = 2;

export const CODENAMES_UNLIMITED_CLUE_COUNT = 99;

export const CODENAMES_TIMER_DURATION_OPTIONS = [30, 60, 90, 120, 180] as const;

export const DEFAULT_CODENAMES_SETTINGS: CodenamesSettings = {
  mode: 'classic',
  wordPack: 'all',
  timerEnabled: false,
  turnDurationSec: 90,
  clueTimerEnabled: false,
  clueDurationSec: 60,
  guessTimerEnabled: false,
  guessDurationSec: 90,
  teamsLocked: false,
  allowBonusGuess: true,
};

function clampCodenamesDuration(raw: unknown, fallback: number): number {
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 15 && num <= 300) {
    return Math.round(num);
  }
  return fallback;
}

export function normalizeCodenamesSettings(
  raw?: Partial<CodenamesSettings> | null,
): CodenamesSettings {
  const mode = raw?.mode === 'blitz' ? 'blitz' : 'classic';
  const wordPack =
    raw?.wordPack === 'classic' ||
    raw?.wordPack === 'culture' ||
    raw?.wordPack === 'daily' ||
    raw?.wordPack === 'all'
      ? raw.wordPack
      : 'all';
  const defaultFallback = mode === 'blitz' ? 60 : 90;
  const turnDurationSec = clampCodenamesDuration(raw?.turnDurationSec, defaultFallback);

  const clueTimerEnabled =
    typeof raw?.clueTimerEnabled === 'boolean'
      ? raw.clueTimerEnabled
      : Boolean(raw?.timerEnabled);
  const guessTimerEnabled =
    typeof raw?.guessTimerEnabled === 'boolean'
      ? raw.guessTimerEnabled
      : Boolean(raw?.timerEnabled);

  const clueDurationSec = clampCodenamesDuration(
    raw?.clueDurationSec,
    raw?.turnDurationSec !== undefined ? turnDurationSec : mode === 'blitz' ? 45 : 60,
  );
  const guessDurationSec = clampCodenamesDuration(
    raw?.guessDurationSec,
    raw?.turnDurationSec !== undefined ? turnDurationSec : mode === 'blitz' ? 60 : 90,
  );

  return {
    mode,
    wordPack,
    timerEnabled: clueTimerEnabled || guessTimerEnabled,
    turnDurationSec: guessDurationSec,
    clueTimerEnabled,
    clueDurationSec,
    guessTimerEnabled,
    guessDurationSec,
    teamsLocked: Boolean(raw?.teamsLocked),
    allowBonusGuess: raw?.allowBonusGuess !== false,
  };
}

export function getActiveTurnDurationSec(
  settingsInput: Partial<CodenamesSettings> | undefined | null,
  turnStage: 'giving-clue' | 'guessing',
): number | null {
  const settings = normalizeCodenamesSettings(settingsInput);
  if (turnStage === 'giving-clue') {
    return settings.clueTimerEnabled ? (settings.clueDurationSec ?? 60) : null;
  }
  return settings.guessTimerEnabled ? (settings.guessDurationSec ?? 90) : null;
}

export function formatClueCount(count: number): string {
  if (count === CODENAMES_UNLIMITED_CLUE_COUNT) return '∞';
  return String(count);
}

export function isUnlimitedClueCount(count: number | null | undefined): boolean {
  return count === 0 || count === CODENAMES_UNLIMITED_CLUE_COUNT;
}

export function getCodenamesCardSuggestionKey(cardIndex: number): string {
  return `c${cardIndex}`;
}

export function getCardSuggestedBy(
  game: CodenamesGameState,
  cardIndex: number,
): string[] {
  const key = getCodenamesCardSuggestionKey(cardIndex);
  const raw = game.cardSuggestions?.[key];
  return Array.isArray(raw) ? raw : [];
}

export function normalizeArabicClueWord(word: string): string {
  return word
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

function stripArabicDefiniteArticle(normalized: string): string {
  return normalized.length > 3 && normalized.startsWith('ال')
    ? normalized.slice(2)
    : normalized;
}

function makeLogId(): string {
  return `cn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeBanner(
  team: CodenamesTeam,
  tone: CodenamesTurnBanner['tone'],
  title: string,
  subtitle: string,
): CodenamesTurnBanner {
  return {
    id: makeLogId(),
    team,
    tone,
    title,
    subtitle,
  };
}

function appendLog(
  existing: CodenamesLogEntry[] | undefined,
  entry: Omit<CodenamesLogEntry, 'id' | 'createdAt'>,
): CodenamesLogEntry[] {
  const next: CodenamesLogEntry = {
    ...entry,
    id: makeLogId(),
    createdAt: Date.now(),
  };
  return [next, ...(existing ?? [])].slice(0, 60);
}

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
    if (teamList.length === 0) return;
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

/**
 * Keeps only assignments for players currently in the room.
 * Unassigned players intentionally remain Spectators so players can
 * choose Operatives, Spymasters, or Spectators freely (or after Reset Teams).
 */
export function sanitizeAssignments(
  players: Record<string, Player>,
  existing: Record<string, CodenamesAssignment> | undefined,
): Record<string, CodenamesAssignment> {
  const valid: Record<string, CodenamesAssignment> = {};
  const playerList = Object.values(players);

  for (const player of playerList) {
    const current = existing?.[player.id];
    if (
      current &&
      (current.team === 'red' || current.team === 'blue') &&
      (current.role === 'spymaster' || current.role === 'operative')
    ) {
      valid[player.id] = { team: current.team, role: current.role };
    }
  }

  return valid;
}

export function updatePlayerAssignment(
  players: Record<string, Player>,
  currentAssignments: Record<string, CodenamesAssignment>,
  targetPlayerId: string,
  team: CodenamesTeam | null,
  role: CodenamesRole | 'spectator',
): Record<string, CodenamesAssignment> {
  if (!players[targetPlayerId]) return currentAssignments;
  const next: Record<string, CodenamesAssignment> = {};
  for (const [id, assignment] of Object.entries(currentAssignments)) {
    if (players[id]) {
      next[id] = { ...assignment };
    }
  }

  if (!team || role === 'spectator') {
    delete next[targetPlayerId];
    return sanitizeAssignments(players, next);
  }

  next[targetPlayerId] = { team, role };
  return sanitizeAssignments(players, next);
}

export function createCodenamesTeamSetupState(
  room: RoomState,
  options?: { preserveAssignments?: boolean; resetToSpectators?: boolean },
): CodenamesGameState {
  const players = room.players || {};
  if (Object.keys(players).length < CODENAMES_MIN_PLAYERS) {
    throw new Error('تحتاج لعبة كود نيمز إلى لاعبين اثنين على الأقل للبدء.');
  }

  const preserve = options?.preserveAssignments !== false;
  let assignments: Record<string, CodenamesAssignment>;
  if (options?.resetToSpectators) {
    assignments = {};
  } else if (
    preserve &&
    room.codenamesGame?.assignments &&
    Object.keys(room.codenamesGame.assignments).length > 0
  ) {
    assignments = sanitizeAssignments(players, room.codenamesGame.assignments);
  } else {
    assignments = buildBalancedAssignments(players, false);
  }

  const settings = normalizeCodenamesSettings(room.codenamesGame?.settings);

  return {
    roundNumber: room.codenamesGame?.roundNumber ?? 0,
    phase: 'team-setup',
    assignments,
    settings,
    startingTeam: 'red',
    currentTeam: 'red',
    turnStage: 'giving-clue',
    turnNumber: 1,
    turnStartedAt: null,
    board: [],
    currentClue: null,
    guessesRemaining: 0,
    guessesMadeThisTurn: 0,
    cardSuggestions: {},
    lastTurnBanner: null,
    clueHistory: [],
    gameLog: [],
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
  const settings = normalizeCodenamesSettings(room.codenamesGame?.settings);
  let assignments = sanitizeAssignments(players, room.codenamesGame?.assignments);

  // If no players joined teams yet, auto-balance them smoothly on launch
  if (Object.keys(assignments).length === 0) {
    assignments = buildBalancedAssignments(players, false);
  }

  const redMembers = Object.entries(assignments).filter(([, a]) => a.team === 'red');
  const blueMembers = Object.entries(assignments).filter(([, a]) => a.team === 'blue');
  if (redMembers.length === 0 || blueMembers.length === 0) {
    throw new Error('يجب أن يحتوي كل من الفريق الأحمر والفريق الأزرق على لاعب واحد على الأقل.');
  }

  // Ensure each team has at least one spymaster when launching
  if (!redMembers.some(([, a]) => a.role === 'spymaster')) {
    assignments[redMembers[0][0]] = { team: 'red', role: 'spymaster' };
  }
  if (!blueMembers.some(([, a]) => a.role === 'spymaster')) {
    assignments[blueMembers[0][0]] = { team: 'blue', role: 'spymaster' };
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
  const boardWords = pickCodenamesBoardWords(usedWords, settings.wordPack);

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
  const startMessage = `يبدأ ${startingTeamName} أولاً (٩ بطاقات). بانتظار تلميح قائد الشفرة.`;

  return {
    codenamesGame: {
      roundNumber: nextRound,
      phase: 'playing',
      assignments,
      settings,
      startingTeam,
      currentTeam: startingTeam,
      turnStage: 'giving-clue',
      turnNumber: 1,
      turnStartedAt:
        getActiveTurnDurationSec(settings, 'giving-clue') !== null ? Date.now() : null,
      board,
      currentClue: null,
      guessesRemaining: 0,
      guessesMadeThisTurn: 0,
      cardSuggestions: {},
      lastTurnBanner: makeBanner(
        startingTeam,
        startingTeam,
        `البداية مع ${startingTeamName}`,
        'لديه ٩ بطاقات للبحث عنها. بانتظار تلميح قائد الشفرة.',
      ),
      clueHistory: [],
      gameLog: appendLog([], {
        type: 'start',
        team: startingTeam,
        message: startMessage,
      }),
      redTotal,
      blueTotal,
      redRemaining: redTotal,
      blueRemaining: blueTotal,
      winnerTeam: null,
      winReason: null,
      assassinWord: null,
      lastEventMessage: startMessage,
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

export function isTeamSpymaster(
  assignments: Record<string, CodenamesAssignment>,
  team: CodenamesTeam,
  playerId: string,
): boolean {
  const assignment = assignments[playerId];
  return assignment?.team === team && assignment.role === 'spymaster';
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

  const normalizedInput = normalizeArabicClueWord(trimmed);
  const strippedInput = stripArabicDefiniteArticle(normalizedInput);
  const collidesWithBoard = game.board.some((card) => {
    if (card.revealed) return false;
    const normCard = normalizeArabicClueWord(card.word);
    const strippedCard = stripArabicDefiniteArticle(normCard);
    return (
      normCard === normalizedInput ||
      strippedCard === strippedInput ||
      (strippedInput.length >= 3 &&
        strippedCard.length >= 3 &&
        (strippedCard.includes(strippedInput) || strippedInput.includes(strippedCard)))
    );
  });
  if (collidesWithBoard) {
    throw new Error(
      'لا يمكن استخدام كلمة موجودة على اللوحة أو مشتقة مباشرة منها كتلميح!',
    );
  }

  const settings = normalizeCodenamesSettings(game.settings);
  const safeCount =
    count === CODENAMES_UNLIMITED_CLUE_COUNT
      ? CODENAMES_UNLIMITED_CLUE_COUNT
      : Math.max(0, Math.min(9, Math.floor(count)));

  const unlimited = isUnlimitedClueCount(safeCount);
  const guessesRemaining = unlimited
    ? CODENAMES_UNLIMITED_CLUE_COUNT
    : settings.allowBonusGuess
      ? safeCount + 1
      : safeCount;

  const actor = players[actorId];
  const actorName = actor?.name ?? 'قائد الشفرة';
  const clue: CodenamesClue = {
    word: trimmed,
    count: safeCount,
    team: game.currentTeam,
    givenById: actorId,
    givenByName: actorName,
    turnNumber: game.turnNumber,
  };

  const countDisplay = formatClueCount(safeCount);
  const msg = `أعطى ${actorName} التلميح «${clue.word}» (${countDisplay})`;
  const bannerSubtitle =
    safeCount === 0
      ? 'الرقم 0 يعني لا توجد بطاقات لفريقك مرتبطة بهذا التلميح — التخمين حر ومفتوح.'
      : safeCount === CODENAMES_UNLIMITED_CLUE_COUNT
        ? 'الرمز ∞ يمنح الفريق تخمينات غير محدودة حتى الخطأ أو إنهاء الدور.'
        : settings.allowBonusGuess
          ? `يمكن للفريق تخمين حتى ${guessesRemaining} بطاقات (${safeCount} + 1 إضافية).`
          : `يمكن للفريق تخمين حتى ${guessesRemaining} بطاقات في هذا الدور.`;

  return {
    ...game,
    turnStage: 'guessing',
    turnStartedAt:
      getActiveTurnDurationSec(settings, 'guessing') !== null ? Date.now() : null,
    currentClue: clue,
    guessesRemaining,
    guessesMadeThisTurn: 0,
    cardSuggestions: {},
    lastTurnBanner: makeBanner(
      game.currentTeam,
      game.currentTeam,
      `تلميح ${getTeamLabel(game.currentTeam)}: «${clue.word}» (${countDisplay})`,
      bannerSubtitle,
    ),
    clueHistory: [clue, ...(game.clueHistory ?? [])],
    gameLog: appendLog(game.gameLog, {
      type: 'clue',
      team: game.currentTeam,
      actorName,
      word: clue.word,
      count: safeCount,
      message: msg,
    }),
    lastEventMessage: msg,
  };
}

export function applyCodenamesToggleSuggestion(
  game: CodenamesGameState,
  _players: Record<string, Player>,
  actorId: string,
  cardIndex: number,
): CodenamesGameState {
  if (game.phase !== 'playing' || game.turnStage !== 'guessing') return game;
  const assignment = game.assignments[actorId];
  if (assignment?.team !== game.currentTeam || assignment.role !== 'operative') {
    return game;
  }
  const card = game.board[cardIndex];
  if (!card || card.revealed) return game;

  const key = getCodenamesCardSuggestionKey(cardIndex);
  const prevSuggestions = game.cardSuggestions ?? {};
  const existingForCard = Array.isArray(prevSuggestions[key])
    ? prevSuggestions[key]
    : [];

  const alreadySuggested = existingForCard.includes(actorId);
  const nextForCard = alreadySuggested
    ? existingForCard.filter((id) => id !== actorId)
    : [...existingForCard, actorId];

  const nextSuggestions: Record<string, string[]> = { ...prevSuggestions };
  if (nextForCard.length === 0) {
    delete nextSuggestions[key];
  } else {
    nextSuggestions[key] = nextForCard;
  }

  return {
    ...game,
    cardSuggestions: nextSuggestions,
  };
}

export function applyCodenamesGuess(
  game: CodenamesGameState,
  players: Record<string, Player>,
  actorId: string,
  cardIndex: number,
): CodenamesGameState {
  if (game.phase !== 'playing' || game.turnStage !== 'guessing') return game;
  const assignment = game.assignments[actorId];
  const actorPlayer = players[actorId];
  const isAutomatedActor = Boolean(actorPlayer?.isBot || actorPlayer?.isDemo);
  const teamHasAnyOperative = Object.entries(game.assignments).some(
    ([id, a]) =>
      a.team === game.currentTeam && a.role === 'operative' && Boolean(players[id]),
  );
  const canRevealAsOperative =
    assignment?.team === game.currentTeam && assignment.role === 'operative';
  const canRevealAsSoloBotFallback =
    assignment?.team === game.currentTeam && isAutomatedActor && !teamHasAnyOperative;
  if (!canRevealAsOperative && !canRevealAsSoloBotFallback) return game;

  const card = game.board[cardIndex];
  if (!card || card.revealed) return game;

  const settings = normalizeCodenamesSettings(game.settings);
  const nextBoard = game.board.map((c, idx) =>
    idx === cardIndex ? { ...c, revealed: true, revealedBy: actorId } : c,
  );

  const redRemaining = nextBoard.filter((c) => c.color === 'red' && !c.revealed).length;
  const blueRemaining = nextBoard.filter((c) => c.color === 'blue' && !c.revealed).length;
  const actorName = players[actorId]?.name ?? 'لاعب';
  const activeTeam = game.currentTeam;
  const otherTeam = getOtherTeam(activeTeam);
  const nextGuessesMade = (game.guessesMadeThisTurn ?? 0) + 1;

  // 1. Assassin Card -> Immediate loss for active team
  if (card.color === 'assassin') {
    const msg = `كشف ${actorName} بطاقة القاتل السوداء «${card.word}»! فاز ${getTeamLabel(otherTeam)} فوراً.`;
    return {
      ...game,
      board: nextBoard,
      redRemaining,
      blueRemaining,
      phase: 'finished',
      turnStartedAt: null,
      winnerTeam: otherTeam,
      winReason: 'assassin',
      assassinWord: card.word,
      guessesRemaining: 0,
      guessesMadeThisTurn: nextGuessesMade,
      cardSuggestions: {},
      lastTurnBanner: makeBanner(
        otherTeam,
        'assassin',
        'بطاقة القاتل السوداء — خسارة فورية!',
        msg,
      ),
      gameLog: appendLog(game.gameLog, {
        type: 'win',
        team: otherTeam,
        actorName,
        word: card.word,
        cardColor: 'assassin',
        message: msg,
      }),
      lastEventMessage: msg,
    };
  }

  // 2. Check if either team found all their cards
  if (redRemaining === 0 || blueRemaining === 0) {
    const winnerTeam: CodenamesTeam = redRemaining === 0 ? 'red' : 'blue';
    const msg = `كشف ${actorName} «${card.word}» — فاز ${getTeamLabel(winnerTeam)}!`;
    return {
      ...game,
      board: nextBoard,
      redRemaining,
      blueRemaining,
      phase: 'finished',
      turnStartedAt: null,
      winnerTeam,
      winReason: 'all-found',
      guessesRemaining: 0,
      guessesMadeThisTurn: nextGuessesMade,
      cardSuggestions: {},
      lastTurnBanner: makeBanner(
        winnerTeam,
        winnerTeam,
        `فاز ${getTeamLabel(winnerTeam)}!`,
        `تم كشف جميع بطاقات ${getTeamLabel(winnerTeam)} السرية بنجاح.`,
      ),
      gameLog: appendLog(game.gameLog, {
        type: 'win',
        team: winnerTeam,
        actorName,
        word: card.word,
        cardColor: card.color,
        message: msg,
      }),
      lastEventMessage: msg,
    };
  }

  // 3. Correct team card!
  if (card.color === activeTeam) {
    const unlimited = isUnlimitedClueCount(game.currentClue?.count);
    const nextRemainingGuesses = unlimited
      ? CODENAMES_UNLIMITED_CLUE_COUNT
      : game.guessesRemaining - 1;

    if (!unlimited && nextRemainingGuesses <= 0) {
      const msg = `كشف ${actorName} «${card.word}» (صحيح) — انتهت تخمينات الدور وينتقل الدور إلى ${getTeamLabel(otherTeam)}.`;
      return {
        ...game,
        board: nextBoard,
        redRemaining,
        blueRemaining,
        currentTeam: otherTeam,
        turnStage: 'giving-clue',
        turnNumber: game.turnNumber + 1,
        turnStartedAt:
          getActiveTurnDurationSec(settings, 'giving-clue') !== null ? Date.now() : null,
        currentClue: null,
        guessesRemaining: 0,
        guessesMadeThisTurn: 0,
        cardSuggestions: {},
        lastTurnBanner: makeBanner(
          otherTeam,
          otherTeam,
          `انتقل الدور إلى ${getTeamLabel(otherTeam)}`,
          `كشف ${actorName} «${card.word}» بنجاح واكتمل الحد الأقصى لتخمينات الدور.`,
        ),
        gameLog: appendLog(game.gameLog, {
          type: 'guess',
          team: activeTeam,
          actorName,
          word: card.word,
          cardColor: card.color,
          message: msg,
        }),
        lastEventMessage: msg,
      };
    }

    const remainingSuggestions: Record<string, string[]> = {
      ...(game.cardSuggestions ?? {}),
    };
    delete remainingSuggestions[getCodenamesCardSuggestionKey(cardIndex)];

    const activeTeamForLabel =
      activeTeam === 'red' ? 'للفريق الأحمر' : 'للفريق الأزرق';
    const msg = `كشف ${actorName} «${card.word}» — إجابة صحيحة ${activeTeamForLabel}!`;
    return {
      ...game,
      board: nextBoard,
      redRemaining,
      blueRemaining,
      guessesRemaining: nextRemainingGuesses,
      guessesMadeThisTurn: nextGuessesMade,
      cardSuggestions: remainingSuggestions,
      lastTurnBanner: makeBanner(
        activeTeam,
        activeTeam,
        `إجابة صحيحة: «${card.word}»`,
        unlimited
          ? 'يمكنكم متابعة التخمين الحر أو الضغط على «إنهاء الدور».'
          : `متبقٍ ${nextRemainingGuesses} تخمينات — تابعوا أو أنهوا الدور بأمان.`,
      ),
      gameLog: appendLog(game.gameLog, {
        type: 'guess',
        team: activeTeam,
        actorName,
        word: card.word,
        cardColor: card.color,
        message: msg,
      }),
      lastEventMessage: msg,
    };
  }

  // 4. Innocent Bystander (Neutral) or Opponent card -> Turn ends immediately
  const isNeutral = card.color === 'neutral';
  const otherTeamForLabel = otherTeam === 'red' ? 'للفريق الأحمر' : 'للفريق الأزرق';
  const cardDesc = isNeutral ? 'مارة أبرياء (محايدة)' : `تابعة ${otherTeamForLabel}`;
  const msg = `كشف ${actorName} «${card.word}» (${cardDesc}) — انتقل الدور إلى ${getTeamLabel(otherTeam)}.`;

  return {
    ...game,
    board: nextBoard,
    redRemaining,
    blueRemaining,
    currentTeam: otherTeam,
    turnStage: 'giving-clue',
    turnNumber: game.turnNumber + 1,
    turnStartedAt:
      getActiveTurnDurationSec(settings, 'giving-clue') !== null ? Date.now() : null,
    currentClue: null,
    guessesRemaining: 0,
    guessesMadeThisTurn: 0,
    cardSuggestions: {},
    lastTurnBanner: makeBanner(
      otherTeam,
      isNeutral ? 'neutral' : otherTeam,
      isNeutral
        ? `مارة أبرياء — انتقل الدور إلى ${getTeamLabel(otherTeam)}`
        : `بطاقة للخصم — انتقل الدور إلى ${getTeamLabel(otherTeam)}`,
      `كشف ${actorName} «${card.word}» (${cardDesc}).`,
    ),
    gameLog: appendLog(game.gameLog, {
      type: 'guess',
      team: activeTeam,
      actorName,
      word: card.word,
      cardColor: card.color,
      message: msg,
    }),
    lastEventMessage: msg,
  };
}

export function applyCodenamesEndTurn(
  game: CodenamesGameState,
  timedOut = false,
): CodenamesGameState {
  if (game.phase !== 'playing') return game;
  if (!timedOut && game.turnStage !== 'guessing') return game;
  const settings = normalizeCodenamesSettings(game.settings);
  const otherTeam = getOtherTeam(game.currentTeam);
  const otherTeamForLabel = otherTeam === 'red' ? 'للفريق الأحمر' : 'للفريق الأزرق';
  const msg = timedOut
    ? `انتهى وقت ${getTeamLabel(game.currentTeam)} — انتقل الدور إلى ${getTeamLabel(otherTeam)}.`
    : `أنهى ${getTeamLabel(game.currentTeam)} دوره — الدور الآن ${otherTeamForLabel}.`;

  return {
    ...game,
    currentTeam: otherTeam,
    turnStage: 'giving-clue',
    turnNumber: game.turnNumber + 1,
    turnStartedAt:
      getActiveTurnDurationSec(settings, 'giving-clue') !== null ? Date.now() : null,
    currentClue: null,
    guessesRemaining: 0,
    guessesMadeThisTurn: 0,
    cardSuggestions: {},
    lastTurnBanner: makeBanner(
      otherTeam,
      otherTeam,
      `انتقل الدور إلى ${getTeamLabel(otherTeam)}`,
      timedOut
        ? `انتهى وقت ${getTeamLabel(game.currentTeam)} تلقائياً.`
        : `أنهى ${getTeamLabel(game.currentTeam)} دوره اختيارياً.`,
    ),
    gameLog: appendLog(game.gameLog, {
      type: timedOut ? 'timeout' : 'end-turn',
      team: game.currentTeam,
      message: msg,
    }),
    lastEventMessage: msg,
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
