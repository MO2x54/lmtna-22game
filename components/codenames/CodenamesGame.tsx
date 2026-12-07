import { AnimatePresence } from 'motion/react';
import type {
  CodenamesRole,
  CodenamesTeam,
  ConnectionMode,
  Player,
  RoomState,
} from '../../types/game';
import { CodenamesBoard } from './CodenamesBoard';
import { CodenamesResults } from './CodenamesResults';
import { CodenamesTeamSetup } from './CodenamesTeamSetup';

interface CodenamesGameProps {
  room: RoomState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  error: string | null;
  onAssignPlayer: (
    targetPlayerId: string,
    team: CodenamesTeam,
    role: CodenamesRole,
  ) => void;
  onShuffleTeams: () => void;
  onLaunchBoard: () => void;
  onSubmitClue: (word: string, count: number) => void;
  onGuessCard: (cardIndex: number) => void;
  onEndTurn: () => void;
  onEditTeams: () => void;
  onSimulateDemoStep?: () => void;
  onReturnToLobby: () => void;
}

export function CodenamesGame({
  room,
  players,
  currentPlayerId,
  isHost,
  mode,
  error,
  onAssignPlayer,
  onShuffleTeams,
  onLaunchBoard,
  onSubmitClue,
  onGuessCard,
  onEndTurn,
  onEditTeams,
  onSimulateDemoStep,
  onReturnToLobby,
}: CodenamesGameProps) {
  const game = room.codenamesGame;
  if (!game) return null;

  const phaseLabel =
    game.phase === 'team-setup'
      ? 'تجهيز الفرق'
      : game.phase === 'playing'
        ? `الجولة ${game.roundNumber} · قيد اللعب`
        : `الجولة ${game.roundNumber} · النتيجة`;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      {/* Compact Game Top Bar */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
            <span>غرفة {room.code}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">{phaseLabel}</span>
          </div>
          <h1 className="font-display font-extrabold text-2xl text-white">
            كود نيمز
          </h1>
        </div>
      </div>

      {/* Active Phase Content */}
      <AnimatePresence mode="wait">
        {game.phase === 'team-setup' && (
          <CodenamesTeamSetup
            key="codenames-setup"
            game={game}
            players={players}
            hostId={room.hostId}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            error={error}
            onAssignPlayer={onAssignPlayer}
            onShuffleTeams={onShuffleTeams}
            onLaunchBoard={onLaunchBoard}
          />
        )}

        {game.phase === 'playing' && (
          <CodenamesBoard
            key={`codenames-board-${game.roundNumber}`}
            game={game}
            players={room.players}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            mode={mode}
            error={error}
            onSubmitClue={onSubmitClue}
            onGuessCard={onGuessCard}
            onEndTurn={onEndTurn}
            onSimulateDemoStep={onSimulateDemoStep}
          />
        )}

        {game.phase === 'finished' && (
          <CodenamesResults
            key={`codenames-results-${game.roundNumber}`}
            game={game}
            players={players}
            isHost={isHost}
            onNewRound={onLaunchBoard}
            onEditTeams={onEditTeams}
            onReturnToLobby={onReturnToLobby}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
