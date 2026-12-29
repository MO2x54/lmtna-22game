import type {
  BotDifficulty,
  Player,
  RoomState,
  SkruActivePeek,
  SkruAlaKefakCommand,
  SkruCard,
  SkruCardAnimationEvent,
  SkruCardKind,
  SkruGameMode,
  SkruGameState,
  SkruMoveAnimKind,
  SkruPeekTarget,
  SkruPlayerAction,
  SkruPublicEyeMarker,
  SkruRoundCount,
  SkruRoundPlayerBreakdown,
  SkruRoundSummary,
  SkruSettings,
  SkruTeamId,
  SkruTeamRoundBreakdown,
  SkruTeamSize,
  SkruThiefOutcome,
  SkruTurnDuration,
} from '../types/game';

export const SKRU_MIN_PLAYERS = 1;
export const SKRU_MAX_PLAYERS = 6;
export const SKRU_MIN_TURNS_FOR_CALL = 3;
export const SKRU_PEEK_START_DURATION_MS = 20_000;
export const SKRU_PEEK_VIEW_DURATION_MS = 3_000;
export const SKRU_PUBLIC_EYE_DURATION_MS = 2_000;

/**
 * Total visual choreography duration (ms) for each SKRU move animation so bot turns
 * and turn transitions always wait until the card finishes flipping/landing before pausing.
 */
export function getSkruMoveAnimDurationMs(kind?: SkruMoveAnimKind | null): number {
  switch (kind) {
    case 'replicate-fail':
      // 800ms flip face-up + 600ms hold + 180ms buzzer/shake + 720ms flip back + 950ms penalty arc
      return 3250;
    case 'replicate-success':
    case 'burn-zero':
      // 800ms flip face-up + 600ms hold + 880ms continuous arc to center
      return 2280;
    case 'swap-cards':
      return 1040;
    case 'give-card':
      return 1000;
    case 'replace-from-draw':
    case 'replace-from-center':
      return 1100;
    case 'throw-drawn':
    case 'replica-discard':
      return 940;
    case 'draw':
      return 900;
    default:
      return 0;
  }
}

export const SKRU_MODE_LABELS: Record<SkruGameMode, string> = {
  classic: 'كلاسيك',
  thief: 'مود الحرامي',
  teams: 'مود صاحب صاحبه',
};

export const SKRU_TEAM_LABELS: Record<SkruTeamId, string> = {
  A: 'التيم الأزرق',
  B: 'التيم الأحمر',
};

export const SKRU_TEAM_SIZES: SkruTeamSize[] = [2, 3];

export const DEFAULT_SKRU_SETTINGS: SkruSettings = {
  totalRounds: 5,
  turnDurationSec: 30,
  gameMode: 'classic',
  teamSize: 2,
  teamAssignments: {},
};

export const SKRU_ROUND_COUNTS: SkruRoundCount[] = [3, 5, 7];
export const SKRU_TURN_DURATIONS: SkruTurnDuration[] = [20, 30, 45, 0];

export function normalizeSkruGameMode(raw: unknown): SkruGameMode {
  if (raw === 'thief') return 'thief';
  if (raw === 'teams') return 'teams';
  // Legacy 'solo' maps cleanly to 'classic'
  return 'classic';
}

export function normalizeSkruSettings(
  raw?: Partial<SkruSettings> | null,
): SkruSettings {
  const totalRounds: SkruRoundCount =
    raw?.totalRounds === 3 || raw?.totalRounds === 5 || raw?.totalRounds === 7
      ? raw.totalRounds
      : DEFAULT_SKRU_SETTINGS.totalRounds;
  const turnDurationSec: SkruTurnDuration =
    raw?.turnDurationSec === 0 ||
    raw?.turnDurationSec === 20 ||
    raw?.turnDurationSec === 30 ||
    raw?.turnDurationSec === 45
      ? raw.turnDurationSec
      : DEFAULT_SKRU_SETTINGS.turnDurationSec;
  const gameMode: SkruGameMode = normalizeSkruGameMode(raw?.gameMode);
  const teamSize: SkruTeamSize = raw?.teamSize === 3 ? 3 : 2;
  const teamAssignments: Record<string, SkruTeamId> = {};
  if (raw?.teamAssignments && typeof raw.teamAssignments === 'object') {
    for (const [pid, tid] of Object.entries(raw.teamAssignments)) {
      if (tid === 'A' || tid === 'B') {
        teamAssignments[pid] = tid;
      }
    }
  }
  return { totalRounds, turnDurationSec, gameMode, teamSize, teamAssignments };
}

export interface SkruTeamRosterSummary {
  teamSize: SkruTeamSize;
  requiredPlayers: number;
  teamA: Player[];
  teamB: Player[];
  unassigned: Player[];
  emptySlotsA: number;
  emptySlotsB: number;
  totalEmptySlots: number;
  isBalanced: boolean;
  isFullAndBalanced: boolean;
  canStart: boolean;
  blockReason: string | null;
}

/**
 * Evaluates current lobby team distribution for SKRU Teammates Mode (مود صاحب صاحبه — 2v2 or 3v3).
 */
export function resolveSkruTeamRoster(
  playersInput: Player[] | Record<string, Player> | undefined | null,
  rawSettings?: Partial<SkruSettings> | null,
): SkruTeamRosterSummary {
  const settings = normalizeSkruSettings(rawSettings);
  const teamSize = settings.teamSize;
  const requiredPlayers = teamSize * 2;
  const list = Array.isArray(playersInput)
    ? [...playersInput].sort((a, b) => a.joinedAt - b.joinedAt)
    : Object.values(playersInput ?? {}).sort((a, b) => a.joinedAt - b.joinedAt);

  const assignments = settings.teamAssignments ?? {};
  const teamA: Player[] = [];
  const teamB: Player[] = [];
  const unassigned: Player[] = [];

  for (const p of list) {
    const tid = assignments[p.id];
    if (tid === 'A') teamA.push(p);
    else if (tid === 'B') teamB.push(p);
    else unassigned.push(p);
  }

  const emptySlotsA = Math.max(0, teamSize - teamA.length);
  const emptySlotsB = Math.max(0, teamSize - teamB.length);
  const totalEmptySlots = emptySlotsA + emptySlotsB;

  const isBalanced =
    teamA.length === teamB.length &&
    teamA.length > 0 &&
    teamA.length <= teamSize &&
    teamB.length <= teamSize &&
    unassigned.length === 0;

  const isFullAndBalanced =
    teamA.length === teamSize &&
    teamB.length === teamSize &&
    unassigned.length === 0 &&
    list.length === requiredPlayers;

  let blockReason: string | null = null;
  if (list.length > requiredPlayers) {
    blockReason =
      teamSize === 2
        ? `عدد اللاعبين (${list.length}) أكبر من ٢ ضد ٢ — بدّل إلى ٣ ضد ٣ أو أخرج الزائدين.`
        : `الحد الأقصى لنظام ٣ ضد ٣ هو ٦ لاعبين.`;
  } else if (teamA.length > teamSize || teamB.length > teamSize) {
    blockReason = `أحد التيمين تجاوز الحد (${teamSize} لاعبين) — انقل لاعباً للتيم الآخر.`;
  } else if (unassigned.length > 0) {
    blockReason = `يوجد ${unassigned.length} لاعب لم يختر تيمه بعد — اختر التيم أو اضغط «توزيع تلقائي».`;
  } else if (teamA.length === 0 || teamB.length === 0) {
    blockReason = 'لا يمكن البدء وهناك تيم فارغ — وزّع اللاعبين أو أكمل الخانات ببوتات.';
  } else if (teamA.length !== teamB.length) {
    blockReason = `التيمان غير متوازنين (${teamA.length} ضد ${teamB.length}) — عدّل التوزيع أو أكمل الخانات ببوتات.`;
  } else if (!isFullAndBalanced) {
    blockReason = `تحتاج ${requiredPlayers} لاعبين (${teamSize} ضد ${teamSize}) — ادعُ أصدقاءك أو اضغط «إكمال الخانات ببوتات».`;
  }

  return {
    teamSize,
    requiredPlayers,
    teamA,
    teamB,
    unassigned,
    emptySlotsA,
    emptySlotsB,
    totalEmptySlots,
    isBalanced,
    isFullAndBalanced,
    canStart: isFullAndBalanced,
    blockReason,
  };
}

export function applySkruTeamAssignment(
  room: RoomState,
  actorId: string,
  targetPlayerId: string,
  team: SkruTeamId | null,
): SkruSettings {
  const settings = normalizeSkruSettings(room.skruSettings);
  const isHost = room.hostId === actorId;
  if (!isHost && actorId !== targetPlayerId) {
    throw new Error('يمكنك تبديل تيمك فقط (المضيف يستطيع تنظيم بقية اللاعبين).');
  }
  if (!room.players?.[targetPlayerId]) {
    throw new Error('اللاعب غير موجود في الغرفة.');
  }

  const nextAssignments: Record<string, SkruTeamId> = {};
  for (const [pid, tid] of Object.entries(settings.teamAssignments ?? {})) {
    if (room.players[pid] && (tid === 'A' || tid === 'B')) {
      nextAssignments[pid] = tid;
    }
  }

  if (team === null) {
    delete nextAssignments[targetPlayerId];
  } else {
    const currentTeamCount = Object.entries(nextAssignments).filter(
      ([pid, tid]) => pid !== targetPlayerId && tid === team,
    ).length;
    if (currentTeamCount >= settings.teamSize) {
      throw new Error(
        `${SKRU_TEAM_LABELS[team]} مكتمل (${settings.teamSize}/${settings.teamSize}).`,
      );
    }
    nextAssignments[targetPlayerId] = team;
  }

  return {
    ...settings,
    teamAssignments: nextAssignments,
  };
}

export function buildAutoBalancedSkruAssignments(
  playersInput: Player[] | Record<string, Player> | undefined | null,
  teamSize: SkruTeamSize,
): Record<string, SkruTeamId> {
  const list = Array.isArray(playersInput)
    ? [...playersInput].sort((a, b) => a.joinedAt - b.joinedAt)
    : Object.values(playersInput ?? {}).sort((a, b) => a.joinedAt - b.joinedAt);

  const assignments: Record<string, SkruTeamId> = {};
  let countA = 0;
  let countB = 0;
  for (const p of list.slice(0, teamSize * 2)) {
    if (countA <= countB && countA < teamSize) {
      assignments[p.id] = 'A';
      countA++;
    } else if (countB < teamSize) {
      assignments[p.id] = 'B';
      countB++;
    } else if (countA < teamSize) {
      assignments[p.id] = 'A';
      countA++;
    }
  }
  return assignments;
}

export function buildAlternatingTeamOrder(
  teamAIds: string[],
  teamBIds: string[],
): string[] {
  const order: string[] = [];
  const maxLen = Math.max(teamAIds.length, teamBIds.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < teamAIds.length) order.push(teamAIds[i]);
    if (i < teamBIds.length) order.push(teamBIds[i]);
  }
  return order;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Creates the Egyptian-Arabic SKRU deck tailored to the selected game mode:
 * - Normal cards: 4x each 1–6
 * - Spy cards: 4x each 7–8 (own), 4x each 9–10 (other)
 * - Special score cards: 2x Light Green Skru 0 (0), 2x Dark Green -1 (-1), 2x +20 (20), 2x Red Skru 25 (25; burns Green 0!)
 * - Command cards (value 10 if held):
 *   - 3x خد وهات (swap)
 *   - 4x خد وهات (swap: blind swap 1 card with another player)
 *   - 2x كعب داير (kaab-dayer: peek 1 from each other player OR 2 own)
 *   - 2x بصرة (basra: discard 1 unwanted card from hand)
 *   - 2x بص وبدل (see-and-swap: merged standard command — peek any card, optionally swap with own or between 2 others)
 * - Special numeric cards:
 *   - 4x +20 (skull20)
 *   - 1x -1 (minus1)
 *   - 2x سكرو 25 (red25 — burns green 0 on table)
 *   - 2x سكرو درايفر 0 (skru0)
 * - Mode-gated cards ONLY:
 *   - Thief Mode (مود الحرامي): +2x الحرامي (thief)
 *   - Teammates Mode (مود صاحب صاحبه): +2x بينج (ping) & +2x بونج (pong)
 */
export function createSkruDeck(
  roundNumber = 1,
  gameMode: SkruGameMode = 'classic',
): SkruCard[] {
  const cards: SkruCard[] = [];
  let seq = 0;
  const add = (kind: SkruCardKind, value: number, count: number) => {
    for (let i = 0; i < count; i++) {
      seq += 1;
      cards.push({
        id: `sk_${roundNumber}_${kind}_${value}_${seq}`,
        kind,
        value,
      });
    }
  };

  // Normal cards: 4 copies each of 1..6 (24 cards)
  for (let n = 1; n <= 6; n++) add('num', n, 4);

  // Spy/peek cards: 4 copies each of 7, 8 (own) and 9, 10 (other) (16 cards)
  add('spy-own', 7, 4);
  add('spy-own', 8, 4);
  add('spy-other', 9, 4);
  add('spy-other', 10, 4);

  // Command cards (value 10 if held at round start)
  add('swap', 10, 4);
  add('kaab-dayer', 10, 2);
  add('basra', 10, 2);
  add('see-and-swap', 10, 2);

  // Special numeric cards
  add('skull20', 20, 4);
  add('minus1', -1, 1);
  add('red25', 25, 2);
  add('skru0', 0, 2);

  // Mode-gated cards ONLY
  if (gameMode === 'thief') {
    add('thief', 10, 2);
  } else if (gameMode === 'teams') {
    add('ping', 10, 2);
    add('pong', 10, 2);
  }

  return shuffle(cards);
}

export function isSkruTriggerableCard(card: SkruCard | null | undefined): boolean {
  if (!card) return false;
  return (
    card.kind === 'spy-own' ||
    card.kind === 'spy-other' ||
    card.kind === 'swap' ||
    card.kind === 'give-only' ||
    card.kind === 'kaab-dayer' ||
    card.kind === 'eye-master' ||
    card.kind === 'basra' ||
    card.kind === 'replica' ||
    card.kind === 'see-and-swap' ||
    card.kind === 'ala-kefak' ||
    card.kind === 'ping' ||
    card.kind === 'pong'
  );
}

