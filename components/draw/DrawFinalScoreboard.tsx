import { useEffect } from 'react';
import { ArrowRight, Crown, RotateCcw, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { sound } from '../../lib/sound';
import type { DrawGameState, Player } from '../../types/game';

interface DrawFinalScoreboardProps {
  game: DrawGameState;
  players: Player[];
  isHost: boolean;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

export function DrawFinalScoreboard({
  game,
  players,
  isHost,
  onPlayAgain,
  onReturnToLobby,
}: DrawFinalScoreboardProps) {
  useEffect(() => {
    sound.victory();
  }, []);

  const rankedPlayers = [...players].sort((a, b) => {
    const scoreDiff = (game.matchScores[b.id] ?? 0) - (game.matchScores[a.id] ?? 0);
    if (scoreDiff !== 0) return scoreDiff;
    return (
      (game.correctGuessesCount[b.id] ?? 0) - (game.correctGuessesCount[a.id] ?? 0)
    );
  });

  const topScore = rankedPlayers[0] ? game.matchScores[rankedPlayers[0].id] ?? 0 : 0;
  const champions = rankedPlayers.filter(
    (p) => (game.matchScores[p.id] ?? 0) === topScore && topScore > 0,
  );

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-3xl mx-auto rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 sm:p-8 space-y-7"
    >
      {/* Champion Celebration Header */}
      <div className="text-center space-y-3">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
          <Trophy className="w-8 h-8" />
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-amber-300">النتيجة النهائية · رسم وتخمين</p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
            {champions.length === 1
              ? `البطل: ${champions[0].name}!`
              : champions.length > 1
                ? `تعادل في الصدارة: ${champions.map((c) => c.name).join(' و ')}`
                : 'انتهت اللعبة!'}
          </h2>
          {topScore > 0 && (
            <p className="text-sm text-slate-300 tabular-nums">
              أعلى رصيد في المباراة: <strong className="text-amber-300">{topScore}</strong> نقطة
            </p>
          )}
        </div>
      </div>

      {/* Ranked Leaderboard */}
      <div className="space-y-2.5">
        <h3 className="font-display font-bold text-base text-white">ترتيب اللاعبين</h3>

        <ul className="divide-y divide-white/[0.06]">
          {rankedPlayers.map((player, index) => {
            const avatar = getAvatarById(player.avatarId);
            const score = game.matchScores[player.id] ?? 0;
            const correctCount = game.correctGuessesCount[player.id] ?? 0;
            const isChampion = topScore > 0 && score === topScore;

            return (
              <li
                key={player.id}
                className={`py-3.5 px-3 first:rounded-t-2xl last:rounded-b-2xl flex items-center justify-between gap-3 ${
                  isChampion ? 'bg-amber-400/[0.07]' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 text-center font-mono font-bold text-base tabular-nums shrink-0 ${
                      index === 0
                        ? 'text-amber-300'
                        : index === 1
                          ? 'text-slate-200'
                          : index === 2
                            ? 'text-amber-500/90'
                            : 'text-slate-500'
                    }`}
                  >
                    #{index + 1}
                  </span>

                  <div
                    className={`w-11 h-11 rounded-2xl ${avatar.bgClass} border border-white/10 flex items-center justify-center text-xl shrink-0 select-none`}
                    aria-hidden="true"
                  >
                    {avatar.emoji}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-base text-white truncate">
                        {player.name}
                      </span>
                      {isChampion && (
                        <Crown
                          className="w-4 h-4 text-amber-400 shrink-0"
                          aria-label="المركز الأول"
                        />
                      )}
                    </div>
                    <p className="text-xs text-slate-400 tabular-nums">
                      تخمينات صحيحة: {correctCount}
                    </p>
                  </div>
                </div>

                <div className="text-left shrink-0 tabular-nums">
                  <span className="font-mono font-extrabold text-xl text-amber-300">
                    {score}
                  </span>
                  <span className="text-xs text-slate-400 mr-1">نقطة</span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Host Actions */}
      <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3">
        {isHost ? (
          <>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onPlayAgain}
              className="w-full sm:w-auto flex-1 min-h-[52px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-base inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>لعب مرة أخرى</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onReturnToLobby}
              className="w-full sm:w-auto min-h-[52px] px-6 rounded-2xl bg-[#0E1525] border border-white/10 hover:border-white/25 text-slate-200 font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الرجوع للوبي</span>
            </motion.button>
          </>
        ) : (
          <p className="w-full text-center text-sm text-slate-400">
            يمكن لصاحب الغرفة بدء لعبة جديدة أو العودة إلى اللوبي.
          </p>
        )}
      </div>
    </motion.section>
  );
}
