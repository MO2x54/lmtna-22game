import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Clock,
  Eye,
  Flame,
  MessageSquare,
  RefreshCw,
  RotateCcw,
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

const MAX_VISIBLE_VOTER_AVATARS = 7;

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
    const summary = game.sessionSummary ?? {
      roundsCompleted: game.totalRounds,
      totalWithVotes: 0,
      totalAgainstVotes: 0,
      unanimousRounds: 0,
      boldVoiceMoments: 0,
    };
    const allSessionVotes = summary.totalWithVotes + summary.totalAgainstVotes;
    const sessionWithPct =
      allSessionVotes > 0
        ? Math.round((summary.totalWithVotes / allSessionVotes) * 100)
        : 50;
    const sessionAgainstPct = allSessionVotes > 0 ? 100 - sessionWithPct : 50;

    return (
      <div className="mx-auto w-full max-w-lg px-2 py-2 sm:px-0">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-[#171d29] to-[#11151e] shadow-[0_18px_42px_rgba(0,0,0,0.48)]"
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-rose-400" />

          <div className="space-y-4 p-5 sm:p-6">
            <div className="space-y-1.5 text-center">
              <div className="mx-auto mb-2 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h2 className="font-display text-xl font-black text-white sm:text-2xl leading-snug">
                انتهت جلسة «مع أم ضد»!
              </h2>
              <p className="text-sm font-medium text-slate-300 leading-relaxed">
                ناقشتم{' '}
                <span className="font-bold text-white tabular-nums">
                  {summary.roundsCompleted || game.totalRounds}
                </span>{' '}
                موقفاً في فئة{' '}
                <span className="font-bold text-cyan-200">
                  {getWithOrAgainstCategoryLabel(game.category)}
                </span>
              </p>
            </div>

            {/* Session Opinion Split Bar */}
            <div className="rounded-2xl border border-white/10 bg-[#0F131C]/90 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-emerald-300 whitespace-nowrap">
                  <ThumbsUp className="h-3.5 w-3.5 shrink-0" />
                  <span>إجمالي «مع»</span>
                  <bdi dir="ltr">{sessionWithPct}%</bdi>
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-300 whitespace-nowrap">
                  <bdi dir="ltr">{sessionAgainstPct}%</bdi>
                  <span>إجمالي «ضد»</span>
                  <ThumbsDown className="h-3.5 w-3.5 shrink-0" />
                </span>
              </div>

              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: '50%' }}
                  animate={{ width: `${sessionWithPct}%` }}
                  transition={{ type: 'spring', stiffness: 240, damping: 26 }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                />
                <motion.div
                  initial={{ width: '50%' }}
                  animate={{ width: `${sessionAgainstPct}%` }}
                  transition={{ type: 'spring', stiffness: 240, damping: 26 }}
                  className="h-full bg-gradient-to-r from-rose-500 to-rose-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                  <div className="text-base font-black text-white tabular-nums">
                    {summary.roundsCompleted || game.totalRounds}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-400">
                    سؤال نُوقش
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                  <div className="text-base font-black text-emerald-300 tabular-nums">
                    {summary.unanimousRounds}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-400">
                    مرات الإجماع
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-2">
                  <div className="text-base font-black text-amber-300 tabular-nums">
                    {summary.boldVoiceMoments}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-400">
                    آراء منفردة
                  </div>
                </div>
              </div>
            </div>

            {/* Participants Strip (No Scores, No Ranks) */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#0F131C]/70 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-300">
                <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>المشاركون في الجلسة ({players.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {players.map((p) => {
                  const av = getAvatarById(p.avatarId);
                  return (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-bold text-slate-100"
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${av.bgClass} text-[11px] shrink-0`}
                      >
                        {av.emoji}
                      </span>
                      <span className="max-w-[110px] truncate">{p.name}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Host Controls / Guest Waiting State */}
            {isHost ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void onRestartGame()}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C81E2B] to-[#E12D39] px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-red-600/25 transition hover:brightness-110 active:scale-[0.98] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>جلسة جديدة بأسئلة جديدة</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onReturnToLobby()}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.05] px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:bg-white/[0.1] hover:text-white active:scale-[0.98] cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4 shrink-0" />
                  <span>العودة للّوبي</span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-center text-xs font-bold text-slate-400">
                بانتظار صاحب الغرفة لبدء جلسة جديدة أو العودة للّوبي...
              </div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  const visibleVoterPlayers = players.slice(0, MAX_VISIBLE_VOTER_AVATARS);
  const hiddenVoterCount = Math.max(0, players.length - visibleVoterPlayers.length);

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
              className={`group relative flex min-h-[88px] sm:min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-3 transition-all active:scale-[0.97] cursor-pointer ${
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
              className={`group relative flex min-h-[88px] sm:min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-3 transition-all active:scale-[0.97] cursor-pointer ${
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

          {/* Live Vote Status Strip — Spacious Non-Overlapping Voter Avatars */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-[#12161f]/90 px-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-2">
              <div className="inline-flex shrink-0 items-center gap-1.5">
                <Users className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="text-xs font-bold text-slate-200 tabular-nums whitespace-nowrap">
                  صوّت {votedIds.length} من {totalPlayers}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {visibleVoterPlayers.map((p) => {
                  const hasVoted = votedIds.includes(p.id);
                  const av = getAvatarById(p.avatarId);
                  return (
                    <span
                      key={p.id}
                      title={`${p.name}${hasVoted ? ' (صوّت)' : ' (بانتظار التصويت)'}`}
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs leading-none select-none transition-all ${
                        hasVoted
                          ? `${av.bgClass} border-emerald-400/80 ring-1 ring-emerald-400/35 opacity-100`
                          : 'border-white/15 bg-white/[0.06] opacity-40 grayscale-[30%]'
                      }`}
                    >
                      {av.emoji}
                    </span>
                  );
                })}
                {hiddenVoterCount > 0 && (
                  <span className="inline-flex h-7 min-w-[28px] shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] px-1.5 text-[11px] font-extrabold text-slate-200 tabular-nums">
                    <bdi dir="ltr">+{hiddenVoterCount}</bdi>
                  </span>
                )}
              </div>
            </div>

            {isHost ? (
              <button
                type="button"
                disabled={votedIds.length === 0}
                onClick={() => void onRevealRound()}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-slate-950 whitespace-nowrap transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span>كشف</span>
              </button>
            ) : (
              <span className="shrink-0 text-xs font-bold text-slate-400 whitespace-nowrap">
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

            {/* Bold lone voice callout if someone stood alone against >= 2 (discussion highlight only, no points) */}
            {game.lastResult?.boldVoicePlayerId &&
              room.players?.[game.lastResult.boldVoicePlayerId] && (
                <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 leading-snug">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                  <span>
                    الرأي الجريء المنفرد:{' '}
                    {room.players[game.lastResult.boldVoicePlayerId].name}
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
                <p className="py-2 text-center text-xs font-semibold text-slate-500">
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
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold ${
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

          {/* Host Next Round Action (sticky at bottom on mobile) */}
          {isHost ? (
            <div className="sticky bottom-2 z-30 rounded-2xl border border-white/12 bg-[#12151E]/95 p-2 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-md sm:static sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none">
              <button
                type="button"
                onClick={() => void onNextRound()}
                className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 py-3 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-105 active:scale-[0.98] cursor-pointer"
              >
                <span>
                  {game.roundNumber >= game.totalRounds
                    ? 'عرض ملخص الجلسة'
                    : 'السؤال التالي'}
                </span>
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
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
