import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  Clock,
  Eye,
  Flame,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Users,
} from 'lucide-react';
import { getAvatarById } from '../../data/avatars';
import {
  getWithOrAgainstBoldnessLabel,
  getWithOrAgainstCategoryLabel,
} from '../../data/withOrAgainstQuestions';
import { getServerNow } from '../../lib/serverTime';
import { sound } from '../../lib/sound';
import type {
  Player,
  RoomState,
  WithOrAgainstBoldness,
  WithOrAgainstChoice,
  WithOrAgainstGameState,
} from '../../types/game';
import { WinnerPodium } from '../WinnerPodium';

interface WithOrAgainstGameProps {
  room: RoomState;
  game: WithOrAgainstGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onCastVote: (choice: WithOrAgainstChoice) => Promise<void> | void;
  onRevealRound: () => Promise<void> | void;
  onSkipQuestion: () => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => Promise<void> | void;
}

const BOLDNESS_STYLE: Record<
  WithOrAgainstBoldness,
  { accentBar: string; tagClass: string; icon: boolean }
> = {
  normal: {
    accentBar: 'from-cyan-400 via-sky-400 to-emerald-400',
    tagClass: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
    icon: false,
  },
  bold: {
    accentBar: 'from-amber-400 via-orange-400 to-rose-400',
    tagClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    icon: true,
  },
  spicy: {
    accentBar: 'from-rose-500 via-red-500 to-amber-500',
    tagClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
    icon: true,
  },
};

