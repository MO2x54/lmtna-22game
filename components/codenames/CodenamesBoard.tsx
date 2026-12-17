import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Crown,
  Eye,
  EyeOff,
  History,
  Infinity as InfinityIcon,
  KeyRound,
  Pointer,
  Send,
  Shield,
  Skull,
  Sparkles,
  Square,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import {
  CODENAMES_UNLIMITED_CLUE_COUNT,
  formatClueCount,
  getActiveTurnDurationSec,
  getCardSuggestedBy,
  getTeamLabel,
  isUnlimitedClueCount,
  normalizeCodenamesSettings,
} from '../../lib/codenamesEngine';
import { sound } from '../../lib/sound';
import type {
  CodenamesCard,
  CodenamesCardColor,
  CodenamesGameState,
  CodenamesRole,
  CodenamesTeam,
  Player,
} from '../../types/game';

interface CodenamesBoardProps {
  game: CodenamesGameState;
  players: Record<string, Player>;
  hostId: string;
  currentPlayerId: string;
  isHost: boolean;
  error: string | null;
  colorblindMode: boolean;
  onAssignPlayer: (
    targetPlayerId: string,
    team: CodenamesTeam | null,
    role: CodenamesRole | 'spectator',
  ) => void;
  onSubmitClue: (word: string, count: number) => void;
  onToggleSuggestion: (cardIndex: number) => void;
  onGuessCard: (cardIndex: number) => void;
  onEndTurn: (timedOut?: boolean) => void;
  onOpenRules?: () => void;
}

const CLUE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function getCardTypeShortLabel(color: CodenamesCardColor): string {
  switch (color) {
    case 'blue':
      return 'أزرق';
    case 'red':
      return 'أحمر';
    case 'neutral':
      return 'مارة أبرياء';
    case 'assassin':
      return 'القاتل';
  }
}

interface CardFacePalette {
  outer: string;
  innerBorder: string;
  top: string;
  bar: string;
}

/**
 * Unrevealed Front Face palette:
 * - Operatives / Spectators: classic warm cream-peach outer + warm cocoa word plaque (matching Image 1)
 * - Spymasters (key visible): vibrant 4-color split tabletop cards (matching Image 2)
 */
function getFrontFacePalette(
  color: CodenamesCardColor,
  showKeyColors: boolean,
): CardFacePalette {
  if (!showKeyColors) {
    return {
      outer: 'bg-[#E8CEB0] border-[#F2DEC6] shadow-[0_2px_6px_rgba(0,0,0,0.34)]',
      innerBorder: 'border-[#B88F66]/50',
      top: 'bg-[#DFC09C] text-[#5E4630]',
      bar: 'bg-[#7A5E45] text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
    };
  }

  switch (color) {
    case 'blue':
      return {
        outer: 'bg-[#3A9BCE] border-[#7DC4E6] shadow-[0_2px_6px_rgba(0,0,0,0.34)]',
        innerBorder: 'border-[#166694]/45',
        top: 'bg-[#227DB2] text-white',
        bar: 'bg-[#124B6E] text-[#F2F8FC] shadow-[inset_0_1px_0_rgba(125,211,252,0.18)]',
      };
    case 'red':
      return {
        outer: 'bg-[#D66855] border-[#E9A195] shadow-[0_2px_6px_rgba(0,0,0,0.34)]',
        innerBorder: 'border-[#9A3224]/45',
        top: 'bg-[#BE4A3A] text-white',
        bar: 'bg-[#78271D] text-[#FDF5F4] shadow-[inset_0_1px_0_rgba(254,202,202,0.15)]',
      };
    case 'neutral':
      return {
        outer: 'bg-[#E8CEB0] border-[#F2DEC6] shadow-[0_2px_6px_rgba(0,0,0,0.34)]',
        innerBorder: 'border-[#B88F66]/50',
        top: 'bg-[#DFC09C] text-[#5E4630]',
        bar: 'bg-[#7A5E45] text-[#FAF7F2]',
      };
    case 'assassin':
      return {
        outer: 'bg-[#70757F] border-[#B4BAC6] shadow-[0_2px_8px_rgba(0,0,0,0.5)]',
        innerBorder: 'border-[#1F2228]/55',
        top: 'bg-[#434750] text-[#ECEEF2]',
        bar: 'bg-[#1F2228] text-[#ECEEF2] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]',
      };
  }
}

/**
 * Revealed Back Face palette (shown after smooth 3D card flip):
 * Bold agent/bystander/assassin plaque with unmistakable identity emblem & revealed check.
 */
function getRevealedBackPalette(color: CodenamesCardColor): {
  outer: string;
  emblemBg: string;
  bar: string;
  badgeText: string;
} {
  switch (color) {
    case 'blue':
      return {
        outer:
          'bg-gradient-to-b from-[#2482B8] to-[#13517A] border-[#78BCE0] shadow-[0_3px_10px_rgba(0,0,0,0.38)]',
        emblemBg: 'bg-[#0C3552]/65 border-[#78BCE0]/45 text-sky-100',
        bar: 'bg-[#09273D]/90 border-[#78BCE0]/30 text-[#F2F8FC]',
        badgeText: 'text-sky-100',
      };
    case 'red':
      return {
        outer:
          'bg-gradient-to-b from-[#C44D3D] to-[#87291E] border-[#E59E94] shadow-[0_3px_10px_rgba(0,0,0,0.38)]',
        emblemBg: 'bg-[#541710]/65 border-[#E59E94]/45 text-rose-100',
        bar: 'bg-[#3D100B]/90 border-[#E59E94]/30 text-[#FDF5F4]',
        badgeText: 'text-rose-100',
      };
    case 'neutral':
      return {
        outer:
          'bg-gradient-to-b from-[#DEC2A0] to-[#BD9B75] border-[#EFE0CC] shadow-[0_2px_8px_rgba(0,0,0,0.3)]',
        emblemBg: 'bg-[#6A5038]/25 border-[#7A5E45]/45 text-[#4A3523]',
        bar: 'bg-[#6A5038]/92 border-[#EFE0CC]/30 text-[#FAF7F2]',
        badgeText: 'text-[#4A3523]',
      };
    case 'assassin':
      return {
        outer:
          'bg-gradient-to-b from-[#343840] to-[#16181D] border-[#9BA3B0] shadow-[0_4px_12px_rgba(0,0,0,0.65)]',
        emblemBg: 'bg-black/65 border-[#E07A82]/45 text-[#E07A82]',
        bar: 'bg-[#101216] border-white/20 text-[#ECEEF2]',
        badgeText: 'text-[#E07A82]',
      };
  }
}

