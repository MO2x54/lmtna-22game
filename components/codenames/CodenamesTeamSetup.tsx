import {
  AlertCircle,
  ArrowLeftRight,
  Crown,
  Eye,
  Play,
  Shield,
  Shuffle,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import type {
  CodenamesGameState,
  CodenamesRole,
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
    team: CodenamesTeam,
    role: CodenamesRole,
  ) => void;
  onShuffleTeams: () => void;
  onLaunchBoard: () => void;
}

export function CodenamesTeamSetup({
  game,
  players,
  hostId,
  currentPlayerId,
  isHost,
  error,
  onAssignPlayer,
  onShuffleTeams,
  onLaunchBoard,
}: CodenamesTeamSetupProps) {
  const redPlayers = players
    .filter((p) => game.assignments[p.id]?.team === 'red')
    .sort((a, b) =>
      game.assignments[a.id]?.role === 'spymaster'
        ? -1
        : game.assignments[b.id]?.role === 'spymaster'
          ? 1
          : 0,
    );

  const bluePlayers = players
    .filter((p) => game.assignments[p.id]?.team === 'blue')
    .sort((a, b) =>
      game.assignments[a.id]?.role === 'spymaster'
        ? -1
        : game.assignments[b.id]?.role === 'spymaster'
          ? 1
          : 0,
    );

  const canLaunch = redPlayers.length > 0 && bluePlayers.length > 0;

  const renderTeamCard = (team: CodenamesTeam, members: Player[]) => {
    const isRed = team === 'red';
    const otherTeam: CodenamesTeam = isRed ? 'blue' : 'red';
    const title = isRed ? 'الفريق الأحمر' : 'الفريق الأزرق';
    const borderClass = isRed ? 'border-rose-500/35' : 'border-sky-500/35';
    const titleColor = isRed ? 'text-rose-300' : 'text-sky-300';
    const spymasterAccent = isRed
      ? 'text-rose-300 bg-rose-500/15 border-rose-500/35'
      : 'text-sky-300 bg-sky-500/15 border-sky-500/35';

    const myAssignment = game.assignments[currentPlayerId];
    const isOnThisTeam = myAssignment?.team === team;

    return (
      <section
        aria-label={title}
        className={`rounded-3xl bg-[#161F33] border ${borderClass} p-5 sm:p-6 space-y-4 flex flex-col justify-between`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className={`font-display font-extrabold text-xl flex items-center gap-2 ${titleColor}`}>
              <Shield className="w-5 h-5" />
              <span>{title}</span>
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {members.length} {members.length === 1 ? 'لاعب' : 'لاعبين'}
            </span>
          </div>

          {members.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              لا يوجد لاعبون في هذا الفريق حالياً
            </p>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {members.map((player) => {
                const avatar = getAvatarById(player.avatarId);
                const role = game.assignments[player.id]?.role ?? 'operative';
                const isSpymaster = role === 'spymaster';
                const isSelf = player.id === currentPlayerId;
                const canEdit = isSelf;

                return (
                  <li
                    key={player.id}
                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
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
                        <div className="flex items-center gap-1.5 text-xs">
                          {isSpymaster ? (
                            <span className={`font-semibold inline-flex items-center gap-1 ${titleColor}`}>
                              <Eye className="w-3.5 h-3.5" />
                              <span>قائد الفريق (Spymaster)</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" />
                              <span>عضو مخمّن</span>
                            </span>
                          )}
                          {isSelf && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span className="text-amber-300/90">أنت</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {canEdit && (
                      <div className="flex items-center gap-2 shrink-0">
                        {!isSpymaster && (
                          <button
                            type="button"
                            onClick={() => onAssignPlayer(player.id, team, 'spymaster')}
                            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${spymasterAccent}`}
                          >
                            تعيين كقائد
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onAssignPlayer(player.id, otherTeam, 'operative')}
                          title={isRed ? 'نقل للفريق الأزرق' : 'نقل للفريق الأحمر'}
                          className="min-h-[38px] px-3 rounded-xl bg-[#0E1525] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>{isRed ? 'للأزرق' : 'للأحمر'}</span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {!isOnThisTeam && (
          <button
            type="button"
            onClick={() => onAssignPlayer(currentPlayerId, team, 'operative')}
            className="w-full min-h-[44px] px-4 rounded-2xl bg-[#0E1525] border border-white/10 hover:border-white/25 text-sm font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            انضمام إلى {title}
          </button>
        )}
      </section>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Intro & Roles Explanation */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display font-extrabold text-2xl text-white">
            توزيع الفرق والقادة
          </h2>
          <p className="text-sm text-slate-400">
            قائد كل فريق يرى ألوان البطاقات ويعطي تلميحات، بينما الأعضاء يخمّنون الكلمات.
          </p>
        </div>

        {isHost && (
          <button
            type="button"
            onClick={onShuffleTeams}
            className="min-h-[44px] px-4 rounded-2xl bg-[#161F33] border border-white/10 hover:border-amber-400/40 text-sm font-semibold text-slate-100 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-4 h-4 text-amber-400" />
            <span>توزيع عشوائي</span>
          </button>
        )}
      </div>

      {/* Red vs Blue Team Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderTeamCard('red', redPlayers)}
        {renderTeamCard('blue', bluePlayers)}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-500/12 border border-rose-500/30 px-4 py-3 text-sm text-rose-200 flex items-center gap-2.5"
        >
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Launch Board Footer */}
      <section className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {isHost ? (
          <>
            <p className="text-sm text-slate-300">
              {canLaunch
                ? 'الفرق جاهزة — ابدأ الآن لتوليد لوحة من ٢٥ كلمة عربية وخريطة سرية للقادة.'
                : 'تأكد من وجود لاعب واحد على الأقل في كل من الفريق الأحمر والفريق الأزرق.'}
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={!canLaunch}
              onClick={onLaunchBoard}
              className="w-full sm:w-auto min-h-[52px] px-8 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-[#0D1321] font-display font-extrabold text-base inline-flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/15 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>ابدأ اللوحة</span>
            </motion.button>
          </>
        ) : (
          <p className="text-sm text-slate-400 text-center w-full">
            يمكنك اختيار فريقك أو دورك الآن — بانتظار صاحب الغرفة لبدء اللوحة...
          </p>
        )}
      </section>
    </motion.div>
  );
}
