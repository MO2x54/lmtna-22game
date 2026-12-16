import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Edit3,
  Eye,
  Flame,
  Gavel,
  GripVertical,
  Hand,
  Infinity as InfinityIcon,
  Link2,
  Lock,
  RotateCcw,
  SearchCheck,
  Send,
  Swords,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  Unlink2,
  Users,
  Vote,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../../data/avatars';
import { useCountdownSound } from '../../hooks/useCountdownSound';
import { getSyncedServerNow } from '../../lib/playerPresence';
import {
  checkRoyalRumbleAnswerReference,
  getRoyalRumbleEligibleVoterIds,
  ROYAL_RUMBLE_MAX_OBJECTIONS_PER_MATCH,
  ROYAL_RUMBLE_VOTE_DURATION_SEC,
} from '../../lib/royalRumbleEngine';
import { sound } from '../../lib/sound';
import type {
  Player,
  RoomState,
  RoyalRumbleGameState,
  RoyalRumbleJudgeAction,
  RoyalRumbleRoundEntry,
} from '../../types/game';
import { WinnerPodium } from '../WinnerPodium';

interface RoyalRumbleGameProps {
  room: RoomState;
  game: RoyalRumbleGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onSubmitAnswer: (text: string) => Promise<void> | void;
  onRevealRound: () => Promise<void> | void;
  onJudgeRound: (action: RoyalRumbleJudgeAction) => Promise<void> | void;
  onNextRound: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => void;
}

const CATEGORY_ACCENT: Record<string, string> = {
  gamers: 'text-indigo-300',
  football: 'text-emerald-300',
  daily: 'text-amber-300',
  general: 'text-sky-300',
};

