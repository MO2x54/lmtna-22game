import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { normalizeQuizPromptText } from './lib/quizDedupe';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const SUPPORTED_GAMES = new Set([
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

const SHARED_CONCRETE_CATS = new Set([
  'history-science',
  'geography-places',
  'sports',
  'arts-media',
  'culture-oddities',
  'games-characters',
  'nature-animals',
]);

const SHARED_CAT_LABELS: Record<string, string> = {
  'history-science': 'التاريخ والعلوم',
  'geography-places': 'الجغرافيا والأماكن',
  sports: 'الرياضة',
  'arts-media': 'الفن والسينما والأدب',
  'culture-oddities': 'الثقافة العامة والغرائب',
  'games-characters': 'الألعاب والشخصيات',
  'nature-animals': 'الطبيعة والحيوانات',
};

const PROVERBS_CAT_LABELS: Record<string, string> = {
  popular: 'أمثال شعبية',
  wisdom: 'حكم وأقوال مأثورة',
  poetry: 'أشعار وفصحى',
  'funny-life': 'أمثال الحياة والمواقف',
};

const SUPPORTED_FLAG_CODES = new Set([
  'sa', 'eg', 'ae', 'kw', 'qa', 'bh', 'om', 'jo', 'ps', 'lb', 'sy', 'iq', 'ye', 'sd',
  'ma', 'dz', 'tn', 'ly', 'mr', 'so', 'dj', 'km',
  'jp', 'kr', 'cn', 'in', 'pk', 'tr', 'id', 'mc', 'pl', 'my', 'th', 'vn', 'bd',
  'gb', 'fr', 'de', 'it', 'es', 'pt', 'nl', 'be', 'ch', 'se', 'no', 'is', 'fi', 'dk',
  'ie', 'ci', 'ro', 'td', 'ru', 'ua', 'gr',
  'us', 'ca', 'mx', 'br', 'ar', 'co', 'au', 'nz', 'za', 'ng', 'sn', 'ke',
  // Extra countries drawn in FlagVisual.tsx
  'at', 'hu', 'cz', 'sk', 'bg', 'hr', 'rs', 'lt', 'lv', 'ee', 'lu', 'mt', 'al',
  'sg', 'ph', 'la', 'np', 'mv', 'kz', 'uz', 'az', 'ge', 'am',
  'gh', 'et', 'tz', 'ug', 'cm', 'ml', 'gn', 'ne', 'bw', 'na', 'mg',
  'cl', 'pe', 've', 'ec', 'bo', 'uy', 'cu', 'jm', 'pa', 'ir',
]);

function sanitizeShortText(raw: unknown, maxLen = 140): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function getSchemaForGame(gameId: string): Schema {
  switch (gameId) {
    case 'trivia':
    case 'buzzer':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                categoryId: { type: Type.STRING },
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                acceptedAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
                explanation: { type: Type.STRING },
                difficulty: { type: Type.STRING },
              },
              required: ['categoryId', 'question', 'options', 'correctIndex', 'explanation', 'difficulty'],
            },
          },
        },
        required: ['items'],
      };

    case 'proverbs':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                categoryId: { type: Type.STRING },
                promptPart: { type: Type.STRING },
                missingPart: { type: Type.STRING },
                fullText: { type: Type.STRING },
                acceptedAnswers: { type: Type.ARRAY, items: { type: Type.STRING } },
                distractors: { type: Type.ARRAY, items: { type: Type.STRING } },
                meaning: { type: Type.STRING },
                difficulty: { type: Type.STRING },
              },
              required: ['categoryId', 'promptPart', 'missingPart', 'fullText', 'distractors', 'meaning', 'difficulty'],
            },
          },
        },
        required: ['items'],
      };

    case 'ikhdaahom':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                categoryId: { type: Type.STRING },
                prompt: { type: Type.STRING },
                correctAnswer: { type: Type.STRING },
                sampleLies: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['categoryId', 'prompt', 'correctAnswer', 'sampleLies'],
            },
          },
        },
        required: ['items'],
      };

    case 'meen-elaqrab':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                categoryId: { type: Type.STRING },
                prompt: { type: Type.STRING },
                answer: { type: Type.NUMBER },
                unit: { type: Type.STRING },
                fact: { type: Type.STRING },
              },
              required: ['categoryId', 'prompt', 'answer', 'unit', 'fact'],
            },
          },
        },
        required: ['items'],
      };

    case 'who-am-i':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                name: { type: Type.STRING },
                aliases: { type: Type.ARRAY, items: { type: Type.STRING } },
                hints: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['category', 'name', 'aliases', 'hints'],
            },
          },
        },
        required: ['items'],
      };

    case 'would-you-rather':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                optionA: { type: Type.STRING },
                optionB: { type: Type.STRING },
              },
              required: ['category', 'optionA', 'optionB'],
            },
          },
        },
        required: ['items'],
      };

    case 'meen-feena':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                text: { type: Type.STRING },
              },
              required: ['category', 'text'],
            },
          },
        },
        required: ['items'],
      };

    case 'mazad':
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                categoryId: { type: Type.STRING },
                title: { type: Type.STRING },
                hint: { type: Type.STRING },
                minBid: { type: Type.INTEGER },
                maxBid: { type: Type.INTEGER },
                validSamples: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['categoryId', 'title', 'hint', 'minBid', 'maxBid', 'validSamples'],
            },
          },
        },
        required: ['items'],
      };

    case 'flags':
    default:
      return {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                code: { type: Type.STRING },
                nameAr: { type: Type.STRING },
                acceptedAliases: { type: Type.ARRAY, items: { type: Type.STRING } },
                region: { type: Type.STRING },
                continent: { type: Type.STRING },
                capital: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                fact: { type: Type.STRING },
                distractors: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['code', 'nameAr', 'region', 'continent', 'capital', 'difficulty', 'fact', 'distractors'],
            },
          },
        },
        required: ['items'],
      };
  }
}

