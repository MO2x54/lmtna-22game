import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  RotateCcw,
  Settings,
  Shield,
  UserCog,
  Users,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { sound } from '../../lib/sound';
import type {
  CodenamesRole,
  CodenamesSettings,
  CodenamesTeam,
  Player,
  RoomState,
} from '../../types/game';
import { CodenamesBoard } from './CodenamesBoard';
import { CodenamesResults } from './CodenamesResults';
import { CodenamesRulesModal } from './CodenamesRulesModal';
import {
  CodenamesSettingsModal,
  type CodenamesSettingsTab,
} from './CodenamesSettingsModal';
import { CodenamesTeamSetup } from './CodenamesTeamSetup';

const COLORBLIND_STORAGE_KEY = 'lametna_codenames_colorblind';

interface CodenamesGameProps {
  room: RoomState;
  players: Player[];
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
  onResetTable: () => void;
  onLaunchBoard: () => void;
  onSubmitClue: (word: string, count: number) => void;
  onToggleSuggestion: (cardIndex: number) => void;
  onGuessCard: (cardIndex: number) => void;
  onEndTurn: (timedOut?: boolean) => void;
  onEditTeams: () => void;
  onUpdatePlayerAvatar?: (avatarId: string) => void;
  onUpdatePlayerName?: (name: string) => void;
  onOpenRules?: () => void;
  onOpenPlayerManager?: () => void;
  onReturnToLobby: () => Promise<void> | void;
  onLeaveRoom?: () => void;
}

