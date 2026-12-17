import { useEffect, useRef, type ReactNode } from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  Crown,
  Medal,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../data/avatars';
import { sound } from '../lib/sound';

export interface PodiumEntry {
  id: string;
  name: string;
  avatarId?: string;
  isBot?: boolean;
  score: number;
  scoreText?: string;
  subtitle?: string;
}

interface WinnerPodiumProps {
  title?: string;
  subtitle?: string;
  entries: PodiumEntry[];
  scoreUnit?: string;
  currentPlayerId?: string;
  isHost?: boolean;
  playAgainLabel?: string;
  lobbyLabel?: string;
  waitingMessage?: string;
  playVictorySound?: boolean;
  isBusy?: boolean;
  extraContent?: ReactNode;
  onPlayAgain?: () => void;
  onReturnToLobby?: () => void;
}

export function WinnerPodium({
  title = 'منصة التتويج',
  subtitle,
  entries,
  scoreUnit = 'نقطة',
  currentPlayerId,
  isHost = false,
  playAgainLabel = 'جولة جديدة',
  lobbyLabel = 'العودة للّوبي',
  waitingMessage = 'بانتظار صاحب الغرفة لبدء جولة جديدة أو العودة للّوبي...',
  playVictorySound = true,
  isBusy = false,
  extraContent,
  onPlayAgain,
  onReturnToLobby,
}: WinnerPodiumProps) {
  const victoryPlayedRef = useRef(false);

  useEffect(() => {
    if (playVictorySound && !victoryPlayedRef.current) {
      victoryPlayedRef.current = true;
      sound.victory();
    }
  }, [playVictorySound]);

  const safeEntries = Array.isArray(entries) ? entries : [];
  const sorted = [...safeEntries].sort((a, b) => b.score - a.score);
  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];
  const rest = sorted.slice(3);

  const myRankIndex = currentPlayerId
    ? sorted.findIndex((e) => e.id === currentPlayerId)
    : -1;
  const myEntry = myRankIndex >= 0 ? sorted[myRankIndex] : null;
  const leadDiff =
    first && second && Number.isFinite(first.score) && Number.isFinite(second.score)
      ? Math.max(0, first.score - second.score)
      : null;

  const renderPedestalCard = (
    entry: PodiumEntry,
    rank: 1 | 2 | 3,
    orderClass: string,
    pedestalHeightClass: string,
  ) => {
    const avatar = getAvatarById(entry.avatarId ?? 'fox');
    const isSelf = entry.id === currentPlayerId;

    const palette =
      rank === 1
        ? {
            ring: 'border-amber-400/60 bg-gradient-to-b from-amber-400/16 to-[#1B1E26] shadow-lg shadow-black/30',
            badge: 'bg-amber-400 text-[#121418]',
            pedestal:
              'bg-gradient-to-t from-amber-500/20 to-amber-400/8 border-t-2 border-amber-400/60',
            scoreText: 'text-amber-300',
            rankLabel: 'المركز الأول',
          }
        : rank === 2
          ? {
              ring: 'border-zinc-300/30 bg-[#1B1E26]',
              badge: 'bg-zinc-200 text-[#121418]',
              pedestal:
                'bg-gradient-to-t from-zinc-300/14 to-zinc-300/5 border-t-2 border-zinc-300/40',
              scoreText: 'text-[#ECEEF2]',
              rankLabel: 'المركز الثاني',
            }
          : {
              ring: 'border-orange-400/30 bg-[#1B1E26]',
              badge: 'bg-orange-400/90 text-[#121418]',
              pedestal:
                'bg-gradient-to-t from-orange-400/14 to-orange-400/5 border-t-2 border-orange-400/40',
              scoreText: 'text-orange-300',
              rankLabel: 'المركز الثالث',
            };

    return (
      <motion.div
        key={entry.id}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.32,
          delay: rank === 1 ? 0.16 : rank === 2 ? 0.08 : 0.24,
          ease: [0.16, 1, 0.3, 1],
        }}
        className={`flex flex-col items-center justify-end ${orderClass}`}
      >
        <div
          className={`w-full rounded-t-3xl rounded-b-2xl border p-3.5 sm:p-4 text-center space-y-2.5 ${palette.ring}`}
        >
          <div className="flex flex-col items-center gap-1.5">
            {rank === 1 ? (
              <Crown className="w-6 h-6 text-amber-400 drop-shadow" />
            ) : (
              <Medal
                className={`w-5 h-5 ${rank === 2 ? 'text-slate-300' : 'text-orange-400'}`}
              />
            )}

            <div className="relative">
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${avatar.bgClass} border border-white/15 flex items-center justify-center text-3xl select-none`}
              >
                {avatar.emoji}
              </div>
              <span
                className={`absolute -bottom-1.5 -left-1.5 w-6 h-6 rounded-lg font-mono font-extrabold text-xs flex items-center justify-center shadow ${palette.badge}`}
              >
                {rank}
              </span>
            </div>
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center justify-center gap-1">
              <p className="font-display font-extrabold text-sm sm:text-base text-[#ECEEF2] truncate">
                {entry.name}
              </p>
              {entry.isBot && <Bot className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
            </div>
            {isSelf && (
              <span className="text-[11px] font-semibold text-amber-300/90 block">أنت</span>
            )}
            {entry.subtitle && (
              <span className="text-[11px] text-[#8B93A2] block truncate">
                {entry.subtitle}
              </span>
            )}
          </div>

          <div
            className={`font-display font-extrabold text-lg sm:text-xl tabular-nums ${palette.scoreText}`}
          >
            {entry.scoreText ?? (
              <>
                {entry.score}{' '}
                <span className="text-xs font-semibold text-[#8B93A2]">{scoreUnit}</span>
              </>
            )}
          </div>
        </div>

        <div
          aria-hidden="true"
          className={`w-full rounded-b-2xl flex items-center justify-center text-[11px] font-bold text-[#B4BAC6] ${pedestalHeightClass} ${palette.pedestal}`}
        >
          {palette.rankLabel}
        </div>
      </motion.div>
    );
  };

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      aria-label="منصة التتويج والنتائج النهائية"
      className="rounded-3xl bg-[#1B1E26] border border-white/[0.08] p-4 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5 sm:space-y-6"
    >
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/14 border border-amber-400/30 text-amber-300 mx-auto">
          <Trophy className="w-7 h-7" />
        </div>
        <h2 className="font-display font-extrabold text-xl sm:text-3xl leading-snug text-[#ECEEF2] text-balance">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm sm:text-base text-[#B4BAC6] max-w-xl mx-auto leading-relaxed text-pretty">
            {subtitle}
          </p>
        )}
      </div>

      {/* Top 3 Stepped Podium */}
      {sorted.length > 0 && (
        <div
          className={`grid gap-3 sm:gap-4 items-end max-w-3xl mx-auto ${
            third
              ? 'grid-cols-3'
              : second
                ? 'grid-cols-2 max-w-xl'
                : 'grid-cols-1 max-w-xs'
          }`}
        >
          {first &&
            renderPedestalCard(
              first,
              1,
              third ? 'order-2' : 'order-1',
              'h-12 sm:h-16',
            )}
          {second &&
            renderPedestalCard(
              second,
              2,
              third ? 'order-1' : 'order-2',
              'h-9 sm:h-11',
            )}
          {third && renderPedestalCard(third, 3, 'order-3', 'h-7 sm:h-8')}
        </div>
      )}

      {/* Compact Match Highlights Summary */}
      {sorted.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-3xl mx-auto">
          {first && (
            <div className="rounded-2xl bg-[#16191F] border border-white/[0.07] px-3.5 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-400/14 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                <Crown className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-[#8B93A2] block">متصدر الجولة</span>
                <span className="text-xs sm:text-sm font-bold text-[#ECEEF2] truncate block">
                  {first.name} ·{' '}
                  <span className="text-amber-300 font-mono tabular-nums">
                    {first.scoreText ?? `${first.score} ${scoreUnit}`}
                  </span>
                </span>
              </div>
            </div>
          )}

          {myEntry ? (
            <div className="rounded-2xl bg-[#16191F] border border-[#C9444F]/30 px-3.5 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#B83842]/15 border border-[#C9444F]/30 text-[#E07A82] flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-[#8B93A2] block">مركزك النهائي</span>
                <span className="text-xs sm:text-sm font-bold text-[#ECEEF2] truncate block tabular-nums">
                  المركز #{myRankIndex + 1} من {sorted.length} ·{' '}
                  <span className="text-[#E07A82]">
                    {myEntry.scoreText ?? `${myEntry.score} ${scoreUnit}`}
                  </span>
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#16191F] border border-white/[0.07] px-3.5 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#B83842]/15 border border-[#C9444F]/30 text-[#E07A82] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-[#8B93A2] block">المشاركون</span>
                <span className="text-xs sm:text-sm font-bold text-[#ECEEF2] tabular-nums">
                  {sorted.length} لاعبين
                </span>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-[#16191F] border border-white/[0.07] px-3.5 py-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/14 border border-emerald-400/25 text-emerald-300 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] text-[#8B93A2] block">
                {leadDiff !== null && !first?.scoreText && !second?.scoreText
                  ? 'فارق الصدارة'
                  : 'ملخص اللعب'}
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#ECEEF2] truncate block tabular-nums">
                {leadDiff !== null && !first?.scoreText && !second?.scoreText
                  ? leadDiff === 0
                    ? 'تعادل مثير في القمة!'
                    : `+${leadDiff} ${scoreUnit} عن المركز الثاني`
                  : `${sorted.length} متنافسين في هذه المباراة`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Remaining Standings (4th+) */}
      {rest.length > 0 && (
        <div className="max-w-2xl mx-auto space-y-2 pt-2 border-t border-white/[0.07]">
          <p className="text-xs font-semibold text-[#8B93A2]">بقية الترتيب</p>
          <ul className="space-y-1.5">
            {rest.map((entry, idx) => {
              const avatar = getAvatarById(entry.avatarId ?? 'fox');
              const isSelf = entry.id === currentPlayerId;
              return (
                <li
                  key={entry.id}
                  className={`rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 border ${
                    isSelf
                      ? 'bg-[#B83842]/14 border-[#C9444F]/40'
                      : 'bg-[#16191F] border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#8B93A2] w-5 text-center tabular-nums">
                      #{idx + 4}
                    </span>
                    <div
                      className={`w-8 h-8 rounded-xl ${avatar.bgClass} flex items-center justify-center text-base shrink-0`}
                    >
                      {avatar.emoji}
                    </div>
                    <span className="text-sm font-semibold text-[#ECEEF2] truncate">
                      {entry.name}
                    </span>
                    {entry.isBot && <Bot className="w-3.5 h-3.5 text-[#E07A82] shrink-0" />}
                    {isSelf && (
                      <span className="text-[11px] font-semibold text-[#E07A82]">أنت</span>
                    )}
                  </div>

                  <span className="font-display font-bold text-sm text-[#D6DBE4] tabular-nums shrink-0">
                    {entry.scoreText ?? `${entry.score} ${scoreUnit}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {extraContent}

      {/* Actions Footer */}
      {(onPlayAgain || onReturnToLobby) && (
        <div className="pt-4 border-t border-white/[0.07]">
          {isHost ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              {onPlayAgain && (
                <motion.button
                  type="button"
                  disabled={isBusy}
                  whileTap={isBusy ? undefined : { scale: 0.97 }}
                  onClick={() => {
                    if (isBusy) return;
                    sound.click();
                    onPlayAgain();
                  }}
                  className="min-h-[48px] px-7 rounded-2xl bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37] disabled:bg-[#222630] disabled:text-[#646D7C] text-[#FAFBFD] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-sm shadow-black/30"
                >
                  <RotateCcw className={`w-4 h-4 ${isBusy ? 'animate-spin' : ''}`} />
                  <span>{playAgainLabel}</span>
                </motion.button>
              )}

              {onReturnToLobby && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    sound.click();
                    onReturnToLobby();
                  }}
                  className="min-h-[48px] px-7 rounded-2xl bg-[#16191F] border border-white/[0.1] hover:border-white/[0.18] hover:bg-[#222630] text-[#ECEEF2] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>{lobbyLabel}</span>
                </motion.button>
              )}
            </div>
          ) : (
            <p className="text-center text-xs sm:text-sm text-[#8B93A2]">{waitingMessage}</p>
          )}
        </div>
      )}
    </motion.section>
  );
}