function buildPromptForGame(
  gameId: string,
  count: number,
  category: string,
  answerMode: string,
  excludePrompts: string[],
): string {
  const catRule =
    category && category !== 'mixed' && category !== 'all'
      ? `Focus strictly on category "${category}".`
      : 'Mix across diverse categories and difficulty levels (easy, medium, hard).';
  const excludeNote =
    excludePrompts.length > 0
      ? `Avoid repeating or paraphrasing ANY of these already-used items:\n- ${excludePrompts.slice(-45).join('\n- ')}`
      : 'Create fresh, surprising, party-friendly Arabic items.';
  const seedHint = `Session variation seed: ${Math.floor(Math.random() * 100000)}.`;

  switch (gameId) {
    case 'trivia':
    case 'buzzer': {
      const typingHint =
        gameId === 'buzzer' && answerMode !== 'choices'
          ? 'Make the correct answer concise (1-3 words) so players can type it fast, and include helpful synonyms in acceptedAnswers.'
          : 'Include 4 distinct plausible options and concise explanation.';
      return `Generate ${count} Arabic general-knowledge quiz questions for "${gameId}".
${catRule}
Valid categoryId values: history-science, geography-places, sports, arts-media, culture-oddities, games-characters, nature-animals.
Valid difficulty values: easy, medium, hard.
correctIndex must be an integer 0..3 pointing to the true answer in options (exactly 4 options).
${typingHint}
${excludeNote}
${seedHint}`;
    }

    case 'proverbs':
      return `Generate ${count} authentic Arabic proverbs / sayings ("أكمل المثل") for a party quiz.
${catRule}
Valid categoryId values: popular, wisdom, poetry, funny-life.
Valid difficulty values: easy, medium, hard.
promptPart ends with "..." (first part of proverb), missingPart is the short missing ending (1-4 words), fullText is the complete proverb, acceptedAnswers has common spelling variations, distractors has exactly 3 plausible wrong endings, meaning explains it briefly in Arabic.
${excludeNote}
${seedHint}`;

    case 'ikhdaahom':
      return `Generate ${count} intriguing true odd facts ("اخدعهم") in Arabic where players invent fake answers.
${catRule}
Valid categoryId values: history-science, geography-places, sports, arts-media, culture-oddities, games-characters, nature-animals.
Each item has prompt (fill-in-the-blank style with ______ or clear question), correctAnswer (short 1-4 words surprising truth), sampleLies (3 believable false answers of similar style).
${excludeNote}
${seedHint}`;

    case 'meen-elaqrab':
      return `Generate ${count} numeric estimation questions ("مين الأقرب") in Arabic with accurate real-world numbers.
${catRule}
Valid categoryId values: history-science, geography-places, sports, arts-media, culture-oddities, games-characters, nature-animals.
Each item has prompt, exact numeric answer, short Arabic unit (e.g., كم, سنة, متر, دولة), and a 1-sentence Arabic fact.
${excludeNote}
${seedHint}`;

    case 'who-am-i':
      return `Generate ${count} famous Arab & global personalities, historical figures, athletes, characters, or landmarks/animals for "من أنا؟".
${catRule}
Valid category values: history-science, geography-places, sports, arts-media, culture-oddities, games-characters, nature-animals.
Each item has name (Arabic), aliases (2-4 common short/alternative names), and hints (EXACTLY 5 progressive Arabic hints ordered from vague to obvious WITHOUT mentioning the name!).
${excludeNote}
${seedHint}`;

    case 'would-you-rather':
      return `Generate ${count} fun, clean Arabic "لو خُيّرت" dilemmas for friends.
${catRule}
Valid category values: funny, dilemma, hangout.
Each item has optionA and optionB (balanced, engaging choices in Arabic).
${excludeNote}
${seedHint}`;

    case 'meen-feena':
      return `Generate ${count} lighthearted Arabic "مين فينا" group-voting questions for friends.
${catRule}
Valid category values: funny, bold, friends.
Each item starts naturally with "مين فينا..." or "أكثر واحد فينا..." and is fun and respectful.
${excludeNote}
${seedHint}`;

    case 'mazad':
      return `Generate ${count} Arabic category-listing prompts for "مزاد" (players bid how many items they can name in 30s).
${catRule}
Valid categoryId values: history-science, geography-places, sports, arts-media, culture-oddities, games-characters, nature-animals.
Each item has title (e.g. "عواصم عربية"), hint, minBid (3..5), maxBid (10..15), and validSamples (8-12 valid Arabic examples).
${excludeNote}
${seedHint}`;

    case 'flags':
    default:
      return `Generate ${count} country flag quiz items in Arabic.
${catRule}
CRITICAL: "code" MUST be one of these lowercase ISO codes ONLY: ${Array.from(SUPPORTED_FLAG_CODES).join(', ')}.
Each item has code, nameAr (Arabic country name), acceptedAliases (array), region ("arab" or "world"), continent (Arabic), capital (Arabic), difficulty (easy/medium/hard), fact (1-sentence Arabic fun fact), distractors (exactly 3 wrong Arabic country names).
${excludeNote}
${seedHint}`;
  }
}