export function getSkruCardLabel(card: SkruCard): string {
  switch (card.kind) {
    case 'skru0':
      return 'سكرو درايفر (0)';
    case 'minus1':
      return '-1';
    case 'skull20':
      return '+20';
    case 'red25':
      return 'سكرو (25)';
    case 'swap':
      return 'خد وهات';
    case 'give-only':
      return 'خد بس';
    case 'kaab-dayer':
    case 'eye-master':
      return 'كعب داير';
    case 'basra':
    case 'replica':
      return 'بصرة';
    case 'see-and-swap':
      return 'بص وبدل';
    case 'ala-kefak':
      return 'على كيفك';
    case 'thief':
      return 'الحرامي';
    case 'ping':
      return 'بينج';
    case 'pong':
      return 'بونج';
    default:
      return String(card.value);
  }
}

export function getSkruCardShortHint(card: SkruCard): string {
  switch (card.kind) {
    case 'spy-own':
      return 'بص في ورقتك: اكشف ١ من ورقك سراً';
    case 'spy-other':
      return 'بص في ورقة غيرك: اكشف ١ من ورق لاعب آخر سراً';
    case 'skru0':
      return 'سكرو درايفر أخضر (٠ نقاط)';
    case 'minus1':
      return 'كرت أخضر (-١ نقطة!)';
    case 'skull20':
      return 'خطر! يساوي +٢٠ نقطة';
    case 'red25':
      return 'سكرو أحمر (٢٥ نقطة) — يحرق سكرو درايفر 0 على الطاولة!';
    case 'swap':
      return 'خد وهات: بدّل كرتاً مع لاعب آخر سراً';
    case 'give-only':
      return 'خد بس: ارمِ كرتاً من يدك للاعب آخر بدون ما تاخد منه';
    case 'kaab-dayer':
    case 'eye-master':
      return 'كعب داير: اكشف كرتاً من كل لاعب أو كرتين من ورقك';
    case 'basra':
    case 'replica':
      return 'بصرة: تخلّص من كرت غير مرغوب من يدك';
    case 'see-and-swap':
      return 'بص وبدل: اكشف أي كرت ثم بدّله إن أردت';
    case 'ala-kefak':
      return 'على كيفك: اختر أي أمر خاص تريده!';
    case 'thief':
      return 'الحرامي: يسرق نتيجة منادي سكرو إن لم يكتشفك';
    case 'ping':
      return 'بينج: تخطّى الخصم ومرّر الدور لصاحبك!';
    case 'pong':
      return 'بونج: تخطّى الخصم ومرّر الدور لصاحبك!';
    default:
      return `يساوي ${card.value} ${card.value <= 2 ? 'نقطة' : 'نقاط'}`;
  }
}

function canonicalKind(kind: SkruCardKind): SkruCardKind {
  if (kind === 'eye-master') return 'kaab-dayer';
  if (kind === 'replica') return 'basra';
  return kind;
}

export function cardsMatchForReplicate(a: SkruCard, b: SkruCard): boolean {
  // Red Skru 25 can burn Green Skru 0 on the table!
  if (a.kind === 'red25' && b.kind === 'skru0') return true;
  const ka = canonicalKind(a.kind);
  const kb = canonicalKind(b.kind);
  if (ka !== kb) return false;
  if (
    ka === 'num' ||
    ka === 'spy-own' ||
    ka === 'spy-other' ||
    ka === 'skull20' ||
    ka === 'skru0' ||
    ka === 'minus1' ||
    ka === 'red25'
  ) {
    return a.value === b.value;
  }
  return true;
}

export function getSkruCardPointValue(
  card: SkruCard,
  thiefActivatedZero = false,
): number {
  if (card.kind === 'thief') {
    return thiefActivatedZero ? 0 : 10;
  }
  return card.value;
}

export function computeHandRawScore(
  hand: SkruCard[],
  thiefActivatedZero = false,
): number {
  return hand.reduce(
    (sum, card) => sum + getSkruCardPointValue(card, thiefActivatedZero),
    0,
  );
}

export function getSkruTopDiscard(game: SkruGameState): SkruCard | null {
  return game.discardPile.length > 0
    ? game.discardPile[game.discardPile.length - 1]
    : null;
}

function drawOneFromDeck(
  deck: SkruCard[],
  discardPile: SkruCard[],
): { card: SkruCard | null; deck: SkruCard[]; discardPile: SkruCard[] } {
  const nextDeck = [...deck];
  let nextDiscard = [...discardPile];
  if (nextDeck.length === 0 && nextDiscard.length > 1) {
    const top = nextDiscard[nextDiscard.length - 1];
    const recycle = shuffle(nextDiscard.slice(0, -1));
    nextDeck.push(...recycle);
    nextDiscard = [top];
  }
  const card = nextDeck.pop() ?? null;
  return { card, deck: nextDeck, discardPile: nextDiscard };
}

/**
 * Places a card onto the discard pile.
 * If a Red Skru 25 is placed onto a Green Skru 0 on the table, the Green Skru 0 is BURNED!
 */
function placeOnDiscardWithBurn(
  discardPile: SkruCard[],
  card: SkruCard,
): { discardPile: SkruCard[]; burnedZero: boolean } {
  const top = discardPile.length > 0 ? discardPile[discardPile.length - 1] : null;
  if (card.kind === 'red25' && top?.kind === 'skru0') {
    // Burn the Green Skru 0 off the table and place Red Skru 25 on top
    return {
      discardPile: [...discardPile.slice(0, -1), card],
      burnedZero: true,
    };
  }
  return {
    discardPile: [...discardPile, card],
    burnedZero: false,
  };
}

function makeTurnTimers(settings: SkruSettings, now: number) {
  const turnDurationMs =
    settings.turnDurationSec > 0 ? settings.turnDurationSec * 1000 : 0;
  return {
    turnStartedAt: now,
    turnDurationMs,
    turnExpiresAt: turnDurationMs > 0 ? now + turnDurationMs : null,
  };
}

// ---------- KNOWN-OWN-SLOT MEMORY HELPERS (Slot indicators + Forced-Skru in Thief Mode) ----------

function cloneKnownOwn(
  map: Record<string, number[]> | undefined,
): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(map ?? {})) {
    out[k] = Array.isArray(v) ? [...v] : [];
  }
  return out;
}

function addKnownOwnSlots(
  map: Record<string, number[]> | undefined,
  playerId: string,
  indices: number[],
): Record<string, number[]> {
  const next = cloneKnownOwn(map);
  const set = new Set(next[playerId] ?? []);
  for (const idx of indices) {
    if (Number.isInteger(idx) && idx >= 0) set.add(idx);
  }
  next[playerId] = Array.from(set).sort((a, b) => a - b);
  return next;
}

function removeKnownOwnSlot(
  map: Record<string, number[]> | undefined,
  playerId: string,
  index: number,
): Record<string, number[]> {
  const next = cloneKnownOwn(map);
  if (!next[playerId]) return next;
  next[playerId] = next[playerId].filter((i) => i !== index);
  return next;
}

function shiftKnownOwnAfterSplice(
  map: Record<string, number[]> | undefined,
  playerId: string,
  removedIdx: number,
): Record<string, number[]> {
  const next = cloneKnownOwn(map);
  const arr = next[playerId] ?? [];
  next[playerId] = arr
    .filter((i) => i !== removedIdx)
    .map((i) => (i > removedIdx ? i - 1 : i));
  return next;
}

export function hasPlayerPeekedAllOwnCards(
  hands: Record<string, SkruCard[]>,
  knownOwnIndices: Record<string, number[]> | undefined,
  playerId: string,
): boolean {
  const hand = hands[playerId] ?? [];
  if (hand.length === 0) return true;
  const known = new Set(knownOwnIndices?.[playerId] ?? []);
  for (let i = 0; i < hand.length; i++) {
    if (!known.has(i)) return false;
  }
  return true;
}

// ---------- TRANSIENT PUBLIC EYE-MARKER HELPERS (Auto-expiring translucent eye overlay on peeked cards) ----------

function pruneExpiredEyeMarkers(
  markers: SkruPublicEyeMarker[] | undefined,
  now: number,
): SkruPublicEyeMarker[] {
  if (!Array.isArray(markers) || markers.length === 0) return [];
  return markers.filter(
    (m) =>
      m &&
      typeof m.ownerId === 'string' &&
      Number.isInteger(m.cardIndex) &&
      m.cardIndex >= 0 &&
      typeof m.expiresAt === 'number' &&
      m.expiresAt > now,
  );
}

function upsertPublicEyeMarkers(
  markers: SkruPublicEyeMarker[] | undefined,
  entries: Array<{ ownerId: string; cardIndex: number }>,
  expiresAt: number,
  now: number,
): SkruPublicEyeMarker[] {
  const active = pruneExpiredEyeMarkers(markers, now);
  const bySlot = new Map<string, SkruPublicEyeMarker>();
  for (const m of active) {
    bySlot.set(`${m.ownerId}:${m.cardIndex}`, m);
  }
  entries.forEach((e, idx) => {
    if (!Number.isInteger(e.cardIndex) || e.cardIndex < 0) return;
    const key = `${e.ownerId}:${e.cardIndex}`;
    bySlot.set(key, {
      id: `skeye_${now}_${idx}_${e.ownerId}_${e.cardIndex}`,
      ownerId: e.ownerId,
      cardIndex: e.cardIndex,
      expiresAt,
    });
  });
  return Array.from(bySlot.values());
}

function removePublicEyeMarker(
  markers: SkruPublicEyeMarker[] | undefined,
  ownerId: string,
  index: number,
  now: number,
): SkruPublicEyeMarker[] {
  return pruneExpiredEyeMarkers(markers, now).filter(
    (m) => !(m.ownerId === ownerId && m.cardIndex === index),
  );
}

function shiftPublicEyeAfterSplice(
  markers: SkruPublicEyeMarker[] | undefined,
  ownerId: string,
  removedIdx: number,
  now: number,
): SkruPublicEyeMarker[] {
  const out: SkruPublicEyeMarker[] = [];
  for (const m of pruneExpiredEyeMarkers(markers, now)) {
    if (m.ownerId !== ownerId) {
      out.push(m);
    } else if (m.cardIndex < removedIdx) {
      out.push(m);
    } else if (m.cardIndex > removedIdx) {
      out.push({ ...m, cardIndex: m.cardIndex - 1 });
    }
  }
  return out;
}

function updateBotMemoryKey(
  botMemory: Record<string, Record<string, SkruCard>> | undefined,
  botId: string,
  ownerId: string,
  cardIndex: number,
  card: SkruCard | null,
): Record<string, Record<string, SkruCard>> {
  const next: Record<string, Record<string, SkruCard>> = {};
  for (const [k, v] of Object.entries(botMemory ?? {})) {
    next[k] = { ...v };
  }
  if (!next[botId]) next[botId] = {};
  const slotKey = `${ownerId}:${cardIndex}`;
  if (card) {
    next[botId][slotKey] = card;
  } else {
    delete next[botId][slotKey];
  }
  return next;
}

function invalidateAllBotsSlot(
  botMemory: Record<string, Record<string, SkruCard>> | undefined,
  ownerId: string,
  cardIndex?: number,
): Record<string, Record<string, SkruCard>> {
  const next: Record<string, Record<string, SkruCard>> = {};
  for (const [botId, mem] of Object.entries(botMemory ?? {})) {
    const copy: Record<string, SkruCard> = {};
    for (const [key, val] of Object.entries(mem)) {
      if (cardIndex === undefined) {
        if (!key.startsWith(`${ownerId}:`)) copy[key] = val;
      } else if (key !== `${ownerId}:${cardIndex}`) {
        copy[key] = val;
      }
    }
    next[botId] = copy;
  }
  return next;
}

function makeEvent(
  actorId: string,
  message: string,
  tone: 'neutral' | 'good' | 'warn' | 'special',
  now: number,
) {
  return {
    id: `skev_${now}_${Math.random().toString(36).slice(2, 7)}`,
    actorId,
    message,
    tone,
    at: now,
  };
}

function makeMoveAnim(
  kind: SkruMoveAnimKind,
  actorId: string,
  now: number,
  extra?: Partial<Omit<SkruCardAnimationEvent, 'id' | 'kind' | 'actorId' | 'at'>>,
): SkruCardAnimationEvent {
  return {
    id: `skan_${now}_${Math.random().toString(36).slice(2, 7)}`,
    kind,
    actorId,
    at: now,
    ...extra,
  };
}

function getPlayerName(
  players: Record<string, Player> | undefined,
  playerId: string,
): string {
  return players?.[playerId]?.name ?? 'لاعب';
}

/**
 * Builds a fresh SKRU round (round 1 or subsequent round) preserving cumulative scores & round history.
 */
