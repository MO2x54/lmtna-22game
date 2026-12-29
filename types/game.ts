import type { ReactNode } from 'react';

export type GameId =
  | 'bara-elsalfa'
  | 'meen-feena'
  | 'codenames'
  | 'draw-guess'
  | 'telephone'
  | 'would-you-rather'
  | 'letter-challenge'
  | 'domino'
  | 'shayeb'
  | 'spades'
  | 'ikhdaahom'
  | 'mafia'
  | 'meen-elaqrab'
  | 'who-am-i'
  | 'mazad'
  | 'trivia'
  | 'buzzer'
  | 'flags'
  | 'proverbs'
  | 'royal-rumble'
  | 'word-rush'
  | 'reversed-words'
  | 'billiards'
  | 'uno'
  | 'connect4'
  | 'xo'
  | 'chess'
  | 'with-or-against'
  | 'minigolf'
  | 'skru';

export type RoomStatus = 'lobby' | 'playing';

export type ConnectionMode = 'firebase' | 'local';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export type SharedQuizCategoryId =
  | 'mixed'
  | 'history-science'
  | 'geography-places'
  | 'sports'
  | 'arts-media'
  | 'culture-oddities'
  | 'games-characters'
  | 'nature-animals';

export type SharedQuizConcreteCategoryId = Exclude<SharedQuizCategoryId, 'mixed'>;

// ---------- Bara El Salfa Types ----------

export type BaraCategoryId =
  | 'random'
  | 'food'
  | 'movies'
  | 'places'
  | 'animals'
  | 'drinks'
  | 'sports'
  | 'objects';

export type BaraConcreteCategoryId = Exclude<BaraCategoryId, 'random'>;

export type BaraDurationMinutes = 3 | 5 | 7;

export type BaraPhase =
  | 'role-reveal'
  | 'discussion'
  | 'voting'
  | 'outsider-guess'
  | 'results';

export interface BaraSettings {
  category: BaraCategoryId;
  discussionMinutes: BaraDurationMinutes;
}

export interface BaraRoundResult {
  outsiderCaught: boolean;
  outsiderGuessedCorrectly: boolean;
  topVotedIds: string[];
  voteCounts: Record<string, number>;
  pointsAwarded: Record<string, number>;
}

export interface BaraGameState {
  roundNumber: number;
  phase: BaraPhase;
  categoryId: BaraConcreteCategoryId;
  secretWord: string;
  outsiderId: string;
  guessOptions: string[];
  discussionMinutes: BaraDurationMinutes;
  timerEnabled?: boolean;
  discussionEndsAt: number | null;
  readyPlayerIds: Record<string, boolean>;
  votes: Record<string, string>;
  outsiderGuess: string | null;
  result: BaraRoundResult | null;
}

// ---------- Meen Feena Types ----------

export type MeenCategoryId =
  | 'mixed'
  | 'travel'
  | 'food'
  | 'games'
  | 'forgetful'
  | 'daily'
  | 'pranks';

export type MeenConcreteCategoryId = Exclude<MeenCategoryId, 'mixed'>;

export type MeenRoundsOption = 5 | 8 | 10;

export type MeenPhase = 'voting' | 'round-results' | 'final-results';

export interface MeenSettings {
  totalRounds: MeenRoundsOption;
  category: MeenCategoryId;
  autoAdvanceSec?: number;
}

export interface MeenDataEntry {
  id: string;
  category: string;
  prompt: string;
}

export interface MeenQuestion {
  id: string;
  text: string;
  category: MeenConcreteCategoryId;
}

export interface MeenRoundResult {
  voteCounts: Record<string, number>;
  totalVotesCast: number;
  winnerIds: string[];
  maxVotes: number;
  pointsAwarded: Record<string, number>;
}

export interface MeenGameState {
  roundNumber: number;
  totalRounds: number;
  phase: MeenPhase;
  category: MeenCategoryId;
  questionDeck: MeenQuestion[];
  currentQuestion: MeenQuestion;
  votingDurationSec: number;
  timerEnabled?: boolean;
  autoAdvanceSec?: number;
  votingEndsAt: number | null;
  votes: Record<string, string>;
  roundResult: MeenRoundResult | null;
  matchScores: Record<string, number>;
  totalVotesReceived: Record<string, number>;
}

// ---------- Codenames Types ----------

export type CodenamesTeam = 'red' | 'blue';

export type CodenamesRole = 'spymaster' | 'operative';

export type CodenamesMode = 'classic' | 'blitz';

export type CodenamesWordPackId = 'all' | 'classic' | 'culture' | 'daily';

export type CodenamesCardColor = 'red' | 'blue' | 'neutral' | 'assassin';

export type CodenamesPhase = 'team-setup' | 'playing' | 'finished';

export type CodenamesTurnStage = 'giving-clue' | 'guessing';

export type CodenamesWinReason = 'all-found' | 'assassin';

export interface CodenamesSettings {
  mode: CodenamesMode;
  wordPack: CodenamesWordPackId;
  timerEnabled: boolean;
  turnDurationSec: number;
  clueTimerEnabled?: boolean;
  clueDurationSec?: number;
  guessTimerEnabled?: boolean;
  guessDurationSec?: number;
  teamsLocked: boolean;
  allowBonusGuess: boolean;
}

export interface CodenamesAssignment {
  team: CodenamesTeam;
  role: CodenamesRole;
}

export interface CodenamesCard {
  index: number;
  word: string;
  color: CodenamesCardColor;
  revealed: boolean;
  revealedBy?: string | null;
}

export interface CodenamesClue {
  word: string;
  count: number;
  team: CodenamesTeam;
  givenById: string;
  givenByName: string;
  turnNumber: number;
}

export interface CodenamesLogEntry {
  id: string;
  type: 'start' | 'clue' | 'guess' | 'end-turn' | 'timeout' | 'win';
  team?: CodenamesTeam;
  actorName?: string;
  word?: string;
  count?: number;
  cardColor?: CodenamesCardColor;
  message: string;
  createdAt: number;
}

export interface CodenamesTurnBanner {
  id: string;
  team: CodenamesTeam;
  tone: 'blue' | 'red' | 'neutral' | 'assassin';
  title: string;
  subtitle: string;
}

export interface CodenamesGameState {
  roundNumber: number;
  phase: CodenamesPhase;
  assignments: Record<string, CodenamesAssignment>;
  settings?: CodenamesSettings;
  startingTeam: CodenamesTeam;
  currentTeam: CodenamesTeam;
  turnStage: CodenamesTurnStage;
  turnNumber: number;
  turnStartedAt?: number | null;
  board: CodenamesCard[];
  currentClue: CodenamesClue | null;
  guessesRemaining: number;
  guessesMadeThisTurn?: number;
  cardSuggestions?: Record<string, string[]>;
  lastTurnBanner?: CodenamesTurnBanner | null;
  clueHistory: CodenamesClue[];
  gameLog?: CodenamesLogEntry[];
  redTotal: number;
  blueTotal: number;
  redRemaining: number;
  blueRemaining: number;
  winnerTeam: CodenamesTeam | null;
  winReason: CodenamesWinReason | null;
  assassinWord: string | null;
  lastEventMessage: string | null;
}

// ---------- Draw & Guess Types ----------

export type DrawCategoryId =
  | 'all'
  | 'objects'
  | 'animals'
  | 'food'
  | 'characters'
  | 'places';

export type DrawConcreteCategoryId = Exclude<DrawCategoryId, 'all'>;

export type DrawRoundsOption = 1 | 2 | 3;

export type DrawDurationOption = 60 | 90;

export type DrawPhase =
  | 'choosing-word'
  | 'drawing'
  | 'turn-summary'
  | 'final-results';

export interface DrawSettings {
  roundsPerPlayer: DrawRoundsOption;
  drawDurationSec: DrawDurationOption;
  category: DrawCategoryId;
}

export interface DrawWordEntry {
  word: string;
  category: DrawConcreteCategoryId;
  difficulty: 'سهل' | 'متوسط';
}

export interface DrawPoint {
  x: number;
  y: number;
}

export type DrawToolKind = 'freehand' | 'fill' | 'line' | 'rect' | 'ellipse';

export interface DrawStroke {
  id: string;
  color: string;
  size: number;
  tool?: DrawToolKind;
  filled?: boolean;
  isEraser?: boolean;
  points: DrawPoint[];
}

export interface DrawChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  kind: 'guess' | 'correct' | 'close' | 'system';
  pointsEarned?: number;
  createdAt: number;
}

export interface DrawGameState {
  phase: DrawPhase;
  roundsPerPlayer: DrawRoundsOption;
  drawDurationSec: DrawDurationOption;
  category: DrawCategoryId;
  turnOrder: string[];
  turnIndex: number;
  drawerId: string;
  wordOptions: DrawWordEntry[];
  currentWord: DrawWordEntry | null;
  timerEnabled?: boolean;
  turnEndsAt: number | null;
  strokes: DrawStroke[];
  messages: DrawChatMessage[];
  guessedPlayerIds: Record<string, boolean>;
  turnPointsAwarded: Record<string, number>;
  matchScores: Record<string, number>;
  correctGuessesCount: Record<string, number>;
  wordCountRevealed?: boolean;
  revealedLetterIndices?: number[];
}

// ---------- Telephone (تليفون قديم) Types ----------

export type TelephoneWriteDurationOption = 30 | 45 | 60;

export type TelephoneDrawDurationOption = 60 | 90;

export type TelephoneRoundsOption = 1 | 2;

export type TelephonePhase = 'playing-step' | 'gallery' | 'awards';

export type TelephoneStepType = 'write' | 'draw' | 'guess';

export interface TelephoneSettings {
  totalRounds: TelephoneRoundsOption;
  writeDurationSec: TelephoneWriteDurationOption;
  drawDurationSec: TelephoneDrawDurationOption;
}

export interface TelephoneEntry {
  stepIndex: number;
  type: TelephoneStepType;
  authorId: string;
  authorName: string;
  authorAvatarId: string;
  text?: string;
  strokes?: DrawStroke[];
  autoFilled?: boolean;
}

export interface TelephoneChain {
  ownerId: string;
  ownerName: string;
  ownerAvatarId: string;
  entries: TelephoneEntry[];
}

export interface TelephoneAwardsResult {
  funnyVoteCounts: Record<string, number>;
  bestDrawingVoteCounts: Record<string, number>;
  funnyWinnerChainIds: string[];
  bestDrawingWinnerKeys: string[];
  pointsAwarded: Record<string, number>;
}

export interface TelephoneGameState {
  roundNumber: number;
  totalRounds: TelephoneRoundsOption;
  phase: TelephonePhase;
  writeDurationSec: TelephoneWriteDurationOption;
  drawDurationSec: TelephoneDrawDurationOption;
  seatOrder: string[];
  totalSteps: number;
  currentStepIndex: number;
  timerEnabled?: boolean;
  stepEndsAt: number | null;
  stepSubmissions: Record<string, boolean>;
  chains: Record<string, TelephoneChain>;
  activeChainIndex: number;
  funnyChainVotes: Record<string, string>;
  bestDrawingVotes: Record<string, string>;
  awardsResult: TelephoneAwardsResult | null;
  matchScores: Record<string, number>;
}

// ---------- Would You Rather (لو خُيّرت) Types ----------

export type WyrCategoryId =
  | 'mixed'
  | 'daily'
  | 'food'
  | 'travel'
  | 'challenges'
  | 'powers'
  | 'social';

export type WyrConcreteCategoryId = Exclude<WyrCategoryId, 'mixed'>;

export type WyrRoundsOption = number;

export type WyrDurationOption = number;

export type WyrChoice = 'A' | 'B';

export type WyrPhase = 'voting' | 'round-results' | 'final-results';