export function CodenamesGame({
  room,
  players,
  currentPlayerId,
  isHost,
  error,
  onAssignPlayer,
  onUpdateSettings,
  onShuffleTeams,
  onResetTeams,
  onResetTable,
  onLaunchBoard,
  onSubmitClue,
  onToggleSuggestion,
  onGuessCard,
  onEndTurn,
  onEditTeams,
  onUpdatePlayerAvatar,
  onUpdatePlayerName,
  onOpenRules: _onOpenRules,
  onOpenPlayerManager,
  onReturnToLobby,
  onLeaveRoom,
}: CodenamesGameProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<CodenamesSettingsTab>('player');
  const [confirmReturnLobby, setConfirmReturnLobby] = useState(false);
  const [isReturningToLobby, setIsReturningToLobby] = useState(false);
  const [colorblindMode, setColorblindMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLORBLIND_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!confirmReturnLobby) return;
    const timer = window.setTimeout(() => setConfirmReturnLobby(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReturnLobby]);

  const game = room.codenamesGame;
  if (!game) return null;

  const openModal = (tab: CodenamesSettingsTab) => {
    sound.click();
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const handleConfirmReturnLobby = async () => {
    if (!isHost || isReturningToLobby) return;
    setConfirmReturnLobby(false);
    setIsReturningToLobby(true);
    try {
      await Promise.resolve(onReturnToLobby());
    } finally {
      setIsReturningToLobby(false);
    }
  };

  const handleToggleColorblind = () => {
    setColorblindMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLORBLIND_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const phaseLabel =
    game.phase === 'team-setup'
      ? 'تجهيز الفرق والإعدادات'
      : game.phase === 'playing'
        ? `الجولة ${game.roundNumber}`
        : `نتيجة الجولة ${game.roundNumber}`;

  const isPlayingBoard = game.phase === 'playing';
  const handleOpenRules = () => {
    sound.click();
    setRulesOpen(true);
  };

  return (
    <div
      className={
        isPlayingBoard
          ? 'w-full max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-5 py-1.5 sm:py-2 flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden'
          : 'w-full max-w-[1440px] mx-auto px-2.5 sm:px-5 lg:px-6 py-3 sm:py-4 space-y-3.5 sm:space-y-4 overflow-x-clip'
      }
    >
      {/* Unified Organized Codenames Header & Controls Bar */}
      <header
        className={`shrink-0 rounded-2xl bg-[#1B1E26]/95 border border-white/[0.08] shadow-sm shadow-black/25 ${
          isPlayingBoard ? 'px-2 py-1.5 sm:px-3.5 sm:py-2' : 'px-3 py-2.5 sm:px-4 sm:py-3'
        }`}
      >
        {isPlayingBoard ? (
          isHost && confirmReturnLobby ? (
            /* Full-width non-crowding return confirmation bar on playing screen */
            <div className="flex items-center justify-between gap-2 min-h-[34px] sm:min-h-[36px]">
              <div className="flex items-center gap-2 min-w-0">
                <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs sm:text-sm font-display font-extrabold text-amber-200 truncate">
                  هل تريد الرجوع إلى اللوبي؟
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={isReturningToLobby}
                  onClick={() => void handleConfirmReturnLobby()}
                  className="min-h-[32px] px-3 rounded-xl bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37] text-white text-xs font-display font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isReturningToLobby ? 'جارٍ...' : 'نعم، رجوع'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReturnLobby(false)}
                  className="min-h-[32px] px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] text-[#B4BAC6] hover:text-[#ECEEF2] text-xs font-display font-bold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
              {/* RTL Start (Right): Back + Title + Independent Room Code Badge + Round Chip */}
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                {isHost && (
                  <button
                    type="button"
                    disabled={isReturningToLobby}
                    onClick={() => {
                      sound.click();
                      setConfirmReturnLobby(true);
                    }}
                    title="رجوع للوبي"
                    aria-label="رجوع للوبي"
                    className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-xs font-display font-bold text-[#ECEEF2] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="hidden sm:inline">رجوع للوبي</span>
                  </button>
                )}

                <h1 className="font-display font-extrabold text-sm sm:text-base text-[#ECEEF2] whitespace-nowrap shrink-0">
                  كود نيمز
                </h1>

                {/* Independent Room Code Badge (never merges or collides with title/buttons) */}
                <span
                  title={`كود الغرفة: ${room.code}`}
                  className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#16191F] border border-white/[0.1] text-[11px] sm:text-xs font-mono font-bold text-[#ECEEF2] tabular-nums tracking-wider whitespace-nowrap shrink-0"
                >
                  {room.code}
                </span>

                {/* Independent Round Badge */}
                <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-lg bg-amber-400/10 border border-amber-400/25 text-[10px] sm:text-xs font-display font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                  <span className="md:hidden">ج{game.roundNumber}</span>
                  <span className="hidden md:inline">{phaseLabel}</span>
                </span>
              </div>

              {/* RTL End (Left): Compact Icon Controls on Mobile, Full Labeled Controls on sm+ */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {isHost && onOpenPlayerManager && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.click();
                      onOpenPlayerManager();
                    }}
                    title="إدارة اللاعبين"
                    aria-label="إدارة اللاعبين"
                    className="h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <UserCog className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="hidden lg:inline">إدارة اللاعبين</span>
                  </button>
                )}

                {/* Desktop/Tablet explicit Admin & Reset buttons (on mobile consolidated into Settings/Admin button below) */}
                <button
                  type="button"
                  onClick={() => openModal(isHost ? 'admin' : 'player')}
                  title={isHost ? 'لوحة الأدمن واللاعبين' : 'قائمة اللاعبين'}
                  aria-label={isHost ? 'لوحة الأدمن واللاعبين' : 'قائمة اللاعبين'}
                  className="hidden sm:inline-flex h-9 px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  {isHost ? (
                    <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : (
                    <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <span className="hidden md:inline">{isHost ? 'الأدمن' : 'اللاعبون'}</span>
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-[#222630] text-amber-300 tabular-nums leading-none">
                    {players.length}
                  </span>
                </button>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => openModal('admin')}
                    title="إعادة ضبط الطاولة"
                    aria-label="إعادة ضبط الطاولة"
                    className="hidden sm:inline-flex h-9 px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-[#C9444F]/45 text-[#ECEEF2] text-xs font-display font-bold items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#E07A82] shrink-0" />
                    <span className="hidden xl:inline">إعادة الطاولة</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleOpenRules}
                  title="القوانين وأنواع البطاقات"
                  aria-label="القوانين وأنواع البطاقات"
                  className="h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden md:inline">القوانين</span>
                </button>

                <button
                  type="button"
                  onClick={() => openModal(isHost ? 'admin' : 'player')}
                  title={isHost ? 'الإعدادات والأدمن وإعادة الطاولة' : 'الإعدادات'}
                  aria-label={isHost ? 'الإعدادات والأدمن وإعادة الطاولة' : 'الإعدادات'}
                  className="h-8 w-8 sm:h-9 sm:w-auto sm:px-2.5 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden md:inline">الإعدادات</span>
                </button>
              </div>
            </div>
          )
        ) : (
          <div className="flex flex-col gap-2.5">
            {/* Row 1: Back + Title + Independent Room Code Badge (cleanly spaced, zero collision) */}
            {isHost && confirmReturnLobby ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#16191F] border border-amber-400/40 px-3 py-2">
                <span className="text-xs sm:text-sm font-display font-extrabold text-amber-200">
                  هل تريد الرجوع إلى اللوبي؟
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isReturningToLobby}
                    onClick={() => void handleConfirmReturnLobby()}
                    className="min-h-[32px] px-3 rounded-lg bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37] text-white text-xs font-display font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isReturningToLobby ? 'جارٍ...' : 'نعم، رجوع'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReturnLobby(false)}
                    className="min-h-[32px] px-2.5 rounded-lg bg-[#222630] hover:bg-white/[0.08] border border-white/[0.1] text-[#B4BAC6] hover:text-[#ECEEF2] text-xs font-display font-bold transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
                <div className="flex items-center justify-between lg:justify-start gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    {isHost && (
                      <button
                        type="button"
                        disabled={isReturningToLobby}
                        onClick={() => {
                          sound.click();
                          setConfirmReturnLobby(true);
                        }}
                        className="min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-xs font-display font-bold text-[#ECEEF2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>رجوع للوبي</span>
                      </button>
                    )}

                    <h1 className="font-display font-extrabold text-base sm:text-lg text-[#ECEEF2] whitespace-nowrap shrink-0">
                      كود نيمز
                    </h1>

                    {/* Independent Room Code Badge */}
                    <span
                      title={`كود الغرفة: ${room.code}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#16191F] border border-white/[0.1] text-[11px] sm:text-xs font-mono font-bold text-[#ECEEF2] tabular-nums tracking-wider whitespace-nowrap shrink-0"
                    >
                      <span className="hidden sm:inline font-display font-semibold text-[#8B93A2] tracking-normal">
                        غرفة
                      </span>
                      <span>{room.code}</span>
                    </span>
                  </div>

                  {/* Desktop/Tablet Phase Pill */}
                  <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-xl bg-amber-400/10 border border-amber-400/25 text-xs font-display font-bold text-amber-300 whitespace-nowrap shrink-0">
                    {phaseLabel}
                  </span>
                </div>

                {/* Mobile Phase Subtitle Strip (own dedicated clean line so it never touches room.code) */}
                <div className="sm:hidden flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-400/10 border border-amber-400/25 text-[11px] font-display font-bold text-amber-300 whitespace-nowrap">
                    {phaseLabel}
                  </span>
                  <span className="text-[11px] text-[#8B93A2] font-semibold">
                    {players.length} لاعبين في الغرفة
                  </span>
                </div>

                {/* Row 2 / Left (RTL): Symmetrical 2-Column Mobile Grid -> Clean Row on sm+ */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-start lg:justify-end gap-1.5 sm:gap-2">
                  {isHost && onOpenPlayerManager && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.click();
                        onOpenPlayerManager();
                      }}
                      className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <UserCog className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>إدارة اللاعبين</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openModal(isHost ? 'admin' : 'player')}
                    className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {isHost ? (
                      <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : (
                      <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span>{isHost ? 'الأدمن' : 'اللاعبون'}</span>
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-[#222630] text-amber-300 tabular-nums leading-none">
                      {players.length}
                    </span>
                  </button>

                  {isHost && game.phase !== 'team-setup' && (
                    <button
                      type="button"
                      onClick={() => openModal('admin')}
                      title="إعادة ضبط الطاولة"
                      aria-label="إعادة ضبط الطاولة"
                      className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-[#C9444F]/45 text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#E07A82] shrink-0" />
                      <span>إعادة الطاولة</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleOpenRules}
                    className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>القوانين</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openModal('player')}
                    className="min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] hover:border-white/[0.18] text-[#ECEEF2] text-xs font-display font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>الإعدادات</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Active Phase Content */}
      <AnimatePresence mode="wait">
        {game.phase === 'team-setup' && (
          <CodenamesTeamSetup
            key="codenames-setup"
            game={game}
            players={players}
            hostId={room.hostId}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            error={error}
            onAssignPlayer={onAssignPlayer}
            onUpdateSettings={onUpdateSettings}
            onShuffleTeams={onShuffleTeams}
            onResetTeams={onResetTeams}
            onLaunchBoard={onLaunchBoard}
            onOpenRules={handleOpenRules}
          />
        )}

        {game.phase === 'playing' && (
          <CodenamesBoard
            key={`codenames-board-${game.roundNumber}`}
            game={game}
            players={room.players}
            hostId={room.hostId}
            currentPlayerId={currentPlayerId}
            isHost={isHost}
            error={error}
            colorblindMode={colorblindMode}
            onAssignPlayer={onAssignPlayer}
            onSubmitClue={onSubmitClue}
            onToggleSuggestion={onToggleSuggestion}
            onGuessCard={onGuessCard}
            onEndTurn={onEndTurn}
            onOpenRules={handleOpenRules}
          />
        )}

        {game.phase === 'finished' && (
          <CodenamesResults
            key={`codenames-results-${game.roundNumber}`}
            game={game}
            players={players}
            isHost={isHost}
            onNewRound={onLaunchBoard}
            onEditTeams={onEditTeams}
            onReturnToLobby={onReturnToLobby}
          />
        )}
      </AnimatePresence>

      {/* Dedicated Arabic Codenames Rules & Card Types Modal */}
      <CodenamesRulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {/* Player / Admin / Preferences Modal */}
      <CodenamesSettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        game={game}
        players={players}
        playersMap={room.players}
        hostId={room.hostId}
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        colorblindMode={colorblindMode}
        onToggleColorblindMode={handleToggleColorblind}
        onClose={() => setSettingsOpen(false)}
        onAssignPlayer={onAssignPlayer}
        onUpdateSettings={onUpdateSettings}
        onShuffleTeams={onShuffleTeams}
        onResetTeams={onResetTeams}
        onResetTable={onResetTable}
        onNewRound={onLaunchBoard}
        onUpdatePlayerAvatar={onUpdatePlayerAvatar}
        onUpdatePlayerName={onUpdatePlayerName}
        onReturnToLobby={onReturnToLobby}
        onLeaveRoom={onLeaveRoom}
      />
    </div>
  );
}