export function createSkruGamePatch(
  room: RoomState,
  roundNumber = 1,
  existingCumulative?: Record<string, number>,
  existingHistory?: SkruRoundSummary[],
  now = Date.now(),
  existingTeamCumulative?: Record<SkruTeamId, number>,
): { skruGame: SkruGameState; scores?: Record<string, number> } {
  const settings = normalizeSkruSettings(room.skruSettings);
  const allPlayers = Object.values(room.players ?? {}).sort(
    (a, b) => a.joinedAt - b.joinedAt,
  );

  const isTeamMode = settings.gameMode === 'teams';
  const playerTeams: Record<string, SkruTeamId> = {};
  let playerOrder: string[] = [];

  if (isTeamMode) {
    const teamAIds: string[] = [];
    const teamBIds: string[] = [];
    const assigned = settings.teamAssignments ?? {};
    const unassigned: Player[] = [];
    for (const p of allPlayers.slice(0, settings.teamSize * 2)) {
      if (assigned[p.id] === 'A' && teamAIds.length < settings.teamSize) {
        teamAIds.push(p.id);
        playerTeams[p.id] = 'A';
      } else if (assigned[p.id] === 'B' && teamBIds.length < settings.teamSize) {
        teamBIds.push(p.id);
        playerTeams[p.id] = 'B';
      } else {
        unassigned.push(p);
      }
    }
    for (const p of unassigned) {
      if (teamAIds.length <= teamBIds.length && teamAIds.length < settings.teamSize) {
        teamAIds.push(p.id);
        playerTeams[p.id] = 'A';
      } else if (teamBIds.length < settings.teamSize) {
        teamBIds.push(p.id);
        playerTeams[p.id] = 'B';
      }
    }
    playerOrder = buildAlternatingTeamOrder(teamAIds, teamBIds);
  } else {
    playerOrder = allPlayers.slice(0, SKRU_MAX_PLAYERS).map((p) => p.id);
  }

  let deck = createSkruDeck(roundNumber, settings.gameMode);
  const hands: Record<string, SkruCard[]> = {};
  const botMemory: Record<string, Record<string, SkruCard>> = {};
  const knownOwnIndices: Record<string, number[]> = {};
  const peekReadyIds: Record<string, boolean> = {};
  const cumulativeScores: Record<string, number> = {};

  for (const pid of playerOrder) {
    const dealt: SkruCard[] = [];
    for (let i = 0; i < 4; i++) {
      const c = deck.pop();
      if (c) dealt.push(c);
    }
    hands[pid] = dealt;
    cumulativeScores[pid] = existingCumulative?.[pid] ?? 0;

    const p = room.players?.[pid];
    if (p?.isBot) {
      peekReadyIds[pid] = true;
      botMemory[pid] = {};
      knownOwnIndices[pid] = [];
      if (dealt[0]) {
        botMemory[pid][`${pid}:0`] = dealt[0];
        knownOwnIndices[pid].push(0);
      }
      if (dealt[1]) {
        botMemory[pid][`${pid}:1`] = dealt[1];
        knownOwnIndices[pid].push(1);
      }
    } else {
      peekReadyIds[pid] = false;
      knownOwnIndices[pid] = [];
    }
  }

  const openingDiscard = deck.pop();
  const discardPile: SkruCard[] = openingDiscard ? [openingDiscard] : [];
  const startTurnIndex = (roundNumber - 1) % Math.max(1, playerOrder.length);
  const startPlayerId = playerOrder[startTurnIndex] ?? '';

  const allReadyImmediately =
    playerOrder.length > 0 && playerOrder.every((pid) => peekReadyIds[pid]);
  const timers = makeTurnTimers(settings, now);

  const teamCumulativeScores: Record<SkruTeamId, number> = {
    A: existingTeamCumulative?.A ?? 0,
    B: existingTeamCumulative?.B ?? 0,
  };

  const modeBanner =
    settings.gameMode === 'teams'
      ? `بدأت الجولة ${roundNumber} (مود صاحب صاحبه ${settings.teamSize}×${settings.teamSize}) — اختر أي كارتين لكشفهما!`
      : settings.gameMode === 'thief'
      ? `بدأت الجولة ${roundNumber} (مود الحرامي) — اختر أي كارتين لكشفهما!`
      : `بدأت الجولة ${roundNumber} (كلاسيك) — اختر أي كارتين لكشفهما وحفظهما!`;

  const skruGame: SkruGameState = {
    phase: allReadyImmediately ? 'playing' : 'peek-start',
    settings,
    gameMode: settings.gameMode,
    teamSize: settings.teamSize,
    playerTeams,
    teamCumulativeScores,
    winnerTeamId: null,
    roundNumber,
    totalRounds: settings.totalRounds,
    playerOrder,
    turnIndex: startTurnIndex,
    turnPlayerId: startPlayerId,
    turnCount: 0,
    turnStep: 'choose-action',
    turnStartedAt: timers.turnStartedAt,
    turnDurationMs: timers.turnDurationMs,
    turnExpiresAt: allReadyImmediately ? timers.turnExpiresAt : null,
    peekEndsAt: allReadyImmediately ? null : now + SKRU_PEEK_START_DURATION_MS,
    peekReadyIds,
    deck,
    discardPile,
    hands,
    drawnCard: null,
    swapSelectedOwnIndex: null,
    giveSelectedOwnIndex: null,
    seeSwapFirstTarget: null,
    seeSwapMode: null,
    eyeMasterPickedTargets: [],
    activePeek: null,
    knownOwnIndices,
    publicSpiedSlots: {},
    publicEyeMarkers: [],
    skruCalledBy: null,
    skruCallEvent: null,
    skruCallerPeekedAll: false,
    remainingFinalTurns: [],
    thiefHolderIds: [],
    thiefOutcome: null,
    cumulativeScores,
    roundHistory: existingHistory ? [...existingHistory] : [],
    lastRoundSummary: null,
    lastEvent: makeEvent(startPlayerId, modeBanner, 'special', now),
    lastMoveAnim: null,
    botMemory,
    winnerId: null,
  };

  return { skruGame };
}

/**
 * Safely normalizes a SkruGameState retrieved from Firebase RTDB.
 */
export function normalizeSkruGame(
  raw: Partial<SkruGameState> | null | undefined,
): SkruGameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const playerOrder = Array.isArray(raw.playerOrder)
    ? raw.playerOrder.filter((id): id is string => typeof id === 'string')
    : [];
  const hands: Record<string, SkruCard[]> = {};
  const rawHands = raw.hands ?? {};
  for (const pid of playerOrder) {
    const arr = rawHands[pid];
    hands[pid] = Array.isArray(arr) ? arr.filter(Boolean) : [];
  }
  const deck = Array.isArray(raw.deck) ? raw.deck.filter(Boolean) : [];
  const discardPile = Array.isArray(raw.discardPile)
    ? raw.discardPile.filter(Boolean)
    : [];
  const settings = normalizeSkruSettings(raw.settings);
  const cumulativeScores: Record<string, number> = {};
  for (const pid of playerOrder) {
    const val = raw.cumulativeScores?.[pid];
    cumulativeScores[pid] = typeof val === 'number' && Number.isFinite(val) ? val : 0;
  }
  const peekReadyIds: Record<string, boolean> = {};
  for (const pid of playerOrder) {
    peekReadyIds[pid] = Boolean(raw.peekReadyIds?.[pid]);
  }
  const knownOwnIndices: Record<string, number[]> = {};
  for (const pid of playerOrder) {
    const arr = raw.knownOwnIndices?.[pid];
    knownOwnIndices[pid] = Array.isArray(arr)
      ? arr.filter((i): i is number => typeof i === 'number' && Number.isInteger(i))
      : [];
  }
  const publicEyeMarkers: SkruPublicEyeMarker[] = Array.isArray(raw.publicEyeMarkers)
    ? raw.publicEyeMarkers.filter(
        (m): m is SkruPublicEyeMarker =>
          Boolean(m) &&
          typeof m.ownerId === 'string' &&
          typeof m.cardIndex === 'number' &&
          Number.isInteger(m.cardIndex) &&
          m.cardIndex >= 0 &&
          typeof m.expiresAt === 'number' &&
          Number.isFinite(m.expiresAt),
      )
    : [];

  const gameMode: SkruGameMode = raw.gameMode
    ? normalizeSkruGameMode(raw.gameMode)
    : settings.gameMode;

  const roundHistory: SkruRoundSummary[] = Array.isArray(raw.roundHistory)
    ? raw.roundHistory.map((item) => ({
        roundNumber: item.roundNumber,
        gameMode: item.gameMode ? normalizeSkruGameMode(item.gameMode) : gameMode,
        skruCalledBy: item.skruCalledBy ?? null,
        lowestPlayerIds: Array.isArray(item.lowestPlayerIds)
          ? item.lowestPlayerIds
          : [],
        thiefOutcome: item.thiefOutcome
          ? {
              ...item.thiefOutcome,
              thiefHolderIds: Array.isArray(item.thiefOutcome.thiefHolderIds)
                ? item.thiefOutcome.thiefHolderIds
                : [],
            }
          : null,
        breakdown: item.breakdown ?? {},
        winningTeamIds: Array.isArray(item.winningTeamIds)
          ? item.winningTeamIds
          : undefined,
        callerTeamWasLowest:
          typeof item.callerTeamWasLowest === 'boolean'
            ? item.callerTeamWasLowest
            : null,
        teamBreakdown: item.teamBreakdown ?? null,
      }))
    : [];

  const activePeek: SkruActivePeek | null =
    raw.activePeek && Array.isArray(raw.activePeek.targets)
      ? {
          ...raw.activePeek,
          targets: raw.activePeek.targets.filter(Boolean),
        }
      : null;

  const teamSize: SkruTeamSize =
    raw.teamSize === 3 ? 3 : settings.teamSize;
  const playerTeams: Record<string, SkruTeamId> = {};
  if (raw.playerTeams && typeof raw.playerTeams === 'object') {
    for (const [pid, tid] of Object.entries(raw.playerTeams)) {
      if (tid === 'A' || tid === 'B') playerTeams[pid] = tid;
    }
  }
  const teamCumulativeScores: Record<SkruTeamId, number> = {
    A:
      typeof raw.teamCumulativeScores?.A === 'number' &&
      Number.isFinite(raw.teamCumulativeScores.A)
        ? raw.teamCumulativeScores.A
        : 0,
    B:
      typeof raw.teamCumulativeScores?.B === 'number' &&
      Number.isFinite(raw.teamCumulativeScores.B)
        ? raw.teamCumulativeScores.B
        : 0,
  };

  return {
    phase: raw.phase ?? 'peek-start',
    settings,
    gameMode,
    teamSize,
    playerTeams,
    teamCumulativeScores,
    winnerTeamId:
      raw.winnerTeamId === 'A' ||
      raw.winnerTeamId === 'B' ||
      raw.winnerTeamId === 'tie'
        ? raw.winnerTeamId
        : null,
    roundNumber: typeof raw.roundNumber === 'number' ? raw.roundNumber : 1,
    totalRounds:
      typeof raw.totalRounds === 'number' ? raw.totalRounds : settings.totalRounds,
    playerOrder,
    turnIndex: typeof raw.turnIndex === 'number' ? raw.turnIndex : 0,
    turnPlayerId: raw.turnPlayerId ?? playerOrder[0] ?? '',
    turnCount: typeof raw.turnCount === 'number' ? raw.turnCount : 0,
    turnStep: raw.turnStep ?? 'choose-action',
    turnStartedAt:
      typeof raw.turnStartedAt === 'number' ? raw.turnStartedAt : Date.now(),
    turnDurationMs:
      typeof raw.turnDurationMs === 'number'
        ? raw.turnDurationMs
        : settings.turnDurationSec * 1000,
    turnExpiresAt:
      typeof raw.turnExpiresAt === 'number' && Number.isFinite(raw.turnExpiresAt)
        ? raw.turnExpiresAt
        : null,
    peekEndsAt:
      typeof raw.peekEndsAt === 'number' && Number.isFinite(raw.peekEndsAt)
        ? raw.peekEndsAt
        : null,
    peekReadyIds,
    deck,
    discardPile,
    hands,
    drawnCard: raw.drawnCard ?? null,
    swapSelectedOwnIndex:
      typeof raw.swapSelectedOwnIndex === 'number'
        ? raw.swapSelectedOwnIndex
        : null,
    giveSelectedOwnIndex:
      typeof raw.giveSelectedOwnIndex === 'number'
        ? raw.giveSelectedOwnIndex
        : null,
    seeSwapFirstTarget: raw.seeSwapFirstTarget ?? null,
    seeSwapMode:
      raw.seeSwapMode === 'swap-own' || raw.seeSwapMode === 'swap-other'
        ? raw.seeSwapMode
        : null,
    eyeMasterPickedTargets: Array.isArray(raw.eyeMasterPickedTargets)
      ? raw.eyeMasterPickedTargets.filter(Boolean)
      : [],
    activePeek,
    knownOwnIndices,
    publicSpiedSlots: {},
    publicEyeMarkers,
    skruCalledBy: raw.skruCalledBy ?? null,
    skruCallEvent:
      raw.skruCallEvent &&
      typeof raw.skruCallEvent.id === 'string' &&
      typeof raw.skruCallEvent.callerId === 'string' &&
      typeof raw.skruCallEvent.at === 'number' &&
      Number.isFinite(raw.skruCallEvent.at)
        ? raw.skruCallEvent
        : null,
    skruCallerPeekedAll: Boolean(raw.skruCallerPeekedAll),
    remainingFinalTurns: Array.isArray(raw.remainingFinalTurns)
      ? raw.remainingFinalTurns.filter((id): id is string => typeof id === 'string')
      : [],
    thiefHolderIds: Array.isArray(raw.thiefHolderIds)
      ? raw.thiefHolderIds.filter((id): id is string => typeof id === 'string')
      : [],
    thiefOutcome: raw.thiefOutcome
      ? {
          ...raw.thiefOutcome,
          thiefHolderIds: Array.isArray(raw.thiefOutcome.thiefHolderIds)
            ? raw.thiefOutcome.thiefHolderIds
            : [],
        }
      : null,
    cumulativeScores,
    roundHistory,
    lastRoundSummary: raw.lastRoundSummary ?? null,
    lastEvent: raw.lastEvent ?? null,
    lastMoveAnim: raw.lastMoveAnim ?? null,
    botMemory: raw.botMemory ?? {},
    winnerId: raw.winnerId ?? null,
  };
}

export function applySkruPeekReady(
  game: SkruGameState,
  playerId: string,
  isHost: boolean,
  forceStart = false,
  now = Date.now(),
): SkruGameState {
  if (game.phase !== 'peek-start') return game;
  const nextReady = { ...game.peekReadyIds };
  if (game.playerOrder.includes(playerId)) {
    nextReady[playerId] = true;
  }
  const timedOut = game.peekEndsAt !== null && now >= game.peekEndsAt;
  const allReady = game.playerOrder.every((pid) => Boolean(nextReady[pid]));

  if (allReady || timedOut || (forceStart && isHost)) {
    const timers = makeTurnTimers(game.settings, now);
    return {
      ...game,
      phase: 'playing',
      peekReadyIds: nextReady,
      peekEndsAt: null,
      turnStep: 'choose-action',
      turnStartedAt: timers.turnStartedAt,
      turnDurationMs: timers.turnDurationMs,
      turnExpiresAt: timers.turnExpiresAt,
      lastEvent: makeEvent(
        game.turnPlayerId,
        'انتهت لحظة المعاينة — بدأت الجولة!',
        'good',
        now,
      ),
    };
  }

  return {
    ...game,
    peekReadyIds: nextReady,
  };
}