function validateAndFormatItems(
  gameId: string,
  rawItems: unknown[],
  fallbackCategory: string,
  excludePrompts: string[] = [],
): Record<string, unknown>[] {
  const ts = Date.now();
  const out: Record<string, unknown>[] = [];
  const seenKeys = new Set<string>(
    excludePrompts.map(normalizeQuizPromptText).filter(Boolean),
  );

  for (let i = 0; i < rawItems.length; i++) {
    const raw = rawItems[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') continue;
    const id = `ai_${gameId}_${ts}_${i}_${Math.random().toString(36).slice(2, 5)}`;

    if (gameId === 'trivia' || gameId === 'buzzer') {
      const question = sanitizeShortText(raw.question, 220);
      const rawOptions = Array.isArray(raw.options)
        ? raw.options.map((o) => sanitizeShortText(o, 80)).filter(Boolean)
        : [];
      const correctIndex = typeof raw.correctIndex === 'number' ? Math.round(raw.correctIndex) : -1;
      if (!question || rawOptions.length !== 4 || correctIndex < 0 || correctIndex > 3) continue;
      const normKey = normalizeQuizPromptText(question);
      if (!normKey || seenKeys.has(normKey)) continue;
      seenKeys.add(normKey);

      const catId = SHARED_CONCRETE_CATS.has(String(raw.categoryId))
        ? String(raw.categoryId)
        : SHARED_CONCRETE_CATS.has(fallbackCategory)
          ? fallbackCategory
          : 'culture-oddities';
      const difficulty =
        raw.difficulty === 'easy' || raw.difficulty === 'hard' ? raw.difficulty : 'medium';
      const acceptedAnswers = Array.isArray(raw.acceptedAnswers)
        ? raw.acceptedAnswers.map((a) => sanitizeShortText(a, 60)).filter(Boolean).slice(0, 6)
        : [];

      out.push({
        id,
        categoryId: catId,
        category: SHARED_CAT_LABELS[catId] ?? 'الثقافة العامة والغرائب',
        question,
        options: rawOptions,
        correctIndex,
        acceptedAnswers,
        explanation: sanitizeShortText(raw.explanation, 240),
        difficulty,
      });
    } else if (gameId === 'proverbs') {
      const promptPart = sanitizeShortText(raw.promptPart, 160);
      const missingPart = sanitizeShortText(raw.missingPart, 90);
      const fullText = sanitizeShortText(raw.fullText, 220) || `${promptPart.replace(/\.\.\.+$/, '')} ${missingPart}`;
      const distractors = Array.isArray(raw.distractors)
        ? raw.distractors.map((d) => sanitizeShortText(d, 90)).filter(Boolean)
        : [];
      if (!promptPart || !missingPart || distractors.length !== 3) continue;
      const normFull = normalizeQuizPromptText(fullText);
      const normPrompt = normalizeQuizPromptText(promptPart);
      if ((!normFull && !normPrompt) || (normFull && seenKeys.has(normFull)) || (normPrompt && seenKeys.has(normPrompt))) continue;
      if (normFull) seenKeys.add(normFull);
      if (normPrompt) seenKeys.add(normPrompt);

      const catId =
        String(raw.categoryId) in PROVERBS_CAT_LABELS
          ? String(raw.categoryId)
          : fallbackCategory in PROVERBS_CAT_LABELS
            ? fallbackCategory
            : 'popular';
      const difficulty =
        raw.difficulty === 'easy' || raw.difficulty === 'hard' ? raw.difficulty : 'medium';
      const acceptedAnswers = Array.isArray(raw.acceptedAnswers)
        ? raw.acceptedAnswers.map((a) => sanitizeShortText(a, 90)).filter(Boolean).slice(0, 5)
        : [];

      out.push({
        id,
        categoryId: catId,
        category: PROVERBS_CAT_LABELS[catId] ?? 'أمثال شعبية',
        promptPart: promptPart.endsWith('...') ? promptPart : `${promptPart}...`,
        missingPart,
        fullText,
        acceptedAnswers: [missingPart, ...acceptedAnswers],
        distractors,
        meaning: sanitizeShortText(raw.meaning, 220),
        difficulty,
      });
    } else if (gameId === 'ikhdaahom') {
      const prompt = sanitizeShortText(raw.prompt, 220);
      const correctAnswer = sanitizeShortText(raw.correctAnswer, 90);
      const sampleLies = Array.isArray(raw.sampleLies)
        ? raw.sampleLies.map((l) => sanitizeShortText(l, 90)).filter(Boolean)
        : [];
      if (!prompt || !correctAnswer || sampleLies.length < 2) continue;
      const normKey = normalizeQuizPromptText(prompt);
      if (!normKey || seenKeys.has(normKey)) continue;
      seenKeys.add(normKey);

      const catId = SHARED_CONCRETE_CATS.has(String(raw.categoryId))
        ? String(raw.categoryId)
        : SHARED_CONCRETE_CATS.has(fallbackCategory)
          ? fallbackCategory
          : 'culture-oddities';
      out.push({
        id,
        categoryId: catId,
        category: SHARED_CAT_LABELS[catId] ?? 'الثقافة العامة والغرائب',
        prompt,
        correctAnswer,
        sampleLies: sampleLies.slice(0, 4),
      });
    } else if (gameId === 'meen-elaqrab') {
      const prompt = sanitizeShortText(raw.prompt, 220);
      const answer = typeof raw.answer === 'number' && Number.isFinite(raw.answer) ? raw.answer : NaN;
      const unit = sanitizeShortText(raw.unit, 40);
      if (!prompt || Number.isNaN(answer) || !unit) continue;
      const normKey = normalizeQuizPromptText(prompt);
      if (!normKey || seenKeys.has(normKey)) continue;
      seenKeys.add(normKey);

      const catId = SHARED_CONCRETE_CATS.has(String(raw.categoryId))
        ? String(raw.categoryId)
        : SHARED_CONCRETE_CATS.has(fallbackCategory)
          ? fallbackCategory
          : 'history-science';
      out.push({
        id,
        categoryId: catId,
        category: SHARED_CAT_LABELS[catId] ?? 'التاريخ والعلوم',
        prompt,
        answer,
        unit,
        allowDecimal: !Number.isInteger(answer),
        allowNegative: answer < 0,
        fact: sanitizeShortText(raw.fact, 200),
      });
    } else if (gameId === 'who-am-i') {
      const name = sanitizeShortText(raw.name, 80);
      const hints = Array.isArray(raw.hints)
        ? raw.hints.map((h) => sanitizeShortText(h, 160)).filter(Boolean)
        : [];
      if (!name || hints.length < 5) continue;
      const normKey = normalizeQuizPromptText(name);
      if (!normKey || seenKeys.has(normKey)) continue;
      seenKeys.add(normKey);

      const catId = SHARED_CONCRETE_CATS.has(String(raw.category))
        ? String(raw.category)
        : SHARED_CONCRETE_CATS.has(fallbackCategory)
          ? fallbackCategory
          : 'culture-oddities';
      const aliases = Array.isArray(raw.aliases)
        ? raw.aliases.map((a) => sanitizeShortText(a, 60)).filter(Boolean).slice(0, 6)
        : [];
      out.push({
        id,
        name,
        aliases,
        category: catId,
        hints: hints.slice(0, 5),
      });
    } else if (gameId === 'would-you-rather') {
      const optionA = sanitizeShortText(raw.optionA, 160);
      const optionB = sanitizeShortText(raw.optionB, 160);
      if (!optionA || !optionB) continue;
      const normKey = normalizeQuizPromptText(`${optionA} | ${optionB}`);
      if (!normKey || seenKeys.has(normKey)) continue;
      seenKeys.add(normKey);

      const cat =
        raw.category === 'funny' || raw.category === 'dilemma' || raw.category === 'hangout'
          ? raw.category
          : 'dilemma';
      out.push({ id, optionA, optionB, category: cat });
    } else if (gameId === 'meen-feena') {
      const text = sanitizeShortText(raw.text, 180);
      if (!text) continue;
      const normKey = normalizeQuizPromptText(text);
      if (!normKey || seenKeys.has(normKey)) continue;
      seenKeys.add(normKey);

      const cat =
        raw.category === 'funny' || raw.category === 'bold' || raw.category === 'friends'
          ? raw.category
          : 'funny';
      out.push({ id, text, category: cat });
    } else if (gameId === 'mazad') {
      const title = sanitizeShortText(raw.title, 140);
      const hint = sanitizeShortText(raw.hint, 140);
      const validSamples = Array.isArray(raw.validSamples)
        ? raw.validSamples.map((s) => sanitizeShortText(s, 60)).filter(Boolean)
        : [];
      if (!title || validSamples.length < 5) continue;
      const normKey = normalizeQuizPromptText(title);
      if (!normKey || seenKeys.has(normKey)) continue;
      seenKeys.add(normKey);

      const catId = SHARED_CONCRETE_CATS.has(String(raw.categoryId))
        ? String(raw.categoryId)
        : SHARED_CONCRETE_CATS.has(fallbackCategory)
          ? fallbackCategory
          : 'culture-oddities';
      const minBid = Math.max(2, Math.min(6, Math.round(Number(raw.minBid) || 3)));
      const maxBid = Math.max(minBid + 4, Math.min(18, Math.round(Number(raw.maxBid) || 12)));
      out.push({
        id,
        categoryId: catId,
        category: SHARED_CAT_LABELS[catId] ?? 'الثقافة العامة والغرائب',
        title,
        hint: hint || 'اذكر أمثلة صحيحة ومتنوعة',
        minBid,
        maxBid,
        validSamples: validSamples.slice(0, 16),
      });
    } else if (gameId === 'flags') {
      const code = sanitizeShortText(raw.code, 6).toLowerCase();
      const nameAr = sanitizeShortText(raw.nameAr, 60);
      const capital = sanitizeShortText(raw.capital, 60);
      const continent = sanitizeShortText(raw.continent, 40);
      const distractors = Array.isArray(raw.distractors)
        ? raw.distractors.map((d) => sanitizeShortText(d, 60)).filter(Boolean)
        : [];
      if (!SUPPORTED_FLAG_CODES.has(code) || !nameAr || !capital || distractors.length !== 3) {
        continue;
      }
      const normName = normalizeQuizPromptText(nameAr);
      if (seenKeys.has(code) || (normName && seenKeys.has(normName))) continue;
      seenKeys.add(code);
      if (normName) seenKeys.add(normName);

      const acceptedAliases = Array.isArray(raw.acceptedAliases)
        ? raw.acceptedAliases.map((a) => sanitizeShortText(a, 60)).filter(Boolean).slice(0, 5)
        : [];
      out.push({
        id,
        code,
        nameAr,
        acceptedAliases,
        region: raw.region === 'arab' ? 'arab' : 'world',
        continent: continent || 'العالم',
        capital,
        difficulty:
          raw.difficulty === 'easy' || raw.difficulty === 'hard' ? raw.difficulty : 'medium',
        fact: sanitizeShortText(raw.fact, 200),
        distractors,
      });
    }
  }

  return out;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/quiz/generate', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const gameId = sanitizeShortText(body.gameId, 40);
    const category = sanitizeShortText(body.category, 40) || 'mixed';

    try {
      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        console.warn('[api/quiz/generate] GEMINI_API_KEY is not configured; falling back to local bank.');
        res.status(503).json({
          ok: false,
          fallback: true,
          code: 'NO_API_KEY',
          error: 'GEMINI_API_KEY is not configured',
        });
        return;
      }

      if (!SUPPORTED_GAMES.has(gameId)) {
        res.status(400).json({
          ok: false,
          fallback: true,
          code: 'UNSUPPORTED_GAME',
          error: 'Unsupported gameId',
        });
        return;
      }

      const count = Math.max(1, Math.min(25, Math.round(Number(body.count) || 10)));
      const answerMode = sanitizeShortText(body.answerMode, 20) || 'mixed';
      const excludePrompts = Array.isArray(body.excludePrompts)
        ? body.excludePrompts
            .map((item) => sanitizeShortText(item, 140))
            .filter(Boolean)
            .slice(-120)
        : [];

      const requestCount =
        excludePrompts.length > 0
          ? Math.min(25, count + Math.min(6, Math.max(2, Math.ceil(count * 0.4))))
          : count;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = buildPromptForGame(gameId, requestCount, category, answerMode, excludePrompts);
      const schema = getSchemaForGame(gameId);
      const systemInstruction =
        'You are a careful Arabic trivia & party-game editor. Produce factually accurate, culturally appropriate, engaging Modern Standard Arabic content (plus natural Egyptian/Gulf idioms ONLY for proverbs). Never output duplicates or markdown, only strictly valid JSON matching the schema.';

      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastErr: unknown = null;

      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: schema,
            },
          });
          break;
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isRetryable = /\b(429|500|502|503|504)\b|timeout|network|ECONNRESET|ETIMEDOUT/i.test(msg);
          console.error('[api/quiz/generate] Gemini API error:', {
            gameId,
            category,
            attempt,
            message: msg,
          });
          if (!isRetryable || attempt === 2) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
        }
      }

      if (!response) {
        throw lastErr ?? new Error('No response from Gemini API');
      }

      const text = response.text;
      if (!text) {
        console.warn('[api/quiz/generate] Empty AI response; falling back to local bank.', {
          gameId,
          category,
        });
        res.status(502).json({
          ok: false,
          fallback: true,
          code: 'AI_EMPTY_RESPONSE',
          error: 'Empty AI response',
        });
        return;
      }

      const parsed = JSON.parse(text) as { items?: unknown[] };
      const rawItems = Array.isArray(parsed?.items) ? parsed.items : [];
      const items = validateAndFormatItems(gameId, rawItems, category, excludePrompts).slice(0, count);

      if (items.length === 0) {
        console.warn('[api/quiz/generate] No valid AI items produced; falling back to local bank.', {
          gameId,
          category,
          rawCount: rawItems.length,
        });
        res.status(502).json({
          ok: false,
          fallback: true,
          code: 'AI_INVALID_ITEMS',
          error: 'No valid AI items produced',
        });
        return;
      }

      console.info(`[api/quiz/generate] Generated ${items.length} items for ${gameId} (${category})`);
      res.json({ ok: true, items });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI generation failed';
      console.error('[api/quiz/generate] Fallback triggered:', {
        gameId,
        category,
        message,
      });
      res.status(502).json({
        ok: false,
        fallback: true,
        code: 'AI_REQUEST_FAILED',
        error: message,
      });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lametna server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
