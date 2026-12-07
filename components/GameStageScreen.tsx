import { useState, type ReactNode } from 'react';
import { ArrowRight, Bot, Crown, UserX, Users, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../data/avatars';
import { getGameById } from '../data/games';
import type {
  CodenamesRole,
  CodenamesTeam,
  ConnectionMode,
  DominoSide,
  DrawStroke,
  Player,
  RoomState,
  WyrChoice,
} from '../types/game';
import { BankAlHazGame } from './bank/BankAlHazGame';
import { BaraElSalfaGame } from './bara/BaraElSalfaGame';
import { BuzzerGame } from './buzzer/BuzzerGame';
import { CodenamesGame } from './codenames/CodenamesGame';
import { DominoGame } from './domino/DominoGame';
import { DrawGuessGame } from './draw/DrawGuessGame';
import { FlagsGame } from './flags/FlagsGame';
import { GameArtwork } from './GameArtwork';
import { IkhdaahomGame } from './ikhdaahom/IkhdaahomGame';
import { LetterChallengeGame } from './letter/LetterChallengeGame';
import { LudoGame } from './ludo/LudoGame';
import { MafiaGame } from './mafia/MafiaGame';
import { MazadGame } from './mazad/MazadGame';
import { MeenElaqrabGame } from './meenaqrab/MeenElaqrabGame';
import { MeenFeenaGame } from './meen/MeenFeenaGame';
import { ProverbsGame } from './proverbs/ProverbsGame';
import { ShayebGame } from './shayeb/ShayebGame';
import { SnakesLaddersGame } from './snakes/SnakesLaddersGame';
import { SpadesGame } from './spades/SpadesGame';
import { TelephoneGame } from './telephone/TelephoneGame';
import { TriviaGame } from './trivia/TriviaGame';
import { WhoAmIGame } from './whoami/WhoAmIGame';
import { WouldYouRatherGame } from './wyr/WouldYouRatherGame';

interface GameStageScreenProps {
  room: RoomState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  isGeneratingQuestions?: boolean;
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
    team: CodenamesTeam,
    role: CodenamesRole,
  ) => void;
  onShuffleCodenamesTeams: () => void;
  onLaunchCodenamesBoard: () => void;
  onSubmitCodenamesClue: (word: string, count: number) => void;
  onGuessCodenamesCard: (cardIndex: number) => void;
  onEndCodenamesTurn: () => void;
  onOpenCodenamesTeamSetup: () => void;
  onSimulateDemoCodenamesStep?: () => void;
  onChooseDrawWord: (word: string) => void;
  onSyncDrawStrokes: (strokes: DrawStroke[]) => void;
  onSubmitDrawGuess: (
    text: string,
  ) => Promise<'correct' | 'close' | 'guess' | 'ignored'>;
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
  onSetLetterReviewCategory: (categoryIndex: number) => void;
  onToggleLetterRejection: (categoryId: string, targetPlayerId: string) => void;
  onToggleLetterObjection: (categoryId: string, targetPlayerId: string) => void;
  onFinishLetterReview: () => void;
  onNextLetterRound: () => void;
  onRestartLetterGame: () => void;
  onRollSnakesDice: () => Promise<void> | void;
  onRestartSnakesGame: () => Promise<void> | void;
  onRollBankDice: () => Promise<void> | void;
  onPayBankJailBail: () => Promise<void> | void;
  onBuyBankProperty: () => Promise<void> | void;
  onBuildBankProperty: (tileIndex: number) => Promise<void> | void;
  onSellBankBuilding: (tileIndex: number) => Promise<void> | void;
  onToggleBankMortgage: (tileIndex: number) => Promise<void> | void;
  onProposeBankTrade: (offer: {
    toPlayerId: string;
    offerCash: number;
    requestCash: number;
    offerPropertyIndices: number[];
    requestPropertyIndices: number[];
  }) => Promise<void> | void;
  onRespondBankTrade: (accept: boolean) => Promise<void> | void;
  onCancelBankTrade: () => Promise<void> | void;
  onEndBankTurn: () => Promise<void> | void;
  onDeclareBankBankruptcy: () => Promise<void> | void;
  onRestartBankGame: () => Promise<void> | void;
  onRollLudoDice: () => Promise<void> | void;
  onMoveLudoPiece: (pieceIndex: number) => Promise<void> | void;
  onRestartLudoGame: () => Promise<void> | void;
  onPlayDominoTile: (tileId: string, side: DominoSide) => Promise<void> | void;
  onDrawDominoTile: () => Promise<void> | void;
  onPassDominoTurn: () => Promise<void> | void;
  onNextDominoRound: () => Promise<void> | void;
  onRestartDominoGame: () => Promise<void> | void;
  onDrawShayebCard: (cardIndex: number) => Promise<void> | void;
  onDropShayebPair: (cardIds: [string, string]) => Promise<void> | void;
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
  onReturnToLobby: () => Promise<void> | void;
  onKickPlayer: (targetPlayerId: string) => Promise<void> | void;
}

