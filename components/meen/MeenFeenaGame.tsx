import { ArrowRight } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { getMeenCategoryLabel } from '../../data/meenQuestions';
import type { ConnectionMode, Player, RoomState } from '../../types/game';
import { MeenFinalScoreboard } from './MeenFinalScoreboard';
import { MeenRoundResults } from './MeenRoundResults';
import { MeenVoting } from './MeenVoting';

interface MeenFeenaGameProps {
  room: RoomState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  onCastVote: (targetPlayerId: string) => void;
  onRevealRound: () => void;
  onNextRound: () => void;
  onPlayAgain: () => void;
  onSimulateDemoVotes?: () => void;
  onReturnToLobby: () => void;
}

export function MeenFeenaGame({
  room,
  players,
  currentPlayerId,
  isHost,
  mode,
  onCastVote,
  onRevealRound,
  onNextRound,
  onPlayAgain,
  onSimulateDemoVotes,
  onReturnToLobby,
}: MeenFeenaGameProps) {
  const game = room.meenGame;
  if (!game) return null;

  const categoryLabel = getMeenCategoryLabel(game.category);
  const progressPercent =
    game.phase === 'final-results'
      ? 100
      : Math.round((game.roundNumber / game.totalRounds) * 100);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6">
      {/* Compact Game Top Bar */}
      <div className="space-y-3 pb-4 border-b border-white/[0.07]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
              <span>غرفة {room.code}</span>
              <span aria-hidden="true">·</span>
              <span>
                الجولة {game.roundNumber} من {game.totalRounds}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">{categoryLabel}</span>
            </div>
            <h1 className="font-display font-extrabold text-2xl text-white">
              مين فينا؟
            </h1>
          </div>

          {isHost && game.phase !== 'final-results' && (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#161F33] border border-white/10 hover:border-white/25 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>رجوع للوبي</span>
            </button>
          )}
        </div>

        {/* Slim Match Progress Track */}
        <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-amber-400 transition-transform duration-300 origin-right"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>
      </div>

      {/* Active Phase Content */}
      <AnimatePresence mode="wait">
        {game.phase === 'voting' && (
          <MeenVoting
            key={`meen-vote-${game.roundNumber}`}
            game={game}
            players={players}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            mode={mode}
            onCastVote={onCastVote}
            onRevealRound={onRevealRound}
            onSimulateDemoVotes={onSimulateDemoVotes}
          />
        )}

        {game.phase === 'round-results' && (
          <MeenRoundResults
            key={`meen-result-${game.roundNumber}`}
            game={game}
            players={players}
            hostId={room.hostId}
            isHost={isHost}
            onNextRound={onNextRound}
          />
        )}

        {game.phase === 'final-results' && (
          <MeenFinalScoreboard
            key="meen-final"
            game={game}
            players={players}
            hostId={room.hostId}
            isHost={isHost}
            onPlayAgain={onPlayAgain}
            onReturnToLobby={onReturnToLobby}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
