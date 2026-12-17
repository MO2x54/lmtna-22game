import {
  Check,
  Shield,
  Skull,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getTeamLabel } from '../../lib/codenamesEngine';
import type { CodenamesCard, CodenamesGameState, Player } from '../../types/game';
import { WinnerPodium, type PodiumEntry } from '../WinnerPodium';

interface CodenamesResultsProps {
  game: CodenamesGameState;
  players: Player[];
  isHost: boolean;
  onNewRound: () => void;
  onEditTeams: () => void;
  onReturnToLobby: () => void;
}

function getCardLabel(color: CodenamesCard['color']): string {
  switch (color) {
    case 'red':
      return 'أحمر';
    case 'blue':
      return 'أزرق';
    case 'neutral':
      return 'مارة أبرياء';
    case 'assassin':
      return 'قاتل';
  }
}

export function CodenamesResults({
  game,
  players,
  isHost,
  onNewRound,
  onEditTeams,
  onReturnToLobby,
}: CodenamesResultsProps) {
  const winnerLabel = game.winnerTeam ? getTeamLabel(game.winnerTeam) : 'الفريق الفائز';

  const redFound = game.redTotal - game.redRemaining;
  const blueFound = game.blueTotal - game.blueRemaining;

  const podiumEntries: PodiumEntry[] = players
    .filter((p) => Boolean(game.assignments[p.id]))
    .map((p) => {
      const assignment = game.assignments[p.id]!;
      const isWinnerTeam = assignment.team === game.winnerTeam;
      const found = assignment.team === 'red' ? redFound : blueFound;
      const total = assignment.team === 'red' ? game.redTotal : game.blueTotal;
      return {
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        isBot: p.isBot,
        score: (isWinnerTeam ? 1000 : 0) + found,
        scoreText: isWinnerTeam ? 'الفريق الفائز' : `${found} / ${total}`,
        subtitle: `${getTeamLabel(assignment.team)} · ${
          assignment.role === 'spymaster' ? 'قائد الشفرة' : 'مخمّن'
        }`,
      };
    });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 sm:space-y-8"
    >
      {/* Celebratory Podium */}
      <WinnerPodium
        title={`فاز ${winnerLabel}!`}
        subtitle={
          game.winReason === 'assassin'
            ? `تم كشف الكلمة القاتلة «${game.assassinWord ?? ''}» من قِبل الفريق المنافس، مما منح الفوز الفوري لـ ${winnerLabel}.`
            : `نجح ${winnerLabel} في كشف جميع كلماته السرية على اللوحة أولاً (الجولة ${game.roundNumber}).`
        }
        entries={podiumEntries}
        isHost={isHost}
        playAgainLabel="جولة جديدة"
        lobbyLabel="العودة للّوبي"
        onPlayAgain={onNewRound}
        onReturnToLobby={onReturnToLobby}
        extraContent={
          <div className="space-y-4">
            {/* Match Stats Strip */}
            <div className="grid grid-cols-3 divide-x divide-x-reverse divide-white/[0.08] rounded-2xl bg-[#16191F] border border-white/[0.08] max-w-xl mx-auto tabular-nums text-center">
              <div className="p-3.5">
                <p className="text-xs text-[#E07A82] font-semibold">الفريق الأحمر</p>
                <p className="font-mono text-xl font-bold text-[#ECEEF2] mt-0.5">
                  {redFound} / {game.redTotal}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-xs text-sky-300 font-semibold">الفريق الأزرق</p>
                <p className="font-mono text-xl font-bold text-[#ECEEF2] mt-0.5">
                  {blueFound} / {game.blueTotal}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-xs text-amber-300 font-semibold">التلميحات</p>
                <p className="font-mono text-xl font-bold text-[#ECEEF2] mt-0.5">
                  {game.clueHistory.length}
                </p>
              </div>
            </div>

            {isHost && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={onEditTeams}
                  className="min-h-[42px] px-4 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.12] hover:border-white/[0.2] text-[#ECEEF2] font-display font-bold text-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4 text-amber-400" />
                  <span>تعديل توزيع الفرق</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      {/* Full Revealed 5x5 Board Recap */}
      <section className="rounded-3xl bg-[#1B1E26] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg text-[#ECEEF2] flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <span>الخريطة الكاملة للوحة</span>
          </h3>
          <span className="text-xs text-[#8B93A2]">جميع البطاقات الـ ٢٥</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {game.board.map((card) => {
            let outer = 'bg-[#E8CEB0] border-[#F2DEC6]';
            let top = 'bg-[#DFC09C] text-[#5E4630]';
            let bar = 'bg-[#7A5E45] text-[#FAF7F2]';
            if (card.color === 'red') {
              outer = 'bg-[#D66855] border-[#E9A195]';
              top = 'bg-[#BE4A3A] text-white';
              bar = 'bg-[#78271D] text-[#FDF5F4]';
            } else if (card.color === 'blue') {
              outer = 'bg-[#3A9BCE] border-[#7DC4E6]';
              top = 'bg-[#227DB2] text-white';
              bar = 'bg-[#124B6E] text-[#F2F8FC]';
            } else if (card.color === 'assassin') {
              outer = 'bg-[#70757F] border-[#B4BAC6]';
              top = 'bg-[#434750] text-[#ECEEF2]';
              bar = 'bg-[#1F2228] text-[#ECEEF2]';
            }

            return (
              <div
                key={card.index}
                className={`min-h-[60px] sm:min-h-[76px] p-1 rounded-xl border-2 flex flex-col gap-0.5 text-center ${outer} ${
                  card.revealed ? '' : 'opacity-70'
                }`}
              >
                <div
                  className={`flex-1 rounded-t-md px-1 flex items-center justify-center gap-0.5 text-[9px] sm:text-[10px] font-bold ${top}`}
                >
                  {card.color === 'assassin' ? (
                    <Skull className="w-3 h-3 shrink-0" />
                  ) : card.revealed ? (
                    <Check className="w-3 h-3 shrink-0" />
                  ) : null}
                  <span className="truncate">{getCardLabel(card.color)}</span>
                </div>
                <div
                  className={`h-[52%] rounded-b-md px-1 flex items-center justify-center ${bar}`}
                >
                  <span className="font-display font-extrabold text-[11px] sm:text-sm leading-tight truncate">
                    {card.word}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
