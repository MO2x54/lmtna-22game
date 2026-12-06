import { useEffect } from 'react';
import {
  ArrowRight,
  Check,
  RotateCcw,
  Shield,
  Skull,
  Trophy,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getTeamLabel } from '../../lib/codenamesEngine';
import { sound } from '../../lib/sound';
import type { CodenamesCard, CodenamesGameState, Player } from '../../types/game';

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
      return 'محايد';
    case 'assassin':
      return 'قاتلة';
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
  useEffect(() => {
    sound.victory();
  }, []);

  const winnerIsRed = game.winnerTeam === 'red';
  const winnerLabel = game.winnerTeam ? getTeamLabel(game.winnerTeam) : 'الفريق الفائز';
  const winningMembers = players.filter(
    (p) => game.assignments[p.id]?.team === game.winnerTeam,
  );

  const redFound = game.redTotal - game.redRemaining;
  const blueFound = game.blueTotal - game.blueRemaining;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 sm:space-y-8"
    >
      {/* Winner Celebration Card */}
      <section
        className={`rounded-3xl bg-[#161F33] border p-6 sm:p-8 text-center space-y-5 ${
          winnerIsRed ? 'border-rose-400/50' : 'border-sky-400/50'
        }`}
      >
        <div
          className={`inline-flex items-center gap-2 text-xs sm:text-sm font-bold ${
            winnerIsRed ? 'text-rose-300' : 'text-sky-300'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>نهاية الجولة {game.roundNumber}</span>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          className="space-y-2.5"
        >
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
            فاز{' '}
            <span className={winnerIsRed ? 'text-rose-300' : 'text-sky-300'}>
              {winnerLabel}
            </span>
            !
          </h2>

          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            {game.winReason === 'assassin'
              ? `تم كشف الكلمة القاتلة «${game.assassinWord ?? ''}» من قِبل الفريق المنافس، مما منح الفوز الفوري لـ ${winnerLabel}.`
              : `نجح ${winnerLabel} في كشف جميع كلماته السرية على اللوحة أولاً!`}
          </p>
        </motion.div>

        {/* Winning Team Members */}
        {winningMembers.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {winningMembers.map((member) => {
              const avatar = getAvatarById(member.avatarId);
              return (
                <div
                  key={member.id}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#0E1525] border border-white/10"
                >
                  <span className="text-xl" aria-hidden="true">
                    {avatar.emoji}
                  </span>
                  <span className="font-display font-bold text-sm text-white">
                    {member.name}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Match Stats Strip */}
        <div className="grid grid-cols-3 divide-x divide-x-reverse divide-white/[0.08] rounded-2xl bg-[#0E1525] border border-white/[0.07] max-w-xl mx-auto tabular-nums">
          <div className="p-3.5">
            <p className="text-xs text-rose-300 font-semibold">الفريق الأحمر</p>
            <p className="font-mono text-xl font-bold text-white mt-0.5">
              {redFound} / {game.redTotal}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-xs text-sky-300 font-semibold">الفريق الأزرق</p>
            <p className="font-mono text-xl font-bold text-white mt-0.5">
              {blueFound} / {game.blueTotal}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-xs text-amber-300 font-semibold">التلميحات</p>
            <p className="font-mono text-xl font-bold text-white mt-0.5">
              {game.clueHistory.length}
            </p>
          </div>
        </div>
      </section>

      {/* Full Revealed 5x5 Board Recap */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <span>الخريطة الكاملة للوحة</span>
          </h3>
          <span className="text-xs text-slate-400">جميع البطاقات الـ ٢٥</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {game.board.map((card) => {
            let style = 'bg-stone-600/60 border border-stone-400/35 text-stone-100';
            if (card.color === 'red') {
              style = 'bg-rose-600/80 border border-rose-300/60 text-white';
            } else if (card.color === 'blue') {
              style = 'bg-sky-600/80 border border-sky-300/60 text-white';
            } else if (card.color === 'assassin') {
              style = 'bg-zinc-950 border-2 border-zinc-400 text-white';
            }

            return (
              <div
                key={card.index}
                className={`min-h-[58px] sm:min-h-[72px] p-1.5 sm:p-2.5 rounded-xl flex flex-col items-center justify-center text-center ${style} ${
                  card.revealed ? '' : 'opacity-65'
                }`}
              >
                <span className="font-display font-bold text-[11px] sm:text-sm leading-tight">
                  {card.word}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] opacity-90">
                  {card.color === 'assassin' ? (
                    <Skull className="w-3 h-3" />
                  ) : card.revealed ? (
                    <Check className="w-3 h-3" />
                  ) : null}
                  <span>{getCardLabel(card.color)}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {isHost ? (
          <>
            <p className="text-sm text-slate-300">
              جاهزين لجولة جديدة بـ ٢٥ كلمة عربية جديدة؟
            </p>
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onNewRound}
                className="flex-1 sm:flex-initial min-h-[50px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>جولة جديدة</span>
              </motion.button>

              <button
                type="button"
                onClick={onEditTeams}
                className="flex-1 sm:flex-initial min-h-[50px] px-4 rounded-2xl bg-[#0E1525] border border-white/15 hover:border-white/30 text-slate-100 font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-4 h-4 text-amber-400" />
                <span>تعديل الفرق</span>
              </button>

              <button
                type="button"
                onClick={onReturnToLobby}
                className="flex-1 sm:flex-initial min-h-[50px] px-4 rounded-2xl bg-[#0E1525] border border-white/15 hover:border-white/30 text-slate-100 font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>الرجوع للوبي</span>
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-400 text-center w-full">
            بانتظار صاحب الغرفة لبدء جولة جديدة أو الرجوع للوبي...
          </p>
        )}
      </section>
    </motion.div>
  );
}