/**
 * Resolves end-of-round scoring:
 * - Lowest score gets 0; others keep their score.
 * - Classic Mode ONLY: if Skru caller is NOT lowest, double (x2) their round score.
 * - Thief Mode & Teammates Mode: NO automatic x2 caller penalty.
 * - Thief Mode:
 *   - If caller already peeked ALL their cards (forced Skru): Thief cannot steal; holder takes +10 penalty!
 *   - Otherwise: Thief steals caller's score (swaps hand/score) unless caller guesses who holds it.
 */
export function resolveSkruRound(
  game: SkruGameState,
  players: Record<string, Player> | undefined,
  thiefGuess: { guessedPlayerId: string } | null,
  now = Date.now(),
  options?: { forcedSkruThiefHolders?: string[] },
): SkruGameState {
  const nextHands: Record<string, SkruCard[]> = {};
  for (const pid of game.playerOrder) {
    nextHands[pid] = [...(game.hands[pid] ?? [])];
  }

  const callerId = game.skruCalledBy;
  let thiefOutcome: SkruThiefOutcome | null = null;
  let thiefActivatedZero = false;

  if (
    game.gameMode === 'thief' &&
    callerId &&
    options?.forcedSkruThiefHolders &&
    options.forcedSkruThiefHolders.length > 0
  ) {
    // Caller already peeked all cards (forced Skru): Thief cannot steal -> 10-point penalty for holder!
    thiefActivatedZero = false;
    thiefOutcome = {
      callerId,
      guessedPlayerId: '',
      thiefHolderIds: [...options.forcedSkruThiefHolders],
      correctGuess: true,
      swappedWithId: null,
      callerWasLowestBeforeSwap: false,
      forcedSkruNoSteal: true,
    };
  } else if (
    game.gameMode === 'thief' &&
    callerId &&
    thiefGuess &&
    game.thiefHolderIds.length > 0
  ) {
    const correctGuess = game.thiefHolderIds.includes(thiefGuess.guessedPlayerId);
    if (correctGuess) {
      thiefActivatedZero = false;
      thiefOutcome = {
        callerId,
        guessedPlayerId: thiefGuess.guessedPlayerId,
        thiefHolderIds: [...game.thiefHolderIds],
        correctGuess: true,
        swappedWithId: null,
        callerWasLowestBeforeSwap: false,
      };
    } else {
      // Wrong guess in Thief Mode: Thief steals the Skru caller's score/hand!
      thiefActivatedZero = true;
      const preSwapRaw: Record<string, number> = {};
      for (const pid of game.playerOrder) {
        preSwapRaw[pid] = computeHandRawScore(nextHands[pid], true);
      }
      const minPreSwap = Math.min(...Object.values(preSwapRaw));
      const callerWasLowestBeforeSwap =
        (preSwapRaw[callerId] ?? Number.POSITIVE_INFINITY) <= minPreSwap;

      const swappedWithId = game.thiefHolderIds[0];
      const callerOldHand = nextHands[callerId] ?? [];
      const thiefOldHand = nextHands[swappedWithId] ?? [];
      nextHands[callerId] = thiefOldHand;
      nextHands[swappedWithId] = callerOldHand;

      thiefOutcome = {
        callerId,
        guessedPlayerId: thiefGuess.guessedPlayerId,
        thiefHolderIds: [...game.thiefHolderIds],
        correctGuess: false,
        swappedWithId,
        callerWasLowestBeforeSwap,
      };
    }
  }

  // Compute raw hand scores after any Thief swap
  const rawScores: Record<string, number> = {};
  for (const pid of game.playerOrder) {
    rawScores[pid] = computeHandRawScore(nextHands[pid], thiefActivatedZero);
  }
  const minRaw = Math.min(...Object.values(rawScores));
  const lowestPlayerIds = game.playerOrder.filter((pid) => rawScores[pid] <= minRaw);

  const breakdown: Record<string, SkruRoundPlayerBreakdown> = {};
  const nextCumulative: Record<string, number> = { ...game.cumulativeScores };

  for (const pid of game.playerOrder) {
    const raw = rawScores[pid];
    const isLowest = raw <= minRaw;
    const hadThief = nextHands[pid].some((c) => c.kind === 'thief');
    let roundPoints = isLowest ? 0 : raw;
    let doubledPenalty = false;
    const gotZeroLowest = isLowest;

    // Forced Skru in Thief Mode: holder who still holds Thief takes +10 penalty even if otherwise lowest
    if (
      thiefOutcome?.forcedSkruNoSteal &&
      thiefOutcome.thiefHolderIds.includes(pid) &&
      isLowest
    ) {
      roundPoints = 10;
    }

    // Caller penalty applies ONLY in Classic Mode!
    if (game.gameMode === 'classic' && callerId && pid === callerId && !isLowest) {
      roundPoints = raw > 0 ? raw * 2 : raw;
      doubledPenalty = raw > 0;
    }

    breakdown[pid] = {
      playerId: pid,
      teamId: game.gameMode === 'teams' ? game.playerTeams?.[pid] ?? null : null,
      rawScore: raw,
      roundPoints,
      gotZeroLowest,
      doubledPenalty,
      hadThief,
    };
    nextCumulative[pid] = (nextCumulative[pid] ?? 0) + roundPoints;
  }

  // Teammates Mode (مود صاحب صاحبه): sum members' raw/round scores per team; lowest team gets 0!
  const nextTeamCumulative: Record<SkruTeamId, number> = {
    A: game.teamCumulativeScores?.A ?? 0,
    B: game.teamCumulativeScores?.B ?? 0,
  };
  let teamBreakdown: Record<SkruTeamId, SkruTeamRoundBreakdown> | null = null;
  let winningTeamIds: SkruTeamId[] | undefined;
  let callerTeamWasLowest: boolean | null = null;

  if (game.gameMode === 'teams') {
    const membersA = game.playerOrder.filter((pid) => game.playerTeams?.[pid] === 'A');
    const membersB = game.playerOrder.filter((pid) => game.playerTeams?.[pid] === 'B');
    const rawSumA = membersA.reduce((s, pid) => s + (breakdown[pid]?.rawScore ?? 0), 0);
    const rawSumB = membersB.reduce((s, pid) => s + (breakdown[pid]?.rawScore ?? 0), 0);
    const roundSumA = membersA.reduce(
      (s, pid) => s + (breakdown[pid]?.roundPoints ?? 0),
      0,
    );
    const roundSumB = membersB.reduce(
      (s, pid) => s + (breakdown[pid]?.roundPoints ?? 0),
      0,
    );

    const minTeamSum = Math.min(roundSumA, roundSumB);
    const aWon = roundSumA <= minTeamSum;
    const bWon = roundSumB <= minTeamSum;
    winningTeamIds = [
      ...(aWon ? (['A'] as SkruTeamId[]) : []),
      ...(bWon ? (['B'] as SkruTeamId[]) : []),
    ];

    const teamPointsA = aWon ? 0 : roundSumA;
    const teamPointsB = bWon ? 0 : roundSumB;

    nextTeamCumulative.A += teamPointsA;
    nextTeamCumulative.B += teamPointsB;

    teamBreakdown = {
      A: {
        teamId: 'A',
        memberIds: membersA,
        rawSum: rawSumA,
        roundSum: roundSumA,
        teamPoints: teamPointsA,
        wonRound: aWon,
      },
      B: {
        teamId: 'B',
        memberIds: membersB,
        rawSum: rawSumB,
        roundSum: roundSumB,
        teamPoints: teamPointsB,
        wonRound: bWon,
      },
    };

    if (callerId && game.playerTeams?.[callerId]) {
      const callerTeam = game.playerTeams[callerId];
      callerTeamWasLowest = winningTeamIds.includes(callerTeam);
    }
  }

  const summary: SkruRoundSummary = {
    roundNumber: game.roundNumber,
    gameMode: game.gameMode,
    skruCalledBy: callerId,
    lowestPlayerIds,
    thiefOutcome,
    breakdown,
    winningTeamIds,
    callerTeamWasLowest,
    teamBreakdown,
  };

  const nextHistory = [...game.roundHistory, summary];
  const isFinalRound = game.roundNumber >= game.totalRounds;
  let winnerId: string | null = null;
  let winnerTeamId: SkruTeamId | 'tie' | null = null;
  if (isFinalRound) {
    const sorted = [...game.playerOrder].sort(
      (a, b) => (nextCumulative[a] ?? 0) - (nextCumulative[b] ?? 0),
    );
    winnerId = sorted[0] ?? null;
    if (game.gameMode === 'teams') {
      if (nextTeamCumulative.A < nextTeamCumulative.B) winnerTeamId = 'A';
      else if (nextTeamCumulative.B < nextTeamCumulative.A) winnerTeamId = 'B';
      else winnerTeamId = 'tie';
    }
  }

  let eventMessage = `انتهت الجولة ${game.roundNumber}! `;
  if (thiefOutcome) {
    const callerName = getPlayerName(players, thiefOutcome.callerId);
    if (thiefOutcome.forcedSkruNoSteal) {
      eventMessage = `نادى ${callerName} سكرو بعد كشف كل ورقه (سكرو إجباري) — أخذ حامل الحرامي عقوبة ١٠ نقاط!`;
    } else if (thiefOutcome.correctGuess) {
      eventMessage = `كشف ${callerName} الحرامي بنجاح! (الحرامي = ١٠ نقاط)`;
    } else {
      const thiefName = getPlayerName(players, thiefOutcome.swappedWithId ?? '');
      eventMessage = `سرق ${thiefName} (الحرامي) نتيجة ${callerName}! وتبدّلت الأوراق (الحرامي = ٠ نقاط)`;
    }
  } else if (game.gameMode === 'teams' && winningTeamIds && winningTeamIds.length > 0) {
    if (winningTeamIds.length === 2) {
      eventMessage += 'تعادل التيم الأزرق والتيم الأحمر (٠ نقاط للفريقين)!';
    } else {
      eventMessage += `فاز ${SKRU_TEAM_LABELS[winningTeamIds[0]]} بالجولة (٠ نقاط)!`;
    }
  } else if (lowestPlayerIds.length > 0) {
    const names = lowestPlayerIds
      .map((id) => getPlayerName(players, id))
      .join(' و ');
    eventMessage += `أقل مجموع (٠ نقاط): ${names}`;
  }

  return {
    ...game,
    phase: 'round-reveal',
    hands: nextHands,
    drawnCard: null,
    activePeek: null,
    publicEyeMarkers: [],
    swapSelectedOwnIndex: null,
    giveSelectedOwnIndex: null,
    seeSwapFirstTarget: null,
    seeSwapMode: null,
    eyeMasterPickedTargets: [],
    turnExpiresAt: null,
    thiefOutcome,
    cumulativeScores: nextCumulative,
    teamCumulativeScores: nextTeamCumulative,
    roundHistory: nextHistory,
    lastRoundSummary: summary,
    lastEvent: makeEvent(
      callerId ?? game.turnPlayerId,
      eventMessage,
      thiefOutcome && !thiefOutcome.correctGuess ? 'warn' : 'good',
      now,
    ),
    winnerId,
    winnerTeamId,
  };
}

/**
 * Advances cleanly to the next player's turn (supports Ping/Pong skip-to-teammate in Teammates Mode,
 * Thief-guess / forced-Skru resolution in Thief Mode, and round reveal).
 */
function advanceSkruTurn(
  game: SkruGameState,
  players: Record<string, Player> | undefined,
  actorId: string,
  eventMessage: string,
  eventTone: 'neutral' | 'good' | 'warn' | 'special',
  now: number,
  options?: { skippedBySkruCall?: boolean; skipOpponentToTeammate?: boolean },
): SkruGameState {
  const n = game.playerOrder.length;
  if (n === 0) return game;

  let nextRemaining = [...game.remainingFinalTurns];
  if (game.skruCalledBy && !options?.skippedBySkruCall) {
    nextRemaining = nextRemaining.filter((id) => id !== actorId);
    if (nextRemaining.length === 0) {
      // Thief Mode check at round end
      if (game.gameMode === 'thief') {
        const thiefHolders = game.playerOrder.filter(
          (pid) =>
            pid !== game.skruCalledBy &&
            (game.hands[pid] ?? []).some((c) => c.kind === 'thief'),
        );
        if (thiefHolders.length > 0) {
          // If caller already peeked ALL their cards (forced Skru), Thief CANNOT steal -> 10-pt penalty!
          if (game.skruCallerPeekedAll) {
            return resolveSkruRound(
              {
                ...game,
                remainingFinalTurns: [],
                drawnCard: null,
                activePeek: null,
                swapSelectedOwnIndex: null,
                giveSelectedOwnIndex: null,
                seeSwapFirstTarget: null,
                seeSwapMode: null,
                eyeMasterPickedTargets: [],
                thiefHolderIds: thiefHolders,
              },
              players,
              null,
              now,
              { forcedSkruThiefHolders: thiefHolders },
            );
          }
          const timers = makeTurnTimers(game.settings, now);
          const callerName = getPlayerName(players, game.skruCalledBy);
          return {
            ...game,
            phase: 'thief-guess',
            turnPlayerId: game.skruCalledBy,
            turnIndex: Math.max(0, game.playerOrder.indexOf(game.skruCalledBy)),
            turnStep: 'choose-action',
            drawnCard: null,
            activePeek: null,
            swapSelectedOwnIndex: null,
            giveSelectedOwnIndex: null,
            seeSwapFirstTarget: null,
            seeSwapMode: null,
            eyeMasterPickedTargets: [],
            remainingFinalTurns: [],
            thiefHolderIds: thiefHolders,
            turnStartedAt: timers.turnStartedAt,
            turnDurationMs: timers.turnDurationMs,
            turnExpiresAt: timers.turnExpiresAt,
            lastEvent: makeEvent(
              game.skruCalledBy,
              `يوجد «حرامي» على الطاولة! دور ${callerName} لتخمين من يحمل كرت الحرامي.`,
              'special',
              now,
            ),
          };
        }
      }
      return resolveSkruRound(
        {
          ...game,
          remainingFinalTurns: [],
          drawnCard: null,
          activePeek: null,
          swapSelectedOwnIndex: null,
          giveSelectedOwnIndex: null,
          seeSwapFirstTarget: null,
          seeSwapMode: null,
          eyeMasterPickedTargets: [],
        },
        players,
        null,
        now,
      );
    }
  }

  let nextIdx = (game.turnIndex + 1) % n;
  let nextPlayerId = game.playerOrder[nextIdx];

  // Ping / Pong in Teammates Mode: skip the next opposing player and pass priority to your teammate!
  if (options?.skipOpponentToTeammate && game.gameMode === 'teams') {
    const myTeam = game.playerTeams?.[actorId];
    if (myTeam) {
      if (game.skruCalledBy && nextRemaining.length > 0) {
        const teammateRemainingIdx = nextRemaining.findIndex(
          (pid) => pid !== actorId && game.playerTeams?.[pid] === myTeam,
        );
        if (teammateRemainingIdx >= 0) {
          const teammateId = nextRemaining[teammateRemainingIdx];
          nextRemaining = [
            teammateId,
            ...nextRemaining.filter((pid) => pid !== teammateId),
          ];
          nextPlayerId = teammateId;
          nextIdx = Math.max(0, game.playerOrder.indexOf(teammateId));
        } else {
          nextPlayerId = nextRemaining[0];
          nextIdx = Math.max(0, game.playerOrder.indexOf(nextPlayerId));
        }
      } else {
        for (let offset = 1; offset < n; offset++) {
          const candIdx = (game.turnIndex + offset) % n;
          const candId = game.playerOrder[candIdx];
          if (candId !== actorId && game.playerTeams?.[candId] === myTeam) {
            nextIdx = candIdx;
            nextPlayerId = candId;
            break;
          }
        }
      }
    }
  } else if (game.skruCalledBy && nextRemaining.length > 0) {
    nextPlayerId = nextRemaining[0];
    nextIdx = Math.max(0, game.playerOrder.indexOf(nextPlayerId));
  }

  const timers = makeTurnTimers(game.settings, now);
  return {
    ...game,
    turnIndex: nextIdx,
    turnPlayerId: nextPlayerId,
    turnCount: game.turnCount + 1,
    turnStep: 'choose-action',
    drawnCard: null,
    activePeek: null,
    publicEyeMarkers: [],
    swapSelectedOwnIndex: null,
    giveSelectedOwnIndex: null,
    seeSwapFirstTarget: null,
    seeSwapMode: null,
    eyeMasterPickedTargets: [],
    remainingFinalTurns: nextRemaining,
    turnStartedAt: timers.turnStartedAt,
    turnDurationMs: timers.turnDurationMs,
    turnExpiresAt: timers.turnExpiresAt,
    lastEvent: makeEvent(actorId, eventMessage, eventTone, now),
  };
}

