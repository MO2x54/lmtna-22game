import { ArrowRight, Crown, Users } from 'lucide-react';
import { motion } from 'motion/react';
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
  WhoAmIAnswerValue,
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
  error: string | null;
  onMarkBaraReady: () => void;
  onBeginBaraDiscussion: () => void;
  onBeginBaraVoting: () => void;
  onCastBaraVote: (targetPlayerId: string) => void;
  onFinalizeBaraVoting: () => void;
  onSubmitBaraOutsiderGuess: (word: string) => void;
  onSimulateDemoBaraVotes?: () => void;
  onStartNextBaraRound: () => void;
  onCastMeenVote: (targetPlayerId: string) => void;
  onRevealMeenRound: () => void;
  onNextMeenRound: () => void;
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
  onRevealWhoAmIHint: () => Promise<void> | void;
  onSubmitWhoAmIGuess: (
    guessText: string,
  ) => Promise<'correct' | 'wrong' | 'ignored'>;
  onAskWhoAmIQuestion: (questionText: string) => Promise<void> | void;
  onAnswerWhoAmIQuestion: (
    questionId: string,
    answer: WhoAmIAnswerValue,
  ) => Promise<void> | void;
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
  onSubmitBuzzerAnswer: (optionIndex: number) => Promise<void> | void;
  onResolveBuzzerTimeout: () => Promise<void> | void;
  onNextBuzzerRound: () => Promise<void> | void;
  onRestartBuzzerGame: () => Promise<void> | void;
  onSubmitFlagsAnswer: (payload: {
    optionIndex?: number | null;
    text?: string;
  }) => Promise<void> | void;
  onRevealFlagsRound: () => Promise<void> | void;
  onNextFlagsRound: () => Promise<void> | void;
  onRestartFlagsGame: () => Promise<void> | void;
  onSubmitProverbsAnswer: (payload: {
    optionIndex?: number | null;
    text?: string;
  }) => Promise<void> | void;
  onRevealProverbsRound: () => Promise<void> | void;
  onNextProverbsRound: () => Promise<void> | void;
  onRestartProverbsGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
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
  onAskWhoAmIQuestion,
  onAnswerWhoAmIQuestion,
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
  onNextBuzzerRound,
  onRestartBuzzerGame,
  onSubmitFlagsAnswer,
  onRevealFlagsRound,
  onNextFlagsRound,
  onRestartFlagsGame,
  onSubmitProverbsAnswer,
  onRevealProverbsRound,
  onNextProverbsRound,
  onRestartProverbsGame,
  onReturnToLobby,
}: GameStageScreenProps) {
  if (room.selectedGameId === 'bara-elsalfa' && room.baraGame) {
    return (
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
  }

  if (room.selectedGameId === 'meen-feena' && room.meenGame) {
    return (
      <MeenFeenaGame
        room={room}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        mode={mode}
        onCastVote={onCastMeenVote}
        onRevealRound={onRevealMeenRound}
        onNextRound={onNextMeenRound}
        onPlayAgain={onRestartMeenGame}
        onSimulateDemoVotes={onSimulateDemoMeenVotes}
        onReturnToLobby={onReturnToLobby}
      />
    );
  }

  if (room.selectedGameId === 'codenames' && room.codenamesGame) {
    return (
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
  }

  if (room.selectedGameId === 'draw-guess' && room.drawGame) {
    return (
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
  }

  if (room.selectedGameId === 'telephone' && room.telephoneGame) {
    return (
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
  }

  if (room.selectedGameId === 'would-you-rather' && room.wyrGame) {
    return (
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
  }

  if (room.selectedGameId === 'letter-challenge' && room.letterGame) {
    return (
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
  }

  if (room.selectedGameId === 'snakes-ladders' && room.snakesGame) {
    return (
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
  }

  if (room.selectedGameId === 'bank-alhaz' && room.bankGame) {
    return (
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
  }

  if (room.selectedGameId === 'ludo' && room.ludoGame) {
    return (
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
  }

  if (room.selectedGameId === 'domino' && room.dominoGame) {
    return (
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
  }

  if (room.selectedGameId === 'shayeb' && room.shayebGame) {
    return (
      <ShayebGame
        room={room}
        game={room.shayebGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onDrawCard={onDrawShayebCard}
        onRestartGame={onRestartShayebGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  }

  if (room.selectedGameId === 'spades' && room.spadesGame) {
    return (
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
  }

  if (room.selectedGameId === 'ikhdaahom' && room.ikhdaahomGame) {
    return (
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
  }

  if (room.selectedGameId === 'mafia' && room.mafiaGame) {
    return (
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
  }

  if (room.selectedGameId === 'meen-elaqrab' && room.meenElaqrabGame) {
    return (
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
  }

  if (room.selectedGameId === 'who-am-i' && room.whoAmIGame) {
    return (
      <WhoAmIGame
        room={room}
        game={room.whoAmIGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onRevealHint={onRevealWhoAmIHint}
        onSubmitGuess={onSubmitWhoAmIGuess}
        onAskQuestion={onAskWhoAmIQuestion}
        onAnswerQuestion={onAnswerWhoAmIQuestion}
        onEndTurn={onEndWhoAmITurn}
        onNextTurn={onNextWhoAmITurn}
        onRestartGame={onRestartWhoAmIGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  }

  if (room.selectedGameId === 'mazad' && room.mazadGame) {
    return (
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
  }

  if (room.selectedGameId === 'trivia' && room.triviaGame) {
    return (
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
  }

  if (room.selectedGameId === 'buzzer' && room.buzzerGame) {
    return (
      <BuzzerGame
        room={room}
        game={room.buzzerGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onPressBuzzer={onPressBuzzer}
        onSubmitAnswer={onSubmitBuzzerAnswer}
        onResolveTimeout={onResolveBuzzerTimeout}
        onNextRound={onNextBuzzerRound}
        onRestartGame={onRestartBuzzerGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  }

  if (room.selectedGameId === 'flags' && room.flagsGame) {
    return (
      <FlagsGame
        room={room}
        game={room.flagsGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitAnswer={onSubmitFlagsAnswer}
        onRevealRound={onRevealFlagsRound}
        onNextRound={onNextFlagsRound}
        onRestartGame={onRestartFlagsGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  }

  if (room.selectedGameId === 'proverbs' && room.proverbsGame) {
    return (
      <ProverbsGame
        room={room}
        game={room.proverbsGame}
        players={players}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        onSubmitAnswer={onSubmitProverbsAnswer}
        onRevealRound={onRevealProverbsRound}
        onNextRound={onNextProverbsRound}
        onRestartGame={onRestartProverbsGame}
        onReturnToLobby={onReturnToLobby}
      />
    );
  }

  const game = getGameById(room.selectedGameId);

  return (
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
                  onClick={onReturnToLobby}
                  className="min-h-[48px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع للغرفة</span>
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
