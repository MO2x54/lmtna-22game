import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Ban,
  Bell,
  Bot,
  Check,
  Clock,
  Crown,
  Sparkles,
  UserX,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../data/avatars';
import { getGameById } from '../data/games';
import { sound } from '../lib/sound';
import {
  formatOfflineDurationArabic,
  getAwayRemainingSec,
  getOfflineElapsedSec,
  getSyncedServerNow,
  isPlayerAway,
  isPlayerExplicitlyDisconnected,
  isPlayerOffline,
} from '../services/roomService';
import type {
  ChessPromotionType,
  CodenamesRole,
  CodenamesSettings,
  CodenamesTeam,
  ConnectionMode,
  DominoSide,
  DrawStroke,
  GameId,
  Player,
  RoomState,
  RoyalRumbleJudgeAction,
  SkruPlayerAction,
  UnoColor,
  WithOrAgainstChoice,
  WyrChoice,
} from '../types/game';
import { BaraElSalfaGame } from './bara/BaraElSalfaGame';
import { BuzzerGame } from './buzzer/BuzzerGame';
import { CodenamesGame } from './codenames/CodenamesGame';
import { Connect4Game } from './connect4/Connect4Game';
import { DominoGame } from './domino/DominoGame';
import { DrawGuessGame } from './draw/DrawGuessGame';
import { FlagsGame } from './flags/FlagsGame';
import { GameArtwork } from './GameArtwork';
import { IkhdaahomGame } from './ikhdaahom/IkhdaahomGame';
import { LetterChallengeGame } from './letter/LetterChallengeGame';
import { MafiaGame } from './mafia/MafiaGame';
import { MazadGame } from './mazad/MazadGame';
import { MeenElaqrabGame } from './meenaqrab/MeenElaqrabGame';
import { MeenFeenaGame } from './meen/MeenFeenaGame';
import { ProverbsGame } from './proverbs/ProverbsGame';
import { RoyalRumbleGame } from './royalrumble/RoyalRumbleGame';
import { ShayebGame } from './shayeb/ShayebGame';
import { SpadesGame } from './spades/SpadesGame';
import { TelephoneGame } from './telephone/TelephoneGame';
import { TriviaGame } from './trivia/TriviaGame';
import { WhoAmIGame } from './whoami/WhoAmIGame';
import { WordRushGame } from './wordrush/WordRushGame';
import { ReversedWordsGame } from './reversedwords/ReversedWordsGame';
import { BilliardsGame } from './billiards/BilliardsGame';
import { UnoGame } from './uno/UnoGame';
import { WouldYouRatherGame } from './wyr/WouldYouRatherGame';
import { XoGame } from './xo/XoGame';
import { ChessGame } from './chess/ChessGame';
import { WithOrAgainstGame } from './withoragainst/WithOrAgainstGame';
import { MiniGolfGame } from './minigolf/MiniGolfGame';
import { SkruGame } from './skru/SkruGame';

interface GameStageScreenProps {
  room: RoomState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  error: string | null;
  onMarkBaraReady: () => void;
  onBeginBaraDiscussion: () => void;
  onBeginBaraVoting: () => Promise<void> | void;
  onCastBaraVote: (targetPlayerId: string) => void;
  onFinalizeBaraVoting: () => void;
  onSubmitBaraOutsiderGuess: (word: string) => void;
  onSimulateDemoBaraVotes?: () => void;
  onStartNextBaraRound: () => void;
  onCastMeenVote: (targetPlayerId: string) => void;
  onRevealMeenRound: () => void;
  onNextMeenRound: () => void;
  onSkipMeenRound: () => Promise<void> | void;
  onRestartMeenGame: () => void;
  onSimulateDemoMeenVotes?: () => void;
  onAssignCodenamesPlayer: (
    targetPlayerId: string,
    team: CodenamesTeam | null,
    role: CodenamesRole | 'spectator',
  ) => void;
  onUpdateCodenamesSettings: (patch: Partial<CodenamesSettings>) => void;
  onShuffleCodenamesTeams: () => void;
  onResetCodenamesTeams: () => void;
  onResetCodenamesTable: () => void;
  onLaunchCodenamesBoard: () => void;
  onSubmitCodenamesClue: (word: string, count: number) => void;
  onToggleCodenamesSuggestion: (cardIndex: number) => void;
  onGuessCodenamesCard: (cardIndex: number) => void;
  onEndCodenamesTurn: (timedOut?: boolean) => void;
  onOpenCodenamesTeamSetup: () => void;
  onChooseDrawWord: (word: string) => void;
  onSyncDrawStrokes: (strokes: DrawStroke[]) => void;
  onSubmitDrawGuess: (
    text: string,
  ) => Promise<'correct' | 'close' | 'guess' | 'ignored'>;
  onRevealDrawHint: (kind: 'word-count' | 'letter') => Promise<void> | void;
  onEndDrawTurn: () => void;
  onNextDrawTurn: () => void;
  onRestartDrawGame: () => void;
  onSimulateDemoDrawAction?: () => void;
  onSubmitTelephoneText: (text: string) => void;
  onSubmitTelephoneDrawing: (strokes: DrawStroke[]) => void;
  onAdvanceTelephoneStep: () => void;
  onSetTelephoneGalleryChain: (chainIndex: number) => void;
  onVoteTelephoneAward: (awardType: 'funny' | 'drawing', targetKey: string) => void;
  onRevealTelephoneAwards: () => void;
  onStartNextTelephoneRound: () => void;
  onSimulateDemoTelephoneStep?: () => void;
  onCastWyrVote: (choice: WyrChoice) => void;
  onRevealWyrRound: () => void;
  onNextWyrRound: () => void;
  onRestartWyrGame: () => void;
  onAddCustomWyrQuestion: (optionA: string, optionB: string) => Promise<boolean>;
  onSubmitLetterAnswers: (answers: Record<string, string>, lockFinal: boolean) => void;
  onEndLetterWriting: () => void;
  onStopLetterBus: (answers: Record<string, string>) => Promise<void> | void;
  onSetLetterReviewCategory: (categoryIndex: number) => void;
  onToggleLetterRejection: (categoryId: string, targetPlayerId: string) => void;
  onToggleLetterDuplicate: (categoryId: string, targetPlayerId: string) => void;
  onToggleLetterObjection: (categoryId: string, targetPlayerId: string) => void;
  onFinishLetterReview: () => void;
  onNextLetterRound: () => void;
  onRestartLetterGame: () => void;
  onPlayDominoTile: (tileId: string, side: DominoSide) => Promise<void> | void;
  onDrawDominoTile: () => Promise<void> | void;
  onPassDominoTurn: () => Promise<void> | void;
  onNextDominoRound: () => Promise<void> | void;
  onRestartDominoGame: () => Promise<void> | void;
  onDrawShayebCard: (cardIndex: number) => Promise<void> | void;
  onDropShayebPair: (cardIds: [string, string]) => Promise<void> | void;
  onPassShayebTurn: () => Promise<void> | void;
  onMarkShayebInitialReady: () => Promise<void> | void;
  onFinishShayebInitialDiscard: () => Promise<void> | void;
  onNextShayebRound: () => Promise<void> | void;
  onRestartShayebGame: () => Promise<void> | void;
  onSubmitSpadesBid: (bid: number) => Promise<void> | void;
  onPlaySpadesCard: (cardId: string) => Promise<void> | void;
  onNextSpadesRound: () => Promise<void> | void;
  onRestartSpadesGame: () => Promise<void> | void;
  onSubmitIkhdaahomBluff: (bluffText: string) => Promise<void>;
  onAdvanceIkhdaahomToVoting: () => Promise<void> | void;
  onCastIkhdaahomVote: (optionId: string) => Promise<void>;
  onRevealIkhdaahomRound: () => Promise<void> | void;
  onNextIkhdaahomRound: () => Promise<void> | void;
  onRestartIkhdaahomGame: () => Promise<void> | void;
  onSubmitMafiaNightAction: (targetPlayerId: string) => Promise<void> | void;
  onResolveMafiaNight: () => Promise<void> | void;
  onCastMafiaDayVote: (targetOrSkip: string) => Promise<void> | void;
  onResolveMafiaDay: () => Promise<void> | void;
  onAdvanceMafiaToNextNight: () => Promise<void> | void;
  onRestartMafiaGame: () => Promise<void> | void;
  onSubmitMeenElaqrabGuess: (guess: number) => Promise<void>;
  onRevealMeenElaqrabRound: () => Promise<void> | void;
  onNextMeenElaqrabRound: () => Promise<void> | void;
  onRestartMeenElaqrabGame: () => Promise<void> | void;
  onRevealWhoAmIHint: (forceManual?: boolean) => Promise<void> | void;
  onSubmitWhoAmIGuess: (
    guessText: string,
  ) => Promise<'correct' | 'close' | 'wrong' | 'ignored'>;
  onSendWhoAmIChatMessage: (
    text: string,
  ) => Promise<'sent' | 'blocked-spoiler' | 'ignored'>;
  onEndWhoAmITurn: () => Promise<void> | void;
  onNextWhoAmITurn: () => Promise<void> | void;
  onRestartWhoAmIGame: () => Promise<void> | void;
  onPlaceMazadBid: (amount: number) => Promise<void> | void;
  onPassMazadBid: () => Promise<void> | void;
  onLockMazadBidding: () => Promise<void> | void;
  onSubmitMazadAnswer: (
    answerText: string,
  ) => Promise<'accepted' | 'duplicate' | 'invalid' | 'ignored'>;
  onFinishMazadProving: () => Promise<void> | void;
  onToggleMazadAnswerRejection: (answerId: string) => Promise<void> | void;
  onFinalizeMazadReview: () => Promise<void> | void;
  onNextMazadRound: () => Promise<void> | void;
  onRestartMazadGame: () => Promise<void> | void;
  onSubmitTriviaAnswer: (optionIndex: number) => Promise<void> | void;
  onRevealTriviaRound: () => Promise<void> | void;
  onNextTriviaRound: () => Promise<void> | void;
  onRestartTriviaGame: () => Promise<void> | void;
  onPressBuzzer: () => Promise<boolean> | void;
  onSubmitBuzzerAnswer: (
    payload: number | { optionIndex?: number | null; text?: string },
  ) => Promise<void> | void;
  onResolveBuzzerTimeout: () => Promise<void> | void;
  onReviewBuzzerAttempt: (
    attemptId: string,
    decision: 'accept' | 'reject',
  ) => Promise<void> | void;
  onNextBuzzerRound: () => Promise<void> | void;
  onRestartBuzzerGame: () => Promise<void> | void;
  onSubmitFlagsAnswer: (payload: {
    optionIndex?: number | null;
    text?: string;
  }) => Promise<void> | void;
  onRevealFlagsRound: () => Promise<void> | void;
  onAdjustFlagsScore: (
    targetPlayerId: string,
    action: 'toggle-correct' | 'add-10' | 'sub-10',
  ) => Promise<void> | void;
  onNextFlagsRound: () => Promise<void> | void;
  onRestartFlagsGame: () => Promise<void> | void;
  onSubmitProverbsAnswer: (payload: {
    optionIndex?: number | null;
    text?: string;
  }) => Promise<void> | void;
  onRevealProverbsRound: () => Promise<void> | void;
  onAdjustProverbsScore: (
    targetPlayerId: string,
    action: 'toggle-correct' | 'add-10' | 'sub-10',
  ) => Promise<void> | void;
  onNextProverbsRound: () => Promise<void> | void;
  onRestartProverbsGame: () => Promise<void> | void;
  onSubmitRoyalRumbleAnswer: (text: string) => Promise<void> | void;
  onRevealRoyalRumbleRound: () => Promise<void> | void;
  onJudgeRoyalRumbleRound: (action: RoyalRumbleJudgeAction) => Promise<void> | void;
  onNextRoyalRumbleRound: () => Promise<void> | void;
  onRestartRoyalRumbleGame: () => Promise<void> | void;
  onStartWordRushLetterRound: (
    letter: string,
    durationSec?: number,
  ) => Promise<void> | void;
  onAddWordRushWord: (text: string) => Promise<void> | void;
  onRemoveWordRushWord: (wordId: string) => Promise<void> | void;
  onEndWordRushWriting: () => Promise<void> | void;
  onToggleWordRushWordApproval: (
    targetPlayerId: string,
    wordId: string,
    approved?: boolean,
  ) => Promise<void> | void;
  onBulkSetWordRushPlayerWords: (
    targetPlayerId: string,
    mode: 'approve-all' | 'reject-flagged',
  ) => Promise<void> | void;
  onFinalizeWordRushRound: () => Promise<void> | void;
  onNextWordRushRound: (options?: {
    nextDurationSec?: number;
    nextLetter?: string;
  }) => Promise<void> | void;
  onRestartWordRushGame: () => Promise<void> | void;
  onSubmitReversedWordsGuess: (
    text: string,
  ) => Promise<'won' | 'wrong' | 'locked' | 'ignored'>;
  onRevealReversedWordsRound: (timedOut?: boolean) => Promise<void> | void;
  onNextReversedWordsRound: () => Promise<void> | void;
  onRestartReversedWordsGame: () => Promise<void> | void;
  onPlaceBilliardsCueBall: (x: number, y: number) => Promise<void> | void;
  onSyncBilliardsAim: (
    aim: {
      angle: number;
      pullPower: number;
      cueX?: number;
      cueY?: number;
    } | null,
  ) => Promise<void> | void;
  onTakeBilliardsShot: (payload: {
    angle: number;
    power: number;
    cueStartX: number;
    cueStartY: number;
    spinX?: number;
    spinY?: number;
  }) => Promise<void> | void;
  onCommitBilliardsShot: (shotId: string) => Promise<void> | void;
  onPassBilliardsTurnTimeout: () => Promise<void> | void;
  onFinishBilliardsSpeedTimer: () => Promise<void> | void;
  onRestartBilliardsGame: () => Promise<void> | void;
  onPlayUnoCard: (
    cardId: string,
    chosenColor?: UnoColor,
    declareUno?: boolean,
  ) => Promise<void> | void;
  onDrawUnoCard: () => Promise<void> | void;
  onPassUnoAfterDraw: () => Promise<void> | void;
  onCallUno: () => Promise<void> | void;
  onCatchUnoPenalty: (targetId?: string) => Promise<void> | void;
  onTimeoutUnoTurn: () => Promise<void> | void;
  onNextUnoRound: () => Promise<void> | void;
  onRestartUnoGame: () => Promise<void> | void;
  onDropConnect4Disc: (col: number) => Promise<void> | void;
  onTimeoutConnect4Turn: () => Promise<void> | void;
  onNextConnect4Round: () => Promise<void> | void;
  onRestartConnect4Game: () => Promise<void> | void;
  onPlaceXoMark: (cellIndex: number) => Promise<void> | void;
  onTimeoutXoTurn: () => Promise<void> | void;
  onNextXoRound: () => Promise<void> | void;
  onRestartXoGame: () => Promise<void> | void;
  onMakeChessMove: (
    from: number,
    to: number,
    promotion?: ChessPromotionType,
  ) => Promise<void> | void;
  onResignChessGame: () => Promise<void> | void;
  onTimeoutChessGame: () => Promise<void> | void;
  onRestartChessGame: () => Promise<void> | void;
  onCastWithOrAgainstVote: (choice: WithOrAgainstChoice) => Promise<void> | void;
  onRevealWithOrAgainstRound: () => Promise<void> | void;
  onSkipWithOrAgainstQuestion: () => Promise<void> | void;
  onNextWithOrAgainstRound: () => Promise<void> | void;
  onRestartWithOrAgainstGame: () => Promise<void> | void;
  onSyncMiniGolfAim: (aim: { angle: number; power: number } | null) => Promise<void> | void;
  onPlaceMiniGolfBall: (x: number, y: number) => Promise<void> | void;
  onTakeMiniGolfShot: (payload: {
    angle: number;
    power: number;
    clockStartSec: number;
  }) => Promise<void> | void;
  onCommitMiniGolfShot: (shotId: string) => Promise<void> | void;
  onPassMiniGolfTurnTimeout: () => Promise<void> | void;
  onNextMiniGolfHole: () => Promise<void> | void;
  onRestartMiniGolfGame: () => Promise<void> | void;
  onReadySkruPeek: (forceStart?: boolean) => Promise<void>;
  onSkruAction: (action: SkruPlayerAction) => Promise<void>;
  onNextSkruRound: () => Promise<void>;
  onRestartSkruGame: () => Promise<void>;
  onReturnToLobby: () => Promise<void> | void;
  onLeaveRoom?: () => void;
  onKickPlayer: (targetPlayerId: string) => Promise<void> | void;
  onBanPlayer: (targetPlayerId: string) => Promise<void> | void;
  onTransferHost: (targetPlayerId: string) => Promise<void> | void;
  onUpdatePlayerAvatar?: (avatarId: string) => void;
  onUpdatePlayerName?: (name: string) => void;
  onOpenGameGuide?: (gameId: GameId) => void;
}