export function CodenamesBoard({
  game,
  players,
  hostId,
  currentPlayerId,
  isHost,
  error,
  colorblindMode,
  onAssignPlayer,
  onSubmitClue,
  onToggleSuggestion,
  onGuessCard,
  onEndTurn,
  onOpenRules,
}: CodenamesBoardProps) {
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState<number>(2);
  const [countPickerOpen, setCountPickerOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [hideKeyTemporarily, setHideKeyTemporarily] = useState(false);
  const [lastFocusedCardIndex, setLastFocusedCardIndex] = useState<number | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<'teams' | 'log' | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const timedOutTurnRef = useRef<string | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const clueInputRef = useRef<HTMLInputElement | null>(null);

  const settings = normalizeCodenamesSettings(game.settings);
  const myAssignment = game.assignments[currentPlayerId];
  const isMyTeamTurn = myAssignment?.team === game.currentTeam;
  const isSpymaster = myAssignment?.role === 'spymaster';
  const isOperative = myAssignment?.role === 'operative';
  const showKeyColors = isSpymaster && !hideKeyTemporarily;

  const canGiveClue =
    game.phase === 'playing' &&
    game.turnStage === 'giving-clue' &&
    isMyTeamTurn &&
    isSpymaster;

  const canGuess =
    game.phase === 'playing' &&
    game.turnStage === 'guessing' &&
    isMyTeamTurn &&
    isOperative;

  const canEndTurn =
    game.phase === 'playing' &&
    game.turnStage === 'guessing' &&
    isMyTeamTurn &&
    isOperative;

  const canSwitchTeamMidGame = !settings.teamsLocked || isHost;
  const isRedTurn = game.currentTeam === 'red';
  const currentTeamForPreposition = isRedTurn ? 'للفريق الأحمر' : 'للفريق الأزرق';
  const activeClueUnlimited = isUnlimitedClueCount(game.currentClue?.count);

  // Stage-specific active timer duration (Clue Timer vs Guessing Timer)
  const activeStageDurationSec = useMemo(
    () => getActiveTurnDurationSec(settings, game.turnStage),
    [settings, game.turnStage],
  );

  useEffect(() => {
    setLastFocusedCardIndex(null);
  }, [game.turnNumber, game.turnStage, game.currentTeam]);

  useEffect(() => {
    if (
      lastFocusedCardIndex !== null &&
      game.board[lastFocusedCardIndex]?.revealed
    ) {
      setLastFocusedCardIndex(null);
    }
  }, [game.board, lastFocusedCardIndex]);

  useEffect(() => {
    if (!countPickerOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setCountPickerOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [countPickerOpen]);

  useEffect(() => {
    if (
      activeStageDurationSec === null ||
      !game.turnStartedAt ||
      game.phase !== 'playing'
    ) {
      return;
    }
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [activeStageDurationSec, game.turnStartedAt, game.phase]);

  const remainingSec = useMemo(() => {
    if (activeStageDurationSec === null || !game.turnStartedAt) return null;
    const elapsed = Math.floor((nowMs - game.turnStartedAt) / 1000);
    return Math.max(0, activeStageDurationSec - elapsed);
  }, [activeStageDurationSec, game.turnStartedAt, nowMs]);

  useEffect(() => {
    if (remainingSec !== 0 || !isHost || game.phase !== 'playing') return;
    const turnKey = `${game.roundNumber}-${game.turnNumber}-${game.turnStage}`;
    if (timedOutTurnRef.current === turnKey) return;
    timedOutTurnRef.current = turnKey;
    onEndTurn(true);
  }, [
    remainingSec,
    isHost,
    game.phase,
    game.roundNumber,
    game.turnNumber,
    game.turnStage,
    onEndTurn,
  ]);

  const roster = useMemo(() => {
    const all = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);
    const filterBy = (team: CodenamesTeam, role: CodenamesRole) =>
      all.filter(
        (p) =>
          game.assignments[p.id]?.team === team &&
          game.assignments[p.id]?.role === role,
      );
    return {
      redOperatives: filterBy('red', 'operative'),
      redSpymasters: filterBy('red', 'spymaster'),
      blueOperatives: filterBy('blue', 'operative'),
      blueSpymasters: filterBy('blue', 'spymaster'),
      spectators: all.filter((p) => !game.assignments[p.id]),
    };
  }, [players, game.assignments]);

  const activeTeamNeedsSpymaster =
    game.turnStage === 'giving-clue' &&
    (game.currentTeam === 'blue'
      ? roster.blueSpymasters.length === 0
      : roster.redSpymasters.length === 0);

  const activeTeamNeedsOperative =
    game.turnStage === 'guessing' &&
    (game.currentTeam === 'blue'
      ? roster.blueOperatives.length === 0
      : roster.redOperatives.length === 0);

  const suggestedCards = useMemo(
    () =>
      game.board.filter(
        (c) => !c.revealed && getCardSuggestedBy(game, c.index).length > 0,
      ),
    [game],
  );

  const focusedSuggestedCard = useMemo(() => {
    if (
      lastFocusedCardIndex !== null &&
      game.board[lastFocusedCardIndex] &&
      !game.board[lastFocusedCardIndex].revealed &&
      getCardSuggestedBy(game, lastFocusedCardIndex).length > 0
    ) {
      return game.board[lastFocusedCardIndex];
    }
    return suggestedCards[0] ?? null;
  }, [game, lastFocusedCardIndex, suggestedCards]);

  const gameLog = game.gameLog ?? [];

  const handleClueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const trimmed = clueWord.trim();
    if (!trimmed) {
      setLocalError('اكتب كلمة تلميح واحدة أولاً.');
      return;
    }
    if (/\s/.test(trimmed)) {
      setLocalError('التلميح يجب أن يكون كلمة واحدة فقط بدون مسافات.');
      return;
    }
    onSubmitClue(trimmed, clueCount);
    setClueWord('');
    setCountPickerOpen(false);
  };

  const handleCardBodyTap = (card: CodenamesCard) => {
    if (!canGuess || card.revealed) return;
    const alreadyMine = getCardSuggestedBy(game, card.index).includes(currentPlayerId);
    setLastFocusedCardIndex(alreadyMine ? null : card.index);
    onToggleSuggestion(card.index);
  };

  const handleConfirmCard = (cardIndex: number) => {
    if (!canGuess) return;
    setLastFocusedCardIndex(null);
    onGuessCard(cardIndex);
  };

  /**
   * Renders one team's sleek side column matching Image 2:
   * - Operatives vibrant gradient card
   * - Big remaining counter + stylized agent thumbnail card
   * - Spymasters vibrant gradient card with avatar + golden crown + name pill
   */
  const renderTeamSidePanels = (team: CodenamesTeam, compact = false) => {
    const isBlue = team === 'blue';
    const isActiveTeam = game.currentTeam === team;
    const remaining = isBlue ? game.blueRemaining : game.redRemaining;
    const operatives = isBlue ? roster.blueOperatives : roster.redOperatives;
    const spymasters = isBlue ? roster.blueSpymasters : roster.redSpymasters;
    const isMeOperative = myAssignment?.team === team && myAssignment.role === 'operative';
    const isMeSpymaster = myAssignment?.team === team && myAssignment.role === 'spymaster';

    const opSurface = isBlue
      ? 'bg-gradient-to-b from-[#2377AD] to-[#175580] border-[#6BB7DF]/45'
      : 'bg-gradient-to-b from-[#A84639] to-[#803026] border-[#E09B91]/45';

    const spySurface = isBlue
      ? 'bg-gradient-to-b from-[#2A87C0] to-[#1B6496] border-[#78BCE0]/50'
      : 'bg-gradient-to-b from-[#B44B3D] to-[#8A3429] border-[#E5A399]/50';

    const pillBg = isBlue
      ? 'bg-[#0D3959]/90 border-sky-300/30'
      : 'bg-[#4F1A13]/90 border-rose-300/30';

    return (
      <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-2.5'}`}>
        {/* 1. OPERATIVES CARD */}
        <section
          className={`relative rounded-2xl border p-2.5 overflow-hidden shadow-md shadow-black/25 transition-shadow ${opSurface} ${
            isActiveTeam && game.turnStage === 'guessing'
              ? 'ring-2 ring-amber-300/85'
              : ''
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 -left-2 opacity-[0.14] text-black"
          >
            <Users className="w-16 h-16" />
          </div>
          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-display font-extrabold text-xs tracking-wide text-white/95">
                المخمّنون
              </span>
              {canSwitchTeamMidGame && !isMeOperative && (
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    onAssignPlayer(currentPlayerId, team, 'operative');
                  }}
                  className="px-2 py-0.5 rounded-lg bg-black/30 hover:bg-black/45 border border-white/25 text-[10px] font-display font-bold text-white transition-colors cursor-pointer"
                >
                  انضم
                </button>
              )}
            </div>

            {operatives.length === 0 ? (
              <p className="text-[11px] text-white/75 text-center py-1.5">
                لا يوجد مخمّنون
              </p>
            ) : (
              <div className="flex flex-wrap justify-center gap-1.5">
                {operatives.map((p) => {
                  const av = getAvatarById(p.avatarId);
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col items-center gap-0.5 max-w-[66px]"
                    >
                      <div className="relative">
                        <span
                          className={`w-8 h-8 rounded-full ${av.bgClass} border-2 ${
                            p.id === currentPlayerId
                              ? 'border-amber-300'
                              : 'border-white/75'
                          } flex items-center justify-center text-sm shadow`}
                        >
                          {av.emoji}
                        </span>
                        {p.id === hostId && (
                          <Crown className="w-3 h-3 text-amber-300 absolute -top-1.5 -right-1 drop-shadow" />
                        )}
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold text-white truncate max-w-full leading-none ${pillBg}`}
                      >
                        {p.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 2. SCORE COUNTER + AGENT CARD THUMBNAIL */}
        <div
          className={`flex items-center justify-center gap-2.5 px-1.5 py-0.5 ${
            isBlue ? 'flex-row' : 'flex-row-reverse'
          }`}
        >
          <motion.span
            key={`${team}-${remaining}`}
            initial={{ scale: 1.25, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="font-mono font-extrabold text-[clamp(1.6rem,2.3vw,2.25rem)] text-[#ECEEF2] tabular-nums leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
          >
            {remaining}
          </motion.span>
          <div
            aria-hidden="true"
            className={`w-[clamp(74px,6vw,92px)] h-[clamp(38px,4.8dvh,50px)] rounded-xl border-2 relative overflow-hidden flex items-center justify-center shadow-md shadow-black/30 ${
              isBlue
                ? 'bg-gradient-to-br from-[#144469] via-[#2274A8] to-[#0E2F4A] border-[#78BCE0]/60'
                : 'bg-gradient-to-br from-[#63221A] via-[#A63F32] to-[#3D140F] border-[#E5A399]/60'
            }`}
          >
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_30%_25%,white,transparent_60%)]" />
            <div className="relative z-10 flex items-center gap-1.5 text-white/95">
              <Shield className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="font-display font-extrabold text-xs">
                {isBlue ? 'الأزرق' : 'الأحمر'}
              </span>
            </div>
          </div>
        </div>

        {/* 3. SPYMASTERS CARD */}
        <section
          className={`relative rounded-2xl border p-2.5 overflow-hidden shadow-md shadow-black/25 transition-shadow ${spySurface} ${
            isActiveTeam && game.turnStage === 'giving-clue'
              ? 'ring-2 ring-amber-300/85'
              : ''
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 -left-2 opacity-[0.14] text-black"
          >
            <KeyRound className="w-16 h-16" />
          </div>
          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-display font-extrabold text-xs tracking-wide text-white/95">
                قائد الشفرة
              </span>
              {canSwitchTeamMidGame && !isMeSpymaster && (
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    onAssignPlayer(currentPlayerId, team, 'spymaster');
                  }}
                  className="px-2 py-0.5 rounded-lg bg-black/30 hover:bg-black/45 border border-white/25 text-[10px] font-display font-bold text-white transition-colors cursor-pointer"
                >
                  انضم
                </button>
              )}
            </div>

            {spymasters.length === 0 ? (
              <p className="text-[11px] text-white/80 text-center py-1.5">
                يحتاج قائد شفرة
              </p>
            ) : (
              <div className="flex flex-wrap justify-center gap-2">
                {spymasters.map((p) => {
                  const av = getAvatarById(p.avatarId);
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col items-center gap-0.5 max-w-[82px]"
                    >
                      <div className="relative">
                        <span
                          className={`w-10 h-10 rounded-full ${av.bgClass} border-2 border-amber-300 flex items-center justify-center text-lg shadow-md`}
                        >
                          {av.emoji}
                        </span>
                        <Crown className="w-3.5 h-3.5 text-amber-300 absolute -top-2 -right-1 drop-shadow" />
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold text-white truncate max-w-full leading-tight ${pillBg}`}
                      >
                        {p.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    );
  };

  const banner = game.lastTurnBanner;

  const myRoleBadge =
    myAssignment?.team && myAssignment.role === 'spymaster'
      ? {
          label: myAssignment.team === 'red' ? 'قائد الأحمر' : 'قائد الأزرق',
          className:
            myAssignment.team === 'red'
              ? 'bg-rose-500/18 border-rose-400/45 text-rose-100'
              : 'bg-sky-500/18 border-sky-400/45 text-sky-100',
          icon: 'key' as const,
        }
      : myAssignment?.team && myAssignment.role === 'operative'
        ? {
            label: myAssignment.team === 'red' ? 'مخمّن الأحمر' : 'مخمّن الأزرق',
            className:
              myAssignment.team === 'red'
                ? 'bg-rose-500/14 border-rose-400/35 text-rose-200'
                : 'bg-sky-500/14 border-sky-400/35 text-sky-200',
            icon: 'shield' as const,
          }
        : {
            label: 'مشاهد',
            className: 'bg-white/[0.06] border-white/15 text-slate-300',
            icon: 'eye' as const,
          };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden"
    >
      {/* 1. TOP HUD: Clean 2-Row Mobile Status Bar + Sleek Desktop Prompt Bar */}
      <div className="shrink-0 rounded-2xl bg-[#1B1E26]/95 border border-white/[0.08] px-2.5 py-1.5 sm:px-3 sm:py-2">
        {/* MOBILE / TABLET (< xl): Row 1 = Team Scores + Your Role Pill + Compact Aligned Tools */}
        <div className="xl:hidden flex items-center justify-between gap-1.5 pb-1.5 border-b border-white/[0.07]">
          {/* RTL Start (Right): Blue & Red Remaining Counters Side-by-Side */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`flex items-center gap-1 rounded-xl px-2 py-1 border transition-colors ${
                !isRedTurn
                  ? 'bg-[#124B6E]/80 border-[#78BCE0]/80'
                  : 'bg-[#16191F] border-sky-500/25 opacity-75'
              }`}
              title={`بطاقات الفريق الأزرق المتبقية: ${game.blueRemaining}`}
            >
              <span className="w-2 h-2 rounded-xs bg-[#3A9BCE] border border-sky-200/70 shrink-0" />
              <span className="text-[10px] font-display font-bold text-sky-100/90 hidden min-[390px]:inline">
                أزرق
              </span>
              <span className="font-mono font-extrabold text-sm text-[#ECEEF2] tabular-nums leading-none">
                {game.blueRemaining}
              </span>
            </div>

            <div
              className={`flex items-center gap-1 rounded-xl px-2 py-1 border transition-colors ${
                isRedTurn
                  ? 'bg-[#78271D]/85 border-[#E59E94]/80'
                  : 'bg-[#16191F] border-rose-500/25 opacity-75'
              }`}
              title={`بطاقات الفريق الأحمر المتبقية: ${game.redRemaining}`}
            >
              <span className="w-2 h-2 rounded-xs bg-[#D66855] border border-rose-200/70 shrink-0" />
              <span className="text-[10px] font-display font-bold text-rose-100/90 hidden min-[390px]:inline">
                أحمر
              </span>
              <span className="font-mono font-extrabold text-sm text-[#ECEEF2] tabular-nums leading-none">
                {game.redRemaining}
              </span>
            </div>
          </div>

          {/* Center: Player's Own Role Pill */}
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] sm:text-[11px] font-display font-extrabold whitespace-nowrap truncate max-w-[120px] ${myRoleBadge.className}`}
          >
            {myRoleBadge.icon === 'key' ? (
              <KeyRound className="w-3 h-3 shrink-0" />
            ) : myRoleBadge.icon === 'shield' ? (
              <Shield className="w-3 h-3 shrink-0" />
            ) : (
              <Eye className="w-3 h-3 shrink-0" />
            )}
            <span className="truncate">{myRoleBadge.label}</span>
          </span>

          {/* RTL End (Left): Neat Uniform 32x32 Tool Buttons (No Duplicate Rules Button) */}
          <div className="flex items-center gap-1 shrink-0">
            {isSpymaster && (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setHideKeyTemporarily((prev) => !prev);
                }}
                title={hideKeyTemporarily ? 'إظهار ألوان القائد' : 'إخفاء ألوان القائد'}
                aria-label={hideKeyTemporarily ? 'إظهار ألوان القائد' : 'إخفاء ألوان القائد'}
                className={`h-8 w-8 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
                  hideKeyTemporarily
                    ? 'bg-amber-400/18 border-amber-400/70 text-amber-200'
                    : 'bg-[#16191F] border-white/[0.1] text-[#ECEEF2] hover:bg-[#222630]'
                }`}
              >
                {hideKeyTemporarily ? (
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                sound.click();
                setMobileDrawerOpen((prev) => (prev === 'teams' ? null : 'teams'));
              }}
              title="الفرق والأدوار"
              aria-label="الفرق والأدوار"
              className={`h-8 w-8 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
                mobileDrawerOpen === 'teams'
                  ? 'bg-amber-400/18 border-amber-400/70 text-amber-200'
                  : 'bg-[#16191F] border-white/[0.1] text-[#ECEEF2] hover:bg-[#222630]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                sound.click();
                setMobileDrawerOpen((prev) => (prev === 'log' ? null : 'log'));
              }}
              title="سجل اللعبة"
              aria-label="سجل اللعبة"
              className={`h-8 w-8 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
                mobileDrawerOpen === 'log'
                  ? 'bg-amber-400/18 border-amber-400/70 text-amber-200'
                  : 'bg-[#16191F] border-white/[0.1] text-[#ECEEF2] hover:bg-[#222630]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ROW 2 (Mobile Full-Width Readable Current Instruction + Separated Previous Event Notice) */}
        <div className="pt-1.5 xl:pt-0 space-y-1.5">
          {/* Active Step Instruction + Live Timer + Desktop Key Toggle */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex-1 min-w-0 flex items-center xl:justify-center gap-1.5 sm:gap-2 flex-wrap">
              {activeTeamNeedsSpymaster ? (
                <span className="font-display font-extrabold text-xs sm:text-sm text-amber-200 leading-snug">
                  {getTeamLabel(game.currentTeam)} يحتاج قائد شفرة
                </span>
              ) : activeTeamNeedsOperative ? (
                <span className="font-display font-extrabold text-xs sm:text-sm text-amber-200 leading-snug">
                  {getTeamLabel(game.currentTeam)} يحتاج مخمّناً للتخمين وكشف البطاقات
                </span>
              ) : canGuess && suggestedCards.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-display font-extrabold text-xs sm:text-sm text-[#ECEEF2] leading-snug">
                  <span>اضغط على</span>
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#2FA85A] border border-white/90 text-white shadow-sm shrink-0">
                    <Pointer className="w-3 h-3" />
                  </span>
                  <span>لتأكيد اختيارك</span>
                </span>
              ) : game.turnStage === 'giving-clue' ? (
                <span
                  className={`font-display font-extrabold text-xs sm:text-sm leading-snug ${
                    isRedTurn ? 'text-rose-200' : 'text-sky-200'
                  }`}
                >
                  {canGiveClue
                    ? `دورك كقائد — أعطِ تلميحاً ${currentTeamForPreposition}`
                    : `بانتظار تلميح قائد ${getTeamLabel(game.currentTeam)}`}
                </span>
              ) : (
                <span
                  className={`font-display font-extrabold text-xs sm:text-sm leading-snug ${
                    isRedTurn ? 'text-rose-200' : 'text-sky-200'
                  }`}
                >
                  تلميح {getTeamLabel(game.currentTeam)}:
                </span>
              )}

              {game.turnStage === 'guessing' && game.currentClue && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 border font-display font-extrabold text-xs sm:text-sm shrink-0 ${
                    isRedTurn
                      ? 'bg-rose-500/22 border-rose-400/60 text-white'
                      : 'bg-sky-500/22 border-sky-400/60 text-white'
                  }`}
                >
                  <span>{game.currentClue.word}</span>
                  <span className="font-mono px-1.5 rounded bg-black/45 text-amber-300 tabular-nums">
                    {formatClueCount(game.currentClue.count)}
                  </span>
                </span>
              )}

              {game.turnStage === 'guessing' && !activeTeamNeedsOperative && (
                <span className="inline-flex items-center rounded-lg px-1.5 sm:px-2 py-0.5 bg-white/[0.06] text-[10px] sm:text-[11px] font-bold text-amber-200 tabular-nums shrink-0">
                  {activeClueUnlimited
                    ? game.currentClue?.count === 0
                      ? 'استبعاد · تخمين حر'
                      : 'تخمينات مفتوحة'
                    : `متبقٍ ${game.guessesRemaining}`}
                </span>
              )}

              {game.turnStage === 'guessing' && isSpymaster && !activeTeamNeedsOperative && (
                <span className="inline-flex items-center rounded-lg px-1.5 py-0.5 bg-white/[0.05] border border-white/10 text-[10px] font-bold text-slate-300 shrink-0">
                  المخمّنون يكشفون البطاقات
                </span>
              )}
            </div>

            {/* End Cluster: Live Countdown Timer + Desktop Spymaster Key Toggle */}
            <div className="flex items-center gap-1.5 shrink-0">
              {remainingSec !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[11px] sm:text-xs font-extrabold tabular-nums border ${
                    remainingSec <= 15
                      ? 'bg-[#B83842]/25 border-[#C9444F]/70 text-rose-100'
                      : 'bg-[#16191F] border-white/[0.1] text-amber-300'
                  }`}
                  title={
                    game.turnStage === 'giving-clue'
                      ? 'مؤقت كتابة التلميح'
                      : 'مؤقت التخمين'
                  }
                >
                  <Clock className="w-3 h-3 shrink-0" />
                  <span className="hidden sm:inline font-display font-bold text-[10px] opacity-85">
                    {game.turnStage === 'giving-clue' ? 'التلميح' : 'التخمين'}
                  </span>
                  <span>{formatTimer(remainingSec)}</span>
                </span>
              )}

              {isSpymaster && (
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    setHideKeyTemporarily((prev) => !prev);
                  }}
                  title={hideKeyTemporarily ? 'إظهار ألوان القائد' : 'إخفاء ألوان القائد'}
                  aria-label={hideKeyTemporarily ? 'إظهار ألوان القائد' : 'إخفاء ألوان القائد'}
                  className={`hidden xl:inline-flex min-h-[34px] px-2.5 rounded-xl border text-xs font-display font-bold items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    hideKeyTemporarily
                      ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                      : 'bg-[#16191F] border-white/[0.1] text-[#ECEEF2] hover:bg-[#222630]'
                  }`}
                >
                  {hideKeyTemporarily ? (
                    <Eye className="w-4 h-4 shrink-0" />
                  ) : (
                    <EyeOff className="w-4 h-4 shrink-0" />
                  )}
                  <span>{hideKeyTemporarily ? 'إظهار المفتاح' : 'إخفاء المفتاح'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Visually Separated Notice Strip (Spymaster Hidden Key Alert OR Previous Turn Event) */}
          {isSpymaster && hideKeyTemporarily ? (
            <div className="rounded-lg bg-amber-400/10 border border-amber-400/30 px-2 py-1 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold text-amber-200">
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-100 text-[9px] sm:text-[10px] font-extrabold shrink-0">
                تنبيه
              </span>
              <span className="truncate">
                ألوان القائد مخفية مؤقتاً — اضغط أيقونة العين لإظهار البطاقات
              </span>
            </div>
          ) : banner ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={banner.id}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.18 }}
                className="rounded-lg bg-[#16191F] border border-white/[0.07] px-2 py-1 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold min-w-0"
              >
                <span className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[#B4BAC6] text-[9px] sm:text-[10px] font-extrabold shrink-0">
                  آخر حدث
                </span>
                <p
                  className={`truncate min-w-0 ${
                    banner.tone === 'assassin'
                      ? 'text-[#E07A82]'
                      : banner.tone === 'neutral'
                        ? 'text-amber-200'
                        : banner.tone === 'blue'
                          ? 'text-sky-300/95'
                          : 'text-rose-300/95'
                  }`}
                >
                  {banner.title}
                  <span className="hidden sm:inline text-[#8B93A2]"> — {banner.subtitle}</span>
                </p>
              </motion.div>
            </AnimatePresence>
          ) : null}
        </div>
      </div>

      {/* 2. SYMMETRICAL 3-COLUMN TABLETOP ARENA (Desktop: Blue | 5x5 Grid | Red + Log) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-[clamp(186px,15.5vw,224px)_minmax(0,1fr)_clamp(194px,16vw,232px)] gap-[clamp(6px,0.9vw,12px)] overflow-hidden">
        {/* Desktop Right Side (RTL start): Blue Team Panels + Compact Legend */}
        <aside className="hidden xl:flex flex-col justify-between gap-2 min-h-0 overflow-y-auto pl-0.5">
          {renderTeamSidePanels('blue')}

          {/* Compact 4-Card-Type Key Card */}
          <div className="shrink-0 rounded-2xl bg-[#1B1E26]/95 border border-white/[0.08] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-[11px] text-[#B4BAC6]">
                دليل البطاقات
              </span>
              {onOpenRules && (
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    onOpenRules();
                  }}
                  className="text-[10px] font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                >
                  القوانين
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px] font-bold">
              <div className="flex items-center gap-1 rounded-lg bg-[#124B6E]/60 border border-[#78BCE0]/35 px-1.5 py-1 text-sky-100">
                <span className="w-2 h-2 rounded-xs bg-[#3A9BCE] shrink-0" />
                <span>أزرق ({game.blueTotal})</span>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#78271D]/60 border border-[#E59E94]/35 px-1.5 py-1 text-rose-100">
                <span className="w-2 h-2 rounded-xs bg-[#D66855] shrink-0" />
                <span>أحمر ({game.redTotal})</span>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#7A5E45]/45 border border-[#E8CEB0]/35 px-1.5 py-1 text-amber-100">
                <span className="w-2 h-2 rounded-xs bg-[#E8CEB0] shrink-0" />
                <span>مارة (٧)</span>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-[#222630] border border-white/20 px-1.5 py-1 text-[#ECEEF2]">
                <Skull className="w-2.5 h-2.5 text-[#B4BAC6] shrink-0" />
                <span>قاتل (خسارة)</span>
              </div>
            </div>
          </div>
        </aside>

        {/* CENTER: 5x5 WORD CARD GRID with Smooth Entrance + 3D Flip Reveal */}
        <section
          aria-label="لوحة كلمات كود نيمز 5 في 5"
          className="flex-1 min-h-0 flex flex-col overflow-hidden"
        >
          <div className="flex-1 min-h-0 grid grid-cols-5 grid-rows-5 gap-[clamp(4px,0.85vw,8px)]">
            {game.board.map((card, idx) => {
              const suggestedIds = getCardSuggestedBy(game, card.index);
              const isInteractive = canGuess && !card.revealed;
              const front = getFrontFacePalette(card.color, showKeyColors);
              const back = getRevealedBackPalette(card.color);
              const hasSuggestion = suggestedIds.length > 0 && !card.revealed;
              const mySuggested = suggestedIds.includes(currentPlayerId);

              return (
                <motion.div
                  key={`${game.roundNumber}-${card.index}`}
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.28,
                    delay: idx * 0.013,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ perspective: 950 }}
                  className="relative min-h-0 min-w-0"
                >
                  {/* 3D Flipper Container */}
                  <motion.div
                    initial={false}
                    animate={{ rotateY: card.revealed ? 180 : 0 }}
                    transition={{
                      duration: 0.5,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="relative w-full h-full will-change-transform"
                  >
                    {/* FRONT FACE (Unrevealed — Cream for Operatives, 4-Color Key for Spymasters) */}
                    <div
                      style={{ backfaceVisibility: 'hidden' }}
                      className={`absolute inset-0 rounded-xl sm:rounded-2xl p-[3px] sm:p-1 border-2 flex flex-col transition-transform duration-150 select-none ${
                        front.outer
                      } ${
                        hasSuggestion
                          ? mySuggested
                            ? 'ring-2 ring-[#2FA85A] ring-offset-1 ring-offset-[#121418]'
                            : 'ring-2 ring-amber-300/85'
                          : ''
                      } ${
                        isInteractive
                          ? 'cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]'
                          : 'cursor-default'
                      }`}
                      onClick={() => handleCardBodyTap(card)}
                      role={isInteractive ? 'button' : undefined}
                      tabIndex={isInteractive ? 0 : undefined}
                      onKeyDown={(e) => {
                        if (isInteractive && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          handleCardBodyTap(card);
                        }
                      }}
                    >
                      {/* Inner Framed Split Card */}
                      <div
                        className={`w-full h-full rounded-[9px] sm:rounded-[11px] border flex flex-col overflow-hidden ${front.innerBorder}`}
                      >
                        {/* Upper Area: Suggester Avatar+Name Pill + Green Circular Confirm Button */}
                        <div
                          className={`relative flex-1 min-h-0 w-full px-1 sm:px-1.5 py-0.5 flex items-center justify-between gap-1 overflow-visible ${front.top}`}
                        >
                          {/* RTL Start (Right): Suggester Avatars + tiny name pills (like Image 1) OR Spymaster colorblind icon */}
                          <div className="flex items-center gap-0.5 sm:gap-1 min-w-0 overflow-hidden">
                            {hasSuggestion ? (
                              <AnimatePresence>
                                {suggestedIds.slice(0, 2).map((pid) => {
                                  const p = players[pid];
                                  const av = p ? getAvatarById(p.avatarId) : null;
                                  const pTeam = game.assignments[pid]?.team ?? game.currentTeam;
                                  return (
                                    <motion.div
                                      key={pid}
                                      initial={{ scale: 0.5, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      exit={{ scale: 0.5, opacity: 0 }}
                                      transition={{ duration: 0.16 }}
                                      className="flex flex-col items-center shrink-0"
                                      title={p?.name}
                                    >
                                      <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/95 border border-black/25 flex items-center justify-center text-[10px] sm:text-xs shadow-xs leading-none">
                                        {av ? av.emoji : '👤'}
                                      </span>
                                      <span
                                        className={`hidden sm:block -mt-1 px-1 rounded text-[8px] font-extrabold text-white max-w-[44px] truncate leading-tight shadow ${
                                          pTeam === 'blue' ? 'bg-[#0B5D93]' : 'bg-[#A12316]'
                                        }`}
                                      >
                                        {p?.name ?? 'لاعب'}
                                      </span>
                                    </motion.div>
                                  );
                                })}
                                {suggestedIds.length > 2 && (
                                  <span className="text-[9px] font-mono font-extrabold text-[#4E3824] bg-white/75 rounded-full px-1">
                                    +{suggestedIds.length - 2}
                                  </span>
                                )}
                              </AnimatePresence>
                            ) : showKeyColors ? (
                              <span className="inline-flex items-center gap-0.5 opacity-85 text-[9px] sm:text-[10px] font-extrabold">
                                {card.color === 'assassin' ? (
                                  <Skull className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                ) : card.color === 'neutral' ? (
                                  <UserRound className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                ) : (
                                  <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                )}
                                {colorblindMode && (
                                  <span className="hidden sm:inline">
                                    {getCardTypeShortLabel(card.color)}
                                  </span>
                                )}
                              </span>
                            ) : null}
                          </div>

                          {/* RTL End (Left): Vibrant Green Circular Confirm Button ON THE CARD (like Image 1!) */}
                          <AnimatePresence>
                            {hasSuggestion && isInteractive && (
                              <motion.button
                                type="button"
                                initial={{ scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.4, opacity: 0 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleConfirmCard(card.index);
                                }}
                                title={`تأكيد تخمين «${card.word}»`}
                                aria-label={`تأكيد تخمين ${card.word}`}
                                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#2FA85A] hover:bg-[#38B865] active:scale-90 border-2 border-white/95 text-white shadow-sm shadow-black/35 flex items-center justify-center shrink-0 cursor-pointer z-20"
                              >
                                <Pointer className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.4]" />
                              </motion.button>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* Lower Word Plaque (Bold High-Contrast Arabic Text with fluid clamp) */}
                        <div
                          className={`h-[50%] sm:h-[48%] w-full px-1 sm:px-2 flex items-center justify-center overflow-hidden ${front.bar}`}
                        >
                          <span className="font-display font-extrabold text-[clamp(10.5px,2.6vw,13px)] sm:text-[clamp(12px,1.5vw,15px)] xl:text-[clamp(13px,1.05vw,16px)] leading-tight text-center break-words line-clamp-2 tracking-tight">
                            {card.word}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* BACK FACE (Revealed Identity — shown smoothly after 3D flip!) */}
                    <div
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                      }}
                      className={`absolute inset-0 rounded-xl sm:rounded-2xl p-[3px] sm:p-1 border-2 flex flex-col justify-between overflow-hidden select-none ${back.outer}`}
                    >
                      {/* Top Revealed Identity Badge & Check */}
                      <div className="flex-1 min-h-0 flex items-center justify-center relative px-1">
                        <span
                          className={`w-[clamp(22px,4.6vw,36px)] h-[clamp(22px,4.6vw,36px)] rounded-full border flex items-center justify-center shadow-inner ${back.emblemBg}`}
                        >
                          {card.color === 'assassin' ? (
                            <Skull className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                          ) : card.color === 'neutral' ? (
                            <UserRound className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                          ) : (
                            <Shield className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                          )}
                        </span>

                        <span
                          className={`absolute top-0.5 left-0.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-black/30 flex items-center justify-center ${back.badgeText}`}
                          title="بطاقة مكشوفة"
                        >
                          {card.color === 'assassin' ? (
                            <Skull className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                          ) : (
                            <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
                          )}
                        </span>
                      </div>

                      {/* Bottom Revealed Word Strip */}
                      <div
                        className={`h-[44%] w-full rounded-b-lg sm:rounded-b-xl border-t px-1 sm:px-2 flex items-center justify-center overflow-hidden ${back.bar}`}
                      >
                        <span className="font-display font-extrabold text-[clamp(10px,2.4vw,12px)] sm:text-[clamp(11px,1.3vw,14px)] leading-tight text-center truncate opacity-95">
                          {card.word}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Desktop Left Side (RTL end): Red Team Panels + Sleek Game Log (matching Image 2!) */}
        <aside className="hidden xl:flex flex-col gap-2 min-h-0 overflow-hidden">
          <div className="shrink-0">{renderTeamSidePanels('red')}</div>

          {/* GAME LOG Panel */}
          <section className="flex-1 min-h-0 rounded-2xl bg-[#1B1E26]/95 border border-white/[0.08] flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between px-3 py-1.5 border-b border-white/[0.07] bg-[#222630]/60">
              <div className="flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-amber-400" />
                <h3 className="font-display font-extrabold text-xs text-[#ECEEF2]">
                  سجل اللعبة
                </h3>
              </div>
              <span className="font-mono text-[10px] text-[#8B93A2] tabular-nums">
                {gameLog.length}
              </span>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1.5">
              {gameLog.length === 0 ? (
                <p className="text-[11px] text-slate-500 text-center py-4">
                  تظهر التلميحات والكشوفات هنا.
                </p>
              ) : (
                gameLog.map((entry) => {
                  const accent =
                    entry.cardColor === 'assassin'
                      ? 'border-zinc-400/60 bg-zinc-900/90 text-zinc-100'
                      : entry.cardColor === 'neutral'
                        ? 'border-[#E5C29B]/40 bg-[#3B2E22]/55 text-amber-100'
                        : entry.team === 'red'
                          ? 'border-rose-500/35 bg-rose-950/35 text-rose-100'
                          : entry.team === 'blue'
                            ? 'border-sky-500/35 bg-sky-950/35 text-sky-100'
                            : 'border-white/10 bg-white/[0.03] text-slate-200';
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-xl border px-2 py-1.5 text-[11px] leading-snug ${accent}`}
                    >
                      {entry.type === 'clue' && entry.word ? (
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate font-semibold">
                            {entry.actorName}:{' '}
                            <strong className="text-white">{entry.word}</strong>
                          </span>
                          <span className="font-mono font-extrabold text-amber-300 px-1.5 py-0.5 rounded bg-black/45 shrink-0">
                            {formatClueCount(entry.count ?? 1)}
                          </span>
                        </div>
                      ) : (
                        <span>{entry.message}</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </aside>
      </div>

      {/* 3. BOTTOM PINNED ACTION BAR (Clue Input / Mobile Confirm Shortcut / End Turn) */}
      <div className="shrink-0 rounded-2xl bg-[#1B1E26]/95 border border-white/[0.08] px-2.5 py-2 sm:px-3.5 sm:py-2">
        {(localError || error) && (
          <div
            role="alert"
            className="mb-2 rounded-xl bg-[#B83842]/18 border border-[#C9444F]/45 px-3 py-1.5 text-xs font-semibold text-rose-100 flex items-center justify-between gap-2"
          >
            <span>{localError ?? error}</span>
            {localError && (
              <button
                type="button"
                onClick={() => setLocalError(null)}
                className="text-rose-200 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* CASE A: Active Spymaster Clue Composer */}
        {canGiveClue ? (
          <form onSubmit={handleClueSubmit} className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex-1 min-w-0">
              <input
                ref={clueInputRef}
                type="text"
                value={clueWord}
                onChange={(e) => {
                  setClueWord(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="كلمة التلميح..."
                maxLength={28}
                autoComplete="off"
                className="w-full min-h-[42px] sm:min-h-[44px] px-3 sm:px-4 rounded-xl bg-[#16191F] border border-white/[0.12] focus:border-amber-400/70 focus:outline-none text-sm font-display font-bold text-[#ECEEF2] placeholder:text-[#8B93A2]"
              />
            </div>

            {/* Number / 0 / ∞ Picker */}
            <div className="relative shrink-0" ref={pickerRef}>
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setCountPickerOpen((prev) => !prev);
                }}
                aria-expanded={countPickerOpen}
                aria-label="اختيار عدد التلميح"
                className="min-h-[42px] sm:min-h-[44px] min-w-[50px] sm:min-w-[66px] px-2 sm:px-2.5 rounded-xl bg-[#16191F] border border-amber-400/40 hover:border-amber-300/70 text-amber-200 font-mono font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>{formatClueCount(clueCount)}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>

              <AnimatePresence>
                {countPickerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className="absolute bottom-full -left-14 sm:left-0 mb-2 z-40 w-[min(272px,calc(100vw-24px))] rounded-2xl bg-[#222630] border border-white/[0.12] p-3 shadow-2xl space-y-2.5"
                  >
                    <p className="text-[11px] font-display font-bold text-[#B4BAC6]">
                      عدد البطاقات المرتبطة بالتلميح
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {CLUE_NUMBERS.map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            sound.click();
                            setClueCount(num);
                            setCountPickerOpen(false);
                          }}
                          className={`min-h-[38px] rounded-xl font-mono font-extrabold text-sm transition-colors cursor-pointer ${
                            clueCount === num
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-[#16191F] text-[#ECEEF2] hover:bg-white/[0.08] border border-white/[0.08]'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1.5 border-t border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => {
                          sound.click();
                          setClueCount(0);
                          setCountPickerOpen(false);
                        }}
                        className={`w-full rounded-xl px-2.5 py-2 text-right border transition-colors flex items-center gap-2 cursor-pointer ${
                          clueCount === 0
                            ? 'bg-amber-400/20 border-amber-400 text-amber-100'
                            : 'bg-[#16191F] border-white/[0.08] hover:border-amber-400/40 text-[#ECEEF2]'
                        }`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                          0
                        </span>
                        <span className="text-[11px] leading-snug">
                          <strong className="block text-[#ECEEF2]">صفر (استبعاد)</strong>
                          <span className="text-[#8B93A2]">
                            لا بطاقات لفريقك مرتبطة بها · تخمين حر
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sound.click();
                          setClueCount(CODENAMES_UNLIMITED_CLUE_COUNT);
                          setCountPickerOpen(false);
                        }}
                        className={`w-full rounded-xl px-2.5 py-2 text-right border transition-colors flex items-center gap-2 cursor-pointer ${
                          clueCount === CODENAMES_UNLIMITED_CLUE_COUNT
                            ? 'bg-sky-400/20 border-sky-400 text-sky-100'
                            : 'bg-[#16191F] border-white/[0.08] hover:border-sky-400/40 text-[#ECEEF2]'
                        }`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                          <InfinityIcon className="w-4 h-4" />
                        </span>
                        <span className="text-[11px] leading-snug">
                          <strong className="block text-[#ECEEF2]">لانهائي (∞)</strong>
                          <span className="text-[#8B93A2]">
                            تخمينات غير محدودة حتى الخطأ أو إنهاء الدور
                          </span>
                        </span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="submit"
              className={`min-h-[42px] sm:min-h-[44px] px-3 sm:px-5 rounded-xl font-display font-extrabold text-xs sm:text-sm text-white inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                isRedTurn
                  ? 'bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37]'
                  : 'bg-[#227DB2] hover:bg-[#2E8EC4]'
              }`}
            >
              <Send className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">إرسال</span>
              <span className="hidden sm:inline">إرسال التلميح</span>
            </button>
          </form>
        ) : canGuess ? (
          /* CASE B: Active Operative Guessing Bar */
          <div className="flex items-center justify-between gap-2">
            {focusedSuggestedCard ? (
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => handleConfirmCard(focusedSuggestedCard.index)}
                  className="flex-1 sm:flex-none min-h-[44px] px-3.5 sm:px-5 rounded-xl bg-[#2FA85A] hover:bg-[#38B865] text-white font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm shadow-black/25 transition-colors cursor-pointer"
                >
                  <Pointer className="w-4 h-4 stroke-[2.5] shrink-0" />
                  <span className="truncate">
                    تأكيد كشف «{focusedSuggestedCard.word}»
                  </span>
                </button>
                <span className="hidden md:inline text-xs text-[#8B93A2] truncate">
                  أو اضغط على العلامة الخضراء على أي بطاقة مقترحة
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-[#ECEEF2]">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate font-semibold">
                  اضغط على بطاقة لاقتراحها أمام فريقك ثم اضغط{' '}
                  <strong className="text-emerald-400">العلامة الخضراء</strong> لقلبها
                  {activeClueUnlimited
                    ? ' · تخمين مفتوح'
                    : ` · متبقٍ ${game.guessesRemaining}`}
                </span>
              </div>
            )}

            {canEndTurn && (
              <button
                type="button"
                onClick={() => onEndTurn(false)}
                className="min-h-[44px] px-3.5 sm:px-4 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 font-display font-extrabold text-xs inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>إنهاء الدور</span>
              </button>
            )}
          </div>
        ) : (
          /* CASE C: Waiting / Spymaster watching / Rival team / Spectator */
          <div className="min-h-[40px] flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-slate-200 font-semibold leading-snug">
              {activeTeamNeedsOperative
                ? `لا يوجد مخمّن في ${getTeamLabel(game.currentTeam)} حالياً — القائد لا يمكنه الاقتراح أو الكشف؛ أضف مخمّناً من قائمة الفرق.`
                : isSpymaster && isMyTeamTurn && game.turnStage === 'guessing'
                  ? 'المخمّنون يتولون التخمين وكشف البطاقات الآن — دور القائد للمراقبة فقط دون اقتراح أو كشف.'
                  : game.turnStage === 'giving-clue'
                    ? `بانتظار تلميح قائد شفرة ${getTeamLabel(game.currentTeam)}...`
                    : `مخمّنو ${getTeamLabel(game.currentTeam)} يتولون التخمين وكشف البطاقات الآن...`}
            </p>
          </div>
        )}
      </div>

      {/* MOBILE DRAWER OVERLAY FOR TEAMS / LOG */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="xl:hidden fixed inset-0 z-40 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
            onClick={() => setMobileDrawerOpen(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[78dvh] rounded-3xl bg-[#1B1E26] border border-white/[0.12] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-[#222630]/60">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen('teams')}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-display font-bold cursor-pointer ${
                      mobileDrawerOpen === 'teams'
                        ? 'bg-[#B83842] text-white'
                        : 'bg-[#16191F] text-[#B4BAC6] border border-white/[0.08]'
                    }`}
                  >
                    الفرق والأدوار
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen('log')}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-display font-bold cursor-pointer ${
                      mobileDrawerOpen === 'log'
                        ? 'bg-[#B83842] text-white'
                        : 'bg-[#16191F] text-[#B4BAC6] border border-white/[0.08]'
                    }`}
                  >
                    سجل اللعبة ({gameLog.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(null)}
                  aria-label="إغلاق"
                  className="min-h-[36px] min-w-[36px] rounded-xl text-[#8B93A2] hover:text-[#ECEEF2] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
                {mobileDrawerOpen === 'teams' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {renderTeamSidePanels('blue', true)}
                    {renderTeamSidePanels('red', true)}
                    {roster.spectators.length > 0 && (
                      <div className="sm:col-span-2 rounded-2xl bg-[#16191F] border border-white/[0.08] p-3 space-y-1.5">
                        <p className="text-xs font-bold text-[#8B93A2]">
                          المشاهدون ({roster.spectators.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {roster.spectators.map((p) => (
                            <span
                              key={p.id}
                              className="rounded-lg bg-[#222630] px-2.5 py-1 text-xs text-[#ECEEF2]"
                            >
                              {p.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : gameLog.length === 0 ? (
                  <p className="text-xs text-[#8B93A2] text-center py-8">
                    لم تُرسل تلميحات أو تُكشف بطاقات بعد.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {gameLog.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl bg-[#16191F] border border-white/[0.08] px-3 py-2 text-xs text-[#ECEEF2] leading-relaxed"
                      >
                        {entry.message}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
