import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { FirebaseSetupModal } from './components/FirebaseSetupModal';
import { GameGuideModal } from './components/GameGuideModal';
import { GameStageScreen } from './components/GameStageScreen';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { useRoom } from './hooks/useRoom';
import { sound } from './lib/sound';
import type { GameId } from './types/game';

export default function App() {
  const {
    mode,
    connectionStatus,
    profile,
    room,
    playersList,
    isHost,
    inviteCode,
    isBusy,
    error,
    setPlayerName,
    setAvatarId,
    createRoom,
    joinRoom,
    leaveRoom,
    selectGame,
    updateBaraSettings,
    updateMeenSettings,
    updateDrawSettings,
    updateTelephoneSettings,
    updateWyrSettings,
    updateLetterSettings,
    updateSnakesSettings,
    updateBankSettings,
    updateDominoSettings,
    updateSpadesSettings,
    updateIkhdaahomSettings,
    updateMafiaSettings,
    updateMeenElaqrabSettings,
    updateWhoAmISettings,
    updateMazadSettings,
    updateTriviaSettings,
    updateBuzzerSettings,
    startGame,
    startNextBaraRound,
    markBaraReady,
    beginBaraDiscussion,
    beginBaraVoting,
    castBaraVote,
    finalizeBaraVoting,
    submitBaraOutsiderGuess,
    simulateDemoBaraVotes,
    castMeenVote,
    revealMeenRound,
    nextMeenRound,
    restartMeenGame,
    simulateDemoMeenVotes,
    assignCodenamesPlayer,
    shuffleCodenamesTeams,
    launchCodenamesBoard,
    submitCodenamesClue,
    guessCodenamesCard,
    endCodenamesTurn,
    openCodenamesTeamSetup,
    simulateDemoCodenamesStep,
    chooseDrawWord,
    syncDrawStrokes,
    submitDrawGuess,
    endDrawTurn,
    nextDrawTurn,
    restartDrawGame,
    simulateDemoDrawAction,
    submitTelephoneText,
    submitTelephoneDrawing,
    advanceTelephoneStep,
    setTelephoneGalleryChain,
    voteTelephoneAward,
    revealTelephoneAwards,
    startNextTelephoneRound,
    simulateDemoTelephoneStep,
    addCustomWyrQuestion,
    castWyrVote,
    revealWyrRound,
    nextWyrRound,
    restartWyrGame,
    submitLetterAnswers,
    endLetterWriting,
    setLetterReviewCategory,
    toggleLetterAnswerRejection,
    toggleLetterAnswerObjection,
    finishLetterReview,
    nextLetterRound,
    restartLetterGame,
    rollSnakesDice,
    restartSnakesGame,
    rollBankDice,
    payBankJailBail,
    buyBankProperty,
    buildBankProperty,
    sellBankBuilding,
    toggleBankMortgage,
    proposeBankTrade,
    respondBankTrade,
    cancelBankTrade,
    endBankTurn,
    declareBankBankruptcy,
    restartBankGame,
    rollLudoDice,
    moveLudoPiece,
    restartLudoGame,
    playDominoTile,
    drawDominoTile,
    passDominoTurn,
    startNextDominoRound,
    restartDominoGame,
    drawShayebCard,
    restartShayebGame,
    submitSpadesBid,
    playSpadesCard,
    startNextSpadesRound,
    restartSpadesGame,
    submitIkhdaahomBluff,
    advanceIkhdaahomToVoting,
    castIkhdaahomVote,
    revealIkhdaahomRound,
    nextIkhdaahomRound,
    restartIkhdaahomGame,
    submitMafiaNightAction,
    resolveMafiaNight,
    castMafiaDayVote,
    resolveMafiaDay,
    advanceMafiaToNextNight,
    restartMafiaGame,
    submitMeenElaqrabGuess,
    revealMeenElaqrabRound,
    nextMeenElaqrabRound,
    restartMeenElaqrabGame,
    revealWhoAmIHint,
    submitWhoAmIGuess,
    askWhoAmIQuestion,
    answerWhoAmIQuestion,
    endWhoAmITurn,
    nextWhoAmITurn,
    restartWhoAmIGame,
    placeMazadBid,
    passMazadBid,
    lockMazadBidding,
    submitMazadAnswer,
    finishMazadProving,
    toggleMazadAnswerRejection,
    finalizeMazadReview,
    nextMazadRound,
    restartMazadGame,
    submitTriviaAnswer,
    revealTriviaRound,
    nextTriviaRound,
    restartTriviaGame,
    pressBuzzer,
    submitBuzzerAnswer,
    resolveBuzzerTimeout,
    nextBuzzerRound,
    restartBuzzerGame,
    returnToLobby,
    kickPlayer,
    addBotPlayer,
    addDemoPlayer,
  } = useRoom();

  const [isMuted, setIsMuted] = useState(() => sound.isMuted());
  const [showFirebaseGuide, setShowFirebaseGuide] = useState(false);
  const [guideGameId, setGuideGameId] = useState<GameId | null>(null);

  const handleToggleMute = () => {
    const nextMuted = sound.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      sound.click();
    }
  };

  const activeScreen = !room ? 'home' : room.status === 'playing' ? 'game' : 'lobby';

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        inRoom={Boolean(room)}
        activeGameId={room?.selectedGameId ?? null}
        isMuted={isMuted}
        connectionStatus={connectionStatus}
        onOpenConnectionInfo={() => setShowFirebaseGuide(true)}
        onOpenGameGuide={(id) => setGuideGameId(id)}
        onToggleMute={handleToggleMute}
        onLeaveRoom={leaveRoom}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activeScreen === 'home' && (
            <HomeScreen
              key="home-screen"
              profile={profile}
              inviteCode={inviteCode}
              isBusy={isBusy}
              error={error}
              onNameChange={setPlayerName}
              onAvatarChange={setAvatarId}
              onCreateRoom={createRoom}
              onJoinRoom={joinRoom}
            />
          )}

          {activeScreen === 'lobby' && room && (
            <LobbyScreen
              key="lobby-screen"
              room={room}
              players={playersList}
              currentPlayerId={profile.id}
              isHost={isHost}
              mode={mode}
              error={error}
              onSelectGame={selectGame}
              onOpenGameGuide={(id) => setGuideGameId(id)}
              onUpdateBaraSettings={updateBaraSettings}
              onUpdateMeenSettings={updateMeenSettings}
              onUpdateDrawSettings={updateDrawSettings}
              onUpdateTelephoneSettings={updateTelephoneSettings}
              onUpdateWyrSettings={updateWyrSettings}
              onUpdateLetterSettings={updateLetterSettings}
              onUpdateSnakesSettings={updateSnakesSettings}
              onUpdateBankSettings={updateBankSettings}
              onUpdateDominoSettings={updateDominoSettings}
              onUpdateSpadesSettings={updateSpadesSettings}
              onUpdateIkhdaahomSettings={updateIkhdaahomSettings}
              onUpdateMafiaSettings={updateMafiaSettings}
              onUpdateMeenElaqrabSettings={updateMeenElaqrabSettings}
              onUpdateWhoAmISettings={updateWhoAmISettings}
              onUpdateMazadSettings={updateMazadSettings}
              onUpdateTriviaSettings={updateTriviaSettings}
              onUpdateBuzzerSettings={updateBuzzerSettings}
              onAddCustomWyrQuestion={addCustomWyrQuestion}
              onStartGame={startGame}
              onKickPlayer={kickPlayer}
              onAddBot={addBotPlayer}
              onAddDemoPlayer={addDemoPlayer}
            />
          )}

          {activeScreen === 'game' && room && (
            <GameStageScreen
              key="game-stage-screen"
              room={room}
              players={playersList}
              currentPlayerId={profile.id}
              isHost={isHost}
              mode={mode}
              error={error}
              onMarkBaraReady={markBaraReady}
              onBeginBaraDiscussion={beginBaraDiscussion}
              onBeginBaraVoting={beginBaraVoting}
              onCastBaraVote={castBaraVote}
              onFinalizeBaraVoting={finalizeBaraVoting}
              onSubmitBaraOutsiderGuess={submitBaraOutsiderGuess}
              onSimulateDemoBaraVotes={simulateDemoBaraVotes}
              onStartNextBaraRound={startNextBaraRound}
              onCastMeenVote={castMeenVote}
              onRevealMeenRound={revealMeenRound}
              onNextMeenRound={nextMeenRound}
              onRestartMeenGame={restartMeenGame}
              onSimulateDemoMeenVotes={simulateDemoMeenVotes}
              onAssignCodenamesPlayer={assignCodenamesPlayer}
              onShuffleCodenamesTeams={shuffleCodenamesTeams}
              onLaunchCodenamesBoard={launchCodenamesBoard}
              onSubmitCodenamesClue={submitCodenamesClue}
              onGuessCodenamesCard={guessCodenamesCard}
              onEndCodenamesTurn={endCodenamesTurn}
              onOpenCodenamesTeamSetup={openCodenamesTeamSetup}
              onSimulateDemoCodenamesStep={simulateDemoCodenamesStep}
              onChooseDrawWord={chooseDrawWord}
              onSyncDrawStrokes={syncDrawStrokes}
              onSubmitDrawGuess={submitDrawGuess}
              onEndDrawTurn={endDrawTurn}
              onNextDrawTurn={nextDrawTurn}
              onRestartDrawGame={restartDrawGame}
              onSimulateDemoDrawAction={simulateDemoDrawAction}
              onSubmitTelephoneText={submitTelephoneText}
              onSubmitTelephoneDrawing={submitTelephoneDrawing}
              onAdvanceTelephoneStep={advanceTelephoneStep}
              onSetTelephoneGalleryChain={setTelephoneGalleryChain}
              onVoteTelephoneAward={voteTelephoneAward}
              onRevealTelephoneAwards={revealTelephoneAwards}
              onStartNextTelephoneRound={startNextTelephoneRound}
              onSimulateDemoTelephoneStep={simulateDemoTelephoneStep}
              onCastWyrVote={castWyrVote}
              onRevealWyrRound={revealWyrRound}
              onNextWyrRound={nextWyrRound}
              onRestartWyrGame={restartWyrGame}
              onAddCustomWyrQuestion={addCustomWyrQuestion}
              onSubmitLetterAnswers={submitLetterAnswers}
              onEndLetterWriting={endLetterWriting}
              onSetLetterReviewCategory={setLetterReviewCategory}
              onToggleLetterRejection={toggleLetterAnswerRejection}
              onToggleLetterObjection={toggleLetterAnswerObjection}
              onFinishLetterReview={finishLetterReview}
              onNextLetterRound={nextLetterRound}
              onRestartLetterGame={restartLetterGame}
              onRollSnakesDice={rollSnakesDice}
              onRestartSnakesGame={restartSnakesGame}
              onRollBankDice={rollBankDice}
              onPayBankJailBail={payBankJailBail}
              onBuyBankProperty={buyBankProperty}
              onBuildBankProperty={buildBankProperty}
              onSellBankBuilding={sellBankBuilding}
              onToggleBankMortgage={toggleBankMortgage}
              onProposeBankTrade={proposeBankTrade}
              onRespondBankTrade={respondBankTrade}
              onCancelBankTrade={cancelBankTrade}
              onEndBankTurn={endBankTurn}
              onDeclareBankBankruptcy={declareBankBankruptcy}
              onRestartBankGame={restartBankGame}
              onRollLudoDice={rollLudoDice}
              onMoveLudoPiece={moveLudoPiece}
              onRestartLudoGame={restartLudoGame}
              onPlayDominoTile={playDominoTile}
              onDrawDominoTile={drawDominoTile}
              onPassDominoTurn={passDominoTurn}
              onNextDominoRound={startNextDominoRound}
              onRestartDominoGame={restartDominoGame}
              onDrawShayebCard={drawShayebCard}
              onRestartShayebGame={restartShayebGame}
              onSubmitSpadesBid={submitSpadesBid}
              onPlaySpadesCard={playSpadesCard}
              onNextSpadesRound={startNextSpadesRound}
              onRestartSpadesGame={restartSpadesGame}
              onSubmitIkhdaahomBluff={submitIkhdaahomBluff}
              onAdvanceIkhdaahomToVoting={advanceIkhdaahomToVoting}
              onCastIkhdaahomVote={castIkhdaahomVote}
              onRevealIkhdaahomRound={revealIkhdaahomRound}
              onNextIkhdaahomRound={nextIkhdaahomRound}
              onRestartIkhdaahomGame={restartIkhdaahomGame}
              onSubmitMafiaNightAction={submitMafiaNightAction}
              onResolveMafiaNight={resolveMafiaNight}
              onCastMafiaDayVote={castMafiaDayVote}
              onResolveMafiaDay={resolveMafiaDay}
              onAdvanceMafiaToNextNight={advanceMafiaToNextNight}
              onRestartMafiaGame={restartMafiaGame}
              onSubmitMeenElaqrabGuess={submitMeenElaqrabGuess}
              onRevealMeenElaqrabRound={revealMeenElaqrabRound}
              onNextMeenElaqrabRound={nextMeenElaqrabRound}
              onRestartMeenElaqrabGame={restartMeenElaqrabGame}
              onRevealWhoAmIHint={revealWhoAmIHint}
              onSubmitWhoAmIGuess={submitWhoAmIGuess}
              onAskWhoAmIQuestion={askWhoAmIQuestion}
              onAnswerWhoAmIQuestion={answerWhoAmIQuestion}
              onEndWhoAmITurn={endWhoAmITurn}
              onNextWhoAmITurn={nextWhoAmITurn}
              onRestartWhoAmIGame={restartWhoAmIGame}
              onPlaceMazadBid={placeMazadBid}
              onPassMazadBid={passMazadBid}
              onLockMazadBidding={lockMazadBidding}
              onSubmitMazadAnswer={submitMazadAnswer}
              onFinishMazadProving={finishMazadProving}
              onToggleMazadAnswerRejection={toggleMazadAnswerRejection}
              onFinalizeMazadReview={finalizeMazadReview}
              onNextMazadRound={nextMazadRound}
              onRestartMazadGame={restartMazadGame}
              onSubmitTriviaAnswer={submitTriviaAnswer}
              onRevealTriviaRound={revealTriviaRound}
              onNextTriviaRound={nextTriviaRound}
              onRestartTriviaGame={restartTriviaGame}
              onPressBuzzer={pressBuzzer}
              onSubmitBuzzerAnswer={submitBuzzerAnswer}
              onResolveBuzzerTimeout={resolveBuzzerTimeout}
              onNextBuzzerRound={nextBuzzerRound}
              onRestartBuzzerGame={restartBuzzerGame}
              onReturnToLobby={returnToLobby}
            />
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/[0.06] mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>لمّتنا — ألعاب جماعية عربية أونلاين</span>
          <button
            type="button"
            onClick={() => setShowFirebaseGuide(true)}
            className="text-slate-400 hover:text-amber-300 transition-colors underline-offset-4 hover:underline cursor-pointer"
          >
            إعدادات الربط بـ Firebase Realtime Database
          </button>
        </div>
      </footer>

      <GameGuideModal
        gameId={guideGameId}
        onSelectGuideGame={(id) => setGuideGameId(id)}
        onClose={() => setGuideGameId(null)}
      />

      <FirebaseSetupModal
        isOpen={showFirebaseGuide}
        mode={mode}
        connectionStatus={connectionStatus}
        onClose={() => setShowFirebaseGuide(false)}
      />
    </div>
  );
}