export interface WyrSettings {
  totalRounds: WyrRoundsOption;
  votingDurationSec: WyrDurationOption;
  category: WyrCategoryId;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface WyrDataEntry {
  id: string;
  category: string;
  optionA: string;
  optionB: string;
}

export interface WyrQuestion {
  id: string;
  optionA: string;
  optionB: string;
  category: WyrConcreteCategoryId | 'custom';
  authorName?: string;
}

export interface WyrRoundResult {
  countA: number;
  countB: number;
  percentA: number;
  percentB: number;
  totalVotesCast: number;
  majorityChoice: WyrChoice | 'tie' | null;
  votersA: string[];
  votersB: string[];
  pointsAwarded: Record<string, number>;
}

export interface WyrGameState {
  roundNumber: number;
  totalRounds: number;
  phase: WyrPhase;
  category: WyrCategoryId;
  votingDurationSec: WyrDurationOption;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  questionDeck: WyrQuestion[];
  currentQuestion: WyrQuestion;
  votingStartedAt?: number | null;
  timerEnabled?: boolean;
  votingEndsAt: number | null;
  votes: Record<string, WyrChoice>;
  voteSubmittedAt?: Record<string, number>;
  roundResult: WyrRoundResult | null;
  matchScores: Record<string, number>;
  majorityMatches: Record<string, number>;
}

// ---------- Letter Challenge (تحدي الحروف) Types ----------

export type LetterRoundsOption = number;

export type LetterDurationOption = number;

export type LetterPresetPackId = 'classic' | 'pop' | 'mixed';

export type LetterPhase = 'writing' | 'review' | 'round-results' | 'final-results';

export interface LetterCategory {
  id: string;
  label: string;
  isCustom?: boolean;
}

export interface LetterSettings {
  totalRounds: LetterRoundsOption;
  durationSec: LetterDurationOption;
  categories: LetterCategory[];
  speedBonus?: boolean;
}

export interface LetterGameState {
  roundNumber: number;
  totalRounds: number;
  phase: LetterPhase;
  durationSec: LetterDurationOption;
  speedBonus?: boolean;
  categories: LetterCategory[];
  currentLetter: string;
  usedLetters: string[];
  writingStartedAt?: number | null;
  timerEnabled?: boolean;
  writingEndsAt: number | null;
  /** playerId -> { categoryId -> answerText } */
  submissions: Record<string, Record<string, string>>;
  submittedPlayerIds: Record<string, boolean>;
  submittedAt?: Record<string, number>;
  reviewCategoryIndex: number;
  /** `${categoryId}:${playerId}` -> true when rejected by Host */
  rejectedAnswers: Record<string, boolean>;
  /** `${categoryId}:${playerId}` -> true when forced duplicate (+5) by Host, false when forced unique */
  duplicateAnswers?: Record<string, boolean>;
  /** `${categoryId}:${playerId}` -> { objectorPlayerId -> true } */
  objections: Record<string, Record<string, boolean>>;
  /** playerId who pressed "أتوبيس كومبليت" to end writing early */
  busStoppedById?: string | null;
  roundPoints: Record<string, number>;
  matchScores: Record<string, number>;
}

// ---------- Snakes & Ladders (السلم والثعبان) Types ----------

export type SnakesLaddersSpeed = 'normal' | 'fast';

export type SnakesLaddersPhase = 'playing' | 'finished';

export type SnakesLaddersMoveEffect = 'none' | 'ladder' | 'snake' | 'bounce' | 'win';

export interface SnakesLaddersSettings {
  speed: SnakesLaddersSpeed;
  exactFinish: boolean;
}

export interface SnakesLaddersMoveEvent {
  id: string;
  playerId: string;
  diceValue: number;
  fromSquare: number;
  landedSquare: number;
  finalSquare: number;
  effect: SnakesLaddersMoveEffect;
  extraTurn: boolean;
  timestamp: number;
}

export interface SnakesLaddersGameState {
  phase: SnakesLaddersPhase;
  speed: SnakesLaddersSpeed;
  exactFinish: boolean;
  turnOrder: string[];
  currentTurnIndex: number;
  positions: Record<string, number>;
  rollCounts: Record<string, number>;
  laddersClimbed: Record<string, number>;
  snakesBitten: Record<string, number>;
  consecutiveSixes: number;
  lastMove: SnakesLaddersMoveEvent | null;
  winnerId: string | null;
  turnCount: number;
  startedAt: number;
}

// ---------- Bank Al-Haz (بنك الحظ) Types ----------

export type BankStartingCashOption = 1500 | 2000;

export type BankMaxTurnsOption = 0 | 40 | 60;

export type BankPhase = 'playing' | 'finished';

export type BankTurnStage = 'roll' | 'action';

export type BankTileKind =
  | 'start'
  | 'city'
  | 'station'
  | 'utility'
  | 'chance'
  | 'chest'
  | 'tax'
  | 'jail'
  | 'parking'
  | 'goto-jail';

export type BankColorGroup =
  | 'amber'
  | 'sky'
  | 'rose'
  | 'emerald'
  | 'violet'
  | 'orange'
  | 'gold'
  | 'cobalt';

export interface BankSettings {
  startingCash: BankStartingCashOption;
  maxTurns: BankMaxTurnsOption;
}

export interface BankPropertyState {
  ownerId: string;
  /** 0 = unimproved, 1..3 = houses, 4 = hotel */
  level: number;
  mortgaged: boolean;
}

export interface BankCardSnapshot {
  deck: 'chance' | 'chest';
  title: string;
  description: string;
  deltaCash?: number;
}

export interface BankMoveEvent {
  id: string;
  playerId: string;
  dice: [number, number];
  fromTile: number;
  toTile: number;
  passedStart: boolean;
  isDoubles: boolean;
  sentToJail: boolean;
  cardDrawn: BankCardSnapshot | null;
  summary: string;
  tone: 'neutral' | 'good' | 'bad' | 'card';
  timestamp: number;
}

export interface BankLogEntry {
  id: string;
  text: string;
  tone: 'neutral' | 'good' | 'bad' | 'card';
  timestamp: number;
}

export interface BankTradeOffer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  requestCash: number;
  offerPropertyIndices: number[];
  requestPropertyIndices: number[];
  createdAt: number;
}

export interface BankGameState {
  phase: BankPhase;
  startingCash: BankStartingCashOption;
  maxTurns: BankMaxTurnsOption;
  turnOrder: string[];
  currentTurnIndex: number;
  turnStage: BankTurnStage;
  positions: Record<string, number>;
  cash: Record<string, number>;
  /** 0 = free, 1..3 = turns remaining in jail */
  jailTurns: Record<string, number>;
  bankruptIds: Record<string, boolean>;
  /** Stringified tileIndex -> ownership & buildings */
  properties: Record<string, BankPropertyState>;
  parkingPot: number;
  consecutiveDoubles: number;
  hasPendingExtraRoll: boolean;
  /** Tracks creditor when a player's cash goes negative due to rent/collection */
  debtCreditorId?: string | null;
  pendingTrade?: BankTradeOffer | null;
  lastMove: BankMoveEvent | null;
  eventsLog: BankLogEntry[];
  winnerId: string | null;
  turnCount: number;
  startedAt: number;
}

// ---------- Ludo (لودو) Types ----------

export type LudoColor = 'red' | 'green' | 'yellow' | 'blue';

export type LudoPhase = 'playing' | 'finished';

export type LudoTurnStage = 'roll' | 'choose-piece';

export type LudoMoveEffect = 'deploy' | 'move' | 'capture' | 'home' | 'triple-six' | 'no-moves' | 'win';

export interface LudoMoveEvent {
  id: string;
  playerId: string;
  color: LudoColor;
  diceValue: number;
  pieceIndex: number;
  fromProgress: number;
  toProgress: number;
  effect: LudoMoveEffect;
  extraTurn: boolean;
  capturedTargets?: { playerId: string; color: LudoColor; pieceIndex: number }[];
  timestamp: number;
}

export interface LudoGameState {
  phase: LudoPhase;
  turnOrder: string[];
  playerColors: Record<string, LudoColor>;
  currentTurnIndex: number;
  turnStage: LudoTurnStage;
  lastDiceValue: number | null;
  /** playerId -> array of 4 piece progresses (-1 = base, 0..50 = main track, 51..55 = home stretch, 56 = home) */
  pieces: Record<string, [number, number, number, number]>;
  capturesCount: Record<string, number>;
  rollCounts: Record<string, number>;
  consecutiveSixes: number;
  lastMove: LudoMoveEvent | null;
  winnerId: string | null;
  turnCount: number;
  startedAt: number;
}

// ---------- Domino (دومينو) Types ----------

export type DominoTargetScoreOption = 100 | 150;

export type DominoMode = 'solo' | 'teams';

export type DominoPhase = 'playing' | 'round-results' | 'finished';

export type DominoSide = 'left' | 'right';

export type DominoMoveEffect =
  | 'open'
  | 'play'
  | 'draw'
  | 'pass'
  | 'domino-win'
  | 'blocked-win'
  | 'match-win';

export interface DominoSettings {
  targetScore: DominoTargetScoreOption;
  partnerMode: boolean;
}

export interface DominoTile {
  id: string;
  a: number;
  b: number;
}

export interface DominoPlacedTile {
  id: string;
  left: number;
  right: number;
  isDouble: boolean;
  playedById: string;
}

export interface DominoMoveEvent {
  id: string;
  playerId: string;
  side?: DominoSide;
  tile?: { left: number; right: number };
  drewCount?: number;
  effect: DominoMoveEffect;
  timestamp: number;
}

export interface DominoRoundSummary {
  roundNumber: number;
  reason: 'domino' | 'blocked';
  winnerIds: string[];
  winnerTeamIndex: 0 | 1 | null;
  pointsEarned: number;
  remainingPipsByPlayer: Record<string, number>;
  remainingHandsByPlayer: Record<string, DominoTile[]>;
}

export interface DominoGameState {
  roundNumber: number;
  targetScore: DominoTargetScoreOption;
  mode: DominoMode;
  phase: DominoPhase;
  turnOrder: string[];
  currentTurnIndex: number;
  openingPlayerId: string;
  hands: Record<string, DominoTile[]>;
  boneyard: DominoTile[];
  chain: DominoPlacedTile[];
  leftEnd: number | null;
  rightEnd: number | null;
  consecutivePasses: number;
  scores: Record<string, number>;
  teamScores: [number, number];
  roundSummary: DominoRoundSummary | null;
  lastMove: DominoMoveEvent | null;
  winnerId: string | null;
  winnerTeamIndex: 0 | 1 | null;
  startedAt: number;
}

// ---------- Shayeb (الشايب) Types ----------

export type ShayebSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type ShayebRank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export type ShayebPhase =
  | 'initial-discard'
  | 'playing'
  | 'round-results'
  | 'finished';

export type ShayebTurnStage = 'draw' | 'post-draw';

export type ShayebMoveKind = 'initial-drop' | 'draw' | 'drop-pair' | 'pass';

export interface ShayebCard {
  id: string;
  suit: ShayebSuit;
  rank: ShayebRank;
  isShayeb?: boolean;
}

export interface ShayebMoveEvent {
  id: string;
  kind?: ShayebMoveKind;
  drawerId: string;
  donorId: string;
  matchedPair: [ShayebCard, ShayebCard] | null;
  drawerFinished: boolean;
  donorFinished: boolean;
  timestamp: number;
}

export interface ShayebRoundHistoryEntry {
  roundNumber: number;
  dealerId: string;
  starterId: string;
  winnersOrder: string[];
  loserId: string | null;
  roundPoints: Record<string, number>;
}

export interface ShayebGameState {
  phase: ShayebPhase;
  roundNumber: number;
  totalRounds: number;
  turnOrder: string[];
  dealerId: string;
  starterId: string;
  currentTurnId: string;
  turnStage?: ShayebTurnStage;
  lastDrawnCardId?: string | null;
  initialDiscardDurationSec: number;
  initialDiscardEndsAt: number | null;
  initialReadyIds: string[];
  hands: Record<string, ShayebCard[]>;
  discardedCount: number;
  lastDiscardedPair: [ShayebCard, ShayebCard] | null;
  winnersOrder: string[];
  loserId: string | null;
  roundPoints: Record<string, number>;
  matchScores: Record<string, number>;
  roundHistory: ShayebRoundHistoryEntry[];
  matchWinnerIds?: string[];
  lastMove: ShayebMoveEvent | null;
  turnCount: number;
  startedAt: number;
}

// ---------- UNO (أونو) Types ----------

export type UnoColor = 'red' | 'yellow' | 'green' | 'blue';
export type UnoCardColor = UnoColor | 'wild';
export type UnoCardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoCardColor;
  value: UnoCardValue;
}

export type UnoTurnDurationOption = 0 | 15 | 20 | 30;

export type UnoTotalRoundsOption = 1 | 3 | 5;

export interface UnoSettings {
  turnDurationSec: UnoTurnDurationOption;
  allowStacking: boolean;
  totalRounds: UnoTotalRoundsOption;
}

export type UnoActionType =
  | 'play'
  | 'draw'
  | 'pass'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4'
  | 'uno'
  | 'uno-penalty'
  | 'timeout'
  | 'win';

export interface UnoLastAction {
  id: string;
  type: UnoActionType;
  actorId: string;
  targetId?: string | null;
  card?: UnoCard | null;
  chosenColor?: UnoColor | null;
  count?: number;
  forcedDrawTargetId?: string | null;
  forcedDrawCount?: number;
  message: string;
  timestamp: number;
}

export interface UnoGameState {
  phase: 'playing' | 'round-end' | 'finished';
  roundNumber: number;
  totalRounds: number;
  allowStacking: boolean;
  turnDurationSec: number;
  turnDurationMs?: number;
  turnEndsAt: number | null;
  turnExpiresAt?: number | null;
  turnOrder: string[];
  currentTurnId: string;
  direction: 1 | -1;
  topCard: UnoCard;
  activeColor: UnoColor;
  hands: Record<string, UnoCard[]>;
  handCounts: Record<string, number>;
  drawPile: UnoCard[];
  drawPileCount: number;
  discardPile: UnoCard[];
  discardCount: number;
  pendingDrawnCardId: string | null;
  pendingDrawCount: number;
  pendingDrawType: 'draw2' | 'wild4' | null;
  unoCalledBy: Record<string, boolean>;
  unoVulnerablePlayerId: string | null;
  lastAction: UnoLastAction | null;
  recentActions?: UnoLastAction[];
  roundWinnerId?: string | null;
  winnerId: string | null;
  roundScoreAwarded: number;
  matchScores: Record<string, number>;
  turnCount: number;
  startedAt: number;
  turnStartedAt: number;
}

// ---------- Connect 4 (كونكت 4) Types ----------

export type Connect4Cell = 0 | 1 | 2;
export type Connect4BestOfOption = 1 | 3 | 5;
export type Connect4TurnDurationOption = 0 | 15 | 20 | 30;

export interface Connect4Settings {
  bestOf: Connect4BestOfOption;
  turnDurationSec: Connect4TurnDurationOption;
}

export interface Connect4MoveRecord {
  id: string;
  playerId: string;
  slot: 1 | 2;
  row: number;
  col: number;
  timedOut?: boolean;
  timestamp: number;
}

export interface Connect4GameState {
  phase: 'playing' | 'round-end' | 'finished';
  rows: 6;
  cols: 7;
  /** Row-major 42 cells: 0 = empty, 1 = player1 (red), 2 = player2 (amber) */
  board: Connect4Cell[];
  playerIds: [string, string];
  starterSlot: 1 | 2;
  currentTurnId: string;
  roundNumber: number;
  bestOf: Connect4BestOfOption;
  targetWins: number;
  turnDurationSec: Connect4TurnDurationOption;
  turnEndsAt: number | null;
  roundWins: Record<string, number>;
  draws: number;
  winningCells: number[];
  roundWinnerId: string | null;
  isDraw: boolean;
  winnerId: string | null;
  lastMove: Connect4MoveRecord | null;
  turnCount: number;
  startedAt: number;
  turnStartedAt: number;
}

// ---------- XO / Tic-Tac-Toe (إكس أو) Types ----------

export type XoCell = 0 | 1 | 2;
export type XoBestOfOption = 1 | 3 | 5;
export type XoTurnDurationOption = 0 | 10 | 15 | 20;

export interface XoSettings {
  bestOf: XoBestOfOption;
  turnDurationSec: XoTurnDurationOption;
}

export interface XoMoveRecord {
  id: string;
  playerId: string;
  slot: 1 | 2;
  cellIndex: number;
  timedOut?: boolean;
  timestamp: number;
}

export interface XoGameState {
  phase: 'playing' | 'round-end' | 'finished';
  /** 9 cells row-major: 0 = empty, 1 = X, 2 = O */
  board: XoCell[];
  playerIds: [string, string];
  starterSlot: 1 | 2;
  currentTurnId: string;
  roundNumber: number;
  bestOf: XoBestOfOption;
  targetWins: number;
  turnDurationSec: XoTurnDurationOption;
  turnEndsAt: number | null;
  roundWins: Record<string, number>;
  draws: number;
  winningCells: number[];
  roundWinnerId: string | null;
  isDraw: boolean;
  winnerId: string | null;
  lastMove: XoMoveRecord | null;
  turnCount: number;
  startedAt: number;
  turnStartedAt: number;
}