/**
 * Triggers a specific command effect (used both when playing a drawn command card AND when choosing from "على كيفك").
 */
function triggerCommandEffect(
  baseNext: SkruGameState,
  players: Record<string, Player> | undefined,
  playerId: string,
  command: SkruAlaKefakCommand,
  now: number,
  sourceLabel?: string,
): SkruGameState {
  const actorName = getPlayerName(players, playerId);
  const myHand = baseNext.hands[playerId] ?? [];
  const othersWithCards = baseNext.playerOrder.filter(
    (pid) => pid !== playerId && (baseNext.hands[pid]?.length ?? 0) > 0,
  );
  const anyWithCards = baseNext.playerOrder.filter(
    (pid) => (baseNext.hands[pid]?.length ?? 0) > 0,
  );
  const prefix = sourceLabel ? `${sourceLabel} ← ` : '';

  if (command === 'spy-own' && myHand.length > 0) {
    return {
      ...baseNext,
      turnStep: 'action-spy-own',
      lastEvent: makeEvent(
        playerId,
        `${prefix}${actorName} يكشف كرتاً من أوراقه سراً!`,
        'special',
        now,
      ),
    };
  }

  if (command === 'spy-other' && othersWithCards.length > 0) {
    return {
      ...baseNext,
      turnStep: 'action-spy-other',
      lastEvent: makeEvent(
        playerId,
        `${prefix}${actorName} يكشف كرتاً من أوراق لاعب آخر!`,
        'special',
        now,
      ),
    };
  }

  if (command === 'kaab-dayer' && (myHand.length > 0 || othersWithCards.length > 0)) {
    return {
      ...baseNext,
      turnStep: 'action-eye-master-choice',
      eyeMasterPickedTargets: [],
      lastEvent: makeEvent(
        playerId,
        `${prefix}${actorName} يلعب «كعب داير» — كرت من كل لاعب أو كرتين من ورقه!`,
        'special',
        now,
      ),
    };
  }

  if (command === 'swap' && myHand.length > 0 && othersWithCards.length > 0) {
    return {
      ...baseNext,
      turnStep: 'action-swap-own',
      swapSelectedOwnIndex: null,
      lastEvent: makeEvent(
        playerId,
        `${prefix}${actorName} يلعب «خد وهات» — تبديل سري مع لاعب آخر!`,
        'special',
        now,
      ),
    };
  }

  if (command === 'give-only' && myHand.length > 0 && baseNext.playerOrder.length > 1) {
    return {
      ...baseNext,
      turnStep: 'action-give-own',
      giveSelectedOwnIndex: null,
      lastEvent: makeEvent(
        playerId,
        `${prefix}${actorName} يلعب «خد بس» — يزرع كرتاً من يده عند لاعب آخر بدون مقابل!`,
        'special',
        now,
      ),
    };
  }

  if (command === 'basra' && myHand.length > 0) {
    return {
      ...baseNext,
      turnStep: 'action-replica-discard',
      lastEvent: makeEvent(
        playerId,
        `${prefix}${actorName} يلعب «بصرة» — يتخلص من كرت غير مرغوب من يده!`,
        'special',
        now,
      ),
    };
  }

  if (command === 'see-and-swap' && anyWithCards.length > 0) {
    return {
      ...baseNext,
      turnStep: 'action-see-swap-peek',
      seeSwapFirstTarget: null,
      seeSwapMode: null,
      lastEvent: makeEvent(
        playerId,
        `${prefix}${actorName} يلعب «بص وبدل» — يكشف أي كرت ويقرر التبديل!`,
        'special',
        now,
      ),
    };
  }

  if (command === 'ping-pong' && baseNext.gameMode === 'teams') {
    const myTeam = baseNext.playerTeams?.[playerId];
    const teammateId = baseNext.playerOrder.find(
      (pid) => pid !== playerId && baseNext.playerTeams?.[pid] === myTeam,
    );
    const mateName = teammateId ? getPlayerName(players, teammateId) : 'صاحبك';
    return advanceSkruTurn(
      baseNext,
      players,
      playerId,
      `${prefix}${actorName} تخطّى الخصم ومرّر الدور مباشرة إلى ${mateName}!`,
      'special',
      now,
      { skipOpponentToTeammate: true },
    );
  }

  return advanceSkruTurn(
    baseNext,
    players,
    playerId,
    `${prefix}أنهى ${actorName} دوره.`,
    'neutral',
    now,
  );
}

/**
 * Main deterministic reducer for ALL SKRU player actions.
 */
