import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Check,
  Clock,
  Crown,
  Eye,
  HelpCircle,
  KeyRound,
  Lock,
  Play,
  Shuffle,
  Sparkles,
  Unlock,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { CODENAMES_WORD_PACKS } from '../../data/codenamesWords';
import {
  CODENAMES_TIMER_DURATION_OPTIONS,
  normalizeCodenamesSettings,
} from '../../lib/codenamesEngine';
import { sound } from '../../lib/sound';
import type {
  CodenamesGameState,
  CodenamesRole,
  CodenamesSettings,
  CodenamesTeam,
  Player,
} from '../../types/game';

interface CodenamesTeamSetupProps {
  game: CodenamesGameState;
  players: Player[];
  hostId: string;
  currentPlayerId: string;
  isHost: boolean;
  error: string | null;
  onAssignPlayer: (
    targetPlayerId: string,
    team: CodenamesTeam | null,
    role: CodenamesRole | 'spectator',
  ) => void;
  onUpdateSettings: (patch: Partial<CodenamesSettings>) => void;
  onShuffleTeams: () => void;
  onResetTeams: () => void;
  onLaunchBoard: () => void;
  onOpenRules?: () => void;
}

export function CodenamesTeamSetup({
  game,
  players,
  hostId,
  currentPlayerId,
  isHost,
  error,
  onAssignPlayer,
  onUpdateSettings,
  onShuffleTeams,
  onResetTeams,
  onLaunchBoard,
  onOpenRules,
}: CodenamesTeamSetupProps) {
  const [showQuickGuide, setShowQuickGuide] = useState(true);
  const settings = normalizeCodenamesSettings(game.settings);
  const myAssignment = game.assignments[currentPlayerId];
  const canJoinRoles = !settings.teamsLocked || isHost;

  const spectators = players.filter((p) => !game.assignments[p.id]);
  const blueOperatives = players.filter(
    (p) =>
      game.assignments[p.id]?.team === 'blue' &&
      game.assignments[p.id]?.role === 'operative',
  );
  const blueSpymasters = players.filter(
    (p) =>
      game.assignments[p.id]?.team === 'blue' &&
      game.assignments[p.id]?.role === 'spymaster',
  );
  const redOperatives = players.filter(
    (p) =>
      game.assignments[p.id]?.team === 'red' &&
      game.assignments[p.id]?.role === 'operative',
  );
  const redSpymasters = players.filter(
    (p) =>
      game.assignments[p.id]?.team === 'red' &&
      game.assignments[p.id]?.role === 'spymaster',
  );

  const blueTotalCount = blueOperatives.length + blueSpymasters.length;
  const redTotalCount = redOperatives.length + redSpymasters.length;
  const totalAssigned = blueTotalCount + redTotalCount;

  // Engine auto-balances if 0 players picked teams yet, otherwise both teams need >= 1 player
  const hasOneEmptyTeam = totalAssigned > 0 && (blueTotalCount === 0 || redTotalCount === 0);
  const canLaunch = players.length >= 2 && !hasOneEmptyTeam;

  const handleJoin = (team: CodenamesTeam, role: CodenamesRole) => {
    if (!canJoinRoles) return;
    sound.click();
    onAssignPlayer(currentPlayerId, team, role);
  };

  const renderRoleCard = (
    team: CodenamesTeam,
    role: CodenamesRole,
    members: Player[],
  ) => {
    const isBlue = team === 'blue';
    const isSpymaster = role === 'spymaster';
    const isMyRole = myAssignment?.team === team && myAssignment?.role === role;

    const cardSurface = isBlue
      ? isSpymaster
        ? 'bg-gradient-to-b from-[#2A87C0] to-[#1B6496] border-[#78BCE0]/45'
        : 'bg-gradient-to-b from-[#2377AD] to-[#175580] border-[#6BB7DF]/45'
      : isSpymaster
        ? 'bg-gradient-to-b from-[#B44B3D] to-[#8A3429] border-[#E5A399]/45'
        : 'bg-gradient-to-b from-[#A84639] to-[#803026] border-[#E09B91]/45';

    return (
      <div
        className={`relative rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-3 min-h-[158px] shadow-md shadow-black/25 overflow-hidden ${cardSurface} ${
          isMyRole ? 'ring-2 ring-amber-300/90 ring-offset-2 ring-offset-[#121418]' : ''
        }`}
      >
        {/* Decorative subtle silhouette icon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -left-2 opacity-[0.11] text-white"
        >
          {isSpymaster ? (
            <KeyRound className="w-24 h-24" />
          ) : (
            <Users className="w-24 h-24" />
          )}
        </div>

        <div className="relative z-10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-extrabold text-xs sm:text-sm tracking-wide text-white flex items-center gap-1.5">
              {isSpymaster ? (
                <KeyRound className="w-3.5 h-3.5 text-amber-200 shrink-0" />
              ) : (
                <Users className="w-3.5 h-3.5 text-white/90 shrink-0" />
              )}
              <span>{isSpymaster ? 'قائد الشفرة' : 'المخمّنون'}</span>
            </span>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/25 text-white/95 tabular-nums">
              {members.length}
            </span>
          </div>

          {members.length === 0 ? (
            <p className="text-xs text-white/75 py-2 text-center">
              {isSpymaster ? 'بانتظار قائد الشفرة...' : 'بانتظار انضمام مخمّنين...'}
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {members.map((player) => {
                const av = getAvatarById(player.avatarId);
                return (
                  <div
                    key={player.id}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-black/30 border border-white/15 backdrop-blur-xs max-w-full"
                  >
                    <span
                      className={`w-6 h-6 rounded-full ${av.bgClass} flex items-center justify-center text-xs shrink-0`}
                      aria-hidden="true"
                    >
                      {av.emoji}
                    </span>
                    <span className="text-xs font-bold text-white truncate max-w-[100px]">
                      {player.name}
                    </span>
                    {player.id === hostId && (
                      <Crown className="w-3 h-3 text-amber-300 shrink-0" />
                    )}
                    {player.isBot && (
                      <Bot className="w-3 h-3 text-sky-200 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative z-10">
          {isMyRole ? (
            <div className="w-full min-h-[38px] px-3 rounded-xl bg-black/35 border border-amber-300/50 text-amber-200 font-display font-bold text-xs inline-flex items-center justify-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>دورك الحالي</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canJoinRoles}
              onClick={() => handleJoin(team, role)}
              className="w-full min-h-[38px] px-3 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-400 text-white font-display font-extrabold text-xs shadow-md shadow-black/30 inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <span>{isSpymaster ? 'انضم كقائد الشفرة' : 'انضم كمخمّن'}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-4 sm:space-y-5"
    >
      {/* Top Spectators Strip */}
      <section
        aria-label="المشاهدون"
        className="rounded-2xl bg-[#1B1E26] border border-white/[0.08] px-4 py-3 flex flex-col items-center gap-2.5"
      >
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="font-display font-bold text-sm text-[#ECEEF2]">
              المشاهدون
            </h2>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#16191F] border border-white/[0.09] text-[#B4BAC6] tabular-nums">
              {spectators.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {myAssignment && canJoinRoles && (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  onAssignPlayer(currentPlayerId, null, 'spectator');
                }}
                className="min-h-[32px] px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.12] hover:border-white/[0.2] text-[#ECEEF2] text-[11px] font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#B4BAC6]" />
                <span>انتقل للمشاهدة</span>
              </button>
            )}
          </div>
        </div>

        {spectators.length > 0 ? (
          <div className="w-full flex flex-wrap items-center justify-center gap-2.5 pt-0.5">
            {spectators.map((player) => {
              const av = getAvatarById(player.avatarId);
              const isMe = player.id === currentPlayerId;
              return (
                <div
                  key={player.id}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-2xl border ${
                    isMe
                      ? 'bg-amber-400/12 border-amber-400/45'
                      : 'bg-[#16191F] border-white/[0.08]'
                  }`}
                >
                  <div className="relative">
                    <span
                      className={`w-7 h-7 rounded-full ${av.bgClass} flex items-center justify-center text-sm`}
                      aria-hidden="true"
                    >
                      {av.emoji}
                    </span>
                    {player.id === hostId && (
                      <Crown className="w-3 h-3 text-amber-400 absolute -top-1.5 -right-1" />
                    )}
                  </div>
                  <span className="text-xs font-bold text-white max-w-[100px] truncate">
                    {player.name}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            جميع اللاعبين منضمّون حالياً إلى الفرق — يمكن لأي لاعب الانتقال للمشاهدة قبل البدء.
          </p>
        )}
      </section>

      {/* Main 3-Column Pre-Game Setup Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Blue Team Sidebar */}
        <section
          aria-label="الفريق الأزرق"
          className="lg:col-span-3 space-y-3 order-2 lg:order-1 min-w-0"
        >
          <div className="rounded-2xl bg-[#1B1E26] border border-sky-400/30 px-4 py-2.5 flex items-center justify-between shadow-sm">
            <span className="font-display font-extrabold text-sm text-sky-300">
              الفريق الأزرق
            </span>
            <span className="text-xs font-mono font-bold text-sky-200 tabular-nums">
              {blueTotalCount} لاعب
            </span>
          </div>

          {renderRoleCard('blue', 'operative', blueOperatives)}
          {renderRoleCard('blue', 'spymaster', blueSpymasters)}
        </section>

        {/* Center Flexible Game Settings Panel */}
        <section
          aria-label="إعدادات اللعبة"
          className="lg:col-span-6 order-1 lg:order-2 min-w-0 rounded-3xl bg-[#1B1E26] border border-white/[0.08] p-4 sm:p-5 space-y-4 shadow-lg shadow-black/25"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
            <div>
              <h2 className="font-display font-extrabold text-base sm:text-lg text-[#ECEEF2]">
                إعدادات اللعبة
              </h2>
              <p className="text-xs text-[#8B93A2]">
                اضبط النمط وحزمة الكلمات والمؤقت قبل إطلاق اللوحة
              </p>
            </div>

            {isHost && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    onShuffleTeams();
                  }}
                  className="min-h-[34px] px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-[11px] font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                  <span>توزيع عشوائي</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    onResetTeams();
                  }}
                  className="min-h-[34px] px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-[#C9444F]/45 text-[#B4BAC6] hover:text-[#ECEEF2] text-[11px] font-display font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>تصفير الفرق</span>
                </button>
              </div>
            )}
          </div>

          {/* 1. Game Mode */}
          <div className="space-y-2">
            <span className="block text-xs font-display font-bold text-slate-300">
              نمط اللعب
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!isHost}
                onClick={() => {
                  if (!isHost) return;
                  sound.click();
                  onUpdateSettings({
                    mode: 'classic',
                    timerEnabled: false,
                    clueTimerEnabled: false,
                    guessTimerEnabled: false,
                  });
                }}
                className={`p-3 rounded-2xl border text-right transition-all ${
                  settings.mode === 'classic'
                    ? 'bg-sky-500/18 border-sky-400/70 shadow-sm'
                    : 'bg-[#16191F] border-white/[0.08] hover:border-white/20'
                } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-extrabold text-sm text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>كلاسيكي</span>
                  </span>
                  {settings.mode === 'classic' && (
                    <Check className="w-4 h-4 text-sky-300 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  اللعب الأصلي بهدوء وتركيز (عدد مفتوح وفرق مرنة)
                </p>
              </button>

              <button
                type="button"
                disabled={!isHost}
                onClick={() => {
                  if (!isHost) return;
                  sound.click();
                  onUpdateSettings({
                    mode: 'blitz',
                    timerEnabled: true,
                    clueTimerEnabled: true,
                    clueDurationSec: 45,
                    guessTimerEnabled: true,
                    guessDurationSec: 60,
                    turnDurationSec: 60,
                  });
                }}
                className={`p-3 rounded-2xl border text-right transition-all ${
                  settings.mode === 'blitz'
                    ? 'bg-amber-500/18 border-amber-400/70 shadow-sm'
                    : 'bg-[#16191F] border-white/[0.08] hover:border-white/20'
                } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-extrabold text-sm text-white flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>سريع (بليتز)</span>
                  </span>
                  {settings.mode === 'blitz' && (
                    <Check className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  إيقاع حماسي مع مؤقت ٦٠ ثانية لكل دور
                </p>
              </button>
            </div>
          </div>

          {/* 2. Word Packs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-display font-bold text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>حزم الكلمات العربية</span>
              </span>
              <span className="text-[11px] text-slate-400">العربية</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CODENAMES_WORD_PACKS.map((pack) => {
                const selected = settings.wordPack === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      if (!isHost) return;
                      sound.click();
                      onUpdateSettings({ wordPack: pack.id });
                    }}
                    className={`p-2.5 rounded-2xl border text-right flex items-center gap-2.5 transition-all ${
                      selected
                        ? 'bg-amber-400/14 border-amber-400/65'
                        : 'bg-[#16191F] border-white/[0.08] hover:border-white/20'
                    } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-85'}`}
                  >
                    {/* Tactile mini Codenames card icon */}
                    <div
                      aria-hidden="true"
                      className="w-10 h-9 rounded-lg bg-[#F0D2AC] p-1 flex flex-col justify-end shrink-0 border border-black/20 shadow-xs"
                    >
                      <div className="w-full h-3.5 rounded-xs bg-[#6B5139] flex items-center justify-center">
                        <span className="text-[7px] font-bold text-white leading-none">
                          عربي
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-bold text-xs text-white truncate">
                          {pack.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                          {pack.count}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">
                        {pack.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Separate Clue Timer & Guessing Timer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Clue Timer */}
            <div className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-xs sm:text-sm text-white truncate">
                      مؤقت التلميح
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {settings.clueTimerEnabled
                        ? `${settings.clueDurationSec ?? 60} ثانية للقائد`
                        : 'معطّل (مفتوح)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(settings.clueTimerEnabled)}
                  disabled={!isHost}
                  onClick={() => {
                    if (!isHost) return;
                    sound.click();
                    onUpdateSettings({ clueTimerEnabled: !settings.clueTimerEnabled });
                  }}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                    settings.clueTimerEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                  } ${isHost ? 'cursor-pointer' : 'opacity-55 cursor-not-allowed'}`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                      settings.clueTimerEnabled ? 'left-0.5' : 'left-5'
                    }`}
                  />
                </button>
              </div>
              {settings.clueTimerEnabled && (
                <div className="grid grid-cols-5 gap-1 pt-2 border-t border-white/[0.06]">
                  {CODENAMES_TIMER_DURATION_OPTIONS.map((sec) => {
                    const active = (settings.clueDurationSec ?? 60) === sec;
                    return (
                      <button
                        key={`setup-clue-${sec}`}
                        type="button"
                        disabled={!isHost}
                        onClick={() => {
                          if (!isHost) return;
                          sound.click();
                          onUpdateSettings({ clueDurationSec: sec });
                        }}
                        className={`min-h-[30px] rounded-lg text-[11px] font-mono font-bold tabular-nums transition-all ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#1B1E26] text-slate-300 border border-white/[0.08] hover:border-white/25'
                        } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
                      >
                        {sec}ث
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Guessing Timer */}
            <div className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-sky-400/15 border border-sky-400/30 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-sky-300" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-xs sm:text-sm text-white truncate">
                      مؤقت التخمين
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {settings.guessTimerEnabled
                        ? `${settings.guessDurationSec ?? 90} ثانية للفريق`
                        : 'معطّل (مفتوح)'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(settings.guessTimerEnabled)}
                  disabled={!isHost}
                  onClick={() => {
                    if (!isHost) return;
                    sound.click();
                    onUpdateSettings({ guessTimerEnabled: !settings.guessTimerEnabled });
                  }}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                    settings.guessTimerEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                  } ${isHost ? 'cursor-pointer' : 'opacity-55 cursor-not-allowed'}`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                      settings.guessTimerEnabled ? 'left-0.5' : 'left-5'
                    }`}
                  />
                </button>
              </div>
              {settings.guessTimerEnabled && (
                <div className="grid grid-cols-5 gap-1 pt-2 border-t border-white/[0.06]">
                  {CODENAMES_TIMER_DURATION_OPTIONS.map((sec) => {
                    const active = (settings.guessDurationSec ?? 90) === sec;
                    return (
                      <button
                        key={`setup-guess-${sec}`}
                        type="button"
                        disabled={!isHost}
                        onClick={() => {
                          if (!isHost) return;
                          sound.click();
                          onUpdateSettings({ guessDurationSec: sec });
                        }}
                        className={`min-h-[30px] rounded-lg text-[11px] font-mono font-bold tabular-nums transition-all ${
                          active
                            ? 'bg-sky-400 text-slate-950'
                            : 'bg-[#1B1E26] text-slate-300 border border-white/[0.08] hover:border-white/25'
                        } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
                      >
                        {sec}ث
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 4. Extra Flexible Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!isHost}
              onClick={() => {
                if (!isHost) return;
                sound.click();
                onUpdateSettings({ allowBonusGuess: !settings.allowBonusGuess });
              }}
              className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-right transition-all ${
                settings.allowBonusGuess
                  ? 'bg-emerald-500/12 border-emerald-400/40'
                  : 'bg-[#16191F] border-white/[0.08]'
              } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
            >
              <div className="min-w-0">
                <span className="block text-xs font-display font-bold text-white">
                  تخمين إضافي (+١)
                </span>
                <span className="block text-[10px] text-slate-400">
                  السماح بتخمين كلمة إضافية بعد رقم التلميح
                </span>
              </div>
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                  settings.allowBonusGuess
                    ? 'bg-emerald-500 border-emerald-400 text-white'
                    : 'bg-transparent border-white/25 text-transparent'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
              </span>
            </button>

            <button
              type="button"
              disabled={!isHost}
              onClick={() => {
                if (!isHost) return;
                sound.click();
                onUpdateSettings({ teamsLocked: !settings.teamsLocked });
              }}
              className={`p-3 rounded-2xl border flex items-center justify-between gap-2 text-right transition-all ${
                settings.teamsLocked
                  ? 'bg-amber-500/12 border-amber-400/45'
                  : 'bg-[#16191F] border-white/[0.08]'
              } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
            >
              <div className="min-w-0">
                <span className="block text-xs font-display font-bold text-white">
                  قفل الفرق
                </span>
                <span className="block text-[10px] text-slate-400">
                  تثبيت التشكيلة ومنع التبديل العشوائي
                </span>
              </div>
              {settings.teamsLocked ? (
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Unlock className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>
          </div>

          {/* Compact Dismissible Quick Guide + 4 Card Types Strip */}
          {showQuickGuide && (
            <div className="rounded-2xl bg-[#16191F] border border-white/[0.08] p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-amber-300 font-display font-bold text-xs">
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  <span>أنواع البطاقات الأربع وطريقة التحضير</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickGuide(false)}
                  aria-label="إخفاء الدليل"
                  className="text-[#8B93A2] hover:text-[#ECEEF2] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="rounded-xl p-1 bg-[#3A9BCE] border border-[#7DC4E6]">
                  <div className="h-3 rounded-t bg-[#227DB2]" />
                  <div className="rounded-b bg-[#124B6E] py-1 px-1 text-[10px] font-display font-extrabold text-[#F2F8FC]">
                    بطاقات الأزرق
                  </div>
                </div>
                <div className="rounded-xl p-1 bg-[#D66855] border border-[#E9A195]">
                  <div className="h-3 rounded-t bg-[#BE4A3A]" />
                  <div className="rounded-b bg-[#78271D] py-1 px-1 text-[10px] font-display font-extrabold text-[#FDF5F4]">
                    بطاقات الأحمر
                  </div>
                </div>
                <div className="rounded-xl p-1 bg-[#E8CEB0] border border-[#F2DEC6]">
                  <div className="h-3 rounded-t bg-[#DFC09C]" />
                  <div className="rounded-b bg-[#7A5E45] py-1 px-1 text-[10px] font-display font-extrabold text-[#FAF7F2]">
                    مارة أبرياء
                  </div>
                </div>
                <div className="rounded-xl p-1 bg-[#70757F] border border-[#B4BAC6]">
                  <div className="h-3 rounded-t bg-[#434750]" />
                  <div className="rounded-b bg-[#1F2228] py-1 px-1 text-[10px] font-display font-extrabold text-[#ECEEF2]">
                    القاتل (خسارة)
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                ينضم كل لاعب إلى <strong className="text-white">المخمّنين</strong> أو{' '}
                <strong className="text-white">قائد الشفرة</strong> في الفريق الأزرق أو الأحمر.
                يعطي القائد تلميحاً من كلمة واحدة ورقم (بما فيها{' '}
                <strong className="text-amber-300">0</strong> و{' '}
                <strong className="text-sky-300">∞</strong>)، ويكون قائد الشفرة المنافس هو المرجع
                عند الخلاف.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowQuickGuide(false)}
                  className="min-h-[34px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-display font-bold cursor-pointer transition-colors"
                >
                  فهمت
                </button>
                {onOpenRules && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.click();
                      onOpenRules();
                    }}
                    className="min-h-[34px] px-3 rounded-xl border border-amber-400/40 bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 text-[11px] font-display font-bold cursor-pointer transition-colors"
                  >
                    عرض القوانين الكاملة
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Red Team Sidebar */}
        <section
          aria-label="الفريق الأحمر"
          className="lg:col-span-3 space-y-3 order-3 min-w-0"
        >
          <div className="rounded-2xl bg-[#1B1E26] border border-[#E07A82]/30 px-4 py-2.5 flex items-center justify-between shadow-sm">
            <span className="font-display font-extrabold text-sm text-[#E07A82]">
              الفريق الأحمر
            </span>
            <span className="text-xs font-mono font-bold text-rose-200 tabular-nums">
              {redTotalCount} لاعب
            </span>
          </div>

          {renderRoleCard('red', 'operative', redOperatives)}
          {renderRoleCard('red', 'spymaster', redSpymasters)}
        </section>
      </div>

      {/* Validation & Error Banner */}
      {(error || hasOneEmptyTeam) && (
        <div
          role="alert"
          className="rounded-2xl bg-[#B83842]/15 border border-[#C9444F]/40 px-4 py-3 text-rose-100 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#E07A82]" />
            <span>
              {error ??
                'يحتاج كل من الفريق الأحمر والفريق الأزرق إلى لاعب واحد على الأقل قبل بدء اللعبة.'}
            </span>
          </div>
          {isHost && hasOneEmptyTeam && (
            <button
              type="button"
              onClick={() => {
                sound.click();
                onShuffleTeams();
              }}
              className="min-h-[32px] px-3 rounded-xl bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37] text-white font-display font-bold text-xs cursor-pointer transition-colors"
            >
              توزيع تلقائي الآن
            </button>
          )}
        </div>
      )}

      {/* Prominent Bottom Launch CTA */}
      <div className="flex flex-col items-center gap-2 pt-1">
        {isHost ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.985 }}
            disabled={!canLaunch}
            onClick={() => {
              sound.click();
              onLaunchBoard();
            }}
            className="w-full max-w-lg min-h-[54px] px-8 rounded-2xl bg-[#2FA85A] hover:bg-[#38B865] disabled:bg-[#222630] disabled:text-[#8B93A2] text-white font-display font-extrabold text-base sm:text-lg shadow-md shadow-black/25 border border-emerald-400/25 inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>ابدأ اللعبة</span>
          </motion.button>
        ) : (
          <div className="w-full max-w-lg min-h-[50px] px-6 rounded-2xl bg-[#1B1E26] border border-white/[0.08] text-amber-300 text-sm font-display font-bold flex items-center justify-center text-center">
            بانتظار صاحب الغرفة لضبط الإعدادات والضغط على «ابدأ اللعبة»...
          </div>
        )}
      </div>
    </motion.div>
  );
}