export function GameStageScreen({
  room,
  players,
  currentPlayerId,
  isHost,
  mode,
  isGeneratingQuestions = false,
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
  onShuffleCodenamesTeams,
  onLaunchCodenamesBoard,
  onSubmitCodenamesClue,
  onGuessCodenamesCard,
  onEndCodenamesTurn,
  onOpenCodenamesTeamSetup,
  onSimulateDemoCodenamesStep,
  onChooseDrawWord,
  onSyncDrawStrokes,
  onSubmitDrawGuess,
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
  onSetLetterReviewCategory,
  onToggleLetterRejection,
  onToggleLetterObjection,
  onFinishLetterReview,
  onNextLetterRound,
  onRestartLetterGame,
  onRollSnakesDice,
  onRestartSnakesGame,
  onRollBankDice,
  onPayBankJailBail,
  onBuyBankProperty,
  onBuildBankProperty,
  onSellBankBuilding,
  onToggleBankMortgage,
  onProposeBankTrade,
  onRespondBankTrade,
  onCancelBankTrade,
  onEndBankTurn,
  onDeclareBankBankruptcy,
  onRestartBankGame,
  onRollLudoDice,
  onMoveLudoPiece,
  onRestartLudoGame,
  onPlayDominoTile,
  onDrawDominoTile,
  onPassDominoTurn,
  onNextDominoRound,
  onRestartDominoGame,
  onDrawShayebCard,
  onDropShayebPair,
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
  onReturnToLobby,
  onKickPlayer,
}: GameStageScreenProps) {
  const [kickModalOpen, setKickModalOpen] = useState(false);
  const [confirmKickId, setConfirmKickId] = useState<string | null>(null);
  const [isReturningToLobby, setIsReturningToLobby] = useState(false);

  const handleReturnToLobby = async () => {
    if (!isHost || isReturningToLobby) return;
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
        mode={mode}
        error={error}
        onAssignPlayer={onAssignCodenamesPlayer}
        onShuffleTeams={onShuffleCodenamesTeams}
        onLaunchBoard={onLaunchCodenamesBoard}
        onSubmitClue={onSubmitCodenamesClue}
        onGuessCard={onGuessCodenamesCard}
        onEndTurn={onEndCodenamesTurn}
        onEditTeams={onOpenCodenamesTeamSetup}
        onSimulateDemoStep={onSimulateDemoCodenamesStep}
        onReturnToLobby={onReturnToLobby}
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
        onSetReviewCategory={onSetLetterReviewCategory}
        onToggleRejection={onToggleLetterRejection}
        onToggleObjection={onToggleLetterObjection}
        onFinishReview={onFinishLetterReview}
        onNextRound={onNextLetterRound}
        onRestartGame={onRestartLetterGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'snakes-ladders' && room.snakesGame) {
    stageContent = (
      <SnakesLaddersGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onRollDice={onRollSnakesDice}
        onRestartGame={onRestartSnakesGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'bank-alhaz' && room.bankGame) {
    stageContent = (
      <BankAlHazGame
        room={room}
        game={room.bankGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onRollDice={onRollBankDice}
        onPayJailBail={onPayBankJailBail}
        onBuyProperty={onBuyBankProperty}
        onBuildProperty={onBuildBankProperty}
        onSellBuilding={onSellBankBuilding}
        onToggleMortgage={onToggleBankMortgage}
        onProposeTrade={onProposeBankTrade}
        onRespondTrade={onRespondBankTrade}
        onCancelTrade={onCancelBankTrade}
        onEndTurn={onEndBankTurn}
        onDeclareBankruptcy={onDeclareBankBankruptcy}
        onRestartGame={onRestartBankGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  } else if (room.selectedGameId === 'ludo' && room.ludoGame) {
    stageContent = (
      <LudoGame
        room={room}
        game={room.ludoGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onRollDice={onRollLudoDice}
        onMovePiece={onMoveLudoPiece}
        onRestartGame={onRestartLudoGame}
        onReturnToLobby={onReturnToLobby}
      />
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
        isGeneratingQuestions={isGeneratingQuestions}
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
        isGeneratingQuestions={isGeneratingQuestions}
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
        isGeneratingQuestions={isGeneratingQuestions}
        onSubmitAnswer={onSubmitProverbsAnswer}
        onRevealRound={onRevealProverbsRound}
        onAdjustScore={onAdjustProverbsScore}
        onNextRound={onNextProverbsRound}
        onRestartGame={onRestartProverbsGame}
        onReturnToLobby={onReturnToLobby}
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
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#0E1525]">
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
                    <span className="font-mono text-xs font-bold text-amber-400 tabular-nums shrink-0">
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
                  className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0D1321] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-wait focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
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
        className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            <span>اللاعبون المشاركون</span>
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">{players.length} لاعبين</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {players.map((player) => {
            const avatar = getAvatarById(player.avatarId);
            const playerIsHost = player.id === room.hostId;
            return (
              <div
                key={player.id}
                className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#0E1525] border border-white/[0.06]"
              >
                <div
                  className={`w-10 h-10 rounded-xl ${avatar.bgClass} flex items-center justify-center text-lg shrink-0`}
                  aria-hidden="true"
                >
                  {avatar.emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold text-white truncate">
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
      {isHost && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            disabled={isReturningToLobby}
            onClick={() => void handleReturnToLobby()}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#161F33] hover:bg-white/[0.08] border border-white/12 hover:border-amber-400/45 text-xs font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          >
            <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{isReturningToLobby ? 'جاري الرجوع للوبي...' : 'رجوع للوبي'}</span>
          </button>

          {players.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setConfirmKickId(null);
                setKickModalOpen(true);
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#161F33] border border-white/10 hover:border-amber-400/45 text-xs font-semibold text-slate-200 hover:text-amber-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>إدارة اللاعبين ({players.length})</span>
            </button>
          )}
        </div>
      )}

      {stageContent}

      <AnimatePresence>
        {isHost && kickModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => {
              setKickModalOpen(false);
              setConfirmKickId(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#161F33] border border-white/10 p-5 space-y-4 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-label="إدارة اللاعبين وطرد لاعب"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-400" />
                  <h2 className="font-display font-bold text-base sm:text-lg text-white">
                    إدارة اللاعبين أثناء اللعب
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setKickModalOpen(false);
                    setConfirmKickId(null);
                  }}
                  aria-label="إغلاق"
                  className="min-h-[34px] min-w-[34px] rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ul className="space-y-2 max-h-[60svh] overflow-y-auto pl-0.5">
                {players.map((player) => {
                  const avatar = getAvatarById(player.avatarId);
                  const isSelf = player.id === currentPlayerId;
                  const playerIsHost = player.id === room.hostId;
                  const isConfirming = confirmKickId === player.id;

                  return (
                    <li
                      key={player.id}
                      className="rounded-2xl bg-[#0E1525] border border-white/[0.07] px-3 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl ${avatar.bgClass} flex items-center justify-center text-lg shrink-0`}
                          aria-hidden="true"
                        >
                          {avatar.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-white truncate">
                              {player.name}
                            </span>
                            {playerIsHost && (
                              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                            {player.isBot && (
                              <Bot className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 block">
                            {isSelf
                              ? 'أنت (الهوست)'
                              : player.isBot
                                ? 'بوت'
                                : 'لاعب مشارك'}
                          </span>
                        </div>
                      </div>

                      {!isSelf && (
                        isConfirming ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await onKickPlayer(player.id);
                                setConfirmKickId(null);
                              }}
                              className="min-h-[32px] px-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer transition-colors"
                            >
                              تأكيد الطرد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmKickId(null)}
                              className="min-h-[32px] px-2.5 rounded-xl bg-[#161F33] text-slate-300 hover:text-white text-xs font-semibold cursor-pointer transition-colors"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmKickId(player.id)}
                            className="min-h-[34px] px-3 rounded-xl bg-rose-500/15 border border-rose-400/35 hover:bg-rose-500/25 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>طرد</span>
                          </button>
                        )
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
