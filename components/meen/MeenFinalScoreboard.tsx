import { useEffect } from 'react';
import { ArrowRight, Award, Crown, RotateCcw, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getMostVotedTitle } from '../../data/meenQuestions';
import { sound } from '../../lib/sound';
import type { MeenGameState, Player } from '../../types/game';

interface MeenFinalScoreboardProps {
  game: MeenGameState;
  players: Player[];
  hostId: string;
  isHost: boolean;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

export function MeenFinalScoreboard({
  game,
  players,
  hostId,
  isHost,
  onPlayAgain,
  onReturnToLobby,
}: MeenFinalScoreboardProps) {
  useEffect(() => {
    sound.victory();
  }, []);

  const ranked = [...players].sort((a, b) => {
    const scoreDiff = (game.matchScores[b.id] ?? 0) - (game.matchScores[a.id] ?? 0);
    if (scoreDiff !== 0) return scoreDiff;
    return (
      (game.totalVotesReceived[b.id] ?? 0) - (game.totalVotesReceived[a.id] ?? 0)
    );
  });

  const topVotes = ranked.length > 0 ? game.totalVotesReceived[ranked[0].id] ?? 0 : 0;
  const champions =
    topVotes > 0
      ? ranked.filter((p) => (game.totalVotesReceived[p.id] ?? 0) === topVotes)
      : [];
  const winnerTitle = getMostVotedTitle(game.category);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 sm:space-y-8"
    >
      {/* Grand Champion Spotlight */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 sm:p-9 text-center space-y-5">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
          <Trophy className="w-4 h-4" />
          <span>النتيجة النهائية · بعد {game.totalRounds} جولات</span>
        </div>

        {champions.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-center gap-6 pt-1">
              {champions.map((champ) => {
                const avatar = getAvatarById(champ.avatarId);
                return (
                  <div key={champ.id} className="flex flex-col items-center gap-3">
                    <div className="relative">
                      <div
                        className={`w-24 h-24 rounded-3xl ${avatar.bgClass} border-2 border-amber-400 flex items-center justify-center text-5xl shadow-xl shadow-amber-500/15`}
                        aria-hidden="true"
                      >
                        {avatar.emoji}
                      </div>
                      <div className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-amber-400 text-[#0D1321] flex items-center justify-center shadow-md">
                        <Crown className="w-5 h-5" />
                      </div>
                    </div>
                    <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
                      {champ.name}
                    </h2>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-2 text-base sm:text-lg font-display font-bold text-amber-300">
                <Award className="w-5 h-5" />
                <span>اللقب: {winnerTitle}</span>
              </p>
              <p className="text-sm text-slate-300 tabular-nums">
                حصل على {topVotes} {topVotes === 1 ? 'صوت' : 'أصوات'} خلال الجولات بإجمالي{' '}
                <strong className="text-white">
                  {game.matchScores[champions[0].id] ?? 0} نقطة
                </strong>
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-2 py-2">
            <h2 className="font-display font-extrabold text-3xl text-white">
              انتهت لعبة مين فينا!
            </h2>
            <p className="text-sm text-slate-400">
              ابدؤوا جولة جديدة وصوّتوا عشان نكتشف نجم اللمّة القادم.
            </p>
          </div>
        )}
      </section>

      {/* Complete Final Leaderboard */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg text-white">
            الترتيب النهائي للاعبين
          </h3>
          <span className="text-xs text-slate-400">الأصوات والنقاط</span>
        </div>

        <ol className="divide-y divide-white/[0.06]">
          {ranked.map((player, index) => {
            const avatar = getAvatarById(player.avatarId);
            const totalVotes = game.totalVotesReceived[player.id] ?? 0;
            const totalPoints = game.matchScores[player.id] ?? 0;
            const rankColor =
              index === 0
                ? 'text-amber-300'
                : index === 1
                  ? 'text-slate-200'
                  : index === 2
                    ? 'text-orange-300'
                    : 'text-slate-500';

            return (
              <li
                key={player.id}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono text-base font-bold w-7 text-center tabular-nums shrink-0 ${rankColor}`}
                  >
                    #{index + 1}
                  </span>
                  <div
                    className={`w-11 h-11 rounded-2xl ${avatar.bgClass} border border-white/10 flex items-center justify-center text-xl shrink-0`}
                    aria-hidden="true"
                  >
                    {avatar.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display font-bold text-base text-white truncate">
                        {player.name}
                      </span>
                      {player.id === hostId && (
                        <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {totalVotes} {totalVotes === 1 ? 'صوت' : 'أصوات'} طوال الجولات
                    </p>
                  </div>
                </div>

                <div className="text-left shrink-0 tabular-nums">
                  <span className="font-mono text-lg font-bold text-amber-300">
                    {totalPoints}
                  </span>
                  <span className="text-xs text-slate-400 mr-1">نقطة</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Bottom Replay / Lobby Bar */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {isHost ? (
          <>
            <p className="text-sm text-slate-300">
              حابين تكملوا بأسئلة جديدة ولا تجربوا لعبة تانية؟
            </p>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onPlayAgain}
                className="flex-1 sm:flex-initial min-h-[52px] px-7 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>لعب مرة أخرى</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onReturnToLobby}
                className="flex-1 sm:flex-initial min-h-[52px] px-5 rounded-2xl bg-[#0E1525] border border-white/15 hover:border-white/30 text-slate-100 font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>الرجوع للوبي</span>
              </motion.button>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-400 text-center w-full">
            بانتظار صاحب الغرفة لبدء لعبة جديدة أو الرجوع للوبي...
          </p>
        )}
      </section>
    </motion.div>
  );
}
