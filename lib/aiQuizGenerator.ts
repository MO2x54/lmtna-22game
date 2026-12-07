import { isQuestionTypingFriendly } from './buzzerEngine';
import type {
  FlagsAnswerMode,
  FlagsQuestion,
  GameId,
  IkhdaahomQuestion,
  MazadPrompt,
  MeenElaqrabQuestion,
  MeenQuestion,
  ProverbsAnswerMode,
  ProverbsQuestion,
  TriviaQuestion,
  WhoAmICharacter,
  WyrQuestion,
} from '../types/game';

export const AI_SUPPORTED_GAME_IDS = new Set<GameId>([
  'trivia',
  'buzzer',
  'proverbs',
  'ikhdaahom',
  'meen-elaqrab',
  'who-am-i',
  'would-you-rather',
  'meen-feena',
  'mazad',
  'flags',
]);

export interface AiDeckOverrides {
  triviaDeck?: TriviaQuestion[];
  buzzerDeck?: TriviaQuestion[];
  proverbsDeck?: ProverbsQuestion[];
  flagsDeck?: FlagsQuestion[];
  ikhdaahomDeck?: IkhdaahomQuestion[];
  meenElaqrabDeck?: MeenElaqrabQuestion[];
  whoAmICharacters?: WhoAmICharacter[];
  wyrDeck?: WyrQuestion[];
  meenDeck?: MeenQuestion[];
  mazadDeck?: MazadPrompt[];
}

function shuffleArr<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleFourOptions(
  correct: string,
  distractors: string[],
): { options: [string, string, string, string]; correctIndex: number } {
  const pool = [
    { text: correct, isCorrect: true },
    ...distractors.slice(0, 3).map((text) => ({ text, isCorrect: false })),
  ];
  while (pool.length < 4) {
    pool.push({ text: 'خيار آخر', isCorrect: false });
  }
  const mixed = shuffleArr(pool);
  return {
    options: [mixed[0].text, mixed[1].text, mixed[2].text, mixed[3].text],
    correctIndex: Math.max(0, mixed.findIndex((item) => item.isCorrect)),
  };
}

function assignRoundModes<T extends { roundMode: 'choices' | 'typing' }>(
  items: Omit<T, 'roundMode'>[],
  answerMode: ProverbsAnswerMode | FlagsAnswerMode,
): T[] {
  if (answerMode === 'choices') {
    return items.map((item) => ({ ...item, roundMode: 'choices' }) as T);
  }
  if (answerMode === 'typing') {
    return items.map((item) => ({ ...item, roundMode: 'typing' }) as T);
  }
  const indices = shuffleArr(items.map((_, idx) => idx));
  const typingCount = Math.max(1, Math.round(items.length * 0.45));
  const typingSet = new Set(indices.slice(0, typingCount));
  return items.map((item, idx) => ({
    ...item,
    roundMode: typingSet.has(idx) ? 'typing' : 'choices',
  })) as T[];
}

/**
 * Requests fresh AI-generated questions from the backend `/api/quiz/generate`.
 * Never throws; returns `null` immediately on timeout, network error, or missing key
 * so games automatically and seamlessly fall back to the expanded local banks.
 */
