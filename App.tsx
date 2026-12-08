import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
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
    isRestoringSession,
    isReconnecting,
    profile,
    room,
    playersList,
    isHost,
    inviteCode,
    isBusy,
    isGeneratingQuestions,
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
    updateFlagsSettings,
    updateProverbsSettings,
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
    skipMeenRound,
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
    stopLetterBus,
    setLetterReviewCategory,
    toggleLetterAnswerRejection,
    toggleLetterAnswerDuplicate,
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
    dropShayebPair,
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
    sendWhoAmIChatMessage,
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
    reviewBuzzerAttempt,
    nextBuzzerRound,
    restartBuzzerGame,
    submitFlagsAnswer,
    revealFlagsRound,
    adjustFlagsPlayerScore,
    nextFlagsRound,
    restartFlagsGame,
    submitProverbsAnswer,
    revealProverbsRound,
    adjustProverbsPlayerScore,
    nextProverbsRound,
    restartProverbsGame,
    returnToLobby,
    kickPlayer,
    updatePlayerAvatar,
    updateTimerEnabled,
    updateUseAiQuestions,
    resetScores,
    addBotPlayer,
  } = useRoom();

  const [isMuted, setIsMuted] = useState(() => sound.isMuted());
  const [guideGameId, setGuideGameId] = useState<GameId | null>(null);

  const handleToggleMute = () => {
    const nextMuted = sound.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      sound.click();
    }
  };

  const activeScreen =
    isRestoringSession && !room
      ? 'restoring'
      : !room
        ? 'home'
        : room.status === 'playing'
          ? 'game'
          : 'lobby';

  return (
    <div className="min-h-svh flex flex-col">
      <Header
        inRoom={Boolean(room) || isRestoringSession}
        activeGameId={room?.selectedGameId ?? null}
        isMuted={isMuted}
        connectionStatus={connectionStatus}
        isReconnecting={isReconnecting}
        onOpenGameGuide={(id) => setGuideGameId(id)}
        onToggleMute={handleToggleMute}
        onLeaveRoom={leaveRoom}
      />

      <main className="flex-1 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <AnimatePresence mode="wait">
          {activeScreen === 'restoring' && (
            <div
              key="restoring-session"
              className="max-w-md mx-auto px-4 py-20 flex flex-col items-center justify-center gap-3 text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <p className="font-display font-bold text-base text-white">
                جاري استعادة جلستك في الغرفة...
              </p>
              <p className="text-xs text-slate-400">
                يتم إرجاع مكانك وحالتك تلقائياً دون فقدان أي تقدم
              </p>
            </div>
          )}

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
              onUpdateFlagsSettings={updateFlagsSettings}
              onUpdateProverbsSettings={updateProverbsSettings}
              onAddCustomWyrQuestion={addCustomWyrQuestion}
              onStartGame={startGame}
              isGeneratingQuestions={isGeneratingQuestions}
              onKickPlayer={kickPlayer}
              onUpdatePlayerAvatar={updatePlayerAvatar}
              onUpdateTimerEnabled={updateTimerEnabled}
              onToggleUseAiQuestions={updateUseAiQuestions}
              onResetScores={resetScores}
              onAddBot={addBotPlayer}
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
              isGeneratingQuestions={isGeneratingQuestions}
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
              onSkipMeenRound={skipMeenRound}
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
              onStopLetterBus={stopLetterBus}
              onSetLetterReviewCategory={setLetterReviewCategory}
              onToggleLetterRejection={toggleLetterAnswerRejection}
              onToggleLetterDuplicate={toggleLetterAnswerDuplicate}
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
              onDropShayebPair={dropShayebPair}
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
              onSendWhoAmIChatMessage={sendWhoAmIChatMessage}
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
              onReviewBuzzerAttempt={reviewBuzzerAttempt}
              onNextBuzzerRound={nextBuzzerRound}
              onRestartBuzzerGame={restartBuzzerGame}
              onSubmitFlagsAnswer={submitFlagsAnswer}
              onRevealFlagsRound={revealFlagsRound}
              onAdjustFlagsScore={adjustFlagsPlayerScore}
              onNextFlagsRound={nextFlagsRound}
              onRestartFlagsGame={restartFlagsGame}
              onSubmitProverbsAnswer={submitProverbsAnswer}
              onRevealProverbsRound={revealProverbsRound}
              onAdjustProverbsScore={adjustProverbsPlayerScore}
              onNextProverbsRound={nextProverbsRound}
              onRestartProverbsGame={restartProverbsGame}
              onReturnToLobby={returnToLobby}
              onKickPlayer={kickPlayer}
            />
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/[0.06] mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center justify-center text-xs text-slate-400">
          <span>لمّتنا — ألعاب جماعية عربية أونلاين</span>
        </div>
      </footer>

      <GameGuideModal
        gameId={guideGameId}
        onSelectGuideGame={(id) => setGuideGameId(id)}
        onClose={() => setGuideGameId(null)}
      />
    </div>
  );
}
