import { ArrowRight } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { getBaraCategoryLabel } from '../../data/baraWords';
import type { BaraPhase, ConnectionMode, Player, RoomState } from '../../types/game';
import { BaraDiscussion } from './BaraDiscussion';
import { BaraOutsiderGuess } from './BaraOutsiderGuess';
import { BaraResults } from './BaraResults';
import { BaraRoleReveal } from './BaraRoleReveal';
import { BaraVoting } from './BaraVoting';

interface BaraElSalfaGameProps {
  room: RoomState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  onMarkReady: () => void;
  onBeginDiscussion: () => void;
  onBeginVoting: () => void;
  onCastVote: (targetPlayerId: string) => void;
  onFinalizeVoting: () => void;
  onSubmitOutsiderGuess: (word: string) => void;
  onSimulateDemoVotes?: () => void;
  onNextRound: () => void;
  onReturnToLobby: () => void;
}

const PHASE_STEPS: { id: BaraPhase; label: string }[] = [
  { id: 'role-reveal', label: '١. الأدوار' },
  { id: 'discussion', label: '٢. النقاش' },
  { id: 'voting', label: '٣. التصويت' },
  { id: 'results', label: '٤. النتيجة' },
];

function getStepIndex(phase: BaraPhase): number {
  if (phase === 'role-reveal') return 0;
  if (phase === 'discussion') return 1;
  if (phase === 'voting' || phase === 'outsider-guess') return 2;
  return 3;
}

export function BaraElSalfaGame({
  room,
  players,
  currentPlayerId,
  isHost,
  mode,
  onMarkReady,
  onBeginDiscussion,
  onBeginVoting,
  onCastVote,
  onFinalizeVoting,
  onSubmitOutsiderGuess,
  onSimulateDemoVotes,
  onNextRound,
  onReturnToLobby,
}: BaraElSalfaGameProps) {
  const game = room.baraGame;
  if (!game) return null;

  const activeStepIndex = getStepIndex(game.phase);
  const categoryLabel = getBaraCategoryLabel(game.categoryId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6">
      {/* Compact Game Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.07]">
        <div className="flex items-center justify-between md:justify-start gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
              <span>غرفة {room.code}</span>
              <span aria-hidden="true">·</span>
              <span>الجولة {game.roundNumber}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">{categoryLabel}</span>
            </div>
            <h1 className="font-display font-extrabold text-2xl text-white">
              برا السالفة
            </h1>
          </div>

          {isHost && game.phase !== 'results' && (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="md:hidden min-h-[40px] px-3 rounded-xl bg-[#161F33] border border-white/10 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>للوبي</span>
            </button>
          )}
        </div>

        {/* Clean Unboxed Phase Stepper */}
        <div className="flex items-center justify-between md:justify-end gap-4">
          <nav aria-label="مراحل اللعبة" className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm overflow-x-auto">
            {PHASE_STEPS.map((step, idx) => {
              const isCurrent = idx === activeStepIndex;
              const isPast = idx < activeStepIndex;
              return (
                <span
                  key={step.id}
                  className={`whitespace-nowrap shrink-0 transition-colors ${
                    isCurrent
                      ? 'text-amber-300 font-display font-bold'
                      : isPast
                        ? 'text-slate-300'
                        : 'text-slate-500'
                  }`}
                >
                  {step.label}
                </span>
              );
            })}
          </nav>

          {isHost && game.phase !== 'results' && (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="hidden md:inline-flex min-h-[40px] px-3.5 rounded-xl bg-[#161F33] border border-white/10 hover:border-white/25 text-xs font-semibold text-slate-300 hover:text-white items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>رجوع للوبي</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Phase Content */}
      <AnimatePresence mode="wait">
        {game.phase === 'role-reveal' && (
          <BaraRoleReveal
            key={`reveal-${game.roundNumber}`}
            game={game}
            players={players}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            onMarkReady={onMarkReady}
            onBeginDiscussion={onBeginDiscussion}
          />
        )}

        {game.phase === 'discussion' && (
          <BaraDiscussion
            key={`discussion-${game.roundNumber}`}
            game={game}
            players={players}
            hostId={room.hostId}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            onBeginVoting={onBeginVoting}
          />
        )}

        {game.phase === 'voting' && (
          <BaraVoting
            key={`voting-${game.roundNumber}`}
            game={game}
            players={players}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            mode={mode}
            onCastVote={onCastVote}
            onFinalizeVoting={onFinalizeVoting}
            onSimulateDemoVotes={onSimulateDemoVotes}
          />
        )}

        {game.phase === 'outsider-guess' && (
          <BaraOutsiderGuess
            key={`guess-${game.roundNumber}`}
            game={game}
            players={players}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            onSubmitGuess={onSubmitOutsiderGuess}
          />
        )}

        {game.phase === 'results' && (
          <BaraResults
            key={`results-${game.roundNumber}`}
            game={game}
            players={players}
            hostId={room.hostId}
            scores={room.scores ?? {}}
            isHost={isHost}
            onNextRound={onNextRound}
            onReturnToLobby={onReturnToLobby}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