// ---------- Chess (الشطرنج) Types ----------

export type ChessColor = 'w' | 'b';

export type ChessPieceType = 'P' | 'N' | 'B' | 'R' | 'Q' | 'K';

export type ChessPromotionType = 'Q' | 'R' | 'B' | 'N';

export type ChessTimeControlMinutes = 0 | 3 | 5 | 10;

export interface ChessSettings {
  /** Minutes per player (0 = unlimited) */
  timeControlMin: ChessTimeControlMinutes;
}

export interface ChessCastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessMoveRecord {
  id: string;
  playerId: string;
  color: ChessColor;
  piece: ChessPieceType;
  pieceToken: string;
  from: number;
  to: number;
  captured?: ChessPieceType | null;
  capturedToken?: string | null;
  promotion?: ChessPromotionType | null;
  castle?: 'K' | 'Q' | null;
  enPassant?: boolean;
  givesCheck?: boolean;
  givesCheckmate?: boolean;
  notation: string;
  timestamp: number;
}

export type ChessEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient'
  | 'fifty-move'
  | 'repetition'
  | 'resign'
  | 'timeout'
  | 'forfeit';

export interface ChessGameState {
  phase: 'playing' | 'finished';
  /** 64 cells row-major (0 = a8 .. 63 = h1): "" or "{color}{type}{id}" e.g. "wP0", "bK0" */
  board: string[];
  whitePlayerId: string;
  blackPlayerId: string;
  turn: ChessColor;
  castling: ChessCastlingRights;
  /** Target en-passant capture square index (0..63) or null */
  enPassantSquare: number | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  /** Position key counts for threefold repetition detection */
  positionCounts: Record<string, number>;
  /** Captured piece types captured BY white (black pieces lost) */
  capturedByWhite: ChessPieceType[];
  /** Captured piece types captured BY black (white pieces lost) */
  capturedByBlack: ChessPieceType[];
  inCheck: ChessColor | null;
  winnerId: string | null;
  winnerColor: ChessColor | null;
  endReason: ChessEndReason | null;
  lastMove: ChessMoveRecord | null;
  moveHistory: ChessMoveRecord[];
  timeControlMin: ChessTimeControlMinutes;
  whiteTimeMs: number;
  blackTimeMs: number;
  turnStartedAt: number;
  startedAt: number;
}

// ---------- With or Against (مع أم ضد) Types ----------

export type WithOrAgainstCategoryId =
  | 'all'
  | 'social'
  | 'bold'
  | 'comedy'
  | 'personal'
  | 'challenges';

export type WithOrAgainstBoldness = 'normal' | 'bold' | 'spicy';

export type WithOrAgainstBoldnessFilter = 'all' | WithOrAgainstBoldness;

export type WithOrAgainstRoundsOption = 10 | 15 | 20 | 30;

export type WithOrAgainstDurationOption = 0 | 15 | 20 | 30;

export type WithOrAgainstChoice = 'with' | 'against';

export interface WithOrAgainstQuestion {
  id: string;
  text: string;
  category: Exclude<WithOrAgainstCategoryId, 'all'>;
  boldness: WithOrAgainstBoldness;
}

export interface WithOrAgainstSettings {
  category: WithOrAgainstCategoryId;
  boldness: WithOrAgainstBoldnessFilter;
  totalRounds: WithOrAgainstRoundsOption;
  votingDurationSec: WithOrAgainstDurationOption;
}

export interface WithOrAgainstRoundResult {
  withCount: number;
  againstCount: number;
  totalVotes: number;
  majorityChoice: WithOrAgainstChoice | 'tie';
  boldVoicePlayerId: string | null;
  pointsAwarded?: Record<string, number>;
}

export interface WithOrAgainstSessionSummary {
  roundsCompleted: number;
  totalWithVotes: number;
  totalAgainstVotes: number;
  unanimousRounds: number;
  boldVoiceMoments: number;
}

export interface WithOrAgainstGameState {
  phase: 'voting' | 'reveal' | 'finished';
  roundNumber: number;
  totalRounds: number;
  category: WithOrAgainstCategoryId;
  boldness: WithOrAgainstBoldnessFilter;
  votingDurationSec: WithOrAgainstDurationOption;
  currentQuestion: WithOrAgainstQuestion;
  votes: Record<string, WithOrAgainstChoice>;
  votingEndsAt: number | null;
  roundScores?: Record<string, number>;
  lastResult: WithOrAgainstRoundResult | null;
  sessionSummary?: WithOrAgainstSessionSummary;
  skipsUsed: number;
  startedAt: number;
  roundStartedAt: number;
}

// ---------- Spades (سبيدس) Types ----------

export type SpadesSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type SpadesRank =
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K'
  | 'A';

export type SpadesTargetScoreOption = 100 | 250 | 500;

export type SpadesPhase = 'bidding' | 'playing' | 'round-results' | 'finished';

export interface SpadesSettings {
  targetScore: SpadesTargetScoreOption;
}

export interface SpadesCard {
  id: string;
  suit: SpadesSuit;
  rank: SpadesRank;
  value: number; // 2..14 (A=14)
}

export interface SpadesPlay {
  playerId: string;
  card: SpadesCard;
}

export interface SpadesCompletedTrick {
  trickNumber: number;
  plays: SpadesPlay[];
  winnerId: string;
  leadSuit: SpadesSuit;
}

export interface SpadesTeamRoundBreakdown {
  teamIndex: 0 | 1;
  playerIds: [string, string];
  teamBid: number;
  teamTricks: number;
  contractPoints: number;
  nilPoints: number;
  bagsGained: number;
  bagPenalty: number;
  totalDelta: number;
  newScore: number;
  newBags: number;
}

export interface SpadesRoundSummary {
  roundNumber: number;
  teams: [SpadesTeamRoundBreakdown, SpadesTeamRoundBreakdown];
  bidsByPlayer: Record<string, number>;
  tricksByPlayer: Record<string, number>;
}

export interface SpadesGameState {
  roundNumber: number;
  targetScore: SpadesTargetScoreOption;
  phase: SpadesPhase;
  turnOrder: string[]; // 4 seats: Team A = [0, 2], Team B = [1, 3]
  dealerIndex: number;
  currentTurnIndex: number;
  hands: Record<string, SpadesCard[]>;
  bids: Record<string, number>; // 0 = Nil, 1..13
  tricksWon: Record<string, number>;
  spadesBroken: boolean;
  currentTrick: SpadesPlay[];
  completedTricksCount: number;
  lastCompletedTrick: SpadesCompletedTrick | null;
  teamScores: [number, number];
  teamBags: [number, number];
  roundSummary: SpadesRoundSummary | null;
  winnerTeamIndex: 0 | 1 | null;
  startedAt: number;
}

// ---------- Ikhdaahom (اخدعهم) Types ----------

export type IkhdaahomRoundsOption = number;

export type IkhdaahomBluffDurationOption = number;

export type IkhdaahomVoteDurationOption = number;

export type IkhdaahomPhase =
  | 'writing-bluff'
  | 'voting'
  | 'round-results'
  | 'final-results';