export function applySkruAction(
  game: SkruGameState,
  players: Record<string, Player> | undefined,
  playerId: string,
  action: SkruPlayerAction,
  now = Date.now(),
): SkruGameState {
  // Record start-peek indices safely during peek-start phase (for slot-memory indicators & Thief Mode forced-Skru)
  if (action.type === 'record-start-peek') {
    if (!game.playerOrder.includes(playerId)) return game;
    const handLen = (game.hands[playerId] ?? []).length;
    const valid = action.handIndices.filter(
      (i) => Number.isInteger(i) && i >= 0 && i < handLen,
    );
    if (valid.length === 0) return game;
    return {
      ...game,
      knownOwnIndices: addKnownOwnSlots(game.knownOwnIndices, playerId, valid),
    };
  }

  // 1) Thief guess phase
  if (game.phase === 'thief-guess') {
    if (action.type === 'timeout') {
      const suspects = game.playerOrder.filter((id) => id !== game.skruCalledBy);
      const fallback = suspects[0] ?? '';
      return resolveSkruRound(game, players, { guessedPlayerId: fallback }, now);
    }
    if (action.type !== 'guess-thief') return game;
    if (playerId !== game.skruCalledBy) return game;
    if (
      action.suspectPlayerId === game.skruCalledBy ||
      !game.playerOrder.includes(action.suspectPlayerId)
    ) {
      return game;
    }
    return resolveSkruRound(
      game,
      players,
      { guessedPlayerId: action.suspectPlayerId },
      now,
    );
  }

  if (game.phase !== 'playing') return game;

  // Timeout can be triggered by active player or host after deadline
  if (action.type === 'timeout') {
    const timedOutPlayerId = game.turnPlayerId;
    const actorName = getPlayerName(players, timedOutPlayerId);
    let nextDiscard = [...game.discardPile];
    let anim: SkruCardAnimationEvent | null | undefined = game.lastMoveAnim;
    if (game.drawnCard) {
      nextDiscard.push(game.drawnCard);
      anim = makeMoveAnim('throw-drawn', timedOutPlayerId, now, {
        publicCard: game.drawnCard,
      });
    }
    return advanceSkruTurn(
      { ...game, discardPile: nextDiscard, lastMoveAnim: anim },
      players,
      timedOutPlayerId,
      `انتهى وقت ${actorName} — تم تخطّي الدور تلقائياً.`,
      'warn',
      now,
    );
  }

  // Must be active turn player for all other actions
  if (playerId !== game.turnPlayerId) return game;

  const actorName = getPlayerName(players, playerId);
  const myHand = [...(game.hands[playerId] ?? [])];
  const centerCard = getSkruTopDiscard(game);

  // Confirm peek overlay -> end turn (always clear public eye markers before next turn begins)
  if (action.type === 'confirm-peek') {
    if (game.turnStep !== 'viewing-peek') return game;
    return advanceSkruTurn(
      { ...game, publicEyeMarkers: [] },
      players,
      playerId,
      `أنهى ${actorName} معاينة الكرت.`,
      'neutral',
      now,
    );
  }

  // Choose-action step (start of turn)
  if (game.turnStep === 'choose-action') {
    // Call SKRU
    if (action.type === 'call-skru') {
      if (game.skruCalledBy || game.turnCount < SKRU_MIN_TURNS_FOR_CALL) {
        return game;
      }
      const n = game.playerOrder.length;
      const orderedOthers: string[] = [];
      for (let offset = 1; offset < n; offset++) {
        orderedOthers.push(game.playerOrder[(game.turnIndex + offset) % n]);
      }
      const peekedAll =
        Boolean(action.knownAllOwn) ||
        hasPlayerPeekedAllOwnCards(game.hands, game.knownOwnIndices, playerId);

      const callMsg =
        game.gameMode === 'thief' && peekedAll
          ? `نادى ${actorName} «سكرو!» بعد كشف كل ورقه — على حامل الحرامي التخلص منه وإلا سيأخذ ١٠ نقاط!`
          : `نادى ${actorName} «سكرو!» — دور أخير لكل لاعب آخر!`;

      return advanceSkruTurn(
        {
          ...game,
          skruCalledBy: playerId,
          skruCallEvent: {
            id: `skcall_${game.roundNumber}_${playerId}_${now}`,
            callerId: playerId,
            at: now,
          },
          skruCallerPeekedAll: peekedAll,
          remainingFinalTurns: orderedOthers,
        },
        players,
        playerId,
        callMsg,
        'special',
        now,
        { skippedBySkruCall: true },
      );
    }

    // Option 1: Replace center card with one of your hand cards
    if (action.type === 'replace-from-center') {
      if (!centerCard) return game;
      if (action.handIndex < 0 || action.handIndex >= myHand.length) return game;
      const oldCard = myHand[action.handIndex];
      myHand[action.handIndex] = centerCard;
      const nextDiscard = [...game.discardPile.slice(0, -1), oldCard];
      const nextHands = { ...game.hands, [playerId]: myHand };
      const nextKnown = addKnownOwnSlots(game.knownOwnIndices, playerId, [
        action.handIndex,
      ]);
      const nextEyes = removePublicEyeMarker(
        game.publicEyeMarkers,
        playerId,
        action.handIndex,
        now,
      );
      let nextMem = invalidateAllBotsSlot(game.botMemory, playerId, action.handIndex);
      if (players?.[playerId]?.isBot) {
        nextMem = updateBotMemoryKey(
          nextMem,
          playerId,
          playerId,
          action.handIndex,
          centerCard,
        );
      }
      return advanceSkruTurn(
        {
          ...game,
          hands: nextHands,
          discardPile: nextDiscard,
          knownOwnIndices: nextKnown,
          publicEyeMarkers: nextEyes,
          botMemory: nextMem,
          lastMoveAnim: makeMoveAnim('replace-from-center', playerId, now, {
            actorHandIndex: action.handIndex,
            publicCard: oldCard,
            secondaryPublicCard: centerCard,
          }),
        },
        players,
        playerId,
        `استبدل ${actorName} كرت الوسط (${getSkruCardLabel(centerCard)}) وألقى (${getSkruCardLabel(oldCard)}).`,
        'neutral',
        now,
      );
    }

    // Option 2: Replicate (click your own card if it matches center OR Red Skru 25 burning Green Skru 0!)
    if (action.type === 'replicate') {
      if (!centerCard) return game;
      if (action.handIndex < 0 || action.handIndex >= myHand.length) return game;
      const picked = myHand[action.handIndex];
      const matched = cardsMatchForReplicate(picked, centerCard);
      if (matched) {
        myHand.splice(action.handIndex, 1);
        const nextHands = { ...game.hands, [playerId]: myHand };
        const placed = placeOnDiscardWithBurn(game.discardPile, picked);
        const nextKnown = shiftKnownOwnAfterSplice(
          game.knownOwnIndices,
          playerId,
          action.handIndex,
        );
        const nextEyes = shiftPublicEyeAfterSplice(
          game.publicEyeMarkers,
          playerId,
          action.handIndex,
          now,
        );
        const nextMem = invalidateAllBotsSlot(game.botMemory, playerId);
        return advanceSkruTurn(
          {
            ...game,
            hands: nextHands,
            discardPile: placed.discardPile,
            knownOwnIndices: nextKnown,
            publicEyeMarkers: nextEyes,
            botMemory: nextMem,
            lastMoveAnim: makeMoveAnim(
              placed.burnedZero ? 'burn-zero' : 'replicate-success',
              playerId,
              now,
              {
                actorHandIndex: action.handIndex,
                publicCard: picked,
              },
            ),
          },
          players,
          playerId,
          placed.burnedZero
            ? `🔥 حرق ${actorName} كرت سكرو الأخضر (0) بكرت سكرو الأحمر (25) وتخلّص منه!`
            : `مطابقة ناجحة! تخلّص ${actorName} من كرت (${getSkruCardLabel(picked)})!`,
          placed.burnedZero ? 'special' : 'good',
          now,
        );
      } else {
        // Wrong replicate: take center card as mandatory extra card in hand!
        myHand.push(centerCard);
        const nextHands = { ...game.hands, [playerId]: myHand };
        const newIdx = myHand.length - 1;
        let nextDiscard = game.discardPile.slice(0, -1);
        let nextDeck = [...game.deck];
        if (nextDiscard.length === 0) {
          const drawn = drawOneFromDeck(nextDeck, nextDiscard);
          nextDeck = drawn.deck;
          if (drawn.card) nextDiscard = [drawn.card];
        }
        const nextKnown = addKnownOwnSlots(game.knownOwnIndices, playerId, [newIdx]);
        let nextMem = game.botMemory;
        if (players?.[playerId]?.isBot) {
          nextMem = updateBotMemoryKey(
            nextMem,
            playerId,
            playerId,
            newIdx,
            centerCard,
          );
        }
        return advanceSkruTurn(
          {
            ...game,
            hands: nextHands,
            deck: nextDeck,
            discardPile: nextDiscard,
            knownOwnIndices: nextKnown,
            botMemory: nextMem,
            lastMoveAnim: makeMoveAnim('replicate-fail', playerId, now, {
              actorHandIndex: newIdx,
              targetHandIndex: action.handIndex,
              publicCard: centerCard,
              secondaryPublicCard: picked,
            }),
          },
          players,
          playerId,
          `مطابقة خاطئة من ${actorName}! سحب كرت الوسط (${getSkruCardLabel(centerCard)}) ككرت إضافي.`,
          'warn',
          now,
        );
      }
    }

    // Option 3: Draw from pile
    if (action.type === 'draw') {
      const drawn = drawOneFromDeck(game.deck, game.discardPile);
      if (!drawn.card) {
        return resolveSkruRound(game, players, null, now);
      }
      return {
        ...game,
        deck: drawn.deck,
        discardPile: drawn.discardPile,
        drawnCard: drawn.card,
        turnStep: 'deciding-drawn',
        lastEvent: makeEvent(
          playerId,
          `سحب ${actorName} كرتاً من الكومة...`,
          'neutral',
          now,
        ),
        lastMoveAnim: makeMoveAnim('draw', playerId, now),
      };
    }

    return game;
  }

  // Deciding what to do with the drawn card
  if (game.turnStep === 'deciding-drawn' && game.drawnCard) {
    const drawn = game.drawnCard;

    // Replace one of your hand cards with the drawn card (no command triggers)
    if (action.type === 'replace-from-draw') {
      if (action.handIndex < 0 || action.handIndex >= myHand.length) return game;
      const oldCard = myHand[action.handIndex];
      myHand[action.handIndex] = drawn;
      const nextHands = { ...game.hands, [playerId]: myHand };
      const placed = placeOnDiscardWithBurn(game.discardPile, oldCard);
      const nextKnown = addKnownOwnSlots(game.knownOwnIndices, playerId, [
        action.handIndex,
      ]);
      const nextEyes = removePublicEyeMarker(
        game.publicEyeMarkers,
        playerId,
        action.handIndex,
        now,
      );
      let nextMem = invalidateAllBotsSlot(game.botMemory, playerId, action.handIndex);
      if (players?.[playerId]?.isBot) {
        nextMem = updateBotMemoryKey(
          nextMem,
          playerId,
          playerId,
          action.handIndex,
          drawn,
        );
      }
      return advanceSkruTurn(
        {
          ...game,
          hands: nextHands,
          discardPile: placed.discardPile,
          drawnCard: null,
          knownOwnIndices: nextKnown,
          publicEyeMarkers: nextEyes,
          botMemory: nextMem,
          lastMoveAnim: makeMoveAnim(
            placed.burnedZero ? 'burn-zero' : 'replace-from-draw',
            playerId,
            now,
            {
              actorHandIndex: action.handIndex,
              publicCard: oldCard,
            },
          ),
        },
        players,
        playerId,
        placed.burnedZero
          ? `🔥 احتفظ ${actorName} بالكرت المسحوب وألقى سكرو 25 ليحرق سكرو 0 على الطاولة!`
          : `احتفظ ${actorName} بالكرت المسحوب وألقى (${getSkruCardLabel(oldCard)}).`,
        placed.burnedZero ? 'special' : 'neutral',
        now,
      );
    }

    // Play/throw the drawn card -> triggers special command abilities!
    if (action.type === 'throw-drawn') {
      const placed = placeOnDiscardWithBurn(game.discardPile, drawn);
      const baseNext: SkruGameState = {
        ...game,
        discardPile: placed.discardPile,
        drawnCard: null,
        lastMoveAnim: makeMoveAnim(
          placed.burnedZero ? 'burn-zero' : 'throw-drawn',
          playerId,
          now,
          { publicCard: drawn },
        ),
      };

      if (drawn.kind === 'spy-own') {
        return triggerCommandEffect(
          baseNext,
          players,
          playerId,
          'spy-own',
          now,
          `كرت (${drawn.value})`,
        );
      }
      if (drawn.kind === 'spy-other') {
        return triggerCommandEffect(
          baseNext,
          players,
          playerId,
          'spy-other',
          now,
          `كرت (${drawn.value})`,
        );
      }
      if (drawn.kind === 'kaab-dayer' || drawn.kind === 'eye-master') {
        return triggerCommandEffect(baseNext, players, playerId, 'kaab-dayer', now);
      }
      if (drawn.kind === 'swap') {
        return triggerCommandEffect(baseNext, players, playerId, 'swap', now);
      }
      if (drawn.kind === 'give-only') {
        return triggerCommandEffect(baseNext, players, playerId, 'give-only', now);
      }
      if (drawn.kind === 'basra' || drawn.kind === 'replica') {
        return triggerCommandEffect(baseNext, players, playerId, 'basra', now);
      }
      if (drawn.kind === 'see-and-swap') {
        return triggerCommandEffect(baseNext, players, playerId, 'see-and-swap', now);
      }
      if (drawn.kind === 'ala-kefak') {
        return {
          ...baseNext,
          turnStep: 'action-ala-kefak-choice',
          lastEvent: makeEvent(
            playerId,
            `ألقى ${actorName} «على كيفك»! يختار الأمر الخاص الذي يريده.`,
            'special',
            now,
          ),
        };
      }
      if ((drawn.kind === 'ping' || drawn.kind === 'pong') && game.gameMode === 'teams') {
        return triggerCommandEffect(
          baseNext,
          players,
          playerId,
          'ping-pong',
          now,
          drawn.kind === 'ping' ? 'بينج!' : 'بونج!',
        );
      }

      if (placed.burnedZero) {
        return advanceSkruTurn(
          baseNext,
          players,
          playerId,
          `🔥 حرق ${actorName} كرت سكرو الأخضر (0) على الطاولة بكرت سكرو الأحمر (25)!`,
          'special',
          now,
        );
      }

      const msg =
        drawn.kind === 'thief'
          ? `ألقى ${actorName} كرت «الحرامي» (لا يفعل شيئاً عند الرمي).`
          : `ألقى ${actorName} كرت (${getSkruCardLabel(drawn)}).`;
      return advanceSkruTurn(baseNext, players, playerId, msg, 'neutral', now);
    }

    return game;
  }

  // Action: Ala Kefak ("على كيفك") -> choose any command!
  if (
    game.turnStep === 'action-ala-kefak-choice' &&
    action.type === 'ala-kefak-select'
  ) {
    return triggerCommandEffect(
      game,
      players,
      playerId,
      action.command,
      now,
      'على كيفك',
    );
  }

  // Action: Spy Own (7 & 8)
  if (game.turnStep === 'action-spy-own' && action.type === 'spy-own') {
    if (action.handIndex < 0 || action.handIndex >= myHand.length) return game;
    const card = myHand[action.handIndex];
    const nextKnown = addKnownOwnSlots(game.knownOwnIndices, playerId, [
      action.handIndex,
    ]);
    let nextMem = game.botMemory;
    if (players?.[playerId]?.isBot) {
      nextMem = updateBotMemoryKey(nextMem, playerId, playerId, action.handIndex, card);
      return advanceSkruTurn(
        { ...game, botMemory: nextMem, knownOwnIndices: nextKnown },
        players,
        playerId,
        `كشف ${actorName} أحد أوراقه سراً.`,
        'special',
        now,
      );
    }
    return {
      ...game,
      turnStep: 'viewing-peek',
      knownOwnIndices: nextKnown,
      activePeek: {
        viewerId: playerId,
        reason: 'spy-own',
        targets: [{ ownerId: playerId, cardIndex: action.handIndex, card }],
        expiresAt: now + SKRU_PEEK_VIEW_DURATION_MS,
      },
      lastEvent: makeEvent(
        playerId,
        `كشف ${actorName} أحد أوراقه سراً.`,
        'special',
        now,
      ),
    };
  }

  // Action: Spy Other (9 & 10)
  if (game.turnStep === 'action-spy-other' && action.type === 'spy-other') {
    if (action.targetPlayerId === playerId) return game;
    const targetHand = game.hands[action.targetPlayerId] ?? [];
    if (action.cardIndex < 0 || action.cardIndex >= targetHand.length) return game;
    const card = targetHand[action.cardIndex];
    const targetName = getPlayerName(players, action.targetPlayerId);
    const isBotActor = Boolean(players?.[playerId]?.isBot);
    const eyeExpiresAt = now + SKRU_PUBLIC_EYE_DURATION_MS;
    const nextEyes = upsertPublicEyeMarkers(
      game.publicEyeMarkers,
      [{ ownerId: action.targetPlayerId, cardIndex: action.cardIndex }],
      eyeExpiresAt,
      now,
    );
    let nextMem = game.botMemory;
    if (isBotActor) {
      nextMem = updateBotMemoryKey(
        nextMem,
        playerId,
        action.targetPlayerId,
        action.cardIndex,
        card,
      );
      return {
        ...game,
        turnStep: 'viewing-peek',
        botMemory: nextMem,
        publicEyeMarkers: nextEyes,
        activePeek: {
          viewerId: playerId,
          reason: 'spy-other',
          targets: [
            { ownerId: action.targetPlayerId, cardIndex: action.cardIndex, card },
          ],
          expiresAt: now + SKRU_PUBLIC_EYE_DURATION_MS + 200,
        },
        lastEvent: makeEvent(
          playerId,
          `كشف ${actorName} كرتاً من ورق ${targetName}.`,
          'special',
          now,
        ),
      };
    }
    return {
      ...game,
      turnStep: 'viewing-peek',
      publicEyeMarkers: nextEyes,
      activePeek: {
        viewerId: playerId,
        reason: 'spy-other',
        targets: [
          { ownerId: action.targetPlayerId, cardIndex: action.cardIndex, card },
        ],
        expiresAt: now + SKRU_PEEK_VIEW_DURATION_MS,
      },
      lastEvent: makeEvent(
        playerId,
        `كشف ${actorName} كرتاً من ورق ${targetName}.`,
        'special',
        now,
      ),
    };
  }

  // Action: Kaab Dayer ("كعب داير") Choice
  if (
    game.turnStep === 'action-eye-master-choice' &&
    action.type === 'eye-master-mode'
  ) {
    const othersWithCards = game.playerOrder.filter(
      (pid) => pid !== playerId && (game.hands[pid]?.length ?? 0) > 0,
    );
    if (action.mode === 'own2' && myHand.length > 0) {
      return {
        ...game,
        turnStep: 'action-eye-master-own',
        eyeMasterPickedTargets: [],
      };
    }
    if (action.mode === 'others1' && othersWithCards.length > 0) {
      return {
        ...game,
        turnStep: 'action-eye-master-others',
        eyeMasterPickedTargets: [],
      };
    }
    return game;
  }

  // Action: Kaab Dayer Pick (Own 2 OR 1 from each other player)
  if (
    (game.turnStep === 'action-eye-master-own' ||
      game.turnStep === 'action-eye-master-others') &&
    action.type === 'eye-master-pick'
  ) {
    const picked = [...game.eyeMasterPickedTargets];

    if (game.turnStep === 'action-eye-master-own') {
      if (action.targetPlayerId !== playerId) return game;
      if (action.cardIndex < 0 || action.cardIndex >= myHand.length) return game;
      if (
        picked.some(
          (t) => t.ownerId === playerId && t.cardIndex === action.cardIndex,
        )
      ) {
        return game;
      }
      picked.push({
        ownerId: playerId,
        cardIndex: action.cardIndex,
        card: myHand[action.cardIndex],
      });
      const needed = Math.min(2, myHand.length);
      if (picked.length < needed) {
        return { ...game, eyeMasterPickedTargets: picked };
      }
      const nextKnown = addKnownOwnSlots(
        game.knownOwnIndices,
        playerId,
        picked.map((t) => t.cardIndex),
      );
      if (players?.[playerId]?.isBot) {
        let nextMem = game.botMemory;
        for (const t of picked) {
          nextMem = updateBotMemoryKey(nextMem, playerId, t.ownerId, t.cardIndex, t.card);
        }
        return advanceSkruTurn(
          {
            ...game,
            botMemory: nextMem,
            knownOwnIndices: nextKnown,
            eyeMasterPickedTargets: [],
          },
          players,
          playerId,
          `استخدم ${actorName} «كعب داير» وكشف كرتين من ورقه.`,
          'special',
          now,
        );
      }
      return {
        ...game,
        turnStep: 'viewing-peek',
        knownOwnIndices: nextKnown,
        eyeMasterPickedTargets: [],
        activePeek: {
          viewerId: playerId,
          reason: 'eye-master',
          targets: picked,
          expiresAt: now + SKRU_PEEK_VIEW_DURATION_MS + 500,
        },
        lastEvent: makeEvent(
          playerId,
          `استخدم ${actorName} «كعب داير» وكشف كرتين من ورقه.`,
          'special',
          now,
        ),
      };
    } else {
      if (action.targetPlayerId === playerId) return game;
      const targetHand = game.hands[action.targetPlayerId] ?? [];
      if (action.cardIndex < 0 || action.cardIndex >= targetHand.length) return game;
      if (picked.some((t) => t.ownerId === action.targetPlayerId)) return game;
      picked.push({
        ownerId: action.targetPlayerId,
        cardIndex: action.cardIndex,
        card: targetHand[action.cardIndex],
      });
      const othersWithCards = game.playerOrder.filter(
        (pid) => pid !== playerId && (game.hands[pid]?.length ?? 0) > 0,
      );
      const isBotActor = Boolean(players?.[playerId]?.isBot);
      if (picked.length < othersWithCards.length) {
        const intermediateEyes = upsertPublicEyeMarkers(
          game.publicEyeMarkers,
          [{ ownerId: action.targetPlayerId, cardIndex: action.cardIndex }],
          now + SKRU_PUBLIC_EYE_DURATION_MS,
          now,
        );
        return {
          ...game,
          eyeMasterPickedTargets: picked,
          publicEyeMarkers: intermediateEyes,
        };
      }
      const allPickedSlots = picked.map((t) => ({
        ownerId: t.ownerId,
        cardIndex: t.cardIndex,
      }));
      const finalEyes = upsertPublicEyeMarkers(
        game.publicEyeMarkers,
        allPickedSlots,
        now + SKRU_PUBLIC_EYE_DURATION_MS,
        now,
      );
      if (isBotActor) {
        let nextMem = game.botMemory;
        for (const t of picked) {
          nextMem = updateBotMemoryKey(nextMem, playerId, t.ownerId, t.cardIndex, t.card);
        }
        return {
          ...game,
          turnStep: 'viewing-peek',
          botMemory: nextMem,
          publicEyeMarkers: finalEyes,
          eyeMasterPickedTargets: [],
          activePeek: {
            viewerId: playerId,
            reason: 'eye-master',
            targets: picked,
            expiresAt: now + SKRU_PUBLIC_EYE_DURATION_MS + 200,
          },
          lastEvent: makeEvent(
            playerId,
            `استخدم ${actorName} «كعب داير» وكشف كرتاً من كل لاعب!`,
            'special',
            now,
          ),
        };
      }
      return {
        ...game,
        turnStep: 'viewing-peek',
        publicEyeMarkers: finalEyes,
        eyeMasterPickedTargets: [],
        activePeek: {
          viewerId: playerId,
          reason: 'eye-master',
          targets: picked,
          expiresAt: now + SKRU_PEEK_VIEW_DURATION_MS + 500,
        },
        lastEvent: makeEvent(
          playerId,
          `استخدم ${actorName} «كعب داير» وكشف كرتاً من كل لاعب!`,
          'special',
          now,
        ),
      };
    }
  }

  // Action: Khod W Hat ("خد وهات") Step 1: pick own card
  if (game.turnStep === 'action-swap-own' && action.type === 'swap-pick-own') {
    if (action.handIndex < 0 || action.handIndex >= myHand.length) return game;
    return {
      ...game,
      turnStep: 'action-swap-other',
      swapSelectedOwnIndex: action.handIndex,
    };
  }

  // Action: Khod W Hat ("خد وهات") Step 2: blind swap with other player's card
  if (
    game.turnStep === 'action-swap-other' &&
    action.type === 'swap-pick-other' &&
    game.swapSelectedOwnIndex !== null
  ) {
    if (action.targetPlayerId === playerId) return game;
    const targetHand = [...(game.hands[action.targetPlayerId] ?? [])];
    if (action.cardIndex < 0 || action.cardIndex >= targetHand.length) return game;
    const ownIdx = game.swapSelectedOwnIndex;
    if (ownIdx < 0 || ownIdx >= myHand.length) return game;

    const myOldCard = myHand[ownIdx];
    const theirOldCard = targetHand[action.cardIndex];
    myHand[ownIdx] = theirOldCard;
    targetHand[action.cardIndex] = myOldCard;

    const nextHands = {
      ...game.hands,
      [playerId]: myHand,
      [action.targetPlayerId]: targetHand,
    };
    let nextKnown = removeKnownOwnSlot(game.knownOwnIndices, playerId, ownIdx);
    nextKnown = removeKnownOwnSlot(nextKnown, action.targetPlayerId, action.cardIndex);
    let nextEyes = removePublicEyeMarker(game.publicEyeMarkers, playerId, ownIdx, now);
    nextEyes = removePublicEyeMarker(
      nextEyes,
      action.targetPlayerId,
      action.cardIndex,
      now,
    );
    let nextMem = invalidateAllBotsSlot(game.botMemory, playerId, ownIdx);
    nextMem = invalidateAllBotsSlot(nextMem, action.targetPlayerId, action.cardIndex);

    const targetName = getPlayerName(players, action.targetPlayerId);
    return advanceSkruTurn(
      {
        ...game,
        hands: nextHands,
        swapSelectedOwnIndex: null,
        knownOwnIndices: nextKnown,
        publicEyeMarkers: nextEyes,
        botMemory: nextMem,
        lastMoveAnim: makeMoveAnim('swap-cards', playerId, now, {
          actorHandIndex: ownIdx,
          targetPlayerId: action.targetPlayerId,
          targetHandIndex: action.cardIndex,
        }),
      },
      players,
      playerId,
      `بدّل ${actorName} كرتاً سراً مع ${targetName} (خد وهات)!`,
      'special',
      now,
    );
  }

  // Action: Khod Bas ("خد بس") Step 1: pick 1 own card to give/plant onto another player
  if (game.turnStep === 'action-give-own' && action.type === 'give-pick-own') {
    if (action.handIndex < 0 || action.handIndex >= myHand.length) return game;
    return {
      ...game,
      turnStep: 'action-give-target',
      giveSelectedOwnIndex: action.handIndex,
    };
  }

  // Action: Khod Bas ("خد بس") Step 2: plant card face-down into target player's hand (NO card taken back!)
  if (
    game.turnStep === 'action-give-target' &&
    action.type === 'give-pick-target' &&
    typeof game.giveSelectedOwnIndex === 'number'
  ) {
    if (
      action.targetPlayerId === playerId ||
      !game.playerOrder.includes(action.targetPlayerId)
    ) {
      return game;
    }
    const ownIdx = game.giveSelectedOwnIndex;
    if (ownIdx < 0 || ownIdx >= myHand.length) return game;

    const plantedCard = myHand[ownIdx];
    myHand.splice(ownIdx, 1);
    const targetHand = [...(game.hands[action.targetPlayerId] ?? []), plantedCard];
    const targetNewIdx = targetHand.length - 1;

    const nextHands = {
      ...game.hands,
      [playerId]: myHand,
      [action.targetPlayerId]: targetHand,
    };
    const nextKnown = shiftKnownOwnAfterSplice(game.knownOwnIndices, playerId, ownIdx);
    const nextEyes = shiftPublicEyeAfterSplice(game.publicEyeMarkers, playerId, ownIdx, now);
    const nextMem = invalidateAllBotsSlot(game.botMemory, playerId);

    const targetName = getPlayerName(players, action.targetPlayerId);
    return advanceSkruTurn(
      {
        ...game,
        hands: nextHands,
        giveSelectedOwnIndex: null,
        knownOwnIndices: nextKnown,
        publicEyeMarkers: nextEyes,
        botMemory: nextMem,
        lastMoveAnim: makeMoveAnim('give-card', playerId, now, {
          actorHandIndex: ownIdx,
          targetPlayerId: action.targetPlayerId,
          targetHandIndex: targetNewIdx,
        }),
      },
      players,
      playerId,
      `زرع ${actorName} كرتاً من يده عند ${targetName} بدون مقابل (خد بس)!`,
      'special',
      now,
    );
  }

  // Action: El Basra ("البصرة") -> discard 1 unwanted card straight from hand
  if (
    game.turnStep === 'action-replica-discard' &&
    action.type === 'replica-discard'
  ) {
    if (action.handIndex < 0 || action.handIndex >= myHand.length) return game;
    const dumped = myHand[action.handIndex];
    myHand.splice(action.handIndex, 1);
    const nextHands = { ...game.hands, [playerId]: myHand };
    const placed = placeOnDiscardWithBurn(game.discardPile, dumped);
    const nextKnown = shiftKnownOwnAfterSplice(
      game.knownOwnIndices,
      playerId,
      action.handIndex,
    );
    const nextEyes = shiftPublicEyeAfterSplice(
      game.publicEyeMarkers,
      playerId,
      action.handIndex,
      now,
    );
    const nextMem = invalidateAllBotsSlot(game.botMemory, playerId);
    return advanceSkruTurn(
      {
        ...game,
        hands: nextHands,
        discardPile: placed.discardPile,
        knownOwnIndices: nextKnown,
        publicEyeMarkers: nextEyes,
        botMemory: nextMem,
        lastMoveAnim: makeMoveAnim(
          placed.burnedZero ? 'burn-zero' : 'replica-discard',
          playerId,
          now,
          {
            actorHandIndex: action.handIndex,
            publicCard: dumped,
          },
        ),
      },
      players,
      playerId,
      placed.burnedZero
        ? `🔥 استخدم ${actorName} «بصرة» وألقى سكرو 25 ليحرق سكرو درايفر 0!`
        : `استخدم ${actorName} «بصرة» وتخلّص من كرت (${getSkruCardLabel(dumped)})!`,
      'good',
      now,
    );
  }

  // Action: See & Swap ("بص وبدل") Step 1: peek ANY player's card
  if (game.turnStep === 'action-see-swap-peek' && action.type === 'see-swap-peek') {
    const targetHand = game.hands[action.targetPlayerId] ?? [];
    if (action.cardIndex < 0 || action.cardIndex >= targetHand.length) return game;
    const card = targetHand[action.cardIndex];
    const targetObj: SkruPeekTarget = {
      ownerId: action.targetPlayerId,
      cardIndex: action.cardIndex,
      card,
    };
    const nextKnown =
      action.targetPlayerId === playerId
        ? addKnownOwnSlots(game.knownOwnIndices, playerId, [action.cardIndex])
        : game.knownOwnIndices;
    const nextEyes =
      action.targetPlayerId !== playerId
        ? upsertPublicEyeMarkers(
            game.publicEyeMarkers,
            [{ ownerId: action.targetPlayerId, cardIndex: action.cardIndex }],
            now + SKRU_PUBLIC_EYE_DURATION_MS,
            now,
          )
        : pruneExpiredEyeMarkers(game.publicEyeMarkers, now);
    let nextMem = game.botMemory;
    if (players?.[playerId]?.isBot) {
      nextMem = updateBotMemoryKey(
        nextMem,
        playerId,
        action.targetPlayerId,
        action.cardIndex,
        card,
      );
    }
    const targetLabel =
      action.targetPlayerId === playerId
        ? 'أحد أوراقه'
        : `كرت من ورق ${getPlayerName(players, action.targetPlayerId)}`;

    return {
      ...game,
      turnStep: 'action-see-swap-decide',
      seeSwapFirstTarget: targetObj,
      seeSwapMode: null,
      knownOwnIndices: nextKnown,
      publicEyeMarkers: nextEyes,
      botMemory: nextMem,
      activePeek: {
        viewerId: playerId,
        reason: 'see-and-swap',
        targets: [targetObj],
        expiresAt: now + SKRU_PEEK_VIEW_DURATION_MS + 4000,
      },
      lastEvent: makeEvent(
        playerId,
        `كشف ${actorName} ${targetLabel} بـ «بص وبدل» ويقرر التبديل...`,
        'special',
        now,
      ),
    };
  }

  // Action: See & Swap Step 2: decide skip / swap-own / swap-other
  if (
    game.turnStep === 'action-see-swap-decide' &&
    action.type === 'see-swap-choice' &&
    game.seeSwapFirstTarget
  ) {
    if (action.mode === 'skip') {
      return advanceSkruTurn(
        {
          ...game,
          seeSwapFirstTarget: null,
          seeSwapMode: null,
          activePeek: null,
          publicEyeMarkers: [],
        },
        players,
        playerId,
        `اكتفى ${actorName} بالمعاينة في «بص وبدل» بدون تبديل.`,
        'neutral',
        now,
      );
    }
    return {
      ...game,
      turnStep: 'action-see-swap-second',
      seeSwapMode: action.mode,
      activePeek: null,
      lastEvent: makeEvent(
        playerId,
        action.mode === 'swap-own'
          ? `اختر كرتاً من يدك لتبديله (بص وبدل)`
          : `اختر كرتاً من لاعب آخر للتبديل (بص وبدل)`,
        'special',
        now,
      ),
    };
  }

  // Action: See & Swap Step 3: pick second card to swap with first peeked card (supports swapping between ANY 2 players!)
  if (
    game.turnStep === 'action-see-swap-second' &&
    action.type === 'see-swap-second' &&
    game.seeSwapFirstTarget
  ) {
    const first = game.seeSwapFirstTarget;
    if (
      action.targetPlayerId === first.ownerId &&
      action.cardIndex === first.cardIndex
    ) {
      return game;
    }
    if (
      game.seeSwapMode === 'swap-own' &&
      first.ownerId !== playerId &&
      action.targetPlayerId !== playerId
    ) {
      return game;
    }

    const firstHand = [...(game.hands[first.ownerId] ?? [])];
    const secondHand =
      first.ownerId === action.targetPlayerId
        ? firstHand
        : [...(game.hands[action.targetPlayerId] ?? [])];

    if (
      first.cardIndex < 0 ||
      first.cardIndex >= firstHand.length ||
      action.cardIndex < 0 ||
      action.cardIndex >= secondHand.length
    ) {
      return game;
    }

    const cardA = firstHand[first.cardIndex];
    const cardB = secondHand[action.cardIndex];
    firstHand[first.cardIndex] = cardB;
    secondHand[action.cardIndex] = cardA;

    const nextHands: Record<string, SkruCard[]> = {
      ...game.hands,
      [first.ownerId]: firstHand,
      [action.targetPlayerId]: secondHand,
    };

    // Update slot-memory knowledge cleanly
    let nextKnown = game.knownOwnIndices;
    if (first.ownerId === playerId) {
      // Actor swapped their known card with someone else's unknown card -> invalidate actor's slot
      nextKnown = removeKnownOwnSlot(nextKnown, first.ownerId, first.cardIndex);
      nextKnown = removeKnownOwnSlot(nextKnown, action.targetPlayerId, action.cardIndex);
    } else if (action.targetPlayerId === playerId) {
      // Actor took the card they JUST peeked into their own slot -> actor KNOWS their own slot now!
      nextKnown = addKnownOwnSlots(nextKnown, playerId, [action.cardIndex]);
      nextKnown = removeKnownOwnSlot(nextKnown, first.ownerId, first.cardIndex);
    } else {
      // Swapped between two other players
      nextKnown = removeKnownOwnSlot(nextKnown, first.ownerId, first.cardIndex);
      nextKnown = removeKnownOwnSlot(nextKnown, action.targetPlayerId, action.cardIndex);
    }

    const nextEyes: SkruPublicEyeMarker[] = [];

    let nextMem = invalidateAllBotsSlot(game.botMemory, first.ownerId, first.cardIndex);
    nextMem = invalidateAllBotsSlot(nextMem, action.targetPlayerId, action.cardIndex);
    if (players?.[playerId]?.isBot && action.targetPlayerId === playerId) {
      nextMem = updateBotMemoryKey(nextMem, playerId, playerId, action.cardIndex, cardA);
    }

    const name1 =
      first.ownerId === playerId ? actorName : getPlayerName(players, first.ownerId);
    const name2 =
      action.targetPlayerId === playerId
        ? actorName
        : getPlayerName(players, action.targetPlayerId);

    return advanceSkruTurn(
      {
        ...game,
        hands: nextHands,
        seeSwapFirstTarget: null,
        seeSwapMode: null,
        activePeek: null,
        knownOwnIndices: nextKnown,
        publicEyeMarkers: nextEyes,
        botMemory: nextMem,
        lastMoveAnim: makeMoveAnim('swap-cards', playerId, now, {
          sourcePlayerId: first.ownerId,
          sourceHandIndex: first.cardIndex,
          actorHandIndex: first.cardIndex,
          targetPlayerId: action.targetPlayerId,
          targetHandIndex: action.cardIndex,
        }),
      },
      players,
      playerId,
      `نفّذ ${actorName} «بص وبدل» وبدّل كرتاً بين ${name1} و${name2}!`,
      'special',
      now,
    );
  }

  return game;
}

