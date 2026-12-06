import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Crown,
  Eye,
  EyeOff,
  MessageSquare,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { getBaraCategoryLabel } from '../../data/baraWords';
import { useCountdownSound } from '../../hooks/useCountdownSound';
import { sound } from '../../lib/sound';
import type { BaraGameState, Player } from '../../types/game';

interface BaraDiscussionProps {
  game: BaraGameState;
  players: Player[];
  hostId: string;
  currentPlayerId: string;
  isHost: boolean;
  onBeginVoting: () => void;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BaraDiscussion({
  game,
  players,
  hostId,
  currentPlayerId,
  isHost,
  onBeginVoting,
}: BaraDiscussionProps) {
  const totalSeconds = game.discussionMinutes * 60;
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => {
    if (!game.discussionEndsAt) return totalSeconds;
    return Math.max(0, Math.ceil((game.discussionEndsAt - Date.now()) / 1000));
  });
  const [peekSecret, setPeekSecret] = useState(false);
  const autoEndedRef = useRef(false);

  const isOutsider = currentPlayerId === game.outsiderId;
  const categoryLabel = getBaraCategoryLabel(game.categoryId);

  useCountdownSound(remainingSeconds, Boolean(game.discussionEndsAt));

  useEffect(() => {
    autoEndedRef.current = false;
    const updateRemaining = () => {
      if (!game.discussionEndsAt) {
        setRemainingSeconds(totalSeconds);
        return;
      }
      const next = Math.max(0, Math.ceil((game.discussionEndsAt - Date.now()) / 1000));
      setRemainingSeconds(next);

      if (next === 0 && isHost && !autoEndedRef.current) {
        autoEndedRef.current = true;
        onBeginVoting();
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 250);
    return () => window.clearInterval(timer);
  }, [game.discussionEndsAt, isHost, onBeginVoting, totalSeconds]);

  const progressRatio = totalSeconds > 0 ? Math.min(1, remainingSeconds / totalSeconds) : 0;
  const isUrgent = remainingSeconds <= 30;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
    >
      {/* Timer & Controls Column */}
      <section className="lg:col-span-7 rounded-3xl bg-[#161F33] border border-white/[0.08] p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5 text-center sm:text-right">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-semibold text-amber-300">
            <MessageSquare className="w-4 h-4" />
            <span>مرحلة النقاش والأسئلة</span>
            <span aria-hidden="true">·</span>
            <span>القسم: {categoryLabel}</span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
            اسألوا بعض واكشفوا مين برا السالفة
          </h2>
        </div>

        {/* Countdown Ring */}
        <div className="py-4 flex flex-col items-center justify-center gap-3">
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="10"
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={isUrgent ? '#FB7185' : '#FBBF24'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                dir="ltr"
                className={`font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight ${
                  isUrgent ? 'text-rose-300' : 'text-white'
                }`}
              >
                {formatClock(remainingSeconds)}
              </span>
              <span className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{isUrgent ? 'الوقت يوشك على الانتهاء!' : 'الوقت المتبقي'}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Quick Private Role Reminder */}
        <div className="pt-4 border-t border-white/[0.07] space-y-3">
          <button
            type="button"
            onClick={() => {
              sound.click();
              setPeekSecret((prev) => !prev);
            }}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[#0E1525] border border-white/10 hover:border-white/20 text-slate-200 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {peekSecret ? (
              <>
                <EyeOff className="w-4 h-4 text-slate-400" />
                <span>إخفاء بطاقتي السرية</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 text-amber-400" />
                <span>مراجعة بطاقتي السرية بسرعة</span>
              </>
            )}
          </button>

          {peekSecret && (
            <div className="rounded-2xl bg-[#0E1525] border border-amber-400/25 px-4 py-3 text-center text-sm">
              {isOutsider ? (
                <span className="text-rose-300 font-bold">
                  أنت برا السالفة! (القسم: {categoryLabel})
                </span>
              ) : (
                <span className="text-slate-200">
                  الكلمة السرية:{' '}
                  <strong className="text-amber-300 font-display text-base">
                    {game.secretWord}
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Automatic Countdown Info */}
        <div className="pt-2">
          <p className="text-sm text-slate-400 text-center">
            سينتقل التصويت تلقائياً عند انتهاء عداد النقاش.
          </p>
        </div>
      </section>

      {/* Players Seating / Turn Reference List */}
      <section className="lg:col-span-5 rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" />
            <span>اللاعبون في النقاش</span>
          </h3>
          <span className="text-xs text-slate-400 tabular-nums">{players.length} لاعبين</span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          استخدم الترتيب ده عشان تسألوا بعض بالدور وتتأكدوا إن الكل اتسأل قبل التصويت.
        </p>

        <ol className="divide-y divide-white/[0.06]">
          {players.map((player, index) => {
            const avatar = getAvatarById(player.avatarId);
            const isSelf = player.id === currentPlayerId;
            const playerIsHost = player.id === hostId;
            return (
              <li
                key={player.id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold text-slate-500 w-5 text-center tabular-nums shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div
                    className={`w-10 h-10 rounded-xl ${avatar.bgClass} flex items-center justify-center text-lg shrink-0`}
                    aria-hidden="true"
                  >
                    {avatar.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-white text-sm sm:text-base truncate">
                        {player.name}
                      </span>
                      {playerIsHost && (
                        <Crown
                          className="w-4 h-4 text-amber-400 shrink-0"
                          aria-label="صاحب الغرفة"
                        />
                      )}
                    </div>
                    {isSelf && <span className="text-xs text-amber-300/90">أنت</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </motion.div>
  );
}