export async function generateAiDeckForGame(params: {
  gameId: GameId;
  count: number;
  category?: string;
  answerMode?: string;
  excludePrompts?: string[];
  timeoutMs?: number;
}): Promise<AiDeckOverrides | null> {
  if (!AI_SUPPORTED_GAME_IDS.has(params.gameId)) return null;

  const controller = new AbortController();
  const timeoutMs = params.timeoutMs ?? 25000;
  const timer =
    typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), timeoutMs)
      : setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('/api/quiz/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        gameId: params.gameId,
        count: params.count,
        category: params.category ?? 'mixed',
        answerMode: params.answerMode ?? 'mixed',
        excludePrompts: params.excludePrompts ?? [],
      }),
    });

    if (!res.ok) {
      let errInfo: { code?: string; error?: string } | null = null;
      try {
        errInfo = (await res.json()) as { code?: string; error?: string };
      } catch {
        // Ignore JSON parse error on non-JSON error body
      }
      console.warn('[aiQuizGenerator] AI generation unavailable; using local fallback.', {
        gameId: params.gameId,
        status: res.status,
        code: errInfo?.code,
        error: errInfo?.error,
      });
      return null;
    }

    const data = (await res.json()) as { ok?: boolean; items?: unknown[]; error?: string };
    if (!data?.ok || !Array.isArray(data.items) || data.items.length === 0) {
      console.warn('[aiQuizGenerator] Empty AI items payload; using local fallback.', {
        gameId: params.gameId,
        error: data?.error,
      });
      return null;
    }

    const items = data.items;

    if (params.gameId === 'trivia' || params.gameId === 'buzzer') {
      const rawQuestions = items as TriviaQuestion[];
      const deck: TriviaQuestion[] = rawQuestions.map((q) => {
        const correctText = q.options[q.correctIndex] ?? q.options[0];
        const distractors = q.options.filter((_, idx) => idx !== q.correctIndex);
        const shuffled = shuffleFourOptions(correctText, distractors);
        const normalized: TriviaQuestion = {
          ...q,
          options: shuffled.options,
          correctIndex: shuffled.correctIndex,
        };
        if (params.gameId === 'buzzer') {
          const mode =
            params.answerMode === 'choices'
              ? 'choices'
              : params.answerMode === 'typing'
                ? isQuestionTypingFriendly(normalized)
                  ? 'typing'
                  : 'choices'
                : isQuestionTypingFriendly(normalized) && Math.random() < 0.5
                  ? 'typing'
                  : 'choices';
          normalized.roundMode = mode;
        }
        return normalized;
      });
      return params.gameId === 'trivia' ? { triviaDeck: deck } : { buzzerDeck: deck };
    }

    if (params.gameId === 'proverbs') {
      interface RawAiProverb extends Omit<ProverbsQuestion, 'roundMode' | 'options' | 'correctIndex'> {
        distractors: [string, string, string];
      }
      const mapped = (items as RawAiProverb[]).map((p) => {
        const { options, correctIndex } = shuffleFourOptions(p.missingPart, p.distractors ?? []);
        return {
          id: p.id,
          categoryId: p.categoryId,
          category: p.category,
          promptPart: p.promptPart,
          missingPart: p.missingPart,
          fullText: p.fullText,
          acceptedAnswers: p.acceptedAnswers ?? [p.missingPart],
          meaning: p.meaning,
          difficulty: p.difficulty,
          options,
          correctIndex,
        };
      });
      const mode: ProverbsAnswerMode =
        params.answerMode === 'choices' || params.answerMode === 'typing'
          ? params.answerMode
          : 'mixed';
      return { proverbsDeck: assignRoundModes<ProverbsQuestion>(mapped, mode) };
    }

    if (params.gameId === 'flags') {
      interface RawAiFlag extends Omit<FlagsQuestion, 'roundMode' | 'options' | 'correctIndex'> {
        distractors: [string, string, string];
      }
      const mapped = (items as RawAiFlag[]).map((f) => {
        const { options, correctIndex } = shuffleFourOptions(f.nameAr, f.distractors ?? []);
        return {
          id: f.id,
          code: f.code,
          nameAr: f.nameAr,
          acceptedAliases: f.acceptedAliases ?? [],
          region: f.region,
          continent: f.continent,
          capital: f.capital,
          difficulty: f.difficulty,
          options,
          correctIndex,
          fact: f.fact,
        };
      });
      const mode: FlagsAnswerMode =
        params.answerMode === 'choices' || params.answerMode === 'typing'
          ? params.answerMode
          : 'mixed';
      return { flagsDeck: assignRoundModes<FlagsQuestion>(mapped, mode) };
    }

    if (params.gameId === 'ikhdaahom') {
      return { ikhdaahomDeck: items as IkhdaahomQuestion[] };
    }
    if (params.gameId === 'meen-elaqrab') {
      return { meenElaqrabDeck: items as MeenElaqrabQuestion[] };
    }
    if (params.gameId === 'who-am-i') {
      return { whoAmICharacters: items as WhoAmICharacter[] };
    }
    if (params.gameId === 'would-you-rather') {
      return { wyrDeck: items as WyrQuestion[] };
    }
    if (params.gameId === 'meen-feena') {
      return { meenDeck: items as MeenQuestion[] };
    }
    if (params.gameId === 'mazad') {
      return { mazadDeck: items as MazadPrompt[] };
    }

    return null;
  } catch (err) {
    const reason =
      err instanceof Error
        ? err.name === 'AbortError'
          ? `Timeout after ${timeoutMs}ms`
          : err.message
        : String(err);
    console.warn('[aiQuizGenerator] Request failed; using local fallback.', {
      gameId: params.gameId,
      reason,
    });
    return null;
  } finally {
    if (typeof window !== 'undefined') {
      window.clearTimeout(timer);
    } else {
      clearTimeout(timer);
    }
  }
}