export function GameStageScreen({
  room,
  players,
  currentPlayerId,
  isHost,
  mode,
  error,
  onMarkBaraReady,
  onBeginBaraDiscussion,
  onBeginBaraVoting,
  onCastBaraVote,
  onFinalizeBaraVoting,
  onSubmitBaraOutsiderGuess,
  onSimulateDemoBaraVotes,
  onStartNextBaraRound,
  onCastMeenVote,
  onRevealMeenRound,
  onNextMeenRound,
  onSkipMeenRound,
  onRestartMeenGame,
  onSimulateDemoMeenVotes,
  onAssignCodenamesPlayer,
  onUpdateCodenamesSettings,
  onShuffleCodenamesTeams,
  onResetCodenamesTeams,
  onResetCodenamesTable,
  onLaunchCodenamesBoard,
  onSubmitCodenamesClue,
  onToggleCodenamesSuggestion,
  onGuessCodenamesCard,
  onEndCodenamesTurn,
  onOpenCodenamesTeamSetup,
  onChooseDrawWord,
  onSyncDrawStrokes,
  onSubmitDrawGuess,
  onRevealDrawHint,
  onEndDrawTurn,
  onNextDrawTurn,
  onRestartDrawGame,
  onSimulateDemoDrawAction,
  onSubmitTelephoneText,
  onSubmitTelephoneDrawing,
  onAdvanceTelephoneStep,
  onSetTelephoneGalleryChain,
  onVoteTelephoneAward,
  onRevealTelephoneAwards,
  onStartNextTelephoneRound,
  onSimulateDemoTelephoneStep,
  onCastWyrVote,
  onRevealWyrRound,
  onNextWyrRound,
  onRestartWyrGame,
  onAddCustomWyrQuestion,
  onSubmitLetterAnswers,
  onEndLetterWriting,
  onStopLetterBus,
  onSetLetterReviewCategory,
  onToggleLetterRejection,
  onToggleLetterDuplicate,
  onToggleLetterObjection,
  onFinishLetterReview,
  onNextLetterRound,
  onRestartLetterGame,
  onPlayDominoTile,
  onDrawDominoTile,
  onPassDominoTurn,
  onNextDominoRound,
  onRestartDominoGame,
  onDrawShayebCard,
  onDropShayebPair,
  onPassShayebTurn,
  onMarkShayebInitialReady,
  onFinishShayebInitialDiscard,
  onNextShayebRound,
  onRestartShayebGame,
  onSubmitSpadesBid,
  onPlaySpadesCard,
  onNextSpadesRound,
  onRestartSpadesGame,
  onSubmitIkhdaahomBluff,
  onAdvanceIkhdaahomToVoting,
  onCastIkhdaahomVote,
  onRevealIkhdaahomRound,
  onNextIkhdaahomRound,
  onRestartIkhdaahomGame,
  onSubmitMafiaNightAction,
  onResolveMafiaNight,
  onCastMafiaDayVote,
  onResolveMafiaDay,
  onAdvanceMafiaToNextNight,
  onRestartMafiaGame,
  onSubmitMeenElaqrabGuess,
  onRevealMeenElaqrabRound,
  onNextMeenElaqrabRound,
  onRestartMeenElaqrabGame,
  onRevealWhoAmIHint,
  onSubmitWhoAmIGuess,
  onSendWhoAmIChatMessage,
  onEndWhoAmITurn,
  onNextWhoAmITurn,
  onRestartWhoAmIGame,
  onPlaceMazadBid,
  onPassMazadBid,
  onLockMazadBidding,
  onSubmitMazadAnswer,
  onFinishMazadProving,
  onToggleMazadAnswerRejection,
  onFinalizeMazadReview,
  onNextMazadRound,
  onRestartMazadGame,
  onSubmitTriviaAnswer,
  onRevealTriviaRound,
  onNextTriviaRound,
  onRestartTriviaGame,
  onPressBuzzer,
  onSubmitBuzzerAnswer,
  onResolveBuzzerTimeout,
  onReviewBuzzerAttempt,
  onNextBuzzerRound,
  onRestartBuzzerGame,
  onSubmitFlagsAnswer,
  onRevealFlagsRound,
  onAdjustFlagsScore,
  onNextFlagsRound,
  onRestartFlagsGame,
  onSubmitProverbsAnswer,
  onRevealProverbsRound,
  onAdjustProverbsScore,
  onNextProverbsRound,
  onRestartProverbsGame,
  onSubmitRoyalRumbleAnswer,
  onRevealRoyalRumbleRound,
  onJudgeRoyalRumbleRound,
  onNextRoyalRumbleRound,
  onRestartRoyalRumbleGame,
  onStartWordRushLetterRound,
  onAddWordRushWord,
  onRemoveWordRushWord,
  onEndWordRushWriting,
  onToggleWordRushWordApproval,
  onBulkSetWordRushPlayerWords,
  onFinalizeWordRushRound,
  onNextWordRushRound,
  onRestartWordRushGame,
  onSubmitReversedWordsGuess,
  onRevealReversedWordsRound,
  onNextReversedWordsRound,
  onRestartReversedWordsGame,
  onPlaceBilliardsCueBall,
  onSyncBilliardsAim,
  onTakeBilliardsShot,
  onCommitBilliardsShot,
  onPassBilliardsTurnTimeout,
  onFinishBilliardsSpeedTimer,
  onRestartBilliardsGame,
  onPlayUnoCard,
  onDrawUnoCard,
  onPassUnoAfterDraw,
  onCallUno,
  onCatchUnoPenalty,
  onTimeoutUnoTurn,
  onNextUnoRound,
  onRestartUnoGame,
  onDropConnect4Disc,
  onTimeoutConnect4Turn,
  onNextConnect4Round,
  onRestartConnect4Game,
  onPlaceXoMark,
  onTimeoutXoTurn,
  onNextXoRound,
  onRestartXoGame,
  onMakeChessMove,
  onResignChessGame,
  onTimeoutChessGame,
  onRestartChessGame,
  onCastWithOrAgainstVote,
  onRevealWithOrAgainstRound,
  onSkipWithOrAgainstQuestion,
  onNextWithOrAgainstRound,
  onRestartWithOrAgainstGame,
  onSyncMiniGolfAim,
  onPlaceMiniGolfBall,
  onTakeMiniGolfShot,
  onCommitMiniGolfShot,
  onPassMiniGolfTurnTimeout,
  onNextMiniGolfHole,
  onRestartMiniGolfGame,
  onReadySkruPeek,
  onSkruAction,
  onNextSkruRound,
  onRestartSkruGame,
  onReturnToLobby,
  onLeaveRoom,
  onKickPlayer,
  onBanPlayer,
  onTransferHost,
  onUpdatePlayerAvatar,
  onUpdatePlayerName,
  onOpenGameGuide,
}: GameStageScreenProps) {
  const [kickModalOpen, setKickModalOpen] = useState(false);
  const [confirmModAction, setConfirmModAction] = useState<{
    playerId: string;
    mode: 'kick' | 'ban' | 'transfer-host';
  } | null>(null);
  const [confirmReturnLobby, setConfirmReturnLobby] = useState(false);
  const [isReturningToLobby, setIsReturningToLobby] = useState(false);
  const [stageCue, setStageCue] = useState<{
    id: number;
    text: string;
    tone: 'turn' | 'buzz' | 'urgent';
  } | null>(null);

  const lastTurnKeyRef = useRef<string | null>(null);
  const lastBuzzerKeyRef = useRef<string | null>(null);
  const lastUrgentKeyRef = useRef<string | null>(null);

  const [presenceNowMs, setPresenceNowMs] = useState(() => getSyncedServerNow());

  const safePlayers = useMemo(() => (Array.isArray(players) ? players : []), [players]);

  const awayHumans = useMemo(
    () =>
      safePlayers.filter(
        (p) => (!p.isBot || p.isTemporaryBot) && isPlayerAway(p, presenceNowMs),
      ),
    [safePlayers, presenceNowMs],
  );

  const offlineHumans = useMemo(
    () =>
      safePlayers.filter(
        (p) => (!p.isBot || p.isTemporaryBot) && isPlayerOffline(p, presenceNowMs),
      ),
    [safePlayers, presenceNowMs],
  );

  const hasFastPresenceUpdates = useMemo(
    () =>
      safePlayers.some(
        (p) =>
          (!p.isBot || p.isTemporaryBot) &&
          (isPlayerExplicitlyDisconnected(p) || isPlayerOffline(p, presenceNowMs)),
      ),
    [safePlayers, presenceNowMs],
  );

  useEffect(() => {
    setPresenceNowMs(getSyncedServerNow());
    const id = window.setInterval(
      () => setPresenceNowMs(getSyncedServerNow()),
      hasFastPresenceUpdates ? 1000 : 5000,
    );
    return () => window.clearInterval(id);
  }, [hasFastPresenceUpdates]);

  const playerNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of safePlayers) map[p.id] = p.name;
    return map;
  }, [safePlayers]);

  const showCue = (text: string, tone: 'turn' | 'buzz' | 'urgent') => {
    setStageCue({ id: Date.now(), text, tone });
  };

  useEffect(() => {
    if (!stageCue) return;
    const timer = window.setTimeout(
      () => setStageCue(null),
      stageCue.tone === 'urgent' ? 2000 : 2400,
    );
    return () => window.clearTimeout(timer);
  }, [stageCue]);

  useEffect(() => {
    if (!confirmReturnLobby) return;
    const timer = window.setTimeout(() => setConfirmReturnLobby(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReturnLobby]);

  // Turn start cue across turn-based games
  const turnSignature = useMemo(() => {
    const gid = room.selectedGameId;
    if (gid === 'connect4' && room.connect4Game && room.connect4Game.phase === 'playing') {
      return {
        playerId: room.connect4Game.currentTurnId,
        key: `connect4:${room.connect4Game.roundNumber}:${room.connect4Game.turnCount}:${room.connect4Game.currentTurnId}`,
      };
    }
    if (gid === 'xo' && room.xoGame && room.xoGame.phase === 'playing') {
      return {
        playerId: room.xoGame.currentTurnId,
        key: `xo:${room.xoGame.roundNumber}:${room.xoGame.turnCount}:${room.xoGame.currentTurnId}`,
      };
    }
    if (gid === 'chess' && room.chessGame && room.chessGame.phase === 'playing') {
      const turnPlayerId =
        room.chessGame.turn === 'w'
          ? room.chessGame.whitePlayerId
          : room.chessGame.blackPlayerId;
      return {
        playerId: turnPlayerId,
        key: `chess:${room.chessGame.moveHistory?.length ?? 0}:${turnPlayerId}`,
      };
    }
    if (gid === 'domino' && room.dominoGame && room.dominoGame.phase === 'playing') {
      const turnPlayerId = room.dominoGame.turnOrder?.[room.dominoGame.currentTurnIndex] ?? '';
      return {
        playerId: turnPlayerId,
        key: `domino:${room.dominoGame.roundNumber}:${room.dominoGame.currentTurnIndex}:${turnPlayerId}:${room.dominoGame.chain?.length ?? 0}:${room.dominoGame.lastMove?.id ?? ''}`,
      };
    }
    if (
      gid === 'spades' &&
      room.spadesGame &&
      (room.spadesGame.phase === 'bidding' || room.spadesGame.phase === 'playing')
    ) {
      const turnPlayerId = room.spadesGame.turnOrder?.[room.spadesGame.currentTurnIndex] ?? '';
      return {
        playerId: turnPlayerId,
        key: `spades:${room.spadesGame.roundNumber}:${room.spadesGame.phase}:${room.spadesGame.currentTurnIndex}:${turnPlayerId}:${room.spadesGame.currentTrick?.length ?? 0}`,
      };
    }
    if (gid === 'shayeb' && room.shayebGame && room.shayebGame.phase === 'playing') {
      return {
        playerId: room.shayebGame.currentTurnId,
        key: `shayeb:${room.shayebGame.roundNumber}:${room.shayebGame.currentTurnId}:${room.shayebGame.turnStage ?? 'draw'}:${room.shayebGame.lastMove?.id ?? ''}`,
      };
    }
    if (
      gid === 'draw-guess' &&
      room.drawGame &&
      (room.drawGame.phase === 'choosing-word' || room.drawGame.phase === 'drawing')
    ) {
      return {
        playerId: room.drawGame.drawerId,
        key: `draw:${room.drawGame.turnIndex}:${room.drawGame.drawerId}`,
      };
    }
    if (gid === 'who-am-i' && room.whoAmIGame && room.whoAmIGame.phase === 'playing-turn') {
      return {
        playerId: room.whoAmIGame.activePlayerId,
        key: `whoami:${room.whoAmIGame.turnIndex}:${room.whoAmIGame.activePlayerId}`,
      };
    }
    if (
      gid === 'billiards' &&
      room.billiardsGame &&
      room.billiardsGame.phase === 'playing' &&
      !room.billiardsGame.activeShot
    ) {
      return {
        playerId: room.billiardsGame.turnPlayerId,
        key: `billiards:${room.billiardsGame.shotCount}:${room.billiardsGame.turnPlayerId}`,
      };
    }
    if (
      gid === 'uno' &&
      room.unoGame &&
      room.unoGame.phase === 'playing' &&
      !room.unoGame.pendingDrawnCardId
    ) {
      return {
        playerId: room.unoGame.currentTurnId,
        key: `uno:${room.unoGame.roundNumber}:${room.unoGame.turnCount}:${room.unoGame.currentTurnId}`,
      };
    }
    if (
      gid === 'minigolf' &&
      room.miniGolfGame &&
      room.miniGolfGame.phase === 'playing' &&
      !room.miniGolfGame.activeShot
    ) {
      return {
        playerId: room.miniGolfGame.turnPlayerId,
        key: `minigolf:${room.miniGolfGame.currentHoleIndex}:${room.miniGolfGame.shotCount}:${room.miniGolfGame.turnPlayerId}`,
      };
    }
    if (
      gid === 'skru' &&
      room.skruGame &&
      room.skruGame.phase === 'playing' &&
      room.skruGame.turnStep === 'choose-action'
    ) {
      return {
        playerId: room.skruGame.turnPlayerId,
        key: `skru:${room.skruGame.roundNumber}:${room.skruGame.turnCount}:${room.skruGame.turnPlayerId}`,
      };
    }
    return null;
  }, [room]);

  useEffect(() => {
    if (!turnSignature) {
      lastTurnKeyRef.current = null;
      return;
    }
    if (lastTurnKeyRef.current === turnSignature.key) return;
    lastTurnKeyRef.current = turnSignature.key;
    if (turnSignature.playerId && turnSignature.playerId === currentPlayerId) {
      sound.myTurn();
      showCue('جاء دورك الآن!', 'turn');
    }
  }, [turnSignature, currentPlayerId]);

  // Buzzer claim cue for all players
  const buzzerClaim = useMemo(() => {
    if (
      room.selectedGameId !== 'buzzer' ||
      !room.buzzerGame ||
      room.buzzerGame.phase !== 'answering' ||
      !room.buzzerGame.activeBuzzerId
    ) {
      return null;
    }
    return {
      playerId: room.buzzerGame.activeBuzzerId,
      key: `bz:${room.buzzerGame.roundNumber}:${room.buzzerGame.activeBuzzerId}:${room.buzzerGame.answerEndsAt ?? 'nt'}`,
    };
  }, [room.selectedGameId, room.buzzerGame]);

  useEffect(() => {
    if (!buzzerClaim) {
      lastBuzzerKeyRef.current = null;
      return;
    }
    if (lastBuzzerKeyRef.current === buzzerClaim.key) return;
    lastBuzzerKeyRef.current = buzzerClaim.key;
    if (buzzerClaim.playerId === currentPlayerId) {
      sound.myTurn();
      showCue('ضغطت الجرس أولاً — أجب الآن!', 'turn');
    } else {
      sound.buzz();
      const who = playerNameMap[buzzerClaim.playerId] ?? 'أحد اللاعبين';
      showCue(`${who} ضغط الجرس!`, 'buzz');
    }
  }, [buzzerClaim, currentPlayerId, playerNameMap]);

  // Subtle 5-second visual warning once per active timed round/turn
  const activeUrgentCheck = useMemo(() => {
    const gid = room.selectedGameId;
    if (gid === 'trivia' && room.triviaGame?.phase === 'question' && room.triviaGame.questionEndsAt && !room.triviaGame.answers?.[currentPlayerId]) {
      return { endsAt: room.triviaGame.questionEndsAt, key: `trivia:${room.triviaGame.roundNumber}:${room.triviaGame.questionEndsAt}` };
    }
    if (gid === 'flags' && room.flagsGame?.phase === 'question' && room.flagsGame.questionEndsAt && !room.flagsGame.answers?.[currentPlayerId]) {
      return { endsAt: room.flagsGame.questionEndsAt, key: `flags:${room.flagsGame.roundNumber}:${room.flagsGame.questionEndsAt}` };
    }
    if (gid === 'proverbs' && room.proverbsGame?.phase === 'question' && room.proverbsGame.questionEndsAt && !room.proverbsGame.answers?.[currentPlayerId]) {
      return { endsAt: room.proverbsGame.questionEndsAt, key: `proverbs:${room.proverbsGame.roundNumber}:${room.proverbsGame.questionEndsAt}` };
    }
    if (gid === 'royal-rumble' && room.royalRumbleGame?.phase === 'writing' && room.royalRumbleGame.writingEndsAt && !room.royalRumbleGame.answers?.[currentPlayerId]) {
      return { endsAt: room.royalRumbleGame.writingEndsAt, key: `royal-rumble:${room.royalRumbleGame.roundNumber}:${room.royalRumbleGame.writingEndsAt}` };
    }
    if (gid === 'word-rush' && room.wordRushGame?.phase === 'writing' && room.wordRushGame.writingEndsAt) {
      return { endsAt: room.wordRushGame.writingEndsAt, key: `word-rush:${room.wordRushGame.roundNumber}:${room.wordRushGame.writingEndsAt}` };
    }
    if (
      gid === 'reversed-words' &&
      room.reversedWordsGame?.phase === 'playing' &&
      room.reversedWordsGame.roundEndsAt &&
      presenceNowMs >= room.reversedWordsGame.inputUnlockAt
    ) {
      return {
        endsAt: room.reversedWordsGame.roundEndsAt,
        key: `reversed-words:${room.reversedWordsGame.roundNumber}:${room.reversedWordsGame.roundEndsAt}`,
      };
    }
    if (gid === 'would-you-rather' && room.wyrGame?.phase === 'voting' && room.wyrGame.votingEndsAt && !room.wyrGame.votes?.[currentPlayerId]) {
      return { endsAt: room.wyrGame.votingEndsAt, key: `wyr:${room.wyrGame.roundNumber}:${room.wyrGame.votingEndsAt}` };
    }
    if (gid === 'letter-challenge' && room.letterGame?.phase === 'writing' && room.letterGame.writingEndsAt && !room.letterGame.submittedPlayerIds?.[currentPlayerId]) {
      return { endsAt: room.letterGame.writingEndsAt, key: `letter:${room.letterGame.roundNumber}:${room.letterGame.writingEndsAt}` };
    }
    if (
      gid === 'ikhdaahom' &&
      room.ikhdaahomGame &&
      room.ikhdaahomGame.phaseEndsAt &&
      ((room.ikhdaahomGame.phase === 'writing-bluff' && !room.ikhdaahomGame.bluffs?.[currentPlayerId]) ||
        (room.ikhdaahomGame.phase === 'voting' && !room.ikhdaahomGame.votes?.[currentPlayerId]))
    ) {
      return { endsAt: room.ikhdaahomGame.phaseEndsAt, key: `ikh:${room.ikhdaahomGame.roundNumber}:${room.ikhdaahomGame.phase}:${room.ikhdaahomGame.phaseEndsAt}` };
    }
    if (gid === 'meen-elaqrab' && room.meenElaqrabGame?.phase === 'guessing' && room.meenElaqrabGame.phaseEndsAt && room.meenElaqrabGame.guesses?.[currentPlayerId] === undefined) {
      return { endsAt: room.meenElaqrabGame.phaseEndsAt, key: `meenaq:${room.meenElaqrabGame.roundNumber}:${room.meenElaqrabGame.phaseEndsAt}` };
    }
    if (gid === 'bara-elsalfa' && room.baraGame?.phase === 'discussion' && room.baraGame.discussionEndsAt) {
      return { endsAt: room.baraGame.discussionEndsAt, key: `bara:${room.baraGame.roundNumber}:${room.baraGame.discussionEndsAt}` };
    }
    if (gid === 'draw-guess' && room.drawGame?.phase === 'drawing' && room.drawGame.turnEndsAt) {
      return { endsAt: room.drawGame.turnEndsAt, key: `draw:${room.drawGame.turnIndex}:${room.drawGame.turnEndsAt}` };
    }
    if (gid === 'who-am-i' && room.whoAmIGame?.phase === 'playing-turn' && room.whoAmIGame.turnEndsAt) {
      return { endsAt: room.whoAmIGame.turnEndsAt, key: `whoami:${room.whoAmIGame.turnIndex}:${room.whoAmIGame.turnEndsAt}` };
    }
    if (
      gid === 'uno' &&
      room.unoGame?.phase === 'playing' &&
      room.unoGame.currentTurnId === currentPlayerId
    ) {
      const unoDeadline =
        typeof room.unoGame.turnExpiresAt === 'number'
          ? room.unoGame.turnExpiresAt
          : room.unoGame.turnEndsAt;
      const maxDurationMs =
        (room.unoGame.turnDurationSec || room.unoSettings?.turnDurationSec || 30) * 1000;
      const syncedNow = getSyncedServerNow();
      if (
        typeof unoDeadline === 'number' &&
        Number.isFinite(unoDeadline) &&
        unoDeadline > 0 &&
        unoDeadline <= syncedNow + maxDurationMs + 5000
      ) {
        return {
          endsAt: unoDeadline,
          key: `uno:${room.unoGame.roundNumber}:${room.unoGame.turnCount}:${unoDeadline}`,
        };
      }
    }
    if (
      gid === 'connect4' &&
      room.connect4Game?.phase === 'playing' &&
      room.connect4Game.currentTurnId === currentPlayerId &&
      room.connect4Game.turnEndsAt
    ) {
      return {
        endsAt: room.connect4Game.turnEndsAt,
        key: `connect4:${room.connect4Game.roundNumber}:${room.connect4Game.turnCount}:${room.connect4Game.turnEndsAt}`,
      };
    }
    if (
      gid === 'xo' &&
      room.xoGame?.phase === 'playing' &&
      room.xoGame.currentTurnId === currentPlayerId &&
      room.xoGame.turnEndsAt
    ) {
      return {
        endsAt: room.xoGame.turnEndsAt,
        key: `xo:${room.xoGame.roundNumber}:${room.xoGame.turnCount}:${room.xoGame.turnEndsAt}`,
      };
    }
    if (
      gid === 'minigolf' &&
      room.miniGolfGame?.phase === 'playing' &&
      !room.miniGolfGame.activeShot &&
      room.miniGolfGame.turnPlayerId === currentPlayerId &&
      room.miniGolfGame.turnEndsAt
    ) {
      return {
        endsAt: room.miniGolfGame.turnEndsAt,
        key: `minigolf:${room.miniGolfGame.currentHoleIndex}:${room.miniGolfGame.shotCount}:${room.miniGolfGame.turnEndsAt}`,
      };
    }
    if (
      gid === 'skru' &&
      (room.skruGame?.phase === 'playing' || room.skruGame?.phase === 'thief-guess') &&
      room.skruGame.turnPlayerId === currentPlayerId &&
      room.skruGame.turnExpiresAt
    ) {
      return {
        endsAt: room.skruGame.turnExpiresAt,
        key: `skru:${room.skruGame.roundNumber}:${room.skruGame.turnCount}:${room.skruGame.turnExpiresAt}`,
      };
    }
    return null;
  }, [room, currentPlayerId]);

  useEffect(() => {
    if (!activeUrgentCheck) return;
    const check = () => {
      if (lastUrgentKeyRef.current === activeUrgentCheck.key) return;
      const remainingMs = activeUrgentCheck.endsAt - getSyncedServerNow();
      if (remainingMs > 700 && remainingMs <= 5200) {
        lastUrgentKeyRef.current = activeUrgentCheck.key;
        showCue('الوقت يوشك على الانتهاء!', 'urgent');
      }
    };
    check();
    const id = window.setInterval(check, 400);
    return () => window.clearInterval(id);
  }, [activeUrgentCheck]);

  const handleReturnToLobby = async () => {
    if (!isHost || isReturningToLobby) return;
    setConfirmReturnLobby(false);
    setIsReturningToLobby(true);
    try {
      await Promise.resolve(onReturnToLobby());
    } finally {
      setIsReturningToLobby(false);
    }
  };

  let stageContent: ReactNode = null;

  if (room.selectedGameId === 'bara-elsalfa' && room.baraGame) {
    stageContent = (
      <BaraElSalfaGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        mode={mode}
        onMarkReady={onMarkBaraReady}
        onBeginDiscussion={onBeginBaraDiscussion}
        onBeginVoting={onBeginBaraVoting}
        onCastVote={onCastBaraVote}
        onFinalizeVoting={onFinalizeBaraVoting}
        onSubmitOutsiderGuess={onSubmitBaraOutsiderGuess}
        onSimulateDemoVotes={onSimulateDemoBaraVotes}
        onNextRound={onStartNextBaraRound}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'meen-feena' && room.meenGame) {
    stageContent = (
      <MeenFeenaGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        mode={mode}
        onCastVote={onCastMeenVote}
        onRevealRound={onRevealMeenRound}
        onNextRound={onNextMeenRound}
        onSkipRound={onSkipMeenRound}
        onPlayAgain={onRestartMeenGame}
        onSimulateDemoVotes={onSimulateDemoMeenVotes}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'codenames' && room.codenamesGame) {
    stageContent = (
      <CodenamesGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        error={error}
        onAssignPlayer={onAssignCodenamesPlayer}
        onUpdateSettings={onUpdateCodenamesSettings}
        onShuffleTeams={onShuffleCodenamesTeams}
        onResetTeams={onResetCodenamesTeams}
        onResetTable={onResetCodenamesTable}
        onLaunchBoard={onLaunchCodenamesBoard}
        onSubmitClue={onSubmitCodenamesClue}
        onToggleSuggestion={onToggleCodenamesSuggestion}
        onGuessCard={onGuessCodenamesCard}
        onEndTurn={onEndCodenamesTurn}
        onEditTeams={onOpenCodenamesTeamSetup}
        onUpdatePlayerAvatar={onUpdatePlayerAvatar}
        onUpdatePlayerName={onUpdatePlayerName}
        onOpenRules={
          onOpenGameGuide ? () => onOpenGameGuide('codenames') : undefined
        }
        onOpenPlayerManager={
          isHost && safePlayers.length > 1
            ? () => {
                setConfirmModAction(null);
                setKickModalOpen(true);
              }
            : undefined
        }
        onReturnToLobby={onReturnToLobby}
        onLeaveRoom={onLeaveRoom}
      />
    );
  } else if (room.selectedGameId === 'draw-guess' && room.drawGame) {
    stageContent = (
      <DrawGuessGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        mode={mode}
        onChooseWord={onChooseDrawWord}
        onSyncStrokes={onSyncDrawStrokes}
        onSubmitGuess={onSubmitDrawGuess}
        onRevealHint={onRevealDrawHint}
        onEndTurn={onEndDrawTurn}
        onNextTurn={onNextDrawTurn}
        onPlayAgain={onRestartDrawGame}
        onSimulateDemoAction={onSimulateDemoDrawAction}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'telephone' && room.telephoneGame) {
    stageContent = (
      <TelephoneGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        mode={mode}
        onSubmitText={onSubmitTelephoneText}
        onSubmitDrawing={onSubmitTelephoneDrawing}
        onAdvanceStep={onAdvanceTelephoneStep}
        onSetGalleryChain={onSetTelephoneGalleryChain}
        onVoteAward={onVoteTelephoneAward}
        onRevealAwards={onRevealTelephoneAwards}
        onNextRound={onStartNextTelephoneRound}
        onSimulateDemoStep={onSimulateDemoTelephoneStep}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'would-you-rather' && room.wyrGame) {
    stageContent = (
      <WouldYouRatherGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onCastVote={onCastWyrVote}
        onRevealRound={onRevealWyrRound}
        onNextRound={onNextWyrRound}
        onRestartGame={onRestartWyrGame}
        onAddCustomQuestion={onAddCustomWyrQuestion}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'letter-challenge' && room.letterGame) {
    stageContent = (
      <LetterChallengeGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitAnswers={onSubmitLetterAnswers}
        onEndWriting={onEndLetterWriting}
        onStopBus={onStopLetterBus}
        onSetReviewCategory={onSetLetterReviewCategory}
        onToggleRejection={onToggleLetterRejection}
        onToggleDuplicate={onToggleLetterDuplicate}
        onToggleObjection={onToggleLetterObjection}
        onFinishReview={onFinishLetterReview}
        onNextRound={onNextLetterRound}
        onRestartGame={onRestartLetterGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'connect4' && room.connect4Game) {
    stageContent = (
      <div className="flex-1 min-h-0 flex flex-col justify-center px-3 py-2 sm:px-6 sm:py-4">
        <Connect4Game
          room={room}
          game={room.connect4Game}
          players={players}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          onDropDisc={onDropConnect4Disc}
          onTimeoutTurn={onTimeoutConnect4Turn}
          onNextRound={onNextConnect4Round}
          onRestartGame={onRestartConnect4Game}
          onReturnToLobby={onReturnToLobby}
        />
      </div>
    );
  } else if (room.selectedGameId === 'xo' && room.xoGame) {
    stageContent = (
      <div className="flex-1 min-h-0 flex flex-col justify-center px-3 py-2 sm:px-6 sm:py-4">
        <XoGame
          room={room}
          game={room.xoGame}
          players={players}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          onPlaceMark={onPlaceXoMark}
          onTimeoutTurn={onTimeoutXoTurn}
          onNextRound={onNextXoRound}
          onRestartGame={onRestartXoGame}
          onReturnToLobby={onReturnToLobby}
        />
      </div>
    );
  } else if (room.selectedGameId === 'chess' && room.chessGame) {
    stageContent = (
      <div className="flex-1 min-h-0 flex flex-col justify-center px-2 py-1.5 sm:px-6 sm:py-3">
        <ChessGame
          room={room}
          game={room.chessGame}
          players={players}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          onMakeMove={onMakeChessMove}
          onResign={onResignChessGame}
          onTimeout={onTimeoutChessGame}
          onRestartGame={onRestartChessGame}
          onReturnToLobby={onReturnToLobby}
        />
      </div>
    );
  } else if (room.selectedGameId === 'with-or-against' && room.withOrAgainstGame) {
    stageContent = (
      <div className="flex-1 min-h-0 flex flex-col justify-center px-2.5 py-2 sm:px-6 sm:py-4">
        <WithOrAgainstGame
          room={room}
          game={room.withOrAgainstGame}
          players={players}
          currentPlayerId={currentPlayerId}
          isHost={isHost}
          onCastVote={onCastWithOrAgainstVote}
          onRevealRound={onRevealWithOrAgainstRound}
          onSkipQuestion={onSkipWithOrAgainstQuestion}
          onNextRound={onNextWithOrAgainstRound}
          onRestartGame={onRestartWithOrAgainstGame}
          onReturnToLobby={onReturnToLobby}
        />
      </div>
    );
  } else if (room.selectedGameId === 'domino' && room.dominoGame) {
    stageContent = (
      <DominoGame
        room={room}
        game={room.dominoGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onPlayTile={onPlayDominoTile}
        onDrawTile={onDrawDominoTile}
        onPassTurn={onPassDominoTurn}
        onNextRound={onNextDominoRound}
        onRestartGame={onRestartDominoGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'shayeb' && room.shayebGame) {
    stageContent = (
      <ShayebGame
        room={room}
        game={room.shayebGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onDrawCard={onDrawShayebCard}
        onDropPair={onDropShayebPair}
        onPassTurn={onPassShayebTurn}
        onMarkInitialReady={onMarkShayebInitialReady}
        onFinishInitialDiscard={onFinishShayebInitialDiscard}
        onNextRound={onNextShayebRound}
        onRestartGame={onRestartShayebGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'spades' && room.spadesGame) {
    stageContent = (
      <SpadesGame
        room={room}
        game={room.spadesGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitBid={onSubmitSpadesBid}
        onPlayCard={onPlaySpadesCard}
        onNextRound={onNextSpadesRound}
        onRestartGame={onRestartSpadesGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'ikhdaahom' && room.ikhdaahomGame) {
    stageContent = (
      <IkhdaahomGame
        room={room}
        game={room.ikhdaahomGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitBluff={onSubmitIkhdaahomBluff}
        onAdvanceToVoting={onAdvanceIkhdaahomToVoting}
        onCastVote={onCastIkhdaahomVote}
        onRevealRound={onRevealIkhdaahomRound}
        onNextRound={onNextIkhdaahomRound}
        onRestartGame={onRestartIkhdaahomGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'mafia' && room.mafiaGame) {
    stageContent = (
      <MafiaGame
        room={room}
        game={room.mafiaGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitNightAction={onSubmitMafiaNightAction}
        onResolveNight={onResolveMafiaNight}
        onCastDayVote={onCastMafiaDayVote}
        onResolveDay={onResolveMafiaDay}
        onAdvanceToNextNight={onAdvanceMafiaToNextNight}
        onRestartGame={onRestartMafiaGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'meen-elaqrab' && room.meenElaqrabGame) {
    stageContent = (
      <MeenElaqrabGame
        room={room}
        game={room.meenElaqrabGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitGuess={onSubmitMeenElaqrabGuess}
        onRevealRound={onRevealMeenElaqrabRound}
        onNextRound={onNextMeenElaqrabRound}
        onRestartGame={onRestartMeenElaqrabGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'who-am-i' && room.whoAmIGame) {
    stageContent = (
      <WhoAmIGame
        room={room}
        game={room.whoAmIGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onRevealHint={onRevealWhoAmIHint}
        onSubmitGuess={onSubmitWhoAmIGuess}
        onSendChatMessage={onSendWhoAmIChatMessage}
        onEndTurn={onEndWhoAmITurn}
        onNextTurn={onNextWhoAmITurn}
        onRestartGame={onRestartWhoAmIGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'mazad' && room.mazadGame) {
    stageContent = (
      <MazadGame
        room={room}
        game={room.mazadGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onPlaceBid={onPlaceMazadBid}
        onPassBid={onPassMazadBid}
        onLockBidding={onLockMazadBidding}
        onSubmitAnswer={onSubmitMazadAnswer}
        onFinishProving={onFinishMazadProving}
        onToggleAnswerRejection={onToggleMazadAnswerRejection}
        onFinalizeReview={onFinalizeMazadReview}
        onNextRound={onNextMazadRound}
        onRestartGame={onRestartMazadGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'trivia' && room.triviaGame) {
    stageContent = (
      <TriviaGame
        room={room}
        game={room.triviaGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitAnswer={onSubmitTriviaAnswer}
        onRevealRound={onRevealTriviaRound}
        onNextRound={onNextTriviaRound}
        onRestartGame={onRestartTriviaGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'buzzer' && room.buzzerGame) {
    stageContent = (
      <BuzzerGame
        room={room}
        game={room.buzzerGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onPressBuzzer={onPressBuzzer}
        onSubmitAnswer={onSubmitBuzzerAnswer}
        onResolveTimeout={onResolveBuzzerTimeout}
        onReviewAttempt={onReviewBuzzerAttempt}
        onNextRound={onNextBuzzerRound}
        onRestartGame={onRestartBuzzerGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'flags' && room.flagsGame) {
    stageContent = (
      <FlagsGame
        room={room}
        game={room.flagsGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitAnswer={onSubmitFlagsAnswer}
        onRevealRound={onRevealFlagsRound}
        onAdjustScore={onAdjustFlagsScore}
        onNextRound={onNextFlagsRound}
        onRestartGame={onRestartFlagsGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'proverbs' && room.proverbsGame) {
    stageContent = (
      <ProverbsGame
        room={room}
        game={room.proverbsGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitAnswer={onSubmitProverbsAnswer}
        onRevealRound={onRevealProverbsRound}
        onAdjustScore={onAdjustProverbsScore}
        onNextRound={onNextProverbsRound}
        onRestartGame={onRestartProverbsGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'royal-rumble' && room.royalRumbleGame) {
    stageContent = (
      <RoyalRumbleGame
        room={room}
        game={room.royalRumbleGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitAnswer={onSubmitRoyalRumbleAnswer}
        onRevealRound={onRevealRoyalRumbleRound}
        onJudgeRound={onJudgeRoyalRumbleRound}
        onNextRound={onNextRoyalRumbleRound}
        onRestartGame={onRestartRoyalRumbleGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'word-rush' && room.wordRushGame) {
    stageContent = (
      <WordRushGame
        room={room}
        game={room.wordRushGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onStartLetterRound={onStartWordRushLetterRound}
        onAddWord={onAddWordRushWord}
        onRemoveWord={onRemoveWordRushWord}
        onEndWriting={onEndWordRushWriting}
        onToggleWordApproval={onToggleWordRushWordApproval}
        onBulkSetPlayerWords={onBulkSetWordRushPlayerWords}
        onFinalizeRound={onFinalizeWordRushRound}
        onNextRound={onNextWordRushRound}
        onRestartGame={onRestartWordRushGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'reversed-words' && room.reversedWordsGame) {
    stageContent = (
      <ReversedWordsGame
        room={room}
        game={room.reversedWordsGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitGuess={onSubmitReversedWordsGuess}
        onRevealRound={onRevealReversedWordsRound}
        onNextRound={onNextReversedWordsRound}
        onRestartGame={onRestartReversedWordsGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'billiards' && room.billiardsGame) {
    stageContent = (
      <BilliardsGame
        room={room}
        game={room.billiardsGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onPlaceCueBall={onPlaceBilliardsCueBall}
        onSyncAim={onSyncBilliardsAim}
        onTakeShot={onTakeBilliardsShot}
        onCommitShot={onCommitBilliardsShot}
        onPassTurnTimeout={onPassBilliardsTurnTimeout}
        onFinishSpeedTimer={onFinishBilliardsSpeedTimer}
        onRestartGame={onRestartBilliardsGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'uno' && room.unoGame) {
    stageContent = (
      <UnoGame
        room={room}
        game={room.unoGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onPlayCard={onPlayUnoCard}
        onDrawCard={onDrawUnoCard}
        onPassAfterDraw={onPassUnoAfterDraw}
        onCallUno={onCallUno}
        onCatchUnoPenalty={onCatchUnoPenalty}
        onTimeoutTurn={onTimeoutUnoTurn}
        onNextRound={onNextUnoRound}
        onRestartGame={onRestartUnoGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'minigolf' && room.miniGolfGame) {
    stageContent = (
      <MiniGolfGame
        room={room}
        game={room.miniGolfGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSyncAim={onSyncMiniGolfAim}
        onPlaceBall={onPlaceMiniGolfBall}
        onTakeShot={onTakeMiniGolfShot}
        onCommitShot={onCommitMiniGolfShot}
        onPassTurnTimeout={onPassMiniGolfTurnTimeout}
        onNextHole={onNextMiniGolfHole}
        onRestartGame={onRestartMiniGolfGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'skru' && room.skruGame) {
    stageContent = (
      <SkruGame
        room={room}
        game={room.skruGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onReadyPeek={onReadySkruPeek}
        onAction={onSkruAction}
        onNextRound={onNextSkruRound}
        onRestartGame={onRestartSkruGame}
        onReturnToLobby={async () => {
          await onReturnToLobby();
        }}
      />
    );
  } else {
    const game = getGameById(room.selectedGameId);

    stageContent = (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8"
    >
      {/* Selected Game Stage Card */}
      <section className="rounded-3xl bg-[#1B1E26] border border-white/[0.08] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#16191F]">
            <GameArtwork
              src={game.imageUrl}
              alt={`لعبة ${game.title}`}
              title={game.title}
              className="lg:h-full"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold tabular-nums">
                <span>غرفة {room.code}</span>
                <span aria-hidden="true">·</span>
                <span>{game.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{game.durationLabel}</span>
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
                {game.title}
              </h1>

              <p className="text-slate-300 text-base leading-relaxed">
                {game.description}
              </p>
            </div>

            {/* Rules Overview */}
            <div className="space-y-3 pt-4 border-t border-white/[0.07]">
              <h2 className="font-display font-bold text-base text-white">كيف تُلعب؟</h2>
              <ol className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                {game.howToPlay.map((step, index) => (
                  <li key={step} className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-bold text-red-400 tabular-nums shrink-0">
                      0{index + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Action Bar */}
            <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-slate-400">
                هذه اللعبة غير متاحة حالياً — يمكن لصاحب الغرفة العودة لاختيار لعبة أخرى.
              </p>

              {isHost ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={isReturningToLobby}
                  onClick={() => void handleReturnToLobby()}
                  className="min-h-[48px] px-6 rounded-2xl bg-[#B83842] hover:bg-[#DC2626] disabled:opacity-60 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>{isReturningToLobby ? 'جاري الرجوع للوبي...' : 'رجوع للوبي'}</span>
                </motion.button>
              ) : (
                <span className="text-xs font-medium text-amber-300/90 whitespace-nowrap shrink-0">
                  يمكن لصاحب الغرفة إعادتكم للغرفة في أي وقت
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Active Players Strip */}
      <section
        aria-label="اللاعبون المشاركون في الجولة"
        className="rounded-3xl bg-[#1B1E26] border border-white/[0.08] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-red-400" />
            <span>اللاعبون المشاركون</span>
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">{safePlayers.length} لاعبين</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {safePlayers.map((player) => {
            const avatar = getAvatarById(player.avatarId);
            const playerIsHost = player.id === room.hostId;
            return (
              <div
                key={player.id}
                className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#16191F] border border-white/[0.06]"
              >
                <div
                  className={`w-10 h-10 rounded-xl ${avatar.bgClass} flex items-center justify-center text-lg shrink-0`}
                  aria-hidden="true"
                >
                  {avatar.emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold text-[#ECEEF2] truncate">
                      {player.name}
                    </span>
                    {playerIsHost && (
                      <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
    );
  }

  return (
    <>
      {/* Subtle Non-Intrusive Floating Event Cue */}
      <AnimatePresence>
        {stageCue && (
          <motion.div
            key={stageCue.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed top-[72px] inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
          >
            <div
              role="status"
              aria-live="polite"
              className={`px-4 py-2 rounded-2xl border shadow-xl backdrop-blur-md text-xs sm:text-sm font-display font-bold inline-flex items-center gap-2 ${
                stageCue.tone === 'urgent'
                  ? 'bg-[#2A181D]/95 border-[#C9444F]/50 text-[#F3D5D8] shadow-black/40'
                  : stageCue.tone === 'buzz'
                    ? 'bg-[#172330]/95 border-sky-400/45 text-sky-100 shadow-black/40'
                    : 'bg-[#1B1E26]/95 border-amber-400/50 text-amber-200 shadow-black/40'
              }`}
            >
              {stageCue.tone === 'urgent' ? (
                <Clock className="w-4 h-4 text-[#E07A82] shrink-0 animate-pulse" />
              ) : stageCue.tone === 'buzz' ? (
                <Bell className="w-4 h-4 text-sky-300 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              )}
              <span>{stageCue.text}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isHost && !(room.selectedGameId === 'codenames' && room.codenamesGame) && (() => {
        const isUnoPlayingBar =
          (room.selectedGameId === 'uno' && room.unoGame?.phase === 'playing') ||
          (room.selectedGameId === 'shayeb' &&
            (room.shayebGame?.phase === 'initial-discard' ||
              room.shayebGame?.phase === 'playing' ||
              room.shayebGame?.phase === 'round-results')) ||
          (room.selectedGameId === 'spades' &&
            (room.spadesGame?.phase === 'bidding' ||
              room.spadesGame?.phase === 'playing')) ||
          (room.selectedGameId === 'connect4' &&
            (room.connect4Game?.phase === 'playing' ||
              room.connect4Game?.phase === 'round-end')) ||
          (room.selectedGameId === 'xo' &&
            (room.xoGame?.phase === 'playing' || room.xoGame?.phase === 'round-end')) ||
          (room.selectedGameId === 'chess' && room.chessGame?.phase === 'playing') ||
          (room.selectedGameId === 'with-or-against' &&
            (room.withOrAgainstGame?.phase === 'voting' ||
              room.withOrAgainstGame?.phase === 'reveal')) ||
          (room.selectedGameId === 'royal-rumble' &&
            (room.royalRumbleGame?.phase === 'writing' ||
              room.royalRumbleGame?.phase === 'review')) ||
          (room.selectedGameId === 'reversed-words' &&
            room.reversedWordsGame?.phase === 'playing') ||
          (room.selectedGameId === 'minigolf' &&
            (room.miniGolfGame?.phase === 'playing' ||
              room.miniGolfGame?.phase === 'hole-summary')) ||
          (room.selectedGameId === 'skru' &&
            room.skruGame?.phase !== 'finished');
        const isCompactStageBar =
          room.selectedGameId === 'billiards' ||
          room.selectedGameId === 'minigolf' ||
          room.selectedGameId === 'skru' ||
          room.selectedGameId === 'uno' ||
          room.selectedGameId === 'connect4' ||
          room.selectedGameId === 'xo' ||
          room.selectedGameId === 'chess' ||
          room.selectedGameId === 'with-or-against' ||
          room.selectedGameId === 'royal-rumble' ||
          room.selectedGameId === 'reversed-words' ||
          room.selectedGameId === 'shayeb' ||
          room.selectedGameId === 'spades' ||
          room.selectedGameId === 'domino';
        return (
        <div className="shrink-0 border-b border-white/[0.07] bg-[#16191F]/85">
          <div
            className={`max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 ${
              isUnoPlayingBar
                ? 'px-2 sm:px-6 py-1 sm:py-1.5 [@media(max-height:500px)]:py-0.5'
                : isCompactStageBar
                  ? 'px-2.5 sm:px-6 py-1.5 sm:py-2.5 [@media(max-height:500px)]:py-0.5'
                  : 'px-3.5 sm:px-6 py-2.5 sm:py-3'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              {confirmReturnLobby ? (
                <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#1B1E26] border border-amber-400/40 p-1 shadow-md">
                  <span className="text-[11px] font-bold text-amber-200 px-2">
                    تأكيد إنهاء الجولة والرجوع للوبي؟
                  </span>
                  <button
                    type="button"
                    disabled={isReturningToLobby}
                    onClick={() => void handleReturnToLobby()}
                    className="min-h-[30px] px-3 rounded-lg bg-[#B83842] hover:bg-[#C9444F] text-[#FAFBFD] text-xs font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isReturningToLobby ? 'جاري...' : 'نعم، للوبي'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReturnLobby(false)}
                    className="min-h-[30px] px-2.5 rounded-lg bg-[#16191F] text-[#B4BAC6] hover:text-[#ECEEF2] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isReturningToLobby}
                  onClick={() => {
                    sound.click();
                    setConfirmReturnLobby(true);
                  }}
                  className={`${
                    isCompactStageBar
                      ? 'min-h-[30px] sm:min-h-[34px] [@media(max-height:500px)]:min-h-[26px] px-2.5 sm:px-3'
                      : 'min-h-[38px] px-3.5'
                  } rounded-xl bg-[#1B1E26] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-xs font-semibold text-[#D6DBE4] hover:text-[#ECEEF2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait`}
                >
                  <ArrowRight className="w-3.5 h-3.5 text-[#E07A82] shrink-0" />
                  <span>{isReturningToLobby ? 'جاري الرجوع للوبي...' : 'رجوع للوبي'}</span>
                </button>
              )}
            </div>

            {safePlayers.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setConfirmModAction(null);
                  setKickModalOpen(true);
                }}
                className={`${
                  isCompactStageBar
                    ? 'min-h-[30px] sm:min-h-[34px] [@media(max-height:500px)]:min-h-[26px] px-2.5 sm:px-3'
                    : 'min-h-[38px] px-3.5'
                } rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  offlineHumans.length > 0
                    ? 'bg-[#B83842]/15 border-[#C9444F]/45 text-[#F3D5D8] hover:bg-[#B83842]/24'
                    : awayHumans.length > 0
                      ? 'bg-amber-500/14 border-amber-400/40 text-amber-100 hover:bg-amber-500/22'
                      : 'bg-[#1B1E26] border-white/[0.1] hover:border-white/[0.18] hover:bg-[#222630] text-[#D6DBE4] hover:text-[#ECEEF2]'
                }`}
              >
                {offlineHumans.length > 0 ? (
                  <WifiOff className="w-3.5 h-3.5 text-[#E07A82] shrink-0 animate-pulse" />
                ) : awayHumans.length > 0 ? (
                  <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0 animate-pulse" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-[#8B93A2] shrink-0" />
                )}
                <span>إدارة اللاعبين ({safePlayers.length})</span>
                {awayHumans.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/22 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-100 tabular-nums">
                    {awayHumans.length} في الخارج
                  </span>
                )}
                {offlineHumans.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#B83842]/25 px-1.5 py-0.5 text-[10px] font-extrabold text-[#F3D5D8] tabular-nums">
                    {offlineHumans.length} غير متصل
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
        );
      })()}

      {awayHumans.length > 0 && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-2.5">
          <div
            role="status"
            className="rounded-2xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />
              <div className="min-w-0 text-xs text-amber-100 leading-snug tabular-nums">
                <span className="font-bold">
                  في الخارج ({awayHumans.length}):{' '}
                </span>
                <span className="font-semibold text-amber-200">
                  {awayHumans
                    .map(
                      (p) => `${p.name} (${getAwayRemainingSec(p, presenceNowMs)}ث)`,
                    )
                    .join('، ')}
                </span>
                <span className="hidden sm:inline text-amber-200/80">
                  {' '}
                  — مهلة 60 ثانية ويعود متصلاً فوراً عند رجوعه.
                </span>
              </div>
            </div>
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  setConfirmModAction(null);
                  setKickModalOpen(true);
                }}
                className="min-h-[32px] px-3 rounded-xl bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/40 text-amber-100 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>إدارة اللاعبين</span>
              </button>
            )}
          </div>
        </div>
      )}

      {isHost && offlineHumans.length > 0 && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-2.5">
          <div
            role="status"
            className="rounded-2xl bg-[#B83842]/12 border border-[#C9444F]/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <WifiOff className="w-4 h-4 text-[#E07A82] shrink-0 animate-pulse" />
              <div className="min-w-0 text-xs text-[#F3D5D8] leading-snug">
                <span className="font-bold">
                  غير متصل الآن ({offlineHumans.length}):{' '}
                </span>
                <span className="font-semibold text-[#F3D5D8]">
                  {offlineHumans.map((p) => p.name).join('، ')}
                </span>
                <span className="hidden sm:inline text-[#D6B0B5]">
                  {' '}
                  — يمكنه العودة لمكانه عبر الرابط أو يمكنك طرده الآن.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmModAction(null);
                setKickModalOpen(true);
              }}
              className="min-h-[32px] px-3 rounded-xl bg-[#B83842] hover:bg-[#C9444F] text-[#FAFBFD] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <UserX className="w-3.5 h-3.5" />
              <span>إدارة / طرد</span>
            </button>
          </div>
        </div>
      )}

      {(room.selectedGameId === 'uno' && room.unoGame?.phase === 'playing') ||
      (room.selectedGameId === 'connect4' &&
        (room.connect4Game?.phase === 'playing' ||
          room.connect4Game?.phase === 'round-end')) ||
      (room.selectedGameId === 'shayeb' &&
        (room.shayebGame?.phase === 'initial-discard' ||
          room.shayebGame?.phase === 'playing' ||
          room.shayebGame?.phase === 'round-results')) ||
      (room.selectedGameId === 'spades' &&
        (room.spadesGame?.phase === 'bidding' ||
          room.spadesGame?.phase === 'playing')) ||
      (room.selectedGameId === 'xo' &&
        (room.xoGame?.phase === 'playing' || room.xoGame?.phase === 'round-end')) ||
      (room.selectedGameId === 'chess' && room.chessGame?.phase === 'playing') ||
      (room.selectedGameId === 'with-or-against' &&
        (room.withOrAgainstGame?.phase === 'voting' ||
          room.withOrAgainstGame?.phase === 'reveal')) ||
      (room.selectedGameId === 'royal-rumble' &&
        (room.royalRumbleGame?.phase === 'writing' ||
          room.royalRumbleGame?.phase === 'review')) ||
      (room.selectedGameId === 'codenames' &&
        room.codenamesGame?.phase === 'playing') ||
      (room.selectedGameId === 'reversed-words' &&
        room.reversedWordsGame?.phase === 'playing') ? (
        <div className="flex-1 min-h-0 flex flex-col">{stageContent}</div>
      ) : (
        stageContent
      )}

      <AnimatePresence>
        {isHost && kickModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => {
              setKickModalOpen(false);
              setConfirmModAction(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl sm:rounded-3xl bg-[#1B1E26] border border-white/[0.1] p-3.5 sm:p-5 space-y-3 shadow-2xl shadow-black/60"
              role="dialog"
              aria-modal="true"
              aria-label="إدارة اللاعبين وطرد أو حظر لاعب"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4.5 h-4.5 text-[#E07A82] shrink-0" />
                    <h2 className="font-display font-bold text-sm sm:text-base text-[#ECEEF2]">
                      إدارة اللاعبين أثناء اللعب
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setKickModalOpen(false);
                      setConfirmModAction(null);
                    }}
                    aria-label="إغلاق"
                    className="min-h-[30px] min-w-[30px] rounded-xl text-[#8B93A2] hover:text-[#ECEEF2] hover:bg-white/[0.06] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[11px] text-[#8B93A2] leading-snug">
                  اللاعب غير المتصل يحتفظ بمكانه ونقاطه إذا عاد عبر الرابط، ويمكنك نقل الهوست أو الطرد المؤقت (60 ثانية) أو الحظر النهائي.
                </p>
              </div>

              <ul className="space-y-1.5 max-h-[64svh] overflow-y-auto pl-0.5">
                {safePlayers.map((player) => {
                  const avatar = getAvatarById(player.avatarId);
                  const isSelf = player.id === currentPlayerId;
                  const playerIsHost = player.id === room.hostId;
                  const isPermanentBot = Boolean(player.isBot) && !player.isTemporaryBot;
                  const isAwayHuman =
                    !isPermanentBot && isPlayerAway(player, presenceNowMs);
                  const awayRemainingSec = isAwayHuman
                    ? getAwayRemainingSec(player, presenceNowMs)
                    : 0;
                  const isOfflineHuman =
                    !isPermanentBot && isPlayerOffline(player, presenceNowMs);
                  const offlineElapsedSec = isOfflineHuman
                    ? getOfflineElapsedSec(player, presenceNowMs)
                    : 0;
                  const isConfirming = confirmModAction?.playerId === player.id;
                  const confirmMode = isConfirming ? confirmModAction?.mode : null;

                  return (
                    <li
                      key={player.id}
                      className={`rounded-xl sm:rounded-2xl border px-2.5 sm:px-3 py-2 flex flex-col gap-1.5 ${
                        isOfflineHuman
                          ? 'bg-[#B83842]/12 border-[#C9444F]/40'
                          : isAwayHuman
                            ? 'bg-amber-500/10 border-amber-400/40'
                            : 'bg-[#16191F] border-white/[0.07]'
                      }`}
                    >
                      <div
                        className={`flex gap-2 min-w-0 ${
                          isSelf || isPermanentBot
                            ? 'flex-row items-center justify-between'
                            : 'flex-col sm:flex-row sm:items-center sm:justify-between'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div
                            className={`relative w-8 h-8 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0 ${
                              isOfflineHuman
                                ? 'opacity-65 grayscale-[35%]'
                                : isAwayHuman
                                  ? 'opacity-85'
                                  : ''
                            }`}
                            aria-hidden="true"
                          >
                            {avatar.emoji}
                            {!isPermanentBot && (
                              <span
                                title={
                                  isOfflineHuman
                                    ? 'غير متصل'
                                    : isAwayHuman
                                      ? `في الخارج · ${awayRemainingSec}ث`
                                      : 'متصل الآن'
                                }
                                className={`absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#16191F] ${
                                  isOfflineHuman
                                    ? 'bg-[#C9444F] animate-pulse'
                                    : isAwayHuman
                                      ? 'bg-amber-400 animate-pulse'
                                      : 'bg-emerald-400'
                                }`}
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`text-[13px] font-bold truncate leading-tight ${
                                  isAwayHuman ? 'text-amber-100' : 'text-[#ECEEF2]'
                                }`}
                              >
                                {player.name}
                              </span>
                              {playerIsHost && (
                                <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                              {isPermanentBot && (
                                <Bot className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                              )}
                            </div>
                            <span
                              className={`text-[10.5px] flex flex-wrap items-center gap-1 tabular-nums leading-tight mt-0.5 ${
                                isOfflineHuman
                                  ? 'text-[#E07A82] font-semibold'
                                  : isAwayHuman
                                    ? 'text-amber-300 font-semibold'
                                    : 'text-[#8B93A2]'
                              }`}
                            >
                              {isOfflineHuman ? (
                                <>
                                  <WifiOff className="w-3 h-3 shrink-0" />
                                  <span>
                                    غير متصل · {formatOfflineDurationArabic(offlineElapsedSec)}
                                    {player.isTemporaryBot ? ' · بوت بديل مؤقت' : ''}
                                  </span>
                                </>
                              ) : isAwayHuman ? (
                                <>
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span>في الخارج · {awayRemainingSec}ث</span>
                                </>
                              ) : isSelf ? (
                                'أنت (الهوست)'
                              ) : isPermanentBot ? (
                                'بوت'
                              ) : (
                                'متصل · لاعب مشارك'
                              )}
                            </span>
                          </div>
                        </div>

                        {!isSelf && !isConfirming && (
                          isPermanentBot ? (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmModAction({ playerId: player.id, mode: 'kick' })
                              }
                              className="min-h-[28px] px-2.5 rounded-lg bg-[#B83842]/15 border border-[#C9444F]/35 hover:bg-[#B83842]/25 text-[#F3D5D8] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                            >
                              <UserX className="w-3 h-3 shrink-0" />
                              <span>إزالة</span>
                            </button>
                          ) : (
                            <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1.5 border-t border-white/[0.05] sm:border-0 sm:pt-0 w-full sm:w-auto sm:shrink-0">
                              {!isOfflineHuman && !isAwayHuman && !player.isTemporaryBot && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmModAction({
                                      playerId: player.id,
                                      mode: 'transfer-host',
                                    })
                                  }
                                  title="نقل صلاحية الهوست لهذا اللاعب"
                                  className="min-h-[28px] px-2.5 rounded-lg bg-amber-400/14 border border-amber-400/35 hover:bg-amber-400/22 text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                                >
                                  <Crown className="w-3 h-3 shrink-0" />
                                  <span>نقل الهوست</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmModAction({ playerId: player.id, mode: 'kick' })
                                }
                                title="طرد مؤقت (60 ثانية)"
                                className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                  isOfflineHuman
                                    ? 'bg-[#B83842] hover:bg-[#C9444F] border-[#C9444F]/50 text-[#FAFBFD]'
                                    : 'bg-amber-400/12 border-amber-400/35 hover:bg-amber-400/20 text-amber-200'
                                }`}
                              >
                                <UserX className="w-3 h-3 shrink-0" />
                                <span>طرد</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmModAction({ playerId: player.id, mode: 'ban' })
                                }
                                title="حظر نهائي من الغرفة"
                                className="min-h-[28px] px-2.5 rounded-lg bg-[#B83842]/15 border border-[#C9444F]/35 hover:bg-[#B83842]/25 text-[#F3D5D8] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                              >
                                <Ban className="w-3 h-3 shrink-0" />
                                <span>حظر</span>
                              </button>
                            </div>
                          )
                        )}
                      </div>

                      {!isSelf && isConfirming && confirmMode && (
                        <div className="pt-1.5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-bold ${
                              confirmMode === 'ban'
                                ? 'text-[#F3D5D8]'
                                : confirmMode === 'transfer-host'
                                  ? 'text-amber-300'
                                  : 'text-amber-200'
                            }`}
                          >
                            {isPermanentBot
                              ? 'إزالة البوت من الغرفة؟'
                              : confirmMode === 'transfer-host'
                                ? `نقل صلاحية صاحب الغرفة (الهوست) إلى ${player.name}؟`
                                : confirmMode === 'ban'
                                  ? 'حظر نهائي طوال عمر الغرفة؟'
                                  : 'طرد مؤقت (يمكنه العودة بعد 60ث)؟'}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                if (confirmMode === 'transfer-host') {
                                  await onTransferHost(player.id);
                                  setConfirmModAction(null);
                                  setKickModalOpen(false);
                                  return;
                                }
                                if (confirmMode === 'ban') {
                                  await onBanPlayer(player.id);
                                } else {
                                  await onKickPlayer(player.id);
                                }
                                setConfirmModAction(null);
                              }}
                              className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                                confirmMode === 'transfer-host'
                                  ? 'bg-amber-500 hover:bg-amber-400 text-[#121418]'
                                  : 'bg-[#B83842] hover:bg-[#C9444F] text-[#FAFBFD]'
                              }`}
                            >
                              {isPermanentBot
                                ? 'تأكيد الإزالة'
                                : confirmMode === 'transfer-host'
                                  ? 'تأكيد النقل'
                                  : confirmMode === 'ban'
                                    ? 'تأكيد الحظر'
                                    : 'تأكيد الطرد'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmModAction(null)}
                              className="min-h-[28px] px-2.5 rounded-lg bg-[#222630] text-[#B4BAC6] hover:text-[#ECEEF2] text-[11px] font-semibold cursor-pointer transition-colors"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
