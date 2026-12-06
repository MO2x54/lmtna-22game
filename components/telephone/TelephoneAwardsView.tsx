import { useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Award,
  Crown,
  Laugh,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { TELEPHONE_AWARD_POINTS } from '../../lib/telephoneEngine';
import { sound } from '../../lib/sound';
import type { Player, RoomState, TelephoneGameState } from '../../types/game';
import { DrawCanvas } from '../draw/DrawCanvas';

interface TelephoneAwardsViewProps {
  room: RoomState;
  game: TelephoneGameState;
  players: Player[];
  isHost: boolean;
  onNextRound: () => void;
  onReturnToLobby: () => void;
}

export function TelephoneAwardsView({
  room,
  game,
  players,
  isHost,
  onNextRound,
  onReturnToLobby,
}: TelephoneAwardsViewProps) {
  useEffect(() => {
    sound.victory();
  }, []);

  const awards = game.awardsResult;
  const hasMoreRounds = game.roundNumber < game.totalRounds;

  const funnyWinners = useMemo(() => {
    if (!awards) return [];
    return awards.funnyWinnerChainIds
      .map((chainId) => {
        const chain = game.chains[chainId];
        if (!chain) return null;
        const firstText = chain.entries.find((e) => e.type === 'write')?.text ?? '';
        const lastTextEntry = [...chain.entries]
          .reverse()
          .find((e) => e.type === 'guess' || e.type === 'write');
        return {
          chain,
          votes: awards.funnyVoteCounts[chainId] ?? 0,
          firstText,
          lastText: lastTextEntry?.text ?? firstText,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [awards, game.chains]);

  const drawingWinners = useMemo(() => {
    if (!awards) return [];
    return awards.bestDrawingWinnerKeys
      .map((key) => {
        const [chainId, stepStr] = key.split(':');
        const stepNum = Number(stepStr);
        const chain = game.chains[chainId];
        const entry = chain?.entries.find(
          (e) => e.stepIndex === stepNum && e.type === 'draw',
        );
        const promptBefore = chain?.entries.find(
          (e) => e.stepIndex === stepNum - 1,
        )?.text;
        if (!entry) return null;
        return {
          key,
          entry,
          promptBefore,
          votes: awards.bestDrawingVoteCounts[key] ?? 0,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [awards, game.chains]);

  const rankedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      const scoreDiff = (game.matchScores[b.id] ?? 0) - (game.matchScores[a.id] ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      return a.joinedAt - b.joinedAt;
    });
  }, [game.matchScores, players]);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="rounded-3xl bg-[#161F33] border border-amber-400/30 p-6 sm:p-8 text-center space-y-2.5">
        <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center mx-auto">
          <Trophy className="w-7 h-7" />
        </div>
        <p className="text-xs font-semibold text-amber-300 tabular-nums">
          {hasMoreRounds
            ? `نتائج الجولة ${game.roundNumber} من ${game.totalRounds}`
            : 'النتائج النهائية للعبة تليفون قديم'}
        </p>
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
          جوائز الجولة والترتيب
        </h2>
        <p className="text-sm text-slate-400">
          كل جائزة تمنح الفائز +{TELEPHONE_AWARD_POINTS} نقطة تضاف لرصيده في الغرفة.
        </p>
      </section>

      {/* Awards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Funniest Chain Award */}
        <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Laugh className="w-5 h-5 text-amber-400" />
              <span>جائزة أضحك سلسلة</span>
            </h3>
            <span className="text-xs font-bold text-amber-300 tabular-nums">
              +{TELEPHONE_AWARD_POINTS} نقطة
            </span>
          </div>

          {funnyWinners.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              لم تُسجل أصوات لأضحك سلسلة في هذه الجولة.
            </p>
          ) : (
            <div className="space-y-4">
              {funnyWinners.map(({ chain, votes, firstText, lastText }) => {
                const av = getAvatarById(chain.ownerAvatarId);
                return (
                  <div
                    key={chain.ownerId}
                    className="rounded-2xl bg-[#0E1525] border border-amber-400/25 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl ${av.bgClass} flex items-center justify-center text-xl shrink-0`}
                          aria-hidden="true"
                        >
                          {av.emoji}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-base text-white truncate">
                            سلسلة {chain.ownerName}
                          </p>
                          <p className="text-xs text-amber-300 tabular-nums">
                            {votes} {votes === 1 ? 'صوت' : 'أصوات'}
                          </p>
                        </div>
                      </div>
                      <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                    </div>

                    <div className="space-y-1.5 pt-2.5 border-t border-white/[0.07] text-sm">
                      <p className="text-slate-400">
                        بدأت بـ: <span className="text-slate-100 font-semibold">«{firstText}»</span>
                      </p>
                      {lastText && lastText !== firstText && (
                        <p className="text-slate-400">
                          انتهت بـ:{' '}
                          <span className="text-amber-200 font-semibold">«{lastText}»</span>
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Best Drawing Award */}
        <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-400" />
              <span>جائزة أدق رسمة</span>
            </h3>
            <span className="text-xs font-bold text-emerald-300 tabular-nums">
              +{TELEPHONE_AWARD_POINTS} نقطة
            </span>
          </div>

          {drawingWinners.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              لم تُسجل أصوات لأدق رسمة في هذه الجولة.
            </p>
          ) : (
            <div className="space-y-4">
              {drawingWinners.map(({ key, entry, promptBefore, votes }) => {
                const av = getAvatarById(entry.authorAvatarId);
                return (
                  <div
                    key={key}
                    className="rounded-2xl bg-[#0E1525] border border-emerald-400/25 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl ${av.bgClass} flex items-center justify-center text-xl shrink-0`}
                          aria-hidden="true"
                        >
                          {av.emoji}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-bold text-base text-white truncate">
                            {entry.authorName}
                          </p>
                          <p className="text-xs text-emerald-300 tabular-nums">
                            {votes} {votes === 1 ? 'صوت' : 'أصوات'}
                            {promptBefore ? ` · رسم: «${promptBefore}»` : ''}
                          </p>
                        </div>
                      </div>
                      <Award className="w-5 h-5 text-emerald-400 shrink-0" />
                    </div>

                    {entry.strokes && entry.strokes.length > 0 && (
                      <DrawCanvas strokes={entry.strokes} canDraw={false} compact />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Match Scoreboard */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-white">ترتيب اللاعبين</h3>

        <ul className="divide-y divide-white/[0.06]">
          {rankedPlayers.map((player, index) => {
            const av = getAvatarById(player.avatarId);
            const matchPts = game.matchScores[player.id] ?? 0;
            const roundPts = awards?.pointsAwarded[player.id] ?? 0;
            const totalRoomPts = room.scores?.[player.id] ?? matchPts;

            return (
              <li
                key={player.id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 text-center font-mono font-bold text-sm tabular-nums ${
                      index === 0 ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    #{index + 1}
                  </span>
                  <div
                    className={`w-10 h-10 rounded-xl ${av.bgClass} flex items-center justify-center text-lg shrink-0`}
                    aria-hidden="true"
                  >
                    {av.emoji}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-sm sm:text-base truncate">
                      {player.name}
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      إجمالي الغرفة: {totalRoomPts} نقطة
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  {roundPts > 0 && (
                    <span className="text-xs font-bold text-emerald-300">
                      +{roundPts}
                    </span>
                  )}
                  <span className="font-mono font-bold text-base text-amber-300">
                    {matchPts} نقطة
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Host Next Action Bar */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {isHost ? (
          <>
            <button
              type="button"
              onClick={onReturnToLobby}
              className="min-h-[48px] px-5 rounded-2xl bg-[#0E1525] border border-white/10 hover:border-white/25 text-slate-200 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الرجوع للوبي</span>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onNextRound}
              className="min-h-[50px] px-7 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{hasMoreRounds ? 'بدء الجولة التالية' : 'جولة جديدة'}</span>
            </motion.button>
          </>
        ) : (
          <p className="text-sm text-slate-300 text-center w-full">
            بانتظار صاحب الغرفة لبدء جولة جديدة أو الرجوع للوبي...
          </p>
        )}
      </section>
    </div>
  );
}