export interface IkhdaahomSettings {
  totalRounds: IkhdaahomRoundsOption;
  bluffDurationSec: IkhdaahomBluffDurationOption;
  voteDurationSec: IkhdaahomVoteDurationOption;
  category: SharedQuizCategoryId;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface IkhdaahomQuestion {
  id: string;
  categoryId: SharedQuizConcreteCategoryId;
  category: string;
  prompt: string;
  correctAnswer: string;
  sampleLies: string[];
}

export interface IkhdaahomOption {
  id: string;
  text: string;
  isTruth: boolean;
  /** Empty array when isTruth or game-decoy lie */
  authorIds: string[];
}

export interface IkhdaahomRoundSummary {
  roundNumber: number;
  correctOptionId: string;
  pointsEarned: Record<string, number>;
  truthFinders: string[];
  /** authorId -> list of victim playerIds who voted for their bluff */
  fooledByPlayer: Record<string, string[]>;
}

export interface IkhdaahomGameState {
  roundNumber: number;
  totalRounds: number;
  bluffDurationSec: IkhdaahomBluffDurationOption;
  voteDurationSec: IkhdaahomVoteDurationOption;
  category: SharedQuizCategoryId;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  phase: IkhdaahomPhase;
  questionDeck: IkhdaahomQuestion[];
  currentQuestion: IkhdaahomQuestion;
  timerEnabled?: boolean;
  phaseEndsAt: number | null;
  votingStartedAt?: number | null;
  /** playerId -> bluff text */
  bluffs: Record<string, string>;
  options: IkhdaahomOption[];
  /** voterId -> optionId */
  votes: Record<string, string>;
  voteSubmittedAt?: Record<string, number>;
  roundSummary: IkhdaahomRoundSummary | null;
  matchScores: Record<string, number>;
  startedAt: number;
}

// ---------- Mafia (مافيا) Types ----------

export type MafiaRole = 'mafia' | 'doctor' | 'detective' | 'villager';

export type MafiaTeam = 'mafia' | 'town';

export type MafiaPhase = 'night' | 'day' | 'day-results' | 'finished';

export type MafiaNightDurationOption = 30 | 45 | 60;

export type MafiaDayDurationOption = 60 | 90 | 120;

export interface MafiaSettings {
  nightDurationSec: MafiaNightDurationOption;
  dayDurationSec: MafiaDayDurationOption;
  doctorCanSelfHeal: boolean;
}

export interface MafiaNightSummary {
  cycleNumber: number;
  killedPlayerId: string | null;
  savedByDoctor: boolean;
  noKillReason: 'saved' | 'no-target' | 'killed';
  message: string;
}

export interface MafiaDaySummary {
  cycleNumber: number;
  eliminatedPlayerId: string | null;
  revealedRole: MafiaRole | null;
  outcome: 'eliminated' | 'tie' | 'skipped';
  voteCounts: Record<string, number>;
  skipCount: number;
  message: string;
}

export interface MafiaGameState {
  cycleNumber: number;
  phase: MafiaPhase;
  nightDurationSec: MafiaNightDurationOption;
  dayDurationSec: MafiaDayDurationOption;
  doctorCanSelfHeal: boolean;
  turnOrder: string[];
  roles: Record<string, MafiaRole>;
  aliveIds: Record<string, boolean>;
  eliminatedBy: Record<string, 'night' | 'day'>;
  timerEnabled?: boolean;
  phaseEndsAt: number | null;
  /** mafiaId -> targetPlayerId */
  mafiaVotes: Record<string, string>;
  doctorTargetId: string | null;
  detectiveTargetId: string | null;
  /** detectiveId -> { inspectedTargetId -> 'mafia' | 'innocent' } */
  detectiveInspections: Record<string, Record<string, 'mafia' | 'innocent'>>;
  /** aliveVoterId -> targetPlayerId | 'skip' */
  dayVotes: Record<string, string>;
  lastNightSummary: MafiaNightSummary | null;
  lastDaySummary: MafiaDaySummary | null;
  winnerTeam: MafiaTeam | null;
  pointsAwarded: Record<string, number>;
  startedAt: number;
}

// ---------- Meen El-Aqrab (مين الأقرب) Types ----------

export type MeenElaqrabRoundsOption = number;

export type MeenElaqrabDurationOption = number;

export type MeenElaqrabPhase = 'guessing' | 'round-results' | 'final-results';

export type QuizConcreteDifficulty = 'easy' | 'medium' | 'hard';
export type QuizDifficulty = 'random' | QuizConcreteDifficulty;

export interface MeenElaqrabSettings {
  totalRounds: MeenElaqrabRoundsOption;
  guessDurationSec: MeenElaqrabDurationOption;
  category: SharedQuizCategoryId;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export type ClosestCategoryName =
  | 'تاريخ'
  | 'جغرافيا'
  | 'علوم'
  | 'فضاء'
  | 'رياضة'
  | 'ثقافة عامة';

export interface ClosestDataEntry {
  id: string;
  category: ClosestCategoryName | string;
  question: string;
  answer: number;
  unit: string;
  funFact: string;
}

export interface MeenElaqrabQuestion {
  id: string;
  categoryId: SharedQuizConcreteCategoryId;
  category: string;
  prompt: string;
  unit: string;
  allowDecimal?: boolean;
  allowNegative?: boolean;
}

export interface MeenElaqrabEntry {
  playerId: string;
  guess: number;
  diff: number;
  rank: number;
  isExact: boolean;
  pointsEarned: number;
}

export interface MeenElaqrabRoundSummary {
  roundNumber: number;
  correctAnswer: number;
  unit: string;
  fact?: string;
  entries: MeenElaqrabEntry[];
  winnerIds: string[];
  exactHitIds: string[];
  bestDiff: number | null;
}

export interface MeenElaqrabGameState {
  roundNumber: number;
  totalRounds: number;
  guessDurationSec: MeenElaqrabDurationOption;
  category: SharedQuizCategoryId;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  phase: MeenElaqrabPhase;
  questionDeck: MeenElaqrabQuestion[];
  currentQuestion: MeenElaqrabQuestion;
  roundStartedAt?: number | null;
  timerEnabled?: boolean;
  phaseEndsAt: number | null;
  guesses: Record<string, number>;
  guessSubmittedAt?: Record<string, number>;
  roundSummary: MeenElaqrabRoundSummary | null;
  matchScores: Record<string, number>;
  startedAt: number;
}

// ---------- Who Am I (من أنا؟) Types ----------

export type WhoAmIConcreteCategoryId =
  | 'figures'
  | 'history'
  | 'science'
  | 'geography'
  | 'arts'
  | 'objects';

export type WhoAmICategoryId = 'all' | WhoAmIConcreteCategoryId;

export type WhoAmIRoundsOption = number;

export type WhoAmIDurationOption = number;

export type WhoAmIPhase = 'playing-turn' | 'turn-summary' | 'final-results';

export type WhoAmIAnswerValue = 'yes' | 'no' | 'maybe';

export interface WhoAmIDataEntry {
  id: string;
  category: string;
  clues: string[];
  answer: string;
  acceptedAnswers: string[];
}

export interface WhoAmISettings {
  roundsPerPlayer: WhoAmIRoundsOption;
  turnDurationSec: WhoAmIDurationOption;
  category: WhoAmICategoryId;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface WhoAmICharacterTraits {
  isHuman?: boolean;
  isReal?: boolean;
  isLiving?: boolean;
  isArab?: boolean;
  isMale?: boolean;
  isAthlete?: boolean;
  isScientist?: boolean;
  isArtist?: boolean;
  isFictional?: boolean;
  isAnimal?: boolean;
  isObjectOrPlace?: boolean;
}

export interface WhoAmICharacter {
  id: string;
  name: string;
  aliases: string[];
  category: WhoAmIConcreteCategoryId;
  hints: string[];
  difficulty?: QuizConcreteDifficulty;
  traits?: WhoAmICharacterTraits;
}

export interface WhoAmIGuessEntry {
  id: string;
  playerId: string;
  text: string;
  isCorrect: boolean;
  isClose?: boolean;
  attemptNumber: number;
  createdAt: number;
}

export interface WhoAmIChatMessage {
  id: string;
  playerId: string;
  text: string;
  createdAt: number;
}

export interface WhoAmIQuestionEntry {
  id: string;
  askedById: string;
  text: string;
  replies: Record<string, WhoAmIAnswerValue>;
  createdAt: number;
}

export interface WhoAmITurnSummary {
  turnNumber: number;
  playerId: string;
  winnerId?: string | null;
  characterId: string;
  characterName: string;
  category: WhoAmIConcreteCategoryId;
  solved: boolean;
  reason: 'guessed' | 'out-of-guesses' | 'timeout' | 'skipped';
  hintsUsed: number;
  guessesUsed: number;
  elapsedSec: number;
  pointsEarned: number;
}

export interface WhoAmIGameState {
  phase: WhoAmIPhase;
  roundsPerPlayer: WhoAmIRoundsOption;
  turnDurationSec: WhoAmIDurationOption;
  category: WhoAmICategoryId;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  turnOrder: string[];
  turnIndex: number;
  activePlayerId: string;
  currentCharacter: WhoAmICharacter;
  revealedHintsCount: number;
  nextHintAt?: number | null;
  guesses: WhoAmIGuessEntry[];
  chatMessages?: WhoAmIChatMessage[];
  questions: WhoAmIQuestionEntry[];
  turnStartedAt: number | null;
  timerEnabled?: boolean;
  turnEndsAt: number | null;
  turnSummary: WhoAmITurnSummary | null;
  matchScores: Record<string, number>;
  solvedCountByPlayer: Record<string, number>;
  usedCharacterIds: string[];
  customCharacters?: WhoAmICharacter[];
  startedAt: number;
}

// ---------- Mazad (مزاد) Types ----------

export type MazadRoundsOption = number;

export type MazadPhase =
  | 'bidding'
  | 'proving'
  | 'review'
  | 'round-results'
  | 'final-results';

export interface MazadSettings {
  totalRounds: MazadRoundsOption;
  proofDurationSec?: number;
  category: SharedQuizCategoryId;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface MazadPrompt {
  id: string;
  categoryId: SharedQuizConcreteCategoryId;
  category: string;
  title: string;
  hint: string;
  minBid: number;
  maxBid: number;
  validSamples: string[];
}

export interface MazadBidEntry {
  id: string;
  playerId: string;
  amount: number;
  createdAt: number;
}

export interface MazadSubmittedAnswer {
  id: string;
  text: string;
  normalized: string;
  autoVerified: boolean;
  rejected: boolean;
  submittedAt: number;
}

export interface MazadRoundSummary {
  roundNumber: number;
  promptTitle: string;
  promptCategory: string;
  bidderId: string;
  targetBid: number;
  acceptedCount: number;
  rejectedCount: number;
  succeeded: boolean;
  reason: 'completed' | 'timeout' | 'reviewed' | 'left';
  pointsDelta: Record<string, number>;
  answers: MazadSubmittedAnswer[];
}

export interface MazadGameState {
  roundNumber: number;
  totalRounds: number;
  proofDurationSec?: number;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  category: SharedQuizCategoryId;
  phase: MazadPhase;
  promptDeck: MazadPrompt[];
  currentPrompt: MazadPrompt;
  highestBid: number;
  highestBidderId: string | null;
  passedPlayerIds: Record<string, boolean>;
  bidHistory: MazadBidEntry[];
  timerEnabled?: boolean;
  biddingEndsAt: number | null;
  bidCooldownEndsAt?: number | null;
  proofStartedAt?: number | null;
  proofEndsAt: number | null;
  reviewEndsAt: number | null;
  answers: MazadSubmittedAnswer[];
  roundSummary: MazadRoundSummary | null;
  matchScores: Record<string, number>;
  successfulBidsByPlayer: Record<string, number>;
  wonAuctionsByPlayer: Record<string, number>;
  startedAt: number;
}

// ---------- Trivia (معلومات عامة) Types ----------

export type TriviaRoundsOption = number;

export type TriviaDurationOption = number;

export type TriviaPhase = 'question' | 'round-results' | 'final-results';

export interface TriviaSettings {
  totalRounds: TriviaRoundsOption;
  questionDurationSec: TriviaDurationOption;
  category: SharedQuizCategoryId;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface TriviaQuestion {
  id: string;
  categoryId: SharedQuizConcreteCategoryId;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  acceptedAnswers?: string[];
  roundMode?: 'choices' | 'typing';
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface TriviaPlayerAnswer {
  optionIndex: number;
  answeredAt: number;
}

export interface TriviaRoundEntry {
  playerId: string;
  optionIndex: number | null;
  isCorrect: boolean;
  responseMs: number | null;
  pointsEarned: number;
  streakAfter: number;
}

export interface TriviaRoundSummary {
  roundNumber: number;
  correctIndex: number;
  correctOptionText: string;
  explanation: string;
  entries: TriviaRoundEntry[];
  fastestCorrectId: string | null;
  correctCount: number;
}

export interface TriviaGameState {
  roundNumber: number;
  totalRounds: number;
  questionDurationSec: TriviaDurationOption;
  category: SharedQuizCategoryId;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  timerEnabled?: boolean;
  phase: TriviaPhase;
  questionDeck: TriviaQuestion[];
  currentQuestion: TriviaQuestion;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  answers: Record<string, TriviaPlayerAnswer>;
  roundSummary: TriviaRoundSummary | null;
  matchScores: Record<string, number>;
  correctCounts: Record<string, number>;
  streaks: Record<string, number>;
  bestStreaks: Record<string, number>;
  startedAt: number;
}

// ---------- Buzzer (الجرس) Types ----------

export type BuzzerRoundsOption = number;

export type BuzzerAnswerDurationOption = number;

export type BuzzerAnswerMode = 'mixed' | 'choices' | 'typing';

export type BuzzerQuestionType = 'mcq' | 'complete' | 'direct';

export type BellDataEntry =
  | {
      id: string;
      category: string;
      type: 'mcq';
      prompt: string;
      options: [string, string, string, string];
      correctIndex: number;
    }
  | {
      id: string;
      category: string;
      type: 'complete' | 'direct';
      prompt: string;
      answer: string;
      acceptedAnswers: string[];
    };

export interface BuzzerQuestion {
  id: string;
  categoryId: SharedQuizConcreteCategoryId;
  category: string;
  type: BuzzerQuestionType;
  prompt: string;
  difficulty?: QuizConcreteDifficulty;
  /** Populated only during answering/results for mcq questions; never includes correctIndex */
  options?: [string, string, string, string];
}

export type BuzzerPhase = 'open-buzz' | 'answering' | 'round-results' | 'final-results';

export interface BuzzerSettings {
  totalRounds: BuzzerRoundsOption;
  answerDurationSec: BuzzerAnswerDurationOption;
  category: SharedQuizCategoryId;
  answerMode?: BuzzerAnswerMode;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface BuzzerAttemptEntry {
  id: string;
  playerId: string;
  optionIndex: number | null;
  submittedText?: string | null;
  outcome: 'correct' | 'wrong' | 'timeout' | 'left';
  isSteal: boolean;
  pointsDelta: number;
  hostOverride?: 'accepted' | 'rejected';
  createdAt: number;
}

export interface BuzzerRoundSummary {
  roundNumber: number;
  questionType?: BuzzerQuestionType;
  options?: [string, string, string, string];
  correctIndex: number;
  correctOptionText: string;
  acceptedAnswers?: string[];
  explanation: string;
  winnerId: string | null;
  wasSteal: boolean;
  reason: 'answered' | 'all-missed' | 'timeout';
  attempts: BuzzerAttemptEntry[];
  pointsDelta: Record<string, number>;
}

export interface BuzzerGameState {
  roundNumber: number;
  totalRounds: number;
  answerDurationSec: BuzzerAnswerDurationOption;
  category: SharedQuizCategoryId;
  answerMode?: BuzzerAnswerMode;
  difficulty?: QuizDifficulty;
  roundModes?: ('choices' | 'typing')[];
  currentRoundMode?: 'choices' | 'typing';
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  phase: BuzzerPhase;
  questionDeck: BuzzerQuestion[];
  currentQuestion: BuzzerQuestion;
  activeBuzzerId: string | null;
  lockedOutPlayerIds: Record<string, boolean>;
  isStealOpportunity: boolean;
  buzzOpenedAt: number | null;
  buzzReadyAt?: number | null;
  timerEnabled?: boolean;
  buzzEndsAt: number | null;
  answerStartedAt: number | null;
  answerEndsAt: number | null;
  attempts: BuzzerAttemptEntry[];
  roundSummary: BuzzerRoundSummary | null;
  matchScores: Record<string, number>;
  correctBuzzes: Record<string, number>;
  stealsCount: Record<string, number>;
  startedAt: number;
}

// ---------- Flags (أعلام) Types ----------

export type FlagsCategoryId =
  | 'all'
  | 'arab'
  | 'asia'
  | 'europe'
  | 'africa'
  | 'americas_oceania'
  | 'similar'
  | 'world'
  | 'challenging';

export type FlagsAnswerMode = 'choices' | 'typing' | 'mixed';

export type FlagsPhase = 'question' | 'round-results' | 'final-results';

export interface FlagsSettings {
  totalRounds: number;
  questionDurationSec: number;
  category: FlagsCategoryId;
  answerMode: FlagsAnswerMode;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface FlagsQuestion {
  id: string;
  code: string;
  nameAr: string;
  acceptedAliases: string[];
  region: 'arab' | 'world';
  continent: string;
  capital: string;
  difficulty: 'easy' | 'medium' | 'hard';
  roundMode: 'choices' | 'typing';
  options: [string, string, string, string];
  correctIndex: number;
  fact?: string;
  prompt?: string;
  categoryLabel?: string;
  questionType?: 'identify' | 'clue' | 'similar';
}

export interface FlagsPlayerAnswer {
  optionIndex: number | null;
  text?: string;
  isCorrect?: boolean;
  answeredAt: number;
}

export interface FlagsRoundEntry {
  playerId: string;
  optionIndex: number | null;
  text?: string;
  isCorrect: boolean;
  responseMs: number | null;
  pointsEarned: number;
  streakAfter: number;
}

export interface FlagsRoundSummary {
  roundNumber: number;
  correctName: string;
  correctCode: string;
  correctIndex: number;
  capital: string;
  continent: string;
  fact?: string;
  roundMode: 'choices' | 'typing';
  entries: FlagsRoundEntry[];
  fastestCorrectId: string | null;
  correctCount: number;
}

export interface FlagsGameState {
  roundNumber: number;
  totalRounds: number;
  questionDurationSec: number;
  category: FlagsCategoryId;
  answerMode: FlagsAnswerMode;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  phase: FlagsPhase;
  questionDeck: FlagsQuestion[];
  currentQuestion: FlagsQuestion;
  questionStartedAt: number | null;
  timerEnabled?: boolean;
  questionEndsAt: number | null;
  answers: Record<string, FlagsPlayerAnswer>;
  roundSummary: FlagsRoundSummary | null;
  matchScores: Record<string, number>;
  correctCounts: Record<string, number>;
  streaks: Record<string, number>;
  bestStreaks: Record<string, number>;
  startedAt: number;
}

// ---------- Proverbs (أكمل المثل) Types ----------

export type ProverbsCategoryId =
  | 'mixed'
  | 'wisdom'
  | 'work'
  | 'relations'
  | 'caution'
  | 'life';

export type ProverbsConcreteCategoryId = Exclude<ProverbsCategoryId, 'mixed'>;

export type ProverbsAnswerMode = 'mixed' | 'choices' | 'typing';

export type ProverbsPhase = 'question' | 'round-results' | 'final-results';

export interface ProverbsSettings {
  totalRounds: number;
  questionDurationSec: number;
  category: ProverbsCategoryId;
  answerMode: ProverbsAnswerMode;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
}

export interface ProverbDataEntry {
  id: string;
  category: string;
  start: string;
  completion: string;
  acceptedAnswers: string[];
}

export interface ProverbsQuestion {
  id: string;
  categoryId: ProverbsConcreteCategoryId;
  category: string;
  promptPart: string;
  roundMode: 'choices' | 'typing';
  options: [string, string, string, string];
}

export interface ProverbsPlayerAnswer {
  optionIndex: number | null;
  text?: string;
  answeredAt: number;
}

export interface ProverbsRoundEntry {
  playerId: string;
  optionIndex: number | null;
  text?: string;
  isCorrect: boolean;
  responseMs: number | null;
  pointsEarned: number;
  streakAfter: number;
}

export interface ProverbsRoundSummary {
  roundNumber: number;
  promptPart: string;
  missingPart: string;
  fullText: string;
  meaning?: string;
  correctIndex: number;
  roundMode: 'choices' | 'typing';
  entries: ProverbsRoundEntry[];
  fastestCorrectId: string | null;
  correctCount: number;
}

export interface ProverbsGameState {
  roundNumber: number;
  totalRounds: number;
  questionDurationSec: number;
  category: ProverbsCategoryId;
  answerMode: ProverbsAnswerMode;
  difficulty?: QuizDifficulty;
  speedBonus?: boolean;
  autoAdvanceSec?: number;
  phase: ProverbsPhase;
  questionDeck: ProverbsQuestion[];
  currentQuestion: ProverbsQuestion;
  questionStartedAt: number | null;
  timerEnabled?: boolean;
  questionEndsAt: number | null;
  answers: Record<string, ProverbsPlayerAnswer>;
  roundSummary: ProverbsRoundSummary | null;
  matchScores: Record<string, number>;
  correctCounts: Record<string, number>;
  streaks: Record<string, number>;
  bestStreaks: Record<string, number>;
  startedAt: number;
}

// ---------- Royal Rumble (الرويال رامبل) Types ----------

export type RoyalRumbleCategoryId =
  | 'mixed'
  | 'gamers'
  | 'football'
  | 'daily'
  | 'general';

export interface RoyalRumbleSettings {
  category: RoyalRumbleCategoryId;
  totalRounds: number;
  /** 0 = وقت مفتوح/مرن (بدون عداد إجباري)، أو مدة بالثواني */
  roundDurationSec: number;
  autoAdvanceSec?: number;
}

export interface RoyalRumblePrompt {
  id: string;
  category: Exclude<RoyalRumbleCategoryId, 'mixed'>;
  categoryLabel: string;
  prompt: string;
  examples: string[];
}

export interface RoyalRumbleAnswer {
  playerId: string;
  text: string;
  submittedAt: number;
}

export type RoyalRumbleEntryStatus = 'unique' | 'duplicate' | 'invalid' | 'empty';

export type RoyalRumbleVoteChoice = 'accept' | 'reject';

export interface RoyalRumbleDisputeVote {
  id: string;
  targetPlayerId: string;
  targetPlayerName: string;
  answerText: string;
  initiatorId: string;
  initiatorName: string;
  reason: 'host-vote' | 'objection';
  eligibleVoterIds: string[];
  votes: Record<string, RoyalRumbleVoteChoice>;
  startedAt: number;
  endsAt: number;
}

export interface RoyalRumbleRoundEntry {
  playerId: string;
  rawText: string;
  normalizedText: string;
  groupKey: string;
  status: RoyalRumbleEntryStatus;
  pointsEarned: number;
  hostOverride?: 'accept' | 'reject' | null;
  mergedWithGroupKey?: string | null;
  resolvedByVote?: 'accept' | 'reject' | 'tie' | null;
  wasObjected?: boolean;
}

export interface RoyalRumbleHostAction {
  id: string;
  actorName: string;
  summary: string;
  at: number;
}

export interface RoyalRumbleRoundSummary {
  roundNumber: number;
  prompt: RoyalRumblePrompt;
  entries: RoyalRumbleRoundEntry[];
  uniqueCount: number;
  duplicateCount: number;
  lastHostAction?: RoyalRumbleHostAction | null;
  activeVote?: RoyalRumbleDisputeVote | null;
}

export type RoyalRumbleJudgeAction =
  | { type: 'award'; targetPlayerId: string }
  | { type: 'reject'; targetPlayerId: string }
  | { type: 'merge'; sourcePlayerId: string; targetPlayerId: string }
  | { type: 'unmerge'; targetPlayerId: string }
  | { type: 'reset-auto' }
  | { type: 'start-vote'; targetPlayerId: string }
  | { type: 'object'; targetPlayerId: string }
  | { type: 'cast-vote'; vote: RoyalRumbleVoteChoice }
  | { type: 'resolve-vote'; force?: boolean }
  | { type: 'cancel-vote' };

export type RoyalRumblePhase = 'writing' | 'review' | 'finished';

export interface RoyalRumbleGameState {
  phase: RoyalRumblePhase;
  roundNumber: number;
  totalRounds: number;
  roundDurationSec: number;
  category: RoyalRumbleCategoryId;
  currentPrompt: RoyalRumblePrompt;
  promptDeck: RoyalRumblePrompt[];
  usedPromptIds: string[];
  writingStartedAt: number;
  writingEndsAt: number | null;
  answers: Record<string, RoyalRumbleAnswer>;
  roundSummary: RoyalRumbleRoundSummary | null;
  matchScores: Record<string, number>;
  uniqueCounts: Record<string, number>;
  duplicateCounts: Record<string, number>;
  objectionsUsedByPlayer?: Record<string, number>;
  startedAt: number;
}

// ---------- Word Rush (لعبة الكلمات) Types ----------

export type WordRushLetterMode = 'random' | 'easy-random' | 'host-pick';

export type WordRushTieRule = 'shared' | 'none';

export interface WordRushSettings {
  totalRounds: number;
  roundDurationSec: number;
  letterMode: WordRushLetterMode;
  tieRule: WordRushTieRule;
}

export interface WordRushWordItem {
  id: string;
  text: string;
  normalized: string;
  submittedAt: number;
  approved: boolean;
  autoFlagReason?: string | null;
}

export interface WordRushRoundResultEntry {
  playerId: string;
  acceptedCount: number;
  totalSubmitted: number;
  pointsEarned: number;
  isRoundWinner: boolean;
}

export interface WordRushRoundSummary {
  roundNumber: number;
  letter: string;
  winnerIds: string[];
  topAcceptedCount: number;
  isTie: boolean;
  tieNoPoints: boolean;
  entries: WordRushRoundResultEntry[];
}

export type WordRushPhase =
  | 'letter-setup'
  | 'writing'
  | 'review'
  | 'round-results'
  | 'finished';

export interface WordRushGameState {
  phase: WordRushPhase;
  roundNumber: number;
  totalRounds: number;
  roundDurationSec: number;
  letterMode: WordRushLetterMode;
  tieRule: WordRushTieRule;
  currentLetter: string;
  usedLetters: string[];
  writingStartedAt: number | null;
  writingEndsAt: number | null;
  /** playerId -> list of submitted words for the current round */
  wordsByPlayer: Record<string, WordRushWordItem[]>;
  roundSummary: WordRushRoundSummary | null;
  matchScores: Record<string, number>;
  totalAcceptedWords: Record<string, number>;
  startedAt: number;
}

// ---------- Reversed Words (الكلمات المعكوسة) Types ----------

export type ReversedWordsCategoryId =
  | 'mixed'
  | 'general'
  | 'food-drinks'
  | 'animals-nature'
  | 'places'
  | 'objects'
  | 'phrases';

export type ReversedWordsConcreteCategoryId = Exclude<
  ReversedWordsCategoryId,
  'mixed'
>;

export type ReversedWordsPhase = 'playing' | 'round-results' | 'final-results';

export type ReversedWordsLetterSpeed = 'slow' | 'medium' | 'fast';

export interface ReversedWordsSettings {
  totalRounds: number;
  questionDurationSec: number;
  category: ReversedWordsCategoryId;
  difficulty?: QuizDifficulty;
  letterSpeed?: ReversedWordsLetterSpeed;
  autoAdvanceSec?: number;
}

export interface ReversedWordsDataEntry {
  id: string;
  category: ReversedWordsConcreteCategoryId;
  difficulty: QuizConcreteDifficulty;
  word: string;
  acceptedAnswers: string[];
}

/**
 * Safe public question synced to clients before the round ends.
 * Never includes the original un-reversed `word` or `acceptedAnswers`.
 */
export interface ReversedWordsPublicQuestion {
  id: string;
  categoryId: ReversedWordsConcreteCategoryId;
  category: string;
  difficulty: QuizConcreteDifficulty;
  reversedChars: string[];
  charCount: number;
  wordCount: number;
}

export interface ReversedWordsAttempt {
  playerId: string;
  text: string;
  at: number;
  isCorrect: boolean;
}

export interface ReversedWordsRoundSummary {
  roundNumber: number;
  questionId: string;
  category: string;
  difficulty: QuizConcreteDifficulty;
  reversedText: string;
  originalWord: string;
  acceptedAnswers: string[];
  winnerId: string | null;
  winnerName: string | null;
  winningGuess: string | null;
  responseMs: number | null;
  timedOut: boolean;
  pointsAwarded: number;
  attemptCount: number;
}

export interface ReversedWordsGameState {
  roundNumber: number;
  totalRounds: number;
  questionDurationSec: number;
  category: ReversedWordsCategoryId;
  difficulty?: QuizDifficulty;
  letterSpeed?: ReversedWordsLetterSpeed;
  autoAdvanceSec?: number;
  phase: ReversedWordsPhase;
  questionDeck: ReversedWordsPublicQuestion[];
  currentQuestion: ReversedWordsPublicQuestion;
  roundStartedAt: number;
  letterVisibleMs: number;
  letterIntervalMs: number;
  revealDurationMs: number;
  inputUnlockAt: number;
  typingPhaseMs?: number;
  submitUnlockAt?: number;
  timerEnabled?: boolean;
  roundEndsAt: number | null;
  lastWrongAttemptByPlayer?: Record<string, ReversedWordsAttempt>;
  roundAttemptsCount: number;
  roundSummary: ReversedWordsRoundSummary | null;
  matchScores: Record<string, number>;
  winsCount: Record<string, number>;
  fastestSolveMs: Record<string, number>;
  startedAt: number;
}

// ---------- Billiards (بلياردو) Types ----------

export type BilliardsMode = 'eight-ball' | 'nine-ball' | 'speed-pool';

export type BilliardsPlayFormat = 'one-vs-one' | 'teams';

export type BilliardsTeamId = 'A' | 'B';

export type BilliardsGroup = 'solids' | 'stripes';

export type BilliardsPhase = 'playing' | 'finished';

export type BilliardsSpeedDuration = 60 | 90 | 120;

export type BilliardsTurnDuration = 0 | 15 | 20 | 30 | 45;

export interface BilliardsSettings {
  mode: BilliardsMode;
  playFormat: BilliardsPlayFormat;
  speedDurationSec: BilliardsSpeedDuration;
  turnDurationSec: BilliardsTurnDuration;
  /** Optional explicit playerId -> 'A' | 'B' team picks made in the 2v2 Lobby */
  teamAssignments?: Record<string, BilliardsTeamId>;
}

export interface BilliardsBallState {
  /** 0 = cue ball, 1..15 = object balls */
  number: number;
  x: number;
  y: number;
  pocketed: boolean;
}

export interface BilliardsActiveShot {
  id: string;
  shooterId: string;
  angle: number;
  /** 0..1 normalized power */
  power: number;
  cueStartX: number;
  cueStartY: number;
  /** Cue-ball English / spin (-1..1), defaults to 0 */
  spinX?: number;
  spinY?: number;
  firedAt: number;
  /** Pre-impact cue windup/strike duration in ms (longer for bots so players see cue aim & pullback) */
  windupMs?: number;
  /** Deterministic simulation length in ms so host watchdog can safely commit if shooter drops */
  simDurationMs: number;
}

export interface BilliardsLiveAim {
  playerId: string;
  angle: number;
  pullPower: number;
  cueX?: number;
  cueY?: number;
  updatedAt: number;
}

export interface BilliardsShotSummary {
  id: string;
  shooterId: string;
  shooterName: string;
  pocketedNumbers: number[];
  foul: boolean;
  foulReason: string | null;
  pointsDelta: number;
  nextTurnId: string;
  assignedGroup?: BilliardsGroup | null;
  at: number;
}

export interface BilliardsGameState {
  mode: BilliardsMode;
  playFormat: BilliardsPlayFormat;
  speedDurationSec: BilliardsSpeedDuration;
  turnDurationSec: BilliardsTurnDuration;
  phase: BilliardsPhase;
  playerOrder: string[];
  /** playerId -> 'A' | 'B' in 2v2 Teams format */
  playerTeams?: Record<string, BilliardsTeamId>;
  turnPlayerId: string;
  turnStartedAt: number | null;
  turnEndsAt: number | null;
  matchPointsReward: number;
  isBreakShot: boolean;
  ballInHand: boolean;
  balls: BilliardsBallState[];
  /** Ordered list of object ball numbers pocketed so far (for ball return tray) */
  pocketedOrder: number[];
  /** playerId -> 'solids' | 'stripes' (in 8-Ball mode) */
  playerGroups: Record<string, BilliardsGroup>;
  /** Match score (in Speed Pool = points, in 8-ball/9-ball = points earned) */
  playerScores: Record<string, number>;
  playerShots: Record<string, number>;
  playerPottedCount: Record<string, number>;
  playerStreaks: Record<string, number>;
  /** Pending or currently animating shot synced via Firebase */
  activeShot: BilliardsActiveShot | null;
  /** Ephemeral throttled live aim & pullback preview of the active shooter */
  liveAim?: BilliardsLiveAim | null;
  lastShotSummary: BilliardsShotSummary | null;
  timerEnabled?: boolean;
  endsAt: number | null;
  winnerId: string | null;
  winnerTeam?: BilliardsTeamId | null;
  winReason: string | null;
  shotCount: number;
  startedAt: number;
}

// ---------- Core Room & Player Types ----------

export type AvatarCategory = 'default' | 'marvel';

export interface AvatarOption {
  id: string;
  emoji: ReactNode;
  imageUrl?: string;
  imageFit?: 'contain' | 'cover';
  label: string;
  bgClass: string;
  category?: AvatarCategory;
}

export type PlayerDeviceType = 'mobile' | 'desktop';

export interface Player {
  id: string;
  name: string;
  avatarId: string;
  joinedAt: number;
  deviceId?: string;
  sessionId?: string;
  deviceType?: PlayerDeviceType;
  isDemo?: boolean;
  isBot?: boolean;
  isTemporaryBot?: boolean;
  originalName?: string;
  isOnline?: boolean;
  isConnected?: boolean;
  status?: 'connected' | 'disconnected';
  lastSeen?: number;
  disconnectedAt?: number;
  botDifficulty?: BotDifficulty;
}

export interface HostTransferEvent {
  id: string;
  previousHostName: string;
  newHostId: string;
  newHostName: string;
  reason: 'left' | 'timeout' | 'manual';
  timestamp: number;
}

export interface RoomChatMessage {
  id: string;
  playerId: string;
  senderName: string;
  senderAvatarId: string;
  text: string;
  createdAt: number;
}

// ---------- Mini Golf (ميني جولف) Types ----------

export type MiniGolfHoleCount = 1 | 3 | 6 | 9 | 12 | 17 | 18 | 23 | 24;
export type MiniGolfCourseOrder = 'sequential' | 'random';
export type MiniGolfDifficultyFilter = 'test' | 'all' | 'featured' | 'easy' | 'medium' | 'hard';
export type MiniGolfScoringMode = 'descending' | 'winner-only';
export type MiniGolfRoundPoints = 1 | 3 | 5 | 10;
export type MiniGolfTurnDuration = 20 | 30 | 45 | 0;
export type MiniGolfPhase = 'playing' | 'hole-summary' | 'finished';

export interface MiniGolfSettings {
  holeCount: MiniGolfHoleCount;
  courseOrder: MiniGolfCourseOrder;
  difficultyFilter: MiniGolfDifficultyFilter;
  scoringMode: MiniGolfScoringMode;
  roundPoints: MiniGolfRoundPoints;
  turnDurationSec: MiniGolfTurnDuration;
}

export interface MiniGolfBallState {
  playerId: string;
  x: number;
  y: number;
  lastSafeX: number;
  lastSafeY: number;
  placed?: boolean;
  strokes: number;
  finished: boolean;
  sunk: boolean;
  gaveUp?: boolean;
  finishRank?: number | null;
  colorIndex: number;
}

export interface MiniGolfActiveShot {
  id: string;
  shooterId: string;
  angle: number;
  power: number;
  startX: number;
  startY: number;
  /** Snapshot of all other placed, unsunk balls at launch for deterministic ball-to-ball collisions */
  otherBalls?: Record<string, { x: number; y: number }>;
  clockStartSec: number;
  firedAt: number;
  simDurationMs: number;
}

export interface MiniGolfLiveAim {
  playerId: string;
  angle: number;
  power: number;
  updatedAt: number;
}

export interface MiniGolfShotEventSummary {
  id: string;
  shooterId: string;
  shooterName: string;
  sunk: boolean;
  holeInOne: boolean;
  waterHazard: boolean;
  reachedMaxStrokes: boolean;
  timedOut?: boolean;
  strokesAfter: number;
  pointsEarnedNow?: number;
  message: string;
  at: number;
}

export interface MiniGolfHoleResult {
  holeIndex: number;
  courseId: string;
  courseName: string;
  par: number;
  finishOrder: string[];
  strokesByPlayer: Record<string, number>;
  pointsAwarded: Record<string, number>;
  sunkByPlayer: Record<string, boolean>;
}

// ---------- SKRU (سكرو) Types ----------

export type SkruCardKind =
  | 'num'
  | 'spy-own'
  | 'spy-other'
  | 'skru0'
  | 'minus1'
  | 'skull20'
  | 'red25'
  | 'swap'
  | 'give-only'
  | 'kaab-dayer'
  | 'basra'
  | 'see-and-swap'
  | 'ala-kefak'
  | 'thief'
  | 'ping'
  | 'pong'
  // Legacy aliases kept for graceful normalization of older snapshots
  | 'eye-master'
  | 'replica';

export interface SkruCard {
  id: string;
  kind: SkruCardKind;
  value: number;
}

export type SkruRoundCount = 3 | 5 | 7;
export type SkruTurnDuration = 20 | 30 | 45 | 0;
export type SkruGameMode = 'classic' | 'thief' | 'teams';
export type SkruTeamId = 'A' | 'B';
export type SkruTeamSize = 2 | 3;

export interface SkruSettings {
  totalRounds: SkruRoundCount;
  turnDurationSec: SkruTurnDuration;
  gameMode: SkruGameMode;
  teamSize: SkruTeamSize;
  teamAssignments?: Record<string, SkruTeamId>;
}

export type SkruPhase =
  | 'peek-start'
  | 'playing'
  | 'thief-guess'
  | 'round-reveal'
  | 'finished';

export type SkruAlaKefakCommand =
  | 'spy-own'
  | 'spy-other'
  | 'swap'
  | 'give-only'
  | 'kaab-dayer'
  | 'basra'
  | 'see-and-swap'
  | 'ping-pong';

export type SkruTurnStep =
  | 'choose-action'
  | 'deciding-drawn'
  | 'action-spy-own'
  | 'action-spy-other'
  | 'action-eye-master-choice'
  | 'action-eye-master-own'
  | 'action-eye-master-others'
  | 'action-swap-own'
  | 'action-swap-other'
  | 'action-give-own'
  | 'action-give-target'
  | 'action-replica-discard'
  | 'action-see-swap-peek'
  | 'action-see-swap-decide'
  | 'action-see-swap-second'
  | 'action-ala-kefak-choice'
  | 'viewing-peek';

export interface SkruPeekTarget {
  ownerId: string;
  cardIndex: number;
  card: SkruCard;
}

export interface SkruActivePeek {
  viewerId: string;
  reason: 'spy-own' | 'spy-other' | 'eye-master' | 'see-and-swap';
  targets: SkruPeekTarget[];
  expiresAt: number;
}

export interface SkruPublicEyeMarker {
  id: string;
  ownerId: string;
  cardIndex: number;
  expiresAt: number;
}

export interface SkruThiefOutcome {
  callerId: string;
  guessedPlayerId: string;
  thiefHolderIds: string[];
  correctGuess: boolean;
  swappedWithId: string | null;
  callerWasLowestBeforeSwap: boolean;
  forcedSkruNoSteal?: boolean;
}

export interface SkruRoundPlayerBreakdown {
  playerId: string;
  teamId?: SkruTeamId | null;
  rawScore: number;
  roundPoints: number;
  gotZeroLowest: boolean;
  doubledPenalty: boolean;
  hadThief: boolean;
}

export interface SkruTeamRoundBreakdown {
  teamId: SkruTeamId;
  memberIds: string[];
  rawSum: number;
  roundSum: number;
  teamPoints: number;
  wonRound: boolean;
}

export interface SkruRoundSummary {
  roundNumber: number;
  gameMode?: SkruGameMode;
  skruCalledBy: string | null;
  lowestPlayerIds: string[];
  thiefOutcome: SkruThiefOutcome | null;
  breakdown: Record<string, SkruRoundPlayerBreakdown>;
  winningTeamIds?: SkruTeamId[];
  callerTeamWasLowest?: boolean | null;
  teamBreakdown?: Record<SkruTeamId, SkruTeamRoundBreakdown> | null;
}

export interface SkruLastEvent {
  id: string;
  actorId: string;
  message: string;
  tone: 'neutral' | 'good' | 'warn' | 'special';
  at: number;
}

export type SkruMoveAnimKind =
  | 'draw'
  | 'replace-from-draw'
  | 'throw-drawn'
  | 'replace-from-center'
  | 'replicate-success'
  | 'replicate-fail'
  | 'swap-cards'
  | 'give-card'
  | 'replica-discard'
  | 'burn-zero';

export interface SkruCardAnimationEvent {
  id: string;
  kind: SkruMoveAnimKind;
  actorId: string;
  at: number;
  actorHandIndex?: number;
  targetPlayerId?: string;
  targetHandIndex?: number;
  sourcePlayerId?: string;
  sourceHandIndex?: number;
  publicCard?: SkruCard | null;
  secondaryPublicCard?: SkruCard | null;
}

export type SkruPlayerAction =
  | { type: 'draw' }
  | { type: 'replace-from-draw'; handIndex: number }
  | { type: 'throw-drawn' }
  | { type: 'replace-from-center'; handIndex: number }
  | { type: 'replicate'; handIndex: number }
  | { type: 'call-skru'; knownAllOwn?: boolean }
  | { type: 'record-start-peek'; handIndices: number[] }
  | { type: 'spy-own'; handIndex: number }
  | { type: 'spy-other'; targetPlayerId: string; cardIndex: number }
  | { type: 'eye-master-mode'; mode: 'own2' | 'others1' }
  | { type: 'eye-master-pick'; targetPlayerId: string; cardIndex: number }
  | { type: 'swap-pick-own'; handIndex: number }
  | { type: 'swap-pick-other'; targetPlayerId: string; cardIndex: number }
  | { type: 'give-pick-own'; handIndex: number }
  | { type: 'give-pick-target'; targetPlayerId: string }
  | { type: 'replica-discard'; handIndex: number }
  | { type: 'see-swap-peek'; targetPlayerId: string; cardIndex: number }
  | { type: 'see-swap-choice'; mode: 'skip' | 'swap-own' | 'swap-other' }
  | { type: 'see-swap-second'; targetPlayerId: string; cardIndex: number }
  | { type: 'ala-kefak-select'; command: SkruAlaKefakCommand }
  | { type: 'confirm-peek' }
  | { type: 'guess-thief'; suspectPlayerId: string }
  | { type: 'timeout' };

export interface SkruGameState {
  phase: SkruPhase;
  settings: SkruSettings;
  gameMode: SkruGameMode;
  teamSize: SkruTeamSize;
  playerTeams: Record<string, SkruTeamId>;
  teamCumulativeScores: Record<SkruTeamId, number>;
  winnerTeamId: SkruTeamId | 'tie' | null;
  roundNumber: number;
  totalRounds: number;
  playerOrder: string[];
  turnIndex: number;
  turnPlayerId: string;
  turnCount: number;
  turnStep: SkruTurnStep;
  turnStartedAt: number;
  turnDurationMs: number;
  turnExpiresAt: number | null;
  peekEndsAt: number | null;
  peekReadyIds: Record<string, boolean>;
  deck: SkruCard[];
  discardPile: SkruCard[];
  hands: Record<string, SkruCard[]>;
  drawnCard: SkruCard | null;
  swapSelectedOwnIndex: number | null;
  giveSelectedOwnIndex?: number | null;
  seeSwapFirstTarget?: SkruPeekTarget | null;
  seeSwapMode?: 'swap-own' | 'swap-other' | null;
  eyeMasterPickedTargets: SkruPeekTarget[];
  activePeek: SkruActivePeek | null;
  /** Per-player array of own hand indices they have peeked/seen (for slot-memory indicators & forced-Skru detection) */
  knownOwnIndices?: Record<string, number[]>;
  /** Per-player array of hand indices that another player has publicly spied on (legacy fallback) */
  publicSpiedSlots?: Record<string, number[]>;
  /** Transient public eye markers shown on opponent cards after a peek action, auto-expiring at expiresAt */
  publicEyeMarkers?: SkruPublicEyeMarker[];
  skruCalledBy: string | null;
  /** Synchronized broadcast event when any player/bot calls "سكرو!" (drives horn audio + brief caller pulse) */
  skruCallEvent?: {
    id: string;
    callerId: string;
    at: number;
  } | null;
  skruCallerPeekedAll?: boolean;
  remainingFinalTurns: string[];
  thiefHolderIds: string[];
  thiefOutcome: SkruThiefOutcome | null;
  cumulativeScores: Record<string, number>;
  roundHistory: SkruRoundSummary[];
  lastRoundSummary: SkruRoundSummary | null;
  lastEvent: SkruLastEvent | null;
  lastMoveAnim?: SkruCardAnimationEvent | null;
  /** Bot memory of known cards per bot playerId -> `${ownerId}:${cardIndex}` -> SkruCard */
  botMemory?: Record<string, Record<string, SkruCard>>;
  winnerId: string | null;
}

export interface MiniGolfGameState {
  settings: MiniGolfSettings;
  phase: MiniGolfPhase;
  courseIds: string[];
  currentHoleIndex: number;
  totalHoles: number;
  maxStrokesForHole: number;
  playerOrder: string[];
  turnPlayerId: string;
  turnStartedAt: number | null;
  turnEndsAt: number | null;
  holeStartedAt: number;
  holeSummaryEndsAt: number | null;
  balls: Record<string, MiniGolfBallState>;
  finishOrder: string[];
  totalPoints: Record<string, number>;
  totalStrokes: Record<string, number>;
  holeHistory: MiniGolfHoleResult[];
  activeShot: MiniGolfActiveShot | null;
  liveAim?: MiniGolfLiveAim | null;
  lastEvent: MiniGolfShotEventSummary | null;
  winnerIds: string[];
  isTie: boolean;
  winReason: string | null;
  shotCount: number;
  startedAt: number;
}

export interface RoomState {
  code: string;
  hostId: string;
  hostTransferEvent?: HostTransferEvent | null;
  chatMessages?: RoomChatMessage[];
  selectedGameId: GameId;
  status: RoomStatus;
  createdAt: number;
  updatedAt: number;
  timerEnabled?: boolean;
  players: Record<string, Player>;
  kickedPlayerIds?: Record<string, number>;
  kickedSessionIds?: Record<string, number>;
  kickedDeviceIds?: Record<string, number>;
  bannedPlayerIds?: Record<string, number>;
  bannedDeviceIds?: Record<string, number>;
  baraSettings?: BaraSettings;
  baraGame?: BaraGameState | null;
  meenSettings?: MeenSettings;
  meenGame?: MeenGameState | null;
  codenamesGame?: CodenamesGameState | null;
  drawSettings?: DrawSettings;
  drawGame?: DrawGameState | null;
  telephoneSettings?: TelephoneSettings;
  telephoneGame?: TelephoneGameState | null;
  wyrSettings?: WyrSettings;
  wyrGame?: WyrGameState | null;
  customWyrQuestions?: WyrQuestion[];
  letterSettings?: LetterSettings;
  letterGame?: LetterGameState | null;
  snakesSettings?: SnakesLaddersSettings;
  snakesGame?: SnakesLaddersGameState | null;
  bankSettings?: BankSettings;
  bankGame?: BankGameState | null;
  ludoGame?: LudoGameState | null;
  dominoSettings?: DominoSettings;
  dominoGame?: DominoGameState | null;
  shayebGame?: ShayebGameState | null;
  spadesSettings?: SpadesSettings;
  spadesGame?: SpadesGameState | null;
  ikhdaahomSettings?: IkhdaahomSettings;
  ikhdaahomGame?: IkhdaahomGameState | null;
  mafiaSettings?: MafiaSettings;
  mafiaGame?: MafiaGameState | null;
  meenElaqrabSettings?: MeenElaqrabSettings;
  meenElaqrabGame?: MeenElaqrabGameState | null;
  whoAmISettings?: WhoAmISettings;
  whoAmIGame?: WhoAmIGameState | null;
  mazadSettings?: MazadSettings;
  mazadGame?: MazadGameState | null;
  triviaSettings?: TriviaSettings;
  triviaGame?: TriviaGameState | null;
  buzzerSettings?: BuzzerSettings;
  buzzerGame?: BuzzerGameState | null;
  flagsSettings?: FlagsSettings;
  flagsGame?: FlagsGameState | null;
  proverbsSettings?: ProverbsSettings;
  proverbsGame?: ProverbsGameState | null;
  royalRumbleSettings?: RoyalRumbleSettings;
  royalRumbleGame?: RoyalRumbleGameState | null;
  wordRushSettings?: WordRushSettings;
  wordRushGame?: WordRushGameState | null;
  reversedWordsSettings?: ReversedWordsSettings;
  reversedWordsGame?: ReversedWordsGameState | null;
  billiardsSettings?: BilliardsSettings;
  billiardsGame?: BilliardsGameState | null;
  unoSettings?: UnoSettings;
  unoGame?: UnoGameState | null;
  connect4Settings?: Connect4Settings;
  connect4Game?: Connect4GameState | null;
  xoSettings?: XoSettings;
  xoGame?: XoGameState | null;
  chessSettings?: ChessSettings;
  chessGame?: ChessGameState | null;
  withOrAgainstSettings?: WithOrAgainstSettings;
  withOrAgainstGame?: WithOrAgainstGameState | null;
  miniGolfSettings?: MiniGolfSettings;
  miniGolfGame?: MiniGolfGameState | null;
  skruSettings?: SkruSettings;
  skruGame?: SkruGameState | null;
  scores?: Record<string, number>;
  usedBaraWords?: string[];
  usedMeenQuestionIds?: string[];
  usedCodenamesWords?: string[];
  usedDrawWords?: string[];
  usedTelephonePrompts?: string[];
  usedWyrQuestionIds?: string[];
  usedIkhdaahomQuestionIds?: string[];
  usedMeenElaqrabQuestionIds?: string[];
  usedWhoAmICharacterIds?: string[];
  usedMazadPromptIds?: string[];
  usedTriviaQuestionIds?: string[];
  usedQuestionIds?: string[];
  usedBuzzerQuestionIds?: string[];
  usedFlagIds?: string[];
  usedProverbIds?: string[];
  usedRoyalRumblePromptIds?: string[];
  usedReversedWordIds?: string[];
  usedWithOrAgainstIds?: string[];
  usedQuizPrompts?: Partial<Record<GameId, string[]>>;
}

export interface GameDefinition {
  id: GameId;
  title: string;
  tagline: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  unlimitedMaxPlayers?: boolean;
  durationLabel: string;
  categoryLabel: string;
  imageUrl: string;
  howToPlay: string[];
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatarId: string;
}

export interface RoomService {
  readonly mode: ConnectionMode;
  createRoom(player: Player): Promise<RoomState>;
  joinRoom(code: string, player: Player): Promise<RoomState>;
  getRoomSnapshot(code: string): Promise<RoomState | null>;
  getServerNow?(): number;
  reclaimDisconnectedPlayer?(code: string, player: Player): Promise<void>;
  heartbeatPresence?(
    code: string,
    playerId: string,
    sessionId?: string,
    deviceType?: PlayerDeviceType,
  ): Promise<void>;
  markDisconnected?(code: string, playerId: string, sessionId?: string): Promise<void>;
  sweepDisconnectedPlayers?(code: string, callerPlayerId?: string): Promise<void>;
  cancelPresence?(code: string, playerId: string): Promise<void>;
  transferHostIfTimedOut?(code: string): Promise<void>;
  transferHost(code: string, hostId: string, targetPlayerId: string): Promise<void>;
  sendChatMessage(code: string, playerId: string, text: string): Promise<void>;
  leaveRoom(code: string, playerId: string): Promise<void>;
  updatePlayerAvatar(code: string, playerId: string, avatarId: string): Promise<void>;
  updateTimerEnabled(code: string, hostId: string, enabled: boolean): Promise<void>;
  resetScores(code: string, hostId: string): Promise<void>;
  selectGame(code: string, hostId: string, gameId: GameId): Promise<void>;
  updateBaraSettings(code: string, hostId: string, settings: BaraSettings): Promise<void>;
  updateMeenSettings(code: string, hostId: string, settings: MeenSettings): Promise<void>;
  updateDrawSettings(code: string, hostId: string, settings: DrawSettings): Promise<void>;
  updateTelephoneSettings(
    code: string,
    hostId: string,
    settings: TelephoneSettings,
  ): Promise<void>;
  updateWyrSettings(
    code: string,
    hostId: string,
    settings: WyrSettings,
  ): Promise<void>;
  updateLetterSettings(
    code: string,
    hostId: string,
    settings: LetterSettings,
  ): Promise<void>;
  updateSnakesSettings(
    code: string,
    hostId: string,
    settings: SnakesLaddersSettings,
  ): Promise<void>;
  updateBankSettings(
    code: string,
    hostId: string,
    settings: BankSettings,
  ): Promise<void>;
  updateDominoSettings(
    code: string,
    hostId: string,
    settings: DominoSettings,
  ): Promise<void>;
  updateSpadesSettings(
    code: string,
    hostId: string,
    settings: SpadesSettings,
  ): Promise<void>;
  updateUnoSettings(
    code: string,
    hostId: string,
    settings: UnoSettings,
  ): Promise<void>;
  updateConnect4Settings(
    code: string,
    hostId: string,
    settings: Connect4Settings,
  ): Promise<void>;
  updateXoSettings(
    code: string,
    hostId: string,
    settings: XoSettings,
  ): Promise<void>;
  updateChessSettings(
    code: string,
    hostId: string,
    settings: ChessSettings,
  ): Promise<void>;
  updateWithOrAgainstSettings(
    code: string,
    hostId: string,
    settings: WithOrAgainstSettings,
  ): Promise<void>;
  updateIkhdaahomSettings(
    code: string,
    hostId: string,
    settings: IkhdaahomSettings,
  ): Promise<void>;
  updateMafiaSettings(
    code: string,
    hostId: string,
    settings: MafiaSettings,
  ): Promise<void>;
  updateMeenElaqrabSettings(
    code: string,
    hostId: string,
    settings: MeenElaqrabSettings,
  ): Promise<void>;
  updateWhoAmISettings(
    code: string,
    hostId: string,
    settings: WhoAmISettings,
  ): Promise<void>;
  updateMazadSettings(
    code: string,
    hostId: string,
    settings: MazadSettings,
  ): Promise<void>;
  updateTriviaSettings(
    code: string,
    hostId: string,
    settings: TriviaSettings,
  ): Promise<void>;
  updateBuzzerSettings(
    code: string,
    hostId: string,
    settings: BuzzerSettings,
  ): Promise<void>;
  updateFlagsSettings(
    code: string,
    hostId: string,
    settings: FlagsSettings,
  ): Promise<void>;
  updateProverbsSettings(
    code: string,
    hostId: string,
    settings: ProverbsSettings,
  ): Promise<void>;
  updateRoyalRumbleSettings(
    code: string,
    hostId: string,
    settings: RoyalRumbleSettings,
  ): Promise<void>;
  updateWordRushSettings(
    code: string,
    hostId: string,
    settings: WordRushSettings,
  ): Promise<void>;
  updateReversedWordsSettings(
    code: string,
    hostId: string,
    settings: ReversedWordsSettings,
  ): Promise<void>;
  updateBilliardsSettings(
    code: string,
    hostId: string,
    settings: BilliardsSettings,
  ): Promise<void>;
  startGame(code: string, hostId: string): Promise<void>;
  // Bara El Salfa actions
  startNextBaraRound(code: string, hostId: string): Promise<void>;
  markBaraReady(code: string, playerId: string): Promise<void>;
  beginBaraDiscussion(code: string, hostId: string): Promise<void>;
  beginBaraVoting(code: string, hostId: string): Promise<void>;
  castBaraVote(code: string, voterId: string, targetPlayerId: string): Promise<void>;
  finalizeBaraVoting(code: string, hostId: string): Promise<void>;
  submitBaraOutsiderGuess(code: string, actorId: string, word: string): Promise<void>;
  simulateDemoBaraVotes?(code: string, hostId: string): Promise<void>;
  // Meen Feena actions
  castMeenVote(code: string, voterId: string, targetPlayerId: string): Promise<void>;
  skipMeenRound(code: string, hostId: string): Promise<void>;
  revealMeenRound(code: string, hostId: string): Promise<void>;
  nextMeenRound(code: string, hostId: string): Promise<void>;
  restartMeenGame(code: string, hostId: string): Promise<void>;
  simulateDemoMeenVotes?(code: string, hostId: string): Promise<void>;
  // Codenames actions
  assignCodenamesPlayer(
    code: string,
    actorId: string,
    targetPlayerId: string,
    team: CodenamesTeam | null,
    role: CodenamesRole | 'spectator',
  ): Promise<void>;
  updateCodenamesSettings?(
    code: string,
    hostId: string,
    settings: Partial<CodenamesSettings>,
  ): Promise<void>;
  shuffleCodenamesTeams(code: string, hostId: string): Promise<void>;
  resetCodenamesTeams?(code: string, hostId: string): Promise<void>;
  resetCodenamesTable?(code: string, hostId: string): Promise<void>;
  launchCodenamesBoard(code: string, hostId: string): Promise<void>;
  submitCodenamesClue(
    code: string,
    actorId: string,
    word: string,
    count: number,
  ): Promise<void>;
  toggleCodenamesSuggestion?(
    code: string,
    actorId: string,
    cardIndex: number,
  ): Promise<void>;
  guessCodenamesCard(code: string, actorId: string, cardIndex: number): Promise<void>;
  endCodenamesTurn(code: string, actorId: string, timedOut?: boolean): Promise<void>;
  openCodenamesTeamSetup(code: string, hostId: string): Promise<void>;
  updatePlayerName?(code: string, playerId: string, name: string): Promise<void>;
  // Draw & Guess actions
  chooseDrawWord(code: string, actorId: string, word: string): Promise<void>;
  syncDrawStrokes(code: string, actorId: string, strokes: DrawStroke[]): Promise<void>;
  submitDrawGuess(
    code: string,
    playerId: string,
    text: string,
  ): Promise<'correct' | 'close' | 'guess' | 'ignored'>;
  revealDrawHint(
    code: string,
    actorId: string,
    kind: 'word-count' | 'letter',
  ): Promise<void>;
  endDrawTurn(code: string, actorId: string): Promise<void>;
  nextDrawTurn(code: string, hostId: string): Promise<void>;
  restartDrawGame(code: string, hostId: string): Promise<void>;
  simulateDemoDrawAction?(code: string, hostId: string): Promise<void>;
  // Telephone (تليفون قديم) actions
  submitTelephoneText(code: string, playerId: string, text: string): Promise<void>;
  submitTelephoneDrawing(
    code: string,
    playerId: string,
    strokes: DrawStroke[],
  ): Promise<void>;
  advanceTelephoneStep(code: string, hostId: string): Promise<void>;
  setTelephoneGalleryChain(
    code: string,
    hostId: string,
    chainIndex: number,
  ): Promise<void>;
  voteTelephoneAward(
    code: string,
    voterId: string,
    awardType: 'funny' | 'drawing',
    targetKey: string,
  ): Promise<void>;
  revealTelephoneAwards(code: string, hostId: string): Promise<void>;
  startNextTelephoneRound(code: string, hostId: string): Promise<void>;
  simulateDemoTelephoneStep?(code: string, hostId: string): Promise<void>;
  // Would You Rather (لو خُيّرت) actions
  addCustomWyrQuestion(
    code: string,
    playerId: string,
    optionA: string,
    optionB: string,
  ): Promise<void>;
  castWyrVote(code: string, voterId: string, choice: WyrChoice): Promise<void>;
  revealWyrRound(code: string, hostId: string): Promise<void>;
  nextWyrRound(code: string, hostId: string): Promise<void>;
  restartWyrGame(code: string, hostId: string): Promise<void>;
  // Letter Challenge (تحدي الحروف) actions
  submitLetterAnswers(
    code: string,
    playerId: string,
    answers: Record<string, string>,
    lockFinal: boolean,
  ): Promise<void>;
  endLetterWriting(code: string, hostId: string): Promise<void>;
  stopLetterBus(
    code: string,
    playerId: string,
    answers: Record<string, string>,
  ): Promise<void>;
  setLetterReviewCategory(
    code: string,
    hostId: string,
    categoryIndex: number,
  ): Promise<void>;
  toggleLetterAnswerRejection(
    code: string,
    hostId: string,
    categoryId: string,
    targetPlayerId: string,
  ): Promise<void>;
  toggleLetterAnswerDuplicate(
    code: string,
    hostId: string,
    categoryId: string,
    targetPlayerId: string,
  ): Promise<void>;
  toggleLetterAnswerObjection(
    code: string,
    playerId: string,
    categoryId: string,
    targetPlayerId: string,
  ): Promise<void>;
  finishLetterReview(code: string, hostId: string): Promise<void>;
  nextLetterRound(code: string, hostId: string): Promise<void>;
  restartLetterGame(code: string, hostId: string): Promise<void>;
  // Snakes & Ladders (السلم والثعبان) actions
  rollSnakesDice(code: string, actorId: string): Promise<void>;
  restartSnakesGame(code: string, hostId: string): Promise<void>;
  // Bank Al-Haz (بنك الحظ) actions
  rollBankDice(code: string, actorId: string): Promise<void>;
  payBankJailBail(code: string, actorId: string): Promise<void>;
  buyBankProperty(code: string, actorId: string): Promise<void>;
  buildBankProperty(code: string, actorId: string, tileIndex: number): Promise<void>;
  sellBankBuilding(code: string, actorId: string, tileIndex: number): Promise<void>;
  toggleBankMortgage(code: string, actorId: string, tileIndex: number): Promise<void>;
  proposeBankTrade(
    code: string,
    actorId: string,
    offer: {
      toPlayerId: string;
      offerCash: number;
      requestCash: number;
      offerPropertyIndices: number[];
      requestPropertyIndices: number[];
    },
  ): Promise<void>;
  respondBankTrade(code: string, actorId: string, accept: boolean): Promise<void>;
  cancelBankTrade(code: string, actorId: string): Promise<void>;
  endBankTurn(code: string, actorId: string): Promise<void>;
  declareBankBankruptcy(code: string, actorId: string): Promise<void>;
  restartBankGame(code: string, hostId: string): Promise<void>;
  // Ludo (لودو) actions
  rollLudoDice(code: string, actorId: string): Promise<void>;
  moveLudoPiece(code: string, actorId: string, pieceIndex: number): Promise<void>;
  restartLudoGame(code: string, hostId: string): Promise<void>;
  // Domino (دومينو) actions
  playDominoTile(
    code: string,
    actorId: string,
    tileId: string,
    side: DominoSide,
  ): Promise<void>;
  drawDominoTile(code: string, actorId: string): Promise<void>;
  passDominoTurn(code: string, actorId: string): Promise<void>;
  startNextDominoRound(code: string, hostId: string): Promise<void>;
  restartDominoGame(code: string, hostId: string): Promise<void>;
  // Shayeb (الشايب) actions
  drawShayebCard(
    code: string,
    actorId: string,
    cardIndex: number,
  ): Promise<void>;
  dropShayebPair(
    code: string,
    actorId: string,
    cardIds: [string, string],
  ): Promise<void>;
  passShayebTurn(code: string, actorId: string): Promise<void>;
  markShayebInitialReady(code: string, actorId: string): Promise<void>;
  finishShayebInitialDiscard(code: string, actorId: string): Promise<void>;
  startNextShayebRound(code: string, hostId: string): Promise<void>;
  restartShayebGame(code: string, hostId: string): Promise<void>;
  // UNO (أونو) actions
  playUnoCard(
    code: string,
    actorId: string,
    cardId: string,
    chosenColor?: UnoColor,
    declareUno?: boolean,
  ): Promise<void>;
  drawUnoCard(code: string, actorId: string): Promise<void>;
  passUnoAfterDraw(code: string, actorId: string): Promise<void>;
  callUno(code: string, actorId: string): Promise<void>;
  catchUnoPenalty(
    code: string,
    catcherId: string,
    targetId?: string,
  ): Promise<void>;
  timeoutUnoTurn(code: string): Promise<void>;
  nextUnoRound(code: string, hostId: string): Promise<void>;
  restartUnoGame(code: string, hostId: string): Promise<void>;
  // Connect 4 (كونكت 4) actions
  dropConnect4Disc(code: string, actorId: string, col: number): Promise<void>;
  timeoutConnect4Turn(code: string): Promise<void>;
  nextConnect4Round(code: string, hostId: string): Promise<void>;
  restartConnect4Game(code: string, hostId: string): Promise<void>;
  // XO (إكس أو) actions
  placeXoMark(code: string, actorId: string, cellIndex: number): Promise<void>;
  timeoutXoTurn(code: string): Promise<void>;
  nextXoRound(code: string, hostId: string): Promise<void>;
  restartXoGame(code: string, hostId: string): Promise<void>;
  // Chess (الشطرنج) actions
  makeChessMove(
    code: string,
    actorId: string,
    from: number,
    to: number,
    promotion?: ChessPromotionType,
  ): Promise<void>;
  resignChessGame(code: string, actorId: string): Promise<void>;
  timeoutChessGame(code: string): Promise<void>;
  restartChessGame(code: string, hostId: string): Promise<void>;
  // With or Against (مع أم ضد) actions
  castWithOrAgainstVote(
    code: string,
    playerId: string,
    choice: WithOrAgainstChoice,
  ): Promise<void>;
  revealWithOrAgainstRound(code: string, hostId: string): Promise<void>;
  skipWithOrAgainstQuestion(code: string, hostId: string): Promise<void>;
  nextWithOrAgainstRound(code: string, hostId: string): Promise<void>;
  restartWithOrAgainstGame(code: string, hostId: string): Promise<void>;
  // Spades (سبيدس) actions
  submitSpadesBid(
    code: string,
    actorId: string,
    bid: number,
  ): Promise<void>;
  playSpadesCard(
    code: string,
    actorId: string,
    cardId: string,
  ): Promise<void>;
  startNextSpadesRound(code: string, hostId: string): Promise<void>;
  restartSpadesGame(code: string, hostId: string): Promise<void>;
  // Ikhdaahom (اخدعهم) actions
  submitIkhdaahomBluff(
    code: string,
    playerId: string,
    bluffText: string,
  ): Promise<void>;
  advanceIkhdaahomToVoting(code: string, hostId: string): Promise<void>;
  castIkhdaahomVote(
    code: string,
    voterId: string,
    optionId: string,
  ): Promise<void>;
  revealIkhdaahomRound(code: string, hostId: string): Promise<void>;
  nextIkhdaahomRound(code: string, hostId: string): Promise<void>;
  restartIkhdaahomGame(code: string, hostId: string): Promise<void>;
  // Mafia (مافيا) actions
  submitMafiaNightAction(
    code: string,
    actorId: string,
    targetPlayerId: string,
  ): Promise<void>;
  resolveMafiaNight(code: string, hostId: string): Promise<void>;
  castMafiaDayVote(
    code: string,
    voterId: string,
    targetOrSkip: string,
  ): Promise<void>;
  resolveMafiaDay(code: string, hostId: string): Promise<void>;
  advanceMafiaToNextNight(code: string, hostId: string): Promise<void>;
  restartMafiaGame(code: string, hostId: string): Promise<void>;
  // Meen El-Aqrab (مين الأقرب) actions
  submitMeenElaqrabGuess(
    code: string,
    playerId: string,
    guess: number,
  ): Promise<void>;
  revealMeenElaqrabRound(code: string, hostId: string): Promise<void>;
  nextMeenElaqrabRound(code: string, hostId: string): Promise<void>;
  restartMeenElaqrabGame(code: string, hostId: string): Promise<void>;
  // Who Am I (من أنا؟) actions
  revealWhoAmIHint(code: string, actorId: string, forceManual?: boolean): Promise<void>;
  submitWhoAmIGuess(
    code: string,
    actorId: string,
    guessText: string,
  ): Promise<'correct' | 'close' | 'wrong' | 'ignored'>;
  sendWhoAmIChatMessage(
    code: string,
    actorId: string,
    text: string,
  ): Promise<'sent' | 'blocked-spoiler' | 'ignored'>;
  askWhoAmIQuestion(
    code: string,
    actorId: string,
    questionText: string,
  ): Promise<void>;
  answerWhoAmIQuestion(
    code: string,
    responderId: string,
    questionId: string,
    answer: WhoAmIAnswerValue,
  ): Promise<void>;
  endWhoAmITurn(code: string, actorId: string): Promise<void>;
  nextWhoAmITurn(code: string, hostId: string): Promise<void>;
  restartWhoAmIGame(code: string, hostId: string): Promise<void>;
  // Mazad (مزاد) actions
  placeMazadBid(code: string, actorId: string, amount: number): Promise<void>;
  passMazadBid(code: string, actorId: string): Promise<void>;
  lockMazadBidding(code: string, actorId: string): Promise<void>;
  submitMazadAnswer(
    code: string,
    actorId: string,
    answerText: string,
  ): Promise<'accepted' | 'duplicate' | 'invalid' | 'ignored'>;
  finishMazadProving(code: string, actorId: string): Promise<void>;
  toggleMazadAnswerRejection(
    code: string,
    actorId: string,
    answerId: string,
  ): Promise<void>;
  finalizeMazadReview(code: string, actorId: string): Promise<void>;
  nextMazadRound(code: string, hostId: string): Promise<void>;
  restartMazadGame(code: string, hostId: string): Promise<void>;
  // Trivia (معلومات عامة) actions
  submitTriviaAnswer(code: string, playerId: string, optionIndex: number): Promise<void>;
  revealTriviaRound(code: string, hostId: string): Promise<void>;
  nextTriviaRound(code: string, hostId: string): Promise<void>;
  restartTriviaGame(code: string, hostId: string): Promise<void>;
  // Buzzer (الجرس) actions
  pressBuzzer(code: string, playerId: string): Promise<boolean>;
  submitBuzzerAnswer(
    code: string,
    playerId: string,
    payload: number | { optionIndex?: number | null; text?: string },
  ): Promise<void>;
  resolveBuzzerTimeout(code: string, actorId: string): Promise<void>;
  reviewBuzzerAttempt(
    code: string,
    hostId: string,
    attemptId: string,
    decision: 'accept' | 'reject',
  ): Promise<void>;
  nextBuzzerRound(code: string, hostId: string): Promise<void>;
  restartBuzzerGame(code: string, hostId: string): Promise<void>;
  // Flags (أعلام) actions
  submitFlagsAnswer(
    code: string,
    playerId: string,
    payload: { optionIndex?: number | null; text?: string },
  ): Promise<void>;
  revealFlagsRound(code: string, hostId: string): Promise<void>;
  adjustFlagsPlayerScore(
    code: string,
    hostId: string,
    targetPlayerId: string,
    action: 'toggle-correct' | 'add-10' | 'sub-10',
  ): Promise<void>;
  nextFlagsRound(code: string, hostId: string): Promise<void>;
  restartFlagsGame(code: string, hostId: string): Promise<void>;
  // Proverbs (أكمل المثل) actions
  submitProverbsAnswer(
    code: string,
    playerId: string,
    payload: { optionIndex?: number | null; text?: string },
  ): Promise<void>;
  revealProverbsRound(code: string, hostId: string): Promise<void>;
  adjustProverbsPlayerScore(
    code: string,
    hostId: string,
    targetPlayerId: string,
    action: 'toggle-correct' | 'add-10' | 'sub-10',
  ): Promise<void>;
  nextProverbsRound(code: string, hostId: string): Promise<void>;
  restartProverbsGame(code: string, hostId: string): Promise<void>;
  // Royal Rumble (الرويال رامبل) actions
  submitRoyalRumbleAnswer(
    code: string,
    playerId: string,
    text: string,
  ): Promise<void>;
  revealRoyalRumbleRound(code: string, hostId: string): Promise<void>;
  judgeRoyalRumbleRound(
    code: string,
    hostId: string,
    action: RoyalRumbleJudgeAction,
  ): Promise<void>;
  nextRoyalRumbleRound(code: string, hostId: string): Promise<void>;
  restartRoyalRumbleGame(code: string, hostId: string): Promise<void>;
  // Word Rush (لعبة الكلمات) actions
  startWordRushLetterRound(
    code: string,
    hostId: string,
    letter: string,
    durationSec?: number,
  ): Promise<void>;
  addWordRushWord(code: string, playerId: string, text: string): Promise<void>;
  removeWordRushWord(code: string, playerId: string, wordId: string): Promise<void>;
  endWordRushWriting(code: string, hostId: string): Promise<void>;
  toggleWordRushWordApproval(
    code: string,
    hostId: string,
    targetPlayerId: string,
    wordId: string,
    approved?: boolean,
  ): Promise<void>;
  bulkSetWordRushPlayerWords(
    code: string,
    hostId: string,
    targetPlayerId: string,
    mode: 'approve-all' | 'reject-flagged',
  ): Promise<void>;
  finalizeWordRushRound(code: string, hostId: string): Promise<void>;
  nextWordRushRound(
    code: string,
    hostId: string,
    options?: { nextDurationSec?: number; nextLetter?: string },
  ): Promise<void>;
  restartWordRushGame(code: string, hostId: string): Promise<void>;
  // Reversed Words (الكلمات المعكوسة) actions
  submitReversedWordsGuess(
    code: string,
    playerId: string,
    text: string,
  ): Promise<'won' | 'wrong' | 'locked' | 'ignored'>;
  revealReversedWordsRound(
    code: string,
    actorId: string,
    timedOut?: boolean,
  ): Promise<void>;
  nextReversedWordsRound(code: string, hostId: string): Promise<void>;
  restartReversedWordsGame(code: string, hostId: string): Promise<void>;
  // Billiards (بلياردو) actions
  setBilliardsPlayerTeam(
    code: string,
    actorId: string,
    targetPlayerId: string,
    team: BilliardsTeamId | null,
  ): Promise<void>;
  placeBilliardsCueBall(
    code: string,
    playerId: string,
    x: number,
    y: number,
  ): Promise<void>;
  syncBilliardsAim(
    code: string,
    playerId: string,
    aim: {
      angle: number;
      pullPower: number;
      cueX?: number;
      cueY?: number;
    } | null,
  ): Promise<void>;
  takeBilliardsShot(
    code: string,
    playerId: string,
    payload: {
      angle: number;
      power: number;
      cueStartX: number;
      cueStartY: number;
      spinX?: number;
      spinY?: number;
    },
  ): Promise<void>;
  commitBilliardsShot(
    code: string,
    actorId: string,
    shotId: string,
  ): Promise<void>;
  passBilliardsTurnTimeout(code: string, actorId: string): Promise<void>;
  finishBilliardsSpeedTimer(code: string, actorId: string): Promise<void>;
  restartBilliardsGame(code: string, hostId: string): Promise<void>;
  // Mini Golf (ميني جولف) actions
  updateMiniGolfSettings(
    code: string,
    hostId: string,
    settings: MiniGolfSettings,
  ): Promise<void>;
  syncMiniGolfAim(
    code: string,
    playerId: string,
    aim: { angle: number; power: number } | null,
  ): Promise<void>;
  placeMiniGolfBall(
    code: string,
    playerId: string,
    x: number,
    y: number,
  ): Promise<void>;
  takeMiniGolfShot(
    code: string,
    playerId: string,
    payload: { angle: number; power: number; clockStartSec: number },
  ): Promise<void>;
  commitMiniGolfShot(
    code: string,
    actorId: string,
    shotId: string,
  ): Promise<void>;
  passMiniGolfTurnTimeout(code: string, actorId: string): Promise<void>;
  nextMiniGolfHole(code: string, actorId: string): Promise<void>;
  restartMiniGolfGame(code: string, hostId: string): Promise<void>;
  // SKRU (سكرو) actions
  updateSkruSettings(
    code: string,
    hostId: string,
    settings: SkruSettings,
  ): Promise<void>;
  setSkruPlayerTeam(
    code: string,
    actorId: string,
    targetPlayerId: string,
    team: SkruTeamId | null,
  ): Promise<void>;
  autoBalanceSkruTeams(code: string, hostId: string): Promise<void>;
  fillSkruTeamBots(code: string, hostId: string): Promise<void>;
  readySkruPeek(
    code: string,
    playerId: string,
    forceStart?: boolean,
  ): Promise<void>;
  skruAction(
    code: string,
    playerId: string,
    action: SkruPlayerAction,
  ): Promise<void>;
  nextSkruRound(code: string, actorId: string): Promise<void>;
  restartSkruGame(code: string, hostId: string): Promise<void>;
  // Room lifecycle & Bot actions
  returnToLobby(code: string, hostId: string): Promise<void>;
  kickPlayer(code: string, hostId: string, targetPlayerId: string): Promise<void>;
  banPlayer(code: string, hostId: string, targetPlayerId: string): Promise<void>;
  addBotPlayer(
    code: string,
    hostId: string,
    difficulty: BotDifficulty,
  ): Promise<void>;
  runBotTick(code: string, hostId: string): Promise<boolean>;
  addDemoPlayer?(code: string): Promise<void>;
  subscribeToRoom(
    code: string,
    onUpdate: (room: RoomState | null) => void,
    onError?: (error: Error) => void,
  ): () => void;
}