export const WithOrAgainstGame: React.FC<WithOrAgainstGameProps> = ({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onCastVote,
  onRevealRound,
  onSkipQuestion,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}) => {
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const autoRevealSentRef = useRef<number | null>(null);
  const lastPhaseRef = useRef<string>(game.phase);

  const myVote = game.votes?.[currentPlayerId] ?? null;
  const votedIds = useMemo(
    () =>
      players
        .filter((p) => game.votes?.[p.id] === 'with' || game.votes?.[p.id] === 'against')
        .map((p) => p.id),
    [players, game.votes],
  );
  const totalPlayers = players.length;

  // Sound on reveal / finish
  useEffect(() => {
    if (lastPhaseRef.current !== game.phase) {
      lastPhaseRef.current = game.phase;
      if (game.phase === 'reveal') {
        sound.reveal();
      } else if (game.phase === 'finished') {
        sound.victory();
      }
    }
  }, [game.phase]);

  // Live synced voting timer + auto-reveal when expired
  useEffect(() => {
    if (game.phase !== 'voting' || !game.votingEndsAt) {
      setRemainingSec(null);
      return;
    }

    const updateTick = () => {
      const msLeft = Math.max(0, game.votingEndsAt! - getServerNow());
      setRemainingSec(Math.ceil(msLeft / 1000));
      if (msLeft <= 0 && autoRevealSentRef.current !== game.roundStartedAt) {
        autoRevealSentRef.current = game.roundStartedAt;
        void onRevealRound();
      }
    };

    updateTick();
    const id = window.setInterval(updateTick, 250);
    return () => window.clearInterval(id);
  }, [game.phase, game.votingEndsAt, game.roundStartedAt, onRevealRound]);

  const withVoters = useMemo(
    () => players.filter((p) => game.votes?.[p.id] === 'with'),
    [players, game.votes],
  );
  const againstVoters = useMemo(
    () => players.filter((p) => game.votes?.[p.id] === 'against'),
    [players, game.votes],
  );

  const totalVotes = withVoters.length + againstVoters.length;
  const withPct = totalVotes > 0 ? Math.round((withVoters.length / totalVotes) * 100) : 50;
  const againstPct = totalVotes > 0 ? 100 - withPct : 50;

  const boldnessTheme = BOLDNESS_STYLE[game.currentQuestion.boldness] ?? BOLDNESS_STYLE.normal;
  const timerPct =
    game.votingDurationSec > 0 && remainingSec !== null
      ? Math.max(0, Math.min(100, (remainingSec / game.votingDurationSec) * 100))
      : 100;

  if (game.phase === 'finished') {
    const scores = game.roundScores ?? room.scores ?? {};
    const podiumEntries = players
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        isBot: p.isBot,
        score: scores[p.id] ?? 0,
      }))
      .sort((a, b) => b.score - a.score);
    return (
      <div className="mx-auto w-full max-w-lg">
        <WinnerPodium
          entries={podiumEntries}
          currentPlayerId={currentPlayerId}
          title="انتهت جولات «مع أم ضد»!"
          subtitle={`أكملتم ${game.totalRounds} سؤالاً وموقفاً في ${getWithOrAgainstCategoryLabel(game.category)}`}
          isHost={isHost}
          onPlayAgain={() => void onRestartGame()}
          onReturnToLobby={() => void onReturnToLobby()}
          playAgainLabel="لعبة جديدة بأسئلة جديدة"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-2.5">
      {/* Compact Header Strip: Round, Category, Boldness, Timer, Host Skip */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#12161f]/95 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="rounded-lg bg-white/10 px-2 py-0.5 text-xs font-black text-white tabular-nums whitespace-nowrap shrink-0">
            <bdi dir="ltr">
              {game.roundNumber}/{game.totalRounds}
            </bdi>
          </span>
          <span className="truncate rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-xs font-bold text-slate-200">
            {getWithOrAgainstCategoryLabel(game.currentQuestion.category)}
          </span>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold whitespace-nowrap ${boldnessTheme.tagClass}`}
          >
            {boldnessTheme.icon && <Flame className="h-3 w-3 shrink-0" />}
            <span>{getWithOrAgainstBoldnessLabel(game.currentQuestion.boldness)}</span>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {game.phase === 'voting' && remainingSec !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-extrabold tabular-nums whitespace-nowrap ${
                remainingSec <= 5
                  ? 'border-red-400/60 bg-red-500/20 text-red-200 animate-pulse'
                  : 'border-white/10 bg-black/30 text-slate-200'
              }`}
            >
              <Clock className="h-3 w-3 shrink-0" />
              <span>{remainingSec}ث</span>
            </span>
          )}

          {isHost && (
            <button
              type="button"
              onClick={() => void onSkipQuestion()}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-200 whitespace-nowrap transition hover:border-amber-400/40 hover:bg-amber-400/10 hover:text-amber-200 active:scale-95 cursor-pointer"
              title="تبديل السؤال"
            >
              <RefreshCw className="h-3 w-3 shrink-0" />
              <span>تبديل</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Prompt Card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-[#171d29] to-[#11151e] shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
        {/* Top Accent Bar */}
        <div className={`h-1.5 w-full bg-gradient-to-r ${boldnessTheme.accentBar}`} />

        {/* Live Timer Progress Line */}
        {game.phase === 'voting' && remainingSec !== null && (
          <div className="h-1 w-full bg-white/5">
            <motion.div
              className={`h-full ${
                remainingSec <= 5 ? 'bg-red-500' : 'bg-emerald-400'
              }`}
              initial={false}
              animate={{ width: `${timerPct}%` }}
              transition={{ duration: 0.25, ease: 'linear' }}
            />
          </div>
        )}

        <div className="px-4 py-5 sm:px-6 sm:py-6 text-center">
          <p className="mb-2 text-xs font-bold text-slate-400">
            هل أنت مع أم ضد...
          </p>

          <AnimatePresence mode="wait">
            <motion.h2
              key={game.currentQuestion.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="font-display text-lg font-extrabold leading-relaxed text-white text-balance sm:text-2xl sm:leading-relaxed"
            >
              {game.currentQuestion.text}
            </motion.h2>
          </AnimatePresence>
        </div>
      </div>

      {/* Phase 1: Voting Buttons + Live Participation */}
      {game.phase === 'voting' && (
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void onCastVote('with')}
              className={`group relative flex min-h-[88px] sm:min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-3 transition-all active:scale-[0.97] ${
                myVote === 'with'
                  ? 'border-emerald-300 bg-gradient-to-b from-emerald-500/35 to-emerald-600/25 shadow-[0_0_24px_rgba(16,185,129,0.3)]'
                  : 'border-emerald-500/35 bg-gradient-to-b from-emerald-500/15 to-emerald-950/30 hover:border-emerald-400/70 hover:from-emerald-500/25'
              }`}
            >
              {myVote === 'with' && (
                <span className="absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-950">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              )}
              <ThumbsUp className="h-7 w-7 text-emerald-300 transition-transform group-hover:scale-110" />
              <span className="text-xl font-black text-white">مع</span>
              <span className="text-[11px] font-bold text-emerald-200/80">
                أؤيد تماماً
              </span>
            </button>

            <button
              type="button"
              onClick={() => void onCastVote('against')}
              className={`group relative flex min-h-[88px] sm:min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-3 transition-all active:scale-[0.97] ${
                myVote === 'against'
                  ? 'border-rose-300 bg-gradient-to-b from-rose-500/35 to-rose-600/25 shadow-[0_0_24px_rgba(244,63,94,0.3)]'
                  : 'border-rose-500/35 bg-gradient-to-b from-rose-500/15 to-rose-950/30 hover:border-rose-400/70 hover:from-rose-500/25'
              }`}
            >
              {myVote === 'against' && (
                <span className="absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full bg-rose-400 text-slate-950">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              )}
              <ThumbsDown className="h-7 w-7 text-rose-300 transition-transform group-hover:scale-110" />
              <span className="text-xl font-black text-white">ضد</span>
              <span className="text-[11px] font-bold text-rose-200/80">
                أرفض تماماً
              </span>
            </button>
          </div>

          {/* Live Vote Status Strip */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#12161f]/90 px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="text-xs font-bold text-slate-300 tabular-nums whitespace-nowrap">
                صوّت {votedIds.length} من {totalPlayers}
              </span>
              <div className="flex items-center -space-x-1.5 space-x-reverse overflow-hidden">
                {players.slice(0, 8).map((p) => {
                  const hasVoted = votedIds.includes(p.id);
                  const av = getAvatarById(p.avatarId);
                  return (
                    <span
                      key={p.id}
                      title={`${p.name}${hasVoted ? ' (صوّت)' : ' (بانتظار التصويت)'}`}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full border text-xs transition-all ${
                        hasVoted
                          ? `${av.bgClass} border-emerald-400/80 opacity-100 scale-100`
                          : 'border-white/15 bg-white/5 opacity-35 scale-90'
                      }`}
                    >
                      {av.emoji}
                    </span>
                  );
                })}
              </div>
            </div>

            {isHost ? (
              <button
                type="button"
                disabled={votedIds.length === 0}
                onClick={() => void onRevealRound()}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Eye className="h-3.5 w-3.5" />
                كشف
              </button>
            ) : (
              <span className="shrink-0 text-[11px] font-bold text-slate-400">
                {myVote ? 'بانتظار البقية...' : 'اختر رأيك'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Phase 2: Results Reveal Breakdown */}
      {game.phase === 'reveal' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-2.5"
        >
          {/* Split Percentage Bar */}
          <div className="rounded-2xl border border-white/10 bg-[#12161f]/95 p-3">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-extrabold tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-emerald-300 whitespace-nowrap">
                <ThumbsUp className="h-3.5 w-3.5 shrink-0" />
                <span>مع</span>
                <bdi dir="ltr">{withPct}%</bdi>
                <span className="text-emerald-200/70">({withVoters.length})</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-300 whitespace-nowrap">
                <span className="text-rose-200/70">({againstVoters.length})</span>
                <bdi dir="ltr">{againstPct}%</bdi>
                <span>ضد</span>
                <ThumbsDown className="h-3.5 w-3.5 shrink-0" />
              </span>
            </div>

            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ width: '50%' }}
                animate={{ width: `${withPct}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
              />
              <motion.div
                initial={{ width: '50%' }}
                animate={{ width: `${againstPct}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                className="h-full bg-gradient-to-r from-rose-500 to-rose-400"
              />
            </div>

            {/* Bold lone voice callout if someone stood alone against >= 2 */}
            {game.lastResult?.boldVoicePlayerId &&
              room.players?.[game.lastResult.boldVoicePlayerId] && (
                <div className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 leading-snug">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                  <span>
                    الرأي الجريء المنفرد:{' '}
                    {room.players[game.lastResult.boldVoicePlayerId].name} (+٣٠ نقطة!)
                  </span>
                </div>
              )}
          </div>

          {/* Two Compact Voter Columns */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-2.5">
              <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-emerald-300 tabular-nums">
                <span>فريق «مع»</span>
                <span>{withVoters.length}</span>
              </div>
              {withVoters.length === 0 ? (
                <p className="py-2 text-center text-xs font-semibold text-slate-500">
                  لا أحد
                </p>
              ) : (
                <div className="flex max-h-[120px] flex-wrap gap-1.5 overflow-y-auto">
                  {withVoters.map((p) => {
                    const av = getAvatarById(p.avatarId);
                    const isBold = game.lastResult?.boldVoicePlayerId === p.id;
                    return (
                      <span
                        key={p.id}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold ${
                          isBold
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                            : 'border-emerald-400/25 bg-black/30 text-white'
                        }`}
                      >
                        <span>{av.emoji}</span>
                        <span className="max-w-[85px] truncate">{p.name}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/8 p-2.5">
              <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-rose-300 tabular-nums">
                <span>فريق «ضد»</span>
                <span>{againstVoters.length}</span>
              </div>
              {againstVoters.length === 0 ? (
                <p className="py-2 text-center text-[11px] font-semibold text-slate-500">
                  لا أحد
                </p>
              ) : (
                <div className="flex max-h-[120px] flex-wrap gap-1.5 overflow-y-auto">
                  {againstVoters.map((p) => {
                    const av = getAvatarById(p.avatarId);
                    const isBold = game.lastResult?.boldVoicePlayerId === p.id;
                    return (
                      <span
                        key={p.id}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${
                          isBold
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                            : 'border-rose-400/25 bg-black/30 text-white'
                        }`}
                      >
                        <span>{av.emoji}</span>
                        <span className="max-w-[85px] truncate">{p.name}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Host Next Round Action */}
          {isHost ? (
            <button
              type="button"
              onClick={() => void onNextRound()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 py-3 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-105 active:scale-[0.98]"
            >
              <span>
                {game.roundNumber >= game.totalRounds
                  ? 'عرض الترتيب النهائي'
                  : 'السؤال التالي'}
              </span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/5 py-2 text-center text-xs font-bold text-slate-400">
              بانتظار صاحب الغرفة للانتقال إلى السؤال التالي...
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};