export function RoyalRumbleGame({
  room,
  game,
  players,
  currentPlayerId,
  isHost,
  onSubmitAnswer,
  onRevealRound,
  onJudgeRound,
  onNextRound,
  onRestartGame,
  onReturnToLobby,
}: RoyalRumbleGameProps) {
  const [now, setNow] = useState(() => getSyncedServerNow());
  const [answerInput, setAnswerInput] = useState('');
  const [isEditingAnswer, setIsEditingAnswer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mergeSourcePlayerId, setMergeSourcePlayerId] = useState<string | null>(null);
  const [showReferencePanel, setShowReferencePanel] = useState(false);
  const [inspectedEntryPlayerId, setInspectedEntryPlayerId] = useState<string | null>(null);
  const [showAllStandings, setShowAllStandings] = useState(false);
  const [pendingVoteChoice, setPendingVoteChoice] = useState<{
    voteId: string;
    choice: 'accept' | 'reject';
  } | null>(null);
  const [dragMerge, setDragMerge] = useState<{
    sourcePlayerId: string;
    sourceName: string;
    sourceAnswer: string;
    pointerId: number;
    startX: number;
    startY: number;
    x: number;
    y: number;
    thresholdPx: number;
    isDragging: boolean;
    hoverTargetPlayerId: string | null;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoRevealRoundRef = useRef<number | null>(null);
  const revealSoundRoundRef = useRef<number | null>(null);
  const autoResolvedVoteIdRef = useRef<string | null>(null);
  const suppressNextCardClickRef = useRef(false);

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const myAnswer = game.answers?.[currentPlayerId];
  const hasSubmitted = Boolean(myAnswer);

  const submittedCount = useMemo(
    () => players.filter((p) => Boolean(game.answers?.[p.id])).length,
    [players, game.answers],
  );

  const activeVote = game.phase === 'review' ? game.roundSummary?.activeVote ?? null : null;

  // Reset local UI state on new round or phase change
  useEffect(() => {
    setAnswerInput('');
    setIsEditingAnswer(false);
    setMergeSourcePlayerId(null);
    setShowReferencePanel(false);
    setInspectedEntryPlayerId(null);
    setShowAllStandings(false);
    setPendingVoteChoice(null);
    setDragMerge(null);
    if (
      game.phase === 'writing' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches
    ) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 70);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [game.roundNumber, game.phase]);

  // Reset optimistic vote confirmation & sync clock immediately whenever a new vote opens/closes
  useEffect(() => {
    setPendingVoteChoice(null);
    if (activeVote) {
      setNow(getSyncedServerNow());
    }
  }, [activeVote?.id]);

  // Play reveal sound when round enters review
  useEffect(() => {
    if (game.phase === 'review' && revealSoundRoundRef.current !== game.roundNumber) {
      revealSoundRoundRef.current = game.roundNumber;
      const myEntry = game.roundSummary?.entries.find(
        (e) => e.playerId === currentPlayerId,
      );
      if (myEntry?.status === 'unique') {
        sound.correct();
      } else {
        sound.reveal();
      }
    }
  }, [game.phase, game.roundNumber, game.roundSummary, currentPlayerId]);

  // Live synced server-time countdown ticker for writing timer OR active dispute vote timer
  const needsTicker =
    (game.phase === 'writing' && Boolean(game.writingEndsAt)) || Boolean(activeVote);

  useEffect(() => {
    if (!needsTicker) return;
    setNow(getSyncedServerNow());
    const id = window.setInterval(() => setNow(getSyncedServerNow()), 200);
    return () => window.clearInterval(id);
  }, [needsTicker, activeVote?.id]);

  const liveServerNow = needsTicker ? now : getSyncedServerNow();
  const hasTimer = Boolean(game.writingEndsAt);
  const remainingMs =
    game.phase === 'writing' && game.writingEndsAt
      ? Math.max(0, game.writingEndsAt - liveServerNow)
      : 0;
  const remainingSec = Math.ceil(remainingMs / 1000);
  const totalMs = Math.max(1000, (game.roundDurationSec || 30) * 1000);
  const progressRatio =
    game.phase === 'writing' && hasTimer
      ? Math.max(0, Math.min(1, remainingMs / totalMs))
      : 1;
  const isUrgent = game.phase === 'writing' && hasTimer && remainingSec <= 5;

  useCountdownSound(remainingSec, game.phase === 'writing' && hasTimer);

  // Active dispute vote countdown (uses synced server clock so client skew never closes votes early)
  const effectiveVoteNow = activeVote ? Math.max(now, getSyncedServerNow()) : liveServerNow;
  const voteDurationMs = Math.max(
    1000,
    activeVote
      ? Math.max(1000, activeVote.endsAt - activeVote.startedAt)
      : ROYAL_RUMBLE_VOTE_DURATION_SEC * 1000,
  );
  const voteRemainingMs = activeVote
    ? Math.max(0, Math.min(voteDurationMs, activeVote.endsAt - effectiveVoteNow))
    : 0;
  const voteRemainingSec = Math.ceil(voteRemainingMs / 1000);
  const voteProgressRatio = activeVote
    ? Math.max(0, Math.min(1, voteRemainingMs / voteDurationMs))
    : 0;

  // Auto-resolve ONLY after synced server clock genuinely reaches activeVote.endsAt (never force: true)
  useEffect(() => {
    if (!activeVote) return;
    const syncedNow = getSyncedServerNow();
    if (syncedNow < activeVote.endsAt) return;
    if (autoResolvedVoteIdRef.current === activeVote.id) return;
    autoResolvedVoteIdRef.current = activeVote.id;
    void onJudgeRound({ type: 'resolve-vote', force: false });
  }, [activeVote, now, onJudgeRound]);

  // Unified pointer-based drag-and-drop duplicate merging (works on desktop mouse AND mobile touch)
  useEffect(() => {
    if (!dragMerge) return;

    const findHoverTargetPlayerId = (
      clientX: number,
      clientY: number,
      sourceId: string,
    ): string | null => {
      if (typeof document === 'undefined' || !document.elementsFromPoint) return null;
      const elements = document.elementsFromPoint(clientX, clientY);
      for (const el of elements) {
        const card = (el as HTMLElement).closest?.('[data-rr-entry-player-id]') as
          | HTMLElement
          | null;
        if (!card) continue;
        const targetId = card.dataset.rrEntryPlayerId;
        const isEmptyCard = card.dataset.rrEntryEmpty === '1';
        if (targetId && targetId !== sourceId && !isEmptyCard) {
          return targetId;
        }
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerId !== dragMerge.pointerId) return;
      const dx = e.clientX - dragMerge.startX;
      const dy = e.clientY - dragMerge.startY;
      const movedEnough =
        dragMerge.isDragging || Math.hypot(dx, dy) >= dragMerge.thresholdPx;
      if (!movedEnough) return;

      const hoverTarget = findHoverTargetPlayerId(
        e.clientX,
        e.clientY,
        dragMerge.sourcePlayerId,
      );
      setDragMerge((prev) =>
        prev && prev.pointerId === e.pointerId
          ? {
              ...prev,
              isDragging: true,
              x: e.clientX,
              y: e.clientY,
              hoverTargetPlayerId: hoverTarget,
            }
          : prev,
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerId !== dragMerge.pointerId) return;
      const wasDragging = dragMerge.isDragging;
      const targetId = wasDragging
        ? findHoverTargetPlayerId(e.clientX, e.clientY, dragMerge.sourcePlayerId)
        : null;
      const sourceId = dragMerge.sourcePlayerId;
      setDragMerge(null);

      if (wasDragging) {
        suppressNextCardClickRef.current = true;
        window.setTimeout(() => {
          suppressNextCardClickRef.current = false;
        }, 120);
      }

      if (wasDragging && targetId && targetId !== sourceId) {
        setMergeSourcePlayerId(null);
        sound.click();
        void onJudgeRound({
          type: 'merge',
          sourcePlayerId: sourceId,
          targetPlayerId: targetId,
        });
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      if (e.pointerId !== dragMerge.pointerId) return;
      setDragMerge(null);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [dragMerge, onJudgeRound]);

  const answerInputRef = useRef(answerInput);
  answerInputRef.current = answerInput;
  const autoSubmittedRoundRef = useRef<string | null>(null);

  // Auto-submit non-empty typed answer right before timer hits zero
  useEffect(() => {
    if (game.phase !== 'writing' || !game.writingEndsAt) return;
    if (remainingMs > 350) return;
    const key = `${game.roundNumber}:${game.writingEndsAt}`;
    if (autoSubmittedRoundRef.current === key) return;
    autoSubmittedRoundRef.current = key;

    const trimmed = answerInputRef.current.trim();
    if (!trimmed) return;
    if (hasSubmitted && !isEditingAnswer) return;
    if (myAnswer?.text.trim() === trimmed) return;

    void onSubmitAnswer(trimmed);
  }, [
    game.phase,
    game.roundNumber,
    game.writingEndsAt,
    hasSubmitted,
    isEditingAnswer,
    myAnswer?.text,
    onSubmitAnswer,
    remainingMs,
  ]);

  // Auto-reveal when countdown hits zero (host driven with grace window for auto-submits)
  useEffect(() => {
    if (!isHost || game.phase !== 'writing' || !game.writingEndsAt) return;
    if (remainingMs > 0) return;
    if (autoRevealRoundRef.current === game.roundNumber) return;

    const timer = window.setTimeout(() => {
      if (autoRevealRoundRef.current === game.roundNumber) return;
      autoRevealRoundRef.current = game.roundNumber;
      void onRevealRound();
    }, 550);

    return () => window.clearTimeout(timer);
  }, [isHost, game.phase, game.writingEndsAt, game.roundNumber, remainingMs, onRevealRound]);

  const leaderboard = useMemo(() => {
    return [...players].sort((a, b) => {
      const sa = game.matchScores?.[a.id] ?? 0;
      const sb = game.matchScores?.[b.id] ?? 0;
      if (sb !== sa) return sb - sa;
      const ua = game.uniqueCounts?.[a.id] ?? 0;
      const ub = game.uniqueCounts?.[b.id] ?? 0;
      if (ub !== ua) return ub - ua;
      return a.joinedAt - b.joinedAt;
    });
  }, [players, game.matchScores, game.uniqueCounts]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = answerInput.trim();
    if (!trimmed || game.phase !== 'writing' || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmitAnswer(trimmed);
      setIsEditingAnswer(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = () => {
    if (!myAnswer || game.phase !== 'writing') return;
    setAnswerInput(myAnswer.text);
    setIsEditingAnswer(true);
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  // Group lookup for showing who collided with whom in review phase
  const groupMembersMap = useMemo(() => {
    const map: Record<string, RoyalRumbleRoundEntry[]> = {};
    for (const entry of game.roundSummary?.entries ?? []) {
      if (entry.status === 'duplicate' && entry.groupKey) {
        if (!map[entry.groupKey]) map[entry.groupKey] = [];
        map[entry.groupKey].push(entry);
      }
    }
    return map;
  }, [game.roundSummary]);

  // Quick reference checks per entry (for Host verification on informational prompts)
  const referenceChecksByPlayer = useMemo(() => {
    const map: Record<string, ReturnType<typeof checkRoyalRumbleAnswerReference>> = {};
    const promptObj = game.roundSummary?.prompt ?? game.currentPrompt;
    for (const entry of game.roundSummary?.entries ?? []) {
      map[entry.playerId] = checkRoyalRumbleAnswerReference(entry.rawText, promptObj);
    }
    return map;
  }, [game.roundSummary, game.currentPrompt]);

  const handleMergeClick = async (playerId: string) => {
    if (!isHost) return;
    if (!mergeSourcePlayerId) {
      setMergeSourcePlayerId(playerId);
      sound.click();
      return;
    }
    if (mergeSourcePlayerId === playerId) {
      setMergeSourcePlayerId(null);
      return;
    }
    const sourceId = mergeSourcePlayerId;
    setMergeSourcePlayerId(null);
    await onJudgeRound({
      type: 'merge',
      sourcePlayerId: sourceId,
      targetPlayerId: playerId,
    });
  };

  const startDragMerge = (
    e: ReactPointerEvent<HTMLElement>,
    sourcePlayerId: string,
    sourceName: string,
    sourceAnswer: string,
    fromHandle: boolean,
  ) => {
    if (!isHost || Boolean(activeVote)) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // For card body (non-handle), only initiate mouse drag so mobile touch scrolling stays natural
    if (!fromHandle && e.pointerType !== 'mouse') return;
    if (!fromHandle && (e.target as HTMLElement).closest?.('button')) return;
    if (fromHandle) {
      e.preventDefault();
    }
    setDragMerge({
      sourcePlayerId,
      sourceName,
      sourceAnswer,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      thresholdPx: fromHandle ? 4 : 9,
      isDragging: false,
      hoverTargetPlayerId: null,
    });
  };

  // ---------- FINISHED PODIUM ----------
  if (game.phase === 'finished') {
    const podiumEntries = leaderboard.map((p) => {
      const score = game.matchScores?.[p.id] ?? 0;
      const uniques = game.uniqueCounts?.[p.id] ?? 0;
      const dups = game.duplicateCounts?.[p.id] ?? 0;
      return {
        id: p.id,
        name: p.name,
        avatarId: p.avatarId,
        score,
        subtitle: `${uniques} فريدة · ${dups} اصطدام`,
        isBot: p.isBot,
      };
    });

    return (
      <WinnerPodium
        title="نتائج الرويال رامبل"
        subtitle={`انتهت ${game.totalRounds} جولات من التحدي والإجابات الفريدة!`}
        entries={podiumEntries}
        scoreUnit="نقطة"
        currentPlayerId={currentPlayerId}
        isHost={isHost}
        playAgainLabel="جولة جديدة"
        onPlayAgain={() => void onRestartGame()}
        onReturnToLobby={onReturnToLobby}
      />
    );
  }

  const prompt = game.roundSummary?.prompt ?? game.currentPrompt;
  const categoryAccent = CATEGORY_ACCENT[prompt.category] ?? 'text-amber-300';
  const myScore = game.matchScores?.[currentPlayerId] ?? 0;
  const summary = game.roundSummary;
  const referenceExamples = Array.isArray(prompt.examples) ? prompt.examples : [];
  const hasReferenceExamples = referenceExamples.length > 0;
  const mergeSourceName = mergeSourcePlayerId
    ? playerMap[mergeSourcePlayerId]?.name ?? 'اللاعب'
    : null;
  const hasAnyHostOverride = Boolean(
    summary?.entries.some(
      (e) => Boolean(e.hostOverride) || Boolean(e.mergedWithGroupKey),
    ),
  );

  const myUsedObjections = game.objectionsUsedByPlayer?.[currentPlayerId] ?? 0;
  const myRemainingObjections = Math.max(
    0,
    ROYAL_RUMBLE_MAX_OBJECTIONS_PER_MATCH - myUsedObjections,
  );

  const inspectedEntry = inspectedEntryPlayerId
    ? summary?.entries.find((e) => e.playerId === inspectedEntryPlayerId) ?? null
    : null;
  const inspectedRefCheck = inspectedEntryPlayerId
    ? referenceChecksByPlayer[inspectedEntryPlayerId] ?? null
    : null;

  // Vote tallies if a dispute vote is currently open
  const voteStats = useMemo(() => {
    if (!activeVote) return null;
    let acceptCount = 0;
    let rejectCount = 0;
    for (const vid of activeVote.eligibleVoterIds) {
      const c = activeVote.votes?.[vid];
      if (c === 'accept') acceptCount += 1;
      else if (c === 'reject') rejectCount += 1;
    }
    const myVote = activeVote.votes?.[currentPlayerId] ?? null;
    const isTarget = activeVote.targetPlayerId === currentPlayerId;
    const canVote =
      !isTarget && activeVote.eligibleVoterIds.includes(currentPlayerId);
    return {
      acceptCount,
      rejectCount,
      votedCount: acceptCount + rejectCount,
      totalEligible: activeVote.eligibleVoterIds.length,
      myVote,
      isTarget,
      canVote,
    };
  }, [activeVote, currentPlayerId]);

  const matchedExamplesSet = useMemo(() => {
    const set = new Set<string>();
    for (const check of Object.values(referenceChecksByPlayer)) {
      if (check.matchedExample) set.add(check.matchedExample);
    }
    return set;
  }, [referenceChecksByPlayer]);

  return (
    <div
      className="w-full max-w-4xl mx-auto flex-1 min-h-0 flex flex-col px-2.5 sm:px-4 py-1.5 sm:py-3 gap-2 sm:gap-2.5"
      dir="rtl"
    >
      {/* Compact Top HUD Strip */}
      <div className="shrink-0 rounded-2xl bg-[#131B2E] border border-white/[0.08] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white min-w-0">
          <Swords className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
          <span className="tabular-nums whitespace-nowrap">
            جولة {game.roundNumber}/{game.totalRounds}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className={`truncate font-semibold ${categoryAccent}`}>
            {prompt.categoryLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs font-bold text-slate-300">
          {game.phase === 'writing' && (
            <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
              <Users className="w-3.5 h-3.5 text-sky-400" />
              <span>
                {submittedCount}/{players.length}
              </span>
            </span>
          )}
          {game.phase === 'review' && summary && (
            <span className="inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap">
              <span className="text-emerald-300">{summary.uniqueCount} فريدة</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-rose-300">{summary.duplicateCount} مكررة</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 tabular-nums text-amber-300 whitespace-nowrap">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>{myScore}</span>
          </span>
        </div>
      </div>

      {/* Compact Main Prompt Card + Host Reference Drawer */}
      <motion.section
        key={`rr-prompt-${game.roundNumber}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="shrink-0 rounded-2xl sm:rounded-3xl bg-[#131B2E] border border-white/[0.09] px-3.5 py-2.5 sm:px-5 sm:py-3.5 space-y-2 relative overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold min-w-0">
            <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-slate-400 font-medium truncate">
              {game.phase === 'writing'
                ? 'إجابة مختلفة = +1 · المتشابهة = 0'
                : 'مراجعة وتحكيم الإجابات'}
            </span>
          </div>

          {game.phase === 'writing' ? (
            <div
              className={`inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                hasTimer
                  ? isUrgent
                    ? 'text-rose-400'
                    : 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              {hasTimer ? (
                <>
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{remainingSec} ث</span>
                </>
              ) : (
                <>
                  <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>وقت مفتوح</span>
                </>
              )}
            </div>
          ) : (
            isHost && (
              <div className="flex items-center gap-1.5 shrink-0">
                {hasReferenceExamples && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.click();
                      setShowReferencePanel((prev) => !prev);
                      if (showReferencePanel) setInspectedEntryPlayerId(null);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      showReferencePanel
                        ? 'bg-sky-500/20 border-sky-400/55 text-sky-100'
                        : 'bg-[#0F1117] border-white/12 hover:border-sky-400/50 text-sky-200'
                    }`}
                  >
                    <BookOpenCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{showReferencePanel ? 'إخفاء المرجع' : 'مرجع / تحقق'}</span>
                  </button>
                )}
                {hasAnyHostOverride && (
                  <button
                    type="button"
                    onClick={() => void onJudgeRound({ type: 'reset-auto' })}
                    className="min-h-[30px] px-2.5 rounded-xl bg-[#0F1117] border border-white/10 hover:border-amber-400/40 text-slate-300 hover:text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    title="إعادة التقييم التلقائي"
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span className="hidden sm:inline">إعادة تلقائي</span>
                  </button>
                )}
              </div>
            )
          )}
        </div>

        <h2 className="text-lg sm:text-2xl font-black text-white leading-snug text-balance">
          {prompt.prompt}
        </h2>

        {/* Writing Countdown Progress Bar */}
        {game.phase === 'writing' && hasTimer && (
          <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
            <motion.div
              className={`h-full rounded-full transition-colors ${
                isUrgent
                  ? 'bg-rose-500'
                  : progressRatio < 0.4
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
              initial={false}
              animate={{ width: `${Math.round(progressRatio * 100)}%` }}
              transition={{ duration: 0.2, ease: 'linear' }}
            />
          </div>
        )}

        {/* Host Quick Reference & Verification Drawer */}
        <AnimatePresence initial={false}>
          {game.phase === 'review' && isHost && showReferencePanel && hasReferenceExamples && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden"
            >
              <div className="pt-2 mt-1 border-t border-white/[0.08] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-sky-200">
                    <SearchCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>مرجع التحقق السريع للهوست (تُقبل الصياغات الصحيحة الأخرى أيضاً)</span>
                  </span>
                  {inspectedEntry && (
                    <span className="inline-flex items-center gap-1.5 text-amber-200 font-bold">
                      <span>
                        فحص إجابة {playerMap[inspectedEntry.playerId]?.name ?? 'اللاعب'}: «{inspectedEntry.rawText}»
                      </span>
                      {inspectedRefCheck?.matchedExample && (
                        <span className="text-emerald-300">
                          ({inspectedRefCheck.matchType === 'exact' ? 'مطابقة' : `قريبة من: ${inspectedRefCheck.matchedExample}`})
                        </span>
                      )}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {referenceExamples.map((example) => {
                    const isMatchedByAny = matchedExamplesSet.has(example);
                    const isMatchedByInspected =
                      inspectedRefCheck?.matchedExample === example;
                    return (
                      <span
                        key={example}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                          isMatchedByInspected
                            ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100'
                            : isMatchedByAny
                              ? 'bg-sky-500/15 border-sky-400/40 text-sky-200'
                              : 'bg-[#0B0C10]/80 border-white/[0.08] text-slate-300'
                        }`}
                      >
                        {example}
                      </span>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* ================= PHASE 1: SECRET WRITING ================= */}
      {game.phase === 'writing' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-3 overflow-y-auto overscroll-contain">
          {!hasSubmitted || isEditingAnswer ? (
            <form
              onSubmit={handleSubmit}
              autoComplete="off"
              className="shrink-0 rounded-2xl sm:rounded-3xl bg-[#131B2E] border border-white/[0.08] p-3 sm:p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                  <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>اكتب إجابتك بسرية — لن يراها أحد قبل الكشف</span>
                </span>
                <span className="tabular-nums text-[11px] text-slate-500">
                  {answerInput.length}/60
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  ref={inputRef}
                  name={`royal_rumble_${game.roundNumber}_${game.startedAt ?? 0}`}
                  type="text"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value.slice(0, 60))}
                  placeholder="اكتب اختيارك المختلف عن الكل هنا..."
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-autocomplete="none"
                  data-form-type="other"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  className="flex-1 min-w-0 h-11 sm:h-12 px-3.5 rounded-xl sm:rounded-2xl bg-[#0B0C10] border border-white/15 text-white placeholder:text-slate-500 text-sm sm:text-base font-semibold focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 transition-all"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="submit"
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerDown={(e) => e.preventDefault()}
                    disabled={!answerInput.trim() || isSubmitting}
                    className="flex-1 sm:flex-initial h-11 sm:h-12 px-5 rounded-xl sm:rounded-2xl bg-[#C81E2B] hover:bg-[#DC2626] disabled:opacity-45 disabled:cursor-not-allowed text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>{isEditingAnswer ? 'حفظ التعديل' : 'تسليم سراً'}</span>
                  </button>
                  {isEditingAnswer && (
                    <button
                      type="button"
                      onClick={() => setIsEditingAnswer(false)}
                      className="h-11 sm:h-12 px-3.5 rounded-xl sm:rounded-2xl bg-[#0B0C10] border border-white/10 hover:border-white/25 text-slate-300 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                    >
                      إلغاء
                    </button>
                  )}
                </div>
              </div>
            </form>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.16 }}
              className="shrink-0 rounded-2xl sm:rounded-3xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-1.5 text-emerald-300 text-xs sm:text-sm font-extrabold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>تم حفظ إجابتك بسرية!</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-white truncate">
                  إجابتك: <span className="text-amber-300">{myAnswer?.text}</span>
                </p>
                <p className="text-[11px] text-slate-400">
                  في انتظار بقية اللاعبين... ستُكشف الإجابات معاً عند الانتهاء.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartEdit}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#0B0C10]/80 border border-white/15 hover:border-amber-400/50 text-slate-200 hover:text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>تعديل إجابتي</span>
              </button>
            </motion.div>
          )}

          {/* Live Submission Readiness Grid */}
          <div className="flex-1 min-h-0 rounded-2xl bg-[#131B2E] border border-white/[0.07] p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-300">
                حالة اللاعبين في الجولة
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                {submittedCount} / {players.length} جاهز
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 content-start">
              {players.map((p) => {
                const avatar = getAvatarById(p.avatarId);
                const done = Boolean(game.answers?.[p.id]);
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl px-2.5 py-2 border flex items-center justify-between gap-2 transition-colors ${
                      done
                        ? 'bg-emerald-500/10 border-emerald-400/30'
                        : 'bg-[#0F1117] border-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg ${avatar.bgClass} flex items-center justify-center text-xs sm:text-sm shrink-0`}
                        aria-hidden="true"
                      >
                        {avatar.emoji}
                      </span>
                      <span className="text-xs font-bold text-white truncate">
                        {p.name}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] sm:text-[11px] font-bold shrink-0 ${
                        done ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {done ? 'تم' : 'يكتب...'}
                    </span>
                  </div>
                );
              })}
            </div>

            {isHost && !hasTimer && (
              <div className="shrink-0 pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-400">
                  الوقت مفتوح — اكشف الإجابات فور جاهزية اللاعبين.
                </p>
                <button
                  type="button"
                  onClick={() => void onRevealRound()}
                  className="min-h-[38px] px-4 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>كشف الإجابات الآن</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= PHASE 2: REVEAL, VERIFY & FAST DISPUTE VOTE ================= */}
      {game.phase === 'review' && summary && (
        <div className="flex-1 min-h-0 flex flex-col gap-2">
          {/* Active Fast Dispute Vote Banner (Pinned Above Cards) */}
          <AnimatePresence>
            {activeVote && voteStats && (
              <motion.div
                key={activeVote.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16 }}
                className="shrink-0 rounded-2xl bg-[#161F36] border-2 border-amber-400/60 p-3 space-y-2 shadow-lg shadow-amber-500/10"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0 ${
                        activeVote.reason === 'objection'
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                          : 'bg-sky-400/20 text-sky-200 border border-sky-400/40'
                      }`}
                    >
                      {activeVote.reason === 'objection' ? (
                        <>
                          <Hand className="w-3 h-3" />
                          <span>اعتراض سريع</span>
                        </>
                      ) : (
                        <>
                          <Vote className="w-3 h-3" />
                          <span>تصويت سريع</span>
                        </>
                      )}
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                      إجابة {activeVote.targetPlayerName}:{' '}
                      <span className="text-amber-300">«{activeVote.answerText}»</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-black tabular-nums ${
                        voteRemainingSec <= 5 ? 'text-rose-300' : 'text-amber-300'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{voteRemainingSec} ث</span>
                    </span>
                    {isHost && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            void onJudgeRound({ type: 'resolve-vote', force: true })
                          }
                          className="min-h-[26px] px-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/45 text-amber-100 text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                        >
                          حسم الآن
                        </button>
                        <button
                          type="button"
                          onClick={() => void onJudgeRound({ type: 'cancel-vote' })}
                          aria-label="إلغاء التصويت"
                          className="min-h-[26px] px-1.5 rounded-lg bg-[#0B0C10] border border-white/15 text-slate-300 hover:text-white text-[10px] font-bold cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Synced Vote Timer Bar */}
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${
                      voteRemainingSec <= 5 ? 'bg-rose-400' : 'bg-amber-400'
                    }`}
                    initial={false}
                    animate={{ width: `${Math.round(voteProgressRatio * 100)}%` }}
                    transition={{ duration: 0.2, ease: 'linear' }}
                  />
                </div>

                {(() => {
                  const effectiveMyVote =
                    voteStats.myVote ??
                    (pendingVoteChoice?.voteId === activeVote.id
                      ? pendingVoteChoice.choice
                      : null);
                  const remainingVoters = Math.max(
                    0,
                    voteStats.totalEligible - voteStats.votedCount,
                  );
                  return (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 text-[11px] font-bold tabular-nums">
                          <span className="text-emerald-300">
                            صحيحة: {voteStats.acceptCount}
                          </span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="text-rose-300">
                            غير صحيحة: {voteStats.rejectCount}
                          </span>
                          <span className="text-slate-400">
                            ({voteStats.votedCount}/{voteStats.totalEligible} صوّتوا)
                          </span>
                        </div>

                        {voteStats.canVote ? (
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => {
                                sound.vote();
                                setPendingVoteChoice({
                                  voteId: activeVote.id,
                                  choice: 'accept',
                                });
                                void onJudgeRound({
                                  type: 'cast-vote',
                                  vote: 'accept',
                                });
                              }}
                              className={`flex-1 sm:flex-initial min-h-[36px] px-3.5 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                                effectiveMyVote === 'accept'
                                  ? 'bg-emerald-500 text-[#071510] border border-emerald-300 shadow-sm shadow-emerald-500/30'
                                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-200'
                              }`}
                            >
                              <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
                              <span>صحيحة (+1)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sound.vote();
                                setPendingVoteChoice({
                                  voteId: activeVote.id,
                                  choice: 'reject',
                                });
                                void onJudgeRound({
                                  type: 'cast-vote',
                                  vote: 'reject',
                                });
                              }}
                              className={`flex-1 sm:flex-initial min-h-[36px] px-3.5 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                                effectiveMyVote === 'reject'
                                  ? 'bg-rose-500 text-white border border-rose-300 shadow-sm shadow-rose-500/30'
                                  : 'bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/45 text-rose-200'
                              }`}
                            >
                              <ThumbsDown className="w-3.5 h-3.5 shrink-0" />
                              <span>غير صحيحة (0)</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold text-amber-200/90">
                            {voteStats.isTarget
                              ? 'بانتظار تصويت بقية اللاعبين على إجابتك...'
                              : 'جارٍ جمع أصوات اللاعبين...'}
                          </span>
                        )}
                      </div>

                      {voteStats.canVote && effectiveMyVote && (
                        <div
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-bold flex items-center justify-between gap-2 border ${
                            effectiveMyVote === 'accept'
                              ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                              : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              تم تسجيل صوتك:{' '}
                              {effectiveMyVote === 'accept'
                                ? 'صحيحة (+1)'
                                : 'غير صحيحة (0)'}
                            </span>
                          </span>
                          <span className="text-[10px] text-slate-300 shrink-0">
                            {remainingVoters > 0
                              ? `بانتظار ${remainingVoters} ${
                                  remainingVoters === 1 ? 'لاعب' : 'لاعبين'
                                }`
                              : 'جارٍ الحسم...'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Action Log / Drag-and-Drop & Merge Mode Notice */}
          <AnimatePresence mode="wait">
            {isHost && dragMerge?.isDragging ? (
              <motion.div
                key="drag-merge-banner"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="shrink-0 rounded-xl bg-amber-400/15 border border-amber-400/55 px-3 py-1.5 flex items-center gap-2 text-[11px] sm:text-xs font-bold text-amber-100"
              >
                <Link2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">
                  {dragMerge.hoverTargetPlayerId
                    ? `أفلت الآن لدمج «${dragMerge.sourceName}» مع «${
                        playerMap[dragMerge.hoverTargetPlayerId]?.name ?? 'اللاعب'
                      }» كمكررة (0 نقطة)`
                    : `اسحب إجابة «${dragMerge.sourceName}» وأفلتها فوق أي إجابة مشابهة للدمج`}
                </span>
              </motion.div>
            ) : isHost && mergeSourcePlayerId ? (
              <motion.div
                key="merge-banner"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="shrink-0 rounded-xl bg-indigo-500/15 border border-indigo-400/50 px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-100 min-w-0">
                  <Link2 className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                  <span className="truncate">
                    اختر إجابة أخرى لدمجها مع «{mergeSourceName}» كمكررة (0 نقطة)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMergeSourcePlayerId(null)}
                  className="min-h-[28px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <X className="w-3 h-3" />
                  <span>إلغاء</span>
                </button>
              </motion.div>
            ) : summary.lastHostAction && !activeVote ? (
              <motion.div
                key={summary.lastHostAction.id}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="shrink-0 rounded-xl bg-amber-400/10 border border-amber-400/30 px-3 py-1.5 flex items-center gap-2 text-[11px] sm:text-xs text-amber-100"
              >
                <Gavel className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="font-semibold truncate">
                  {summary.lastHostAction.summary}
                </span>
              </motion.div>
            ) : isHost && !activeVote ? (
              <div
                key="host-drag-hint"
                className="shrink-0 rounded-xl bg-white/[0.03] border border-white/[0.07] px-3 py-1.5 flex items-center gap-2 text-[11px] text-slate-300"
              >
                <GripVertical className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                <span className="truncate">
                  تلميح للهوست: اسحب أي إجابة وأفلتها فوق إجابة مشابهة لدمجهما كمكررة (0 نقطة)
                </span>
              </div>
            ) : null}
          </AnimatePresence>

          {/* Scrollable Player Answer Cards Area (No Outer Page Scroll) */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 content-start pb-1">
            {summary.entries.map((entry, idx) => {
              const p = playerMap[entry.playerId];
              if (!p) return null;
              const avatar = getAvatarById(p.avatarId);
              const isMe = p.id === currentPlayerId;
              const isUnique = entry.status === 'unique';
              const isDuplicate = entry.status === 'duplicate';
              const isInvalid = entry.status === 'invalid';
              const isEmpty = entry.status === 'empty';
              const isMergeSource = mergeSourcePlayerId === p.id;
              const isVoteTarget = activeVote?.targetPlayerId === p.id;
              const isEligibleMergeTarget =
                Boolean(mergeSourcePlayerId) &&
                mergeSourcePlayerId !== p.id &&
                !isEmpty;
              const isDragSource =
                Boolean(dragMerge?.isDragging) && dragMerge?.sourcePlayerId === p.id;
              const isDragDropTarget =
                Boolean(dragMerge?.isDragging) &&
                dragMerge?.sourcePlayerId !== p.id &&
                !isEmpty;
              const isDragHoverTarget =
                isDragDropTarget && dragMerge?.hoverTargetPlayerId === p.id;
              const canDragCard = isHost && !isEmpty && !activeVote;

              const refCheck = referenceChecksByPlayer[p.id];
              const eligibleVotersForEntry = getRoyalRumbleEligibleVoterIds(room, p.id);
              const canHostStartVote =
                isHost &&
                !isEmpty &&
                !activeVote &&
                eligibleVotersForEntry.length > 0;

              const canPlayerObject =
                isMe &&
                !isEmpty &&
                (isInvalid || isDuplicate) &&
                eligibleVotersForEntry.length > 0;

              const collidingPeers = isDuplicate
                ? (groupMembersMap[entry.groupKey] ?? [])
                    .filter((other) => other.playerId !== p.id)
                    .map((other) => playerMap[other.playerId]?.name)
                    .filter(Boolean)
                : [];

              const cardStyle = isDragHoverTarget
                ? 'bg-amber-400/18 border-amber-400 border-dashed ring-2 ring-amber-400/60 scale-[1.01]'
                : isDragSource
                  ? 'bg-indigo-500/15 border-indigo-400 border-dashed opacity-55'
                  : isDragDropTarget
                    ? 'bg-[#131B2E] border-indigo-400/55 border-dashed'
                    : isVoteTarget
                      ? 'bg-amber-500/12 border-amber-400/70 ring-1 ring-amber-400/40'
                      : isMergeSource
                        ? 'bg-indigo-500/15 border-indigo-400 ring-2 ring-indigo-400/40'
                        : isEligibleMergeTarget
                          ? 'bg-[#131B2E] border-amber-400/60 hover:bg-amber-400/10 cursor-pointer'
                          : isUnique
                            ? 'bg-emerald-500/[0.08] border-emerald-400/35'
                            : isDuplicate
                              ? 'bg-rose-500/[0.08] border-rose-400/35'
                              : 'bg-[#131B2E] border-white/[0.08] opacity-90';

              return (
                <motion.div
                  key={entry.playerId}
                  layout
                  data-rr-entry-player-id={p.id}
                  data-rr-entry-empty={isEmpty ? '1' : '0'}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, delay: Math.min(idx * 0.025, 0.15) }}
                  onPointerDown={(e) => {
                    if (canDragCard) {
                      startDragMerge(e, p.id, p.name, entry.rawText, false);
                    }
                  }}
                  onClick={() => {
                    if (suppressNextCardClickRef.current) return;
                    if (isEligibleMergeTarget) {
                      void handleMergeClick(p.id);
                    }
                  }}
                  className={`relative rounded-2xl border p-2.5 sm:p-3 flex flex-col justify-between gap-2 transition-all select-none ${
                    canDragCard ? 'sm:cursor-grab sm:active:cursor-grabbing' : ''
                  } ${cardStyle}`}
                >
                  {isDragHoverTarget && (
                    <div className="pointer-events-none absolute inset-x-2.5 top-2 z-10 rounded-xl bg-amber-400 text-[#0B0C10] px-2.5 py-1 text-[11px] font-black flex items-center justify-center gap-1.5 shadow-lg">
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>أفلت هنا للدمج كمكررة (0 نقطة)</span>
                    </div>
                  )}

                  {/* Top Row: Drag Handle + Player Identity & Status/Points */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      {canDragCard && (
                        <span
                          role="button"
                          tabIndex={-1}
                          aria-label={`سحب إجابة ${p.name} لدمجها`}
                          title="اسحب فوق إجابة أخرى للدمج كمكررة"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            startDragMerge(e, p.id, p.name, entry.rawText, true);
                          }}
                          className="w-6 h-7 rounded-lg bg-white/[0.04] hover:bg-indigo-500/20 border border-white/[0.08] hover:border-indigo-400/50 flex items-center justify-center text-slate-400 hover:text-indigo-200 cursor-grab active:cursor-grabbing touch-none shrink-0 transition-colors"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <div
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${avatar.bgClass} border border-white/10 flex items-center justify-center text-sm sm:text-base shrink-0 select-none`}
                        aria-hidden="true"
                      >
                        {avatar.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                            {p.name}
                          </span>
                          {isMe && (
                            <span className="text-[10px] font-bold text-amber-300 shrink-0">
                              (أنت)
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 tabular-nums leading-tight">
                          المجموع: {game.matchScores?.[p.id] ?? 0}
                        </p>
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      {isUnique && (
                        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-emerald-300 tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>+1</span>
                        </span>
                      )}
                      {isDuplicate && (
                        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-rose-300 tabular-nums">
                          <Swords className="w-3.5 h-3.5 shrink-0" />
                          <span>اصطدام · 0</span>
                        </span>
                      )}
                      {isInvalid && (
                        <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-slate-400 tabular-nums">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>ملغاة · 0</span>
                        </span>
                      )}
                      {isEmpty && (
                        <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                          لم يُجب · 0
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Revealed Answer Text + Verification/Status Meta */}
                  <div className="rounded-xl bg-[#0B0C10]/80 border border-white/[0.06] px-3 py-2 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-sm sm:text-base font-extrabold leading-snug break-words ${
                          isEmpty
                            ? 'text-slate-500 italic text-xs font-medium'
                            : isInvalid
                              ? 'text-slate-400 line-through'
                              : 'text-white'
                        }`}
                      >
                        {entry.rawText || 'لم يكتب إجابة قبل انتهاء الوقت'}
                      </p>

                      {/* Host Quick Reference Match Indicator */}
                      {isHost && !isEmpty && refCheck?.isInformational && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sound.click();
                            setInspectedEntryPlayerId(p.id);
                            setShowReferencePanel(true);
                          }}
                          className={`shrink-0 px-1.5 py-0.5 rounded-md border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                            refCheck.matchType === 'exact'
                              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                              : refCheck.matchType === 'close'
                                ? 'bg-sky-500/15 border-sky-400/35 text-sky-200'
                                : 'bg-amber-500/10 border-amber-400/35 text-amber-200 hover:bg-amber-500/20'
                          }`}
                          title={
                            refCheck.matchedExample
                              ? `مرجع مطابق: ${refCheck.matchedExample}`
                              : 'اضغط لمراجعة الأمثلة المرجعية — يمكنك قبولها إذا كانت صحيحة بصياغة مختلفة'
                          }
                        >
                          <SearchCheck className="w-3 h-3 shrink-0" />
                          <span>
                            {refCheck.matchType === 'exact'
                              ? 'مرجعية'
                              : refCheck.matchType === 'close'
                                ? 'قريبة'
                                : 'تحقق'}
                          </span>
                        </button>
                      )}
                    </div>

                    {collidingPeers.length > 0 && (
                      <p className="text-[10px] font-semibold text-rose-300/90">
                        مكررة مع: {collidingPeers.join('، ')}
                      </p>
                    )}

                    {entry.resolvedByVote === 'accept' ? (
                      <p className="text-[10px] font-semibold text-emerald-300/90">
                        اعتمدت بأغلبية التصويت السريع
                      </p>
                    ) : entry.resolvedByVote === 'reject' ? (
                      <p className="text-[10px] font-semibold text-rose-300/90">
                        استُبعدت بأغلبية التصويت السريع
                      </p>
                    ) : entry.resolvedByVote === 'tie' ? (
                      <p className="text-[10px] font-semibold text-amber-300/90">
                        تعادل التصويت — بقي التقييم السابق
                      </p>
                    ) : entry.hostOverride === 'accept' ? (
                      <p className="text-[10px] font-semibold text-amber-300/90">
                        معتمدة بقرار الهوست
                      </p>
                    ) : entry.hostOverride === 'reject' ? (
                      <p className="text-[10px] font-semibold text-slate-400">
                        مستبعدة بقرار الهوست
                      </p>
                    ) : null}
                  </div>

                  {/* Quick Host Judging Controls */}
                  {isHost && (
                    <div
                      className="flex flex-wrap items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isEligibleMergeTarget ? (
                        <button
                          type="button"
                          onClick={() => void handleMergeClick(p.id)}
                          className="w-full min-h-[32px] px-2.5 rounded-xl bg-[#C81E2B] hover:bg-[#DC2626] text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>دمج مع «{mergeSourceName}» (0 نقطة)</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isUnique}
                            onClick={() =>
                              void onJudgeRound({
                                type: 'award',
                                targetPlayerId: p.id,
                              })
                            }
                            className={`flex-1 min-h-[32px] px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                              isUnique
                                ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 cursor-default'
                                : 'bg-[#0F1117] border border-white/10 hover:border-emerald-400/50 text-slate-200 hover:text-emerald-200 cursor-pointer'
                            }`}
                          >
                            <Check className="w-3 h-3 shrink-0" />
                            <span>+1</span>
                          </button>

                          <button
                            type="button"
                            disabled={isInvalid}
                            onClick={() =>
                              void onJudgeRound({
                                type: 'reject',
                                targetPlayerId: p.id,
                              })
                            }
                            className={`flex-1 min-h-[32px] px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                              isInvalid
                                ? 'bg-rose-500/20 border border-rose-400/40 text-rose-200 cursor-default'
                                : 'bg-[#0F1117] border border-white/10 hover:border-rose-400/50 text-slate-200 hover:text-rose-200 cursor-pointer'
                            }`}
                          >
                            <XCircle className="w-3 h-3 shrink-0" />
                            <span>إلغاء</span>
                          </button>

                          {!isEmpty &&
                            (entry.mergedWithGroupKey ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void onJudgeRound({
                                    type: 'unmerge',
                                    targetPlayerId: p.id,
                                  })
                                }
                                className="min-h-[32px] px-2 rounded-xl bg-indigo-500/20 border border-indigo-400/45 hover:bg-indigo-500/30 text-indigo-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Unlink2 className="w-3 h-3 shrink-0" />
                                <span>فصل</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleMergeClick(p.id)}
                                className={`min-h-[32px] px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                                  isMergeSource
                                    ? 'bg-indigo-500 text-white border border-indigo-300'
                                    : 'bg-[#0F1117] border border-white/10 hover:border-indigo-400/50 text-slate-200 hover:text-indigo-200'
                                }`}
                              >
                                <Link2 className="w-3 h-3 shrink-0" />
                                <span>{isMergeSource ? 'اختر شريكاً' : 'دمج'}</span>
                              </button>
                            ))}

                          {canHostStartVote && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.vote();
                                void onJudgeRound({
                                  type: 'start-vote',
                                  targetPlayerId: p.id,
                                });
                              }}
                              className="min-h-[32px] px-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                              title={`فتح تصويت سريع (${ROYAL_RUMBLE_VOTE_DURATION_SEC} ث) لبقية اللاعبين`}
                            >
                              <Vote className="w-3 h-3 shrink-0" />
                              <span>تصويت</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {/* Limited Match Objection Button for Player's Own Rejected/Duplicate Entry */}
                  {canPlayerObject && !isHost && (
                    <div
                      className="flex items-center justify-between gap-2 pt-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {myRemainingObjections > 0 ? (
                        <button
                          type="button"
                          disabled={Boolean(activeVote)}
                          onClick={() => {
                            sound.vote();
                            void onJudgeRound({
                              type: 'object',
                              targetPlayerId: currentPlayerId,
                            });
                          }}
                          className="w-full min-h-[32px] px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 disabled:opacity-45 disabled:cursor-not-allowed border border-amber-400/45 text-amber-200 text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Hand className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            اعتراض وفتح تصويت سريع ({myRemainingObjections} متبقية بالمباراة)
                          </span>
                        </button>
                      ) : (
                        <span className="w-full text-center text-[10px] font-semibold text-slate-500 inline-flex items-center justify-center gap-1 py-0.5">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>استخدمت اعتراضك المحدود في هذه المباراة (0/{ROYAL_RUMBLE_MAX_OBJECTIONS_PER_MATCH})</span>
                        </span>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Compact Expandable Standings Drawer (when toggled) */}
          <AnimatePresence>
            {showAllStandings && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className="shrink-0 overflow-hidden"
              >
                <div className="rounded-2xl bg-[#131B2E] border border-white/[0.08] p-2.5 max-h-32 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {leaderboard.map((p, index) => {
                    const avatar = getAvatarById(p.avatarId);
                    const score = game.matchScores?.[p.id] ?? 0;
                    const isFirst = index === 0 && score > 0;
                    return (
                      <div
                        key={p.id}
                        className={`rounded-xl px-2.5 py-1.5 border flex items-center justify-between gap-1.5 ${
                          isFirst
                            ? 'bg-amber-400/10 border-amber-400/35'
                            : 'bg-[#0F1117] border-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[10px] font-black text-slate-400 tabular-nums shrink-0">
                            {isFirst ? (
                              <Crown className="w-3.5 h-3.5 text-amber-400 inline" />
                            ) : (
                              `#${index + 1}`
                            )}
                          </span>
                          <span className="text-xs shrink-0" aria-hidden="true">
                            {avatar.emoji}
                          </span>
                          <span className="text-[11px] font-bold text-white truncate">
                            {p.name}
                          </span>
                        </div>
                        <span className="text-xs font-black text-amber-300 tabular-nums shrink-0">
                          {score}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Pinned Footer: Top Standings Strip + Next Round CTA (Always Accessible Without Scrolling) */}
          <div className="shrink-0 sticky bottom-0 z-20 rounded-2xl bg-[#131B2E]/95 backdrop-blur-md border border-white/[0.1] px-3 py-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shadow-[0_-8px_24px_rgba(0,0,0,0.45)]">
            {/* Compact Top-3 Standings Toggle */}
            <button
              type="button"
              onClick={() => setShowAllStandings((prev) => !prev)}
              className="flex items-center justify-between sm:justify-start gap-2 min-w-0 text-right cursor-pointer group"
            >
              <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <div className="flex items-center gap-2 min-w-0 overflow-hidden text-[11px] font-bold">
                  {leaderboard.slice(0, 3).map((p, idx) => (
                    <span
                      key={p.id}
                      className="inline-flex items-center gap-1 text-slate-200 truncate"
                    >
                      <span className={idx === 0 ? 'text-amber-300' : 'text-slate-400'}>
                        {idx + 1}.
                      </span>
                      <span className="truncate max-w-[68px]">{p.name}</span>
                      <span className="text-amber-300 tabular-nums">
                        ({game.matchScores?.[p.id] ?? 0})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-400 group-hover:text-white shrink-0">
                <span>الترتيب</span>
                {showAllStandings ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                )}
              </span>
            </button>

            {isHost ? (
              <button
                type="button"
                disabled={Boolean(activeVote)}
                onClick={() => void onNextRound()}
                className="w-full sm:w-auto min-h-[40px] sm:min-h-[42px] px-5 rounded-xl bg-[#C81E2B] hover:bg-[#DC2626] disabled:opacity-45 disabled:cursor-not-allowed text-white font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-md shadow-[#C81E2B]/25 shrink-0"
              >
                <span>
                  {activeVote
                    ? 'بانتظار حسم التصويت...'
                    : game.roundNumber >= game.totalRounds
                      ? 'عرض النتائج النهائية'
                      : 'الجولة التالية'}
                </span>
                {!activeVote && <ArrowLeft className="w-4 h-4 shrink-0" />}
              </button>
            ) : (
              <span className="text-center sm:text-left text-[11px] font-semibold text-slate-400 shrink-0">
                {activeVote
                  ? 'التصويت السريع جارٍ الآن...'
                  : 'بانتظار الهوست للانتقال للجولة التالية...'}
              </span>
            )}
          </div>

          {/* Floating Drag-to-Merge Ghost Preview Pill */}
          {dragMerge?.isDragging && (
            <div
              className="fixed top-0 left-0 pointer-events-none z-50 will-change-transform"
              style={{
                transform: `translate3d(${dragMerge.x}px, ${dragMerge.y - 36}px, 0) translate(-50%, -50%)`,
              }}
            >
              <div
                className={`rounded-2xl px-3 py-2 border shadow-2xl flex items-center gap-2 max-w-[240px] ${
                  dragMerge.hoverTargetPlayerId
                    ? 'bg-amber-400 text-[#0B0C10] border-amber-200'
                    : 'bg-[#161F36]/95 text-white border-indigo-400/75'
                }`}
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-black truncate">
                    «{dragMerge.sourceAnswer}»
                  </p>
                  <p
                    className={`text-[10px] font-bold truncate ${
                      dragMerge.hoverTargetPlayerId
                        ? 'text-[#0B0C10]/80'
                        : 'text-indigo-200'
                    }`}
                  >
                    {dragMerge.hoverTargetPlayerId
                      ? `دمج مع ${
                          playerMap[dragMerge.hoverTargetPlayerId]?.name ?? 'اللاعب'
                        }`
                      : dragMerge.sourceName}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