/**
 * Computes a smart, human-like SKRU move for a bot player across every game mode, phase & command step.
 */
export function computeSkruBotAction(
  game: SkruGameState,
  botId: string,
  difficulty: BotDifficulty = 'medium',
): SkruPlayerAction | null {
  const mem = game.botMemory?.[botId] ?? {};
  const myHand = game.hands[botId] ?? [];
  const otherIds = game.playerOrder.filter(
    (pid) => pid !== botId && (game.hands[pid]?.length ?? 0) > 0,
  );
  const myTeam = game.gameMode === 'teams' ? game.playerTeams?.[botId] : null;
  const opposingIds = myTeam
    ? otherIds.filter((id) => game.playerTeams?.[id] !== myTeam)
    : otherIds;
  const targetPool = opposingIds.length > 0 ? opposingIds : otherIds;

  // Thief guess phase
  if (game.phase === 'thief-guess' && game.skruCalledBy === botId) {
    for (const [slotKey, card] of Object.entries(mem)) {
      const [ownerId] = slotKey.split(':');
      if (ownerId !== botId && card.kind === 'thief' && game.playerOrder.includes(ownerId)) {
        return { type: 'guess-thief', suspectPlayerId: ownerId };
      }
    }
    const suspects = game.playerOrder.filter((pid) => pid !== botId);
    if (suspects.length === 0) return null;
    const pick = suspects[Math.floor(Math.random() * suspects.length)];
    return { type: 'guess-thief', suspectPlayerId: pick };
  }

  if (game.phase !== 'playing' || game.turnPlayerId !== botId) return null;

  const knownOwnValue = (idx: number): number | null => {
    const c = mem[`${botId}:${idx}`];
    if (!c) return null;
    if (c.kind === 'thief') {
      // If caller already peeked all cards (forced Skru), thief is a 10-pt liability -> dump it!
      if (game.skruCalledBy && game.skruCallerPeekedAll) return 12;
      return 2;
    }
    return c.value;
  };

  const estimateHandScore = (): { total: number; unknownCount: number } => {
    let total = 0;
    let unknownCount = 0;
    for (let i = 0; i < myHand.length; i++) {
      const v = knownOwnValue(i);
      if (v === null) {
        unknownCount++;
        total += 6.5;
      } else {
        total += v;
      }
    }
    return { total, unknownCount };
  };

  const pickWorstOwnIndex = (): number => {
    let worstIdx = 0;
    let worstScore = -999;
    for (let i = 0; i < myHand.length; i++) {
      const v = knownOwnValue(i);
      const est = v === null ? 7.5 : v;
      if (est > worstScore) {
        worstScore = est;
        worstIdx = i;
      }
    }
    return worstIdx;
  };

  // Viewing peek confirm
  if (game.turnStep === 'viewing-peek') {
    return { type: 'confirm-peek' };
  }

  // Choose action step
  if (game.turnStep === 'choose-action') {
    const center = getSkruTopDiscard(game);
    const { total, unknownCount } = estimateHandScore();

    // 1. Replicate (or burn Green Skru 0 with Red Skru 25!) if bot KNOWS a match
    if (center) {
      for (let i = 0; i < myHand.length; i++) {
        const known = mem[`${botId}:${i}`];
        if (known && cardsMatchForReplicate(known, center)) {
          return { type: 'replicate', handIndex: i };
        }
      }
    }

    // 2. Call SKRU if allowed (>= 3 turns) and hand is low enough
    const callThreshold =
      difficulty === 'hard' ? 10 : difficulty === 'medium' ? 12 : 14;
    if (
      !game.skruCalledBy &&
      game.turnCount >= SKRU_MIN_TURNS_FOR_CALL &&
      myHand.length > 0 &&
      total <= callThreshold &&
      unknownCount <= 1
    ) {
      return { type: 'call-skru' };
    }

    // 3. Replace center card if center is a great low card (<= 3, including 0 or -1!)
    if (center && center.value <= 3 && myHand.length > 0) {
      const worstIdx = pickWorstOwnIndex();
      const worstVal = knownOwnValue(worstIdx) ?? 7.5;
      if (worstVal > center.value + 2) {
        return { type: 'replace-from-center', handIndex: worstIdx };
      }
    }

    // 4. Otherwise draw from pile
    return { type: 'draw' };
  }

  // Deciding what to do with drawn card
  if (game.turnStep === 'deciding-drawn' && game.drawnCard) {
    const drawn = game.drawnCard;
    const center = getSkruTopDiscard(game);
    // If we drew Red Skru 25 and Green Skru 0 is on the table, throw it to BURN the 0!
    if (drawn.kind === 'red25' && center?.kind === 'skru0') {
      return { type: 'throw-drawn' };
    }
    if (myHand.length > 0) {
      const worstIdx = pickWorstOwnIndex();
      const worstVal = knownOwnValue(worstIdx) ?? 7.5;
      if (
        drawn.kind === 'thief' &&
        game.gameMode === 'thief' &&
        worstVal >= 9 &&
        !game.skruCalledBy
      ) {
        return { type: 'replace-from-draw', handIndex: worstIdx };
      }
      if (
        (drawn.kind === 'minus1' || drawn.kind === 'skru0' || drawn.kind === 'num') &&
        drawn.value <= 4 &&
        worstVal > drawn.value
      ) {
        return { type: 'replace-from-draw', handIndex: worstIdx };
      }
      if (drawn.kind === 'num' && drawn.value <= 6 && worstVal >= 10) {
        return { type: 'replace-from-draw', handIndex: worstIdx };
      }
    }
    return { type: 'throw-drawn' };
  }

  // Ala Kefak ("على كيفك") choice
  if (game.turnStep === 'action-ala-kefak-choice') {
    if (myHand.length >= 4) return { type: 'ala-kefak-select', command: 'basra' };
    if (game.gameMode === 'teams') return { type: 'ala-kefak-select', command: 'ping-pong' };
    if (targetPool.length > 0 && myHand.length > 0) {
      return { type: 'ala-kefak-select', command: 'see-and-swap' };
    }
    return { type: 'ala-kefak-select', command: 'spy-own' };
  }

  // Spy own (7-8)
  if (game.turnStep === 'action-spy-own' && myHand.length > 0) {
    for (let i = 0; i < myHand.length; i++) {
      if (!mem[`${botId}:${i}`]) return { type: 'spy-own', handIndex: i };
    }
    return { type: 'spy-own', handIndex: 0 };
  }

  // Spy other (9-10)
  if (game.turnStep === 'action-spy-other' && targetPool.length > 0) {
    const targetId = targetPool[Math.floor(Math.random() * targetPool.length)];
    const tHand = game.hands[targetId] ?? [];
    return {
      type: 'spy-other',
      targetPlayerId: targetId,
      cardIndex: Math.floor(Math.random() * Math.max(1, tHand.length)),
    };
  }

  // Kaab Dayer ("كعب داير")
  if (game.turnStep === 'action-eye-master-choice') {
    const unknownOwn = myHand.filter((_, i) => !mem[`${botId}:${i}`]).length;
    if (unknownOwn >= 2 && myHand.length >= 2) {
      return { type: 'eye-master-mode', mode: 'own2' };
    }
    if (otherIds.length > 0) {
      return { type: 'eye-master-mode', mode: 'others1' };
    }
    return { type: 'eye-master-mode', mode: 'own2' };
  }

  if (game.turnStep === 'action-eye-master-own' && myHand.length > 0) {
    const already = new Set(game.eyeMasterPickedTargets.map((t) => t.cardIndex));
    for (let i = 0; i < myHand.length; i++) {
      if (!already.has(i) && !mem[`${botId}:${i}`]) {
        return { type: 'eye-master-pick', targetPlayerId: botId, cardIndex: i };
      }
    }
    for (let i = 0; i < myHand.length; i++) {
      if (!already.has(i)) {
        return { type: 'eye-master-pick', targetPlayerId: botId, cardIndex: i };
      }
    }
  }

  if (game.turnStep === 'action-eye-master-others' && otherIds.length > 0) {
    const pickedOwners = new Set(game.eyeMasterPickedTargets.map((t) => t.ownerId));
    const nextOwner = otherIds.find((id) => !pickedOwners.has(id));
    if (nextOwner) {
      const tHand = game.hands[nextOwner] ?? [];
      return {
        type: 'eye-master-pick',
        targetPlayerId: nextOwner,
        cardIndex: Math.floor(Math.random() * Math.max(1, tHand.length)),
      };
    }
  }

  // Khod W Hat ("خد وهات")
  if (game.turnStep === 'action-swap-own' && myHand.length > 0) {
    return { type: 'swap-pick-own', handIndex: pickWorstOwnIndex() };
  }

  if (game.turnStep === 'action-swap-other' && targetPool.length > 0) {
    for (const [slotKey, card] of Object.entries(mem)) {
      const [ownerId, idxStr] = slotKey.split(':');
      const idx = Number(idxStr);
      if (
        ownerId !== botId &&
        targetPool.includes(ownerId) &&
        card.value <= 4 &&
        idx >= 0 &&
        idx < (game.hands[ownerId]?.length ?? 0)
      ) {
        return { type: 'swap-pick-other', targetPlayerId: ownerId, cardIndex: idx };
      }
    }
    const targetId = targetPool[Math.floor(Math.random() * targetPool.length)];
    const tHand = game.hands[targetId] ?? [];
    return {
      type: 'swap-pick-other',
      targetPlayerId: targetId,
      cardIndex: Math.floor(Math.random() * Math.max(1, tHand.length)),
    };
  }

  // Khod Bas ("خد بس"): plant worst card onto an opposing player!
  if (game.turnStep === 'action-give-own' && myHand.length > 0) {
    return { type: 'give-pick-own', handIndex: pickWorstOwnIndex() };
  }

  if (game.turnStep === 'action-give-target') {
    const pool =
      targetPool.length > 0
        ? targetPool
        : game.playerOrder.filter((id) => id !== botId);
    if (pool.length > 0) {
      const targetId = pool[Math.floor(Math.random() * pool.length)];
      return { type: 'give-pick-target', targetPlayerId: targetId };
    }
  }

  // El Basra ("البصرة"): dump highest known card!
  if (game.turnStep === 'action-replica-discard' && myHand.length > 0) {
    return { type: 'replica-discard', handIndex: pickWorstOwnIndex() };
  }

  // See & Swap ("بص وبدل")
  if (game.turnStep === 'action-see-swap-peek') {
    if (targetPool.length > 0) {
      const targetId = targetPool[Math.floor(Math.random() * targetPool.length)];
      const tHand = game.hands[targetId] ?? [];
      return {
        type: 'see-swap-peek',
        targetPlayerId: targetId,
        cardIndex: Math.floor(Math.random() * Math.max(1, tHand.length)),
      };
    }
    if (myHand.length > 0) {
      return { type: 'see-swap-peek', targetPlayerId: botId, cardIndex: 0 };
    }
  }

  if (game.turnStep === 'action-see-swap-decide' && game.seeSwapFirstTarget) {
    const first = game.seeSwapFirstTarget;
    if (first.ownerId !== botId && myHand.length > 0) {
      const worstVal = knownOwnValue(pickWorstOwnIndex()) ?? 7.5;
      if (first.card.value + 1 < worstVal) {
        return { type: 'see-swap-choice', mode: 'swap-own' };
      }
    }
    return { type: 'see-swap-choice', mode: 'skip' };
  }

  if (game.turnStep === 'action-see-swap-second' && game.seeSwapFirstTarget) {
    const first = game.seeSwapFirstTarget;
    if (game.seeSwapMode === 'swap-own' && first.ownerId !== botId && myHand.length > 0) {
      return {
        type: 'see-swap-second',
        targetPlayerId: botId,
        cardIndex: pickWorstOwnIndex(),
      };
    }
    const pool = targetPool.filter((id) => id !== first.ownerId);
    const chosenId = pool[0] ?? otherIds.find((id) => id !== first.ownerId) ?? botId;
    const tHand = game.hands[chosenId] ?? [];
    if (tHand.length > 0) {
      return {
        type: 'see-swap-second',
        targetPlayerId: chosenId,
        cardIndex: 0,
      };
    }
  }

  return null;
}
