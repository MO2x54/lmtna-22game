import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  Clock,
  Copy,
  Crown,
  Hash,
  Info,
  Layers,
  Link2,
  Moon,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAvatarById } from '../data/avatars';
import {
  BARA_CATEGORIES,
  BARA_DURATION_OPTIONS,
  DEFAULT_BARA_SETTINGS,
  getBaraCategoryLabel,
} from '../data/baraWords';
import {
  DEFAULT_DRAW_SETTINGS,
  DRAW_CATEGORIES,
  DRAW_DURATION_OPTIONS,
  DRAW_ROUNDS_OPTIONS,
  getDrawCategoryLabel,
} from '../data/drawWords';
import { GAMES, getGameById } from '../data/games';
import {
  DEFAULT_MEEN_SETTINGS,
  getMeenCategoryLabel,
  MEEN_CATEGORIES,
  MEEN_ROUNDS_OPTIONS,
} from '../data/meenQuestions';
import {
  DEFAULT_TELEPHONE_SETTINGS,
  TELEPHONE_DRAW_DURATION_OPTIONS,
  TELEPHONE_ROUNDS_OPTIONS,
  TELEPHONE_WRITE_DURATION_OPTIONS,
} from '../data/telephonePrompts';
import {
  DEFAULT_WYR_SETTINGS,
  getWyrCategoryLabel,
  WYR_CATEGORIES,
} from '../data/wyrQuestions';
import {
  BUILTIN_LETTER_CATEGORIES,
  DEFAULT_LETTER_SETTINGS,
  getPresetCategories,
  LETTER_PRESET_PACKS,
} from '../data/letterCategories';
import {
  DEFAULT_SNAKES_SETTINGS,
  SNAKES_SPEED_OPTIONS,
} from '../data/snakesLaddersBoard';
import {
  BANK_MAX_TURNS_OPTIONS,
  BANK_STARTING_CASH_OPTIONS,
  DEFAULT_BANK_SETTINGS,
} from '../data/bankBoard';
import { BANK_MIN_PLAYERS } from '../lib/bankEngine';
import { BARA_MIN_PLAYERS } from '../lib/baraEngine';
import {
  BOT_DIFFICULTY_OPTIONS,
  getBotDifficultyLabel,
} from '../lib/botEngine';
import { CODENAMES_MIN_PLAYERS } from '../lib/codenamesEngine';
import {
  DEFAULT_DOMINO_SETTINGS,
  DOMINO_MIN_PLAYERS,
  DOMINO_TARGET_SCORE_OPTIONS,
} from '../lib/dominoEngine';
import { DRAW_MIN_PLAYERS } from '../lib/drawEngine';
import { LETTER_MIN_PLAYERS } from '../lib/letterEngine';
import { LUDO_MIN_PLAYERS } from '../lib/ludoEngine';
import { MEEN_MIN_PLAYERS } from '../lib/meenEngine';
import { SHAYEB_MIN_PLAYERS } from '../lib/shayebEngine';
import { SNAKES_MIN_PLAYERS } from '../lib/snakesLaddersEngine';
import {
  DEFAULT_SPADES_SETTINGS,
  SPADES_MIN_PLAYERS,
  SPADES_TARGET_SCORE_OPTIONS,
} from '../lib/spadesEngine';
import { DEFAULT_IKHDAAHOM_SETTINGS } from '../data/ikhdaahomQuestions';
import { IKHDAAHOM_MIN_PLAYERS } from '../lib/ikhdaahomEngine';
import {
  computeMafiaRoleCounts,
  DEFAULT_MAFIA_SETTINGS,
  MAFIA_DAY_DURATION_OPTIONS,
  MAFIA_MAX_PLAYERS,
  MAFIA_MIN_PLAYERS,
  MAFIA_NIGHT_DURATION_OPTIONS,
} from '../lib/mafiaEngine';
import { DEFAULT_MEEN_ELAQRAB_SETTINGS } from '../data/meenElaqrabQuestions';
import {
  MEEN_ELAQRAB_MAX_PLAYERS,
  MEEN_ELAQRAB_MIN_PLAYERS,
} from '../lib/meenElaqrabEngine';
import {
  DEFAULT_WHO_AM_I_SETTINGS,
  getWhoAmICategoryLabel,
  WHO_AM_I_CATEGORIES,
} from '../data/whoAmICharacters';
import {
  getSharedQuizCategoryLabel,
  SHARED_QUIZ_CATEGORIES,
} from '../data/quizCategories';
import { DEFAULT_MAZAD_SETTINGS } from '../data/mazadPrompts';
import {
  DEFAULT_BUZZER_SETTINGS,
  DEFAULT_TRIVIA_SETTINGS,
} from '../data/triviaQuestions';
import { BUZZER_MIN_PLAYERS } from '../lib/buzzerEngine';
import { MAZAD_MIN_PLAYERS, MAZAD_PROOF_DURATION_SEC } from '../lib/mazadEngine';
import { TRIVIA_MIN_PLAYERS } from '../lib/triviaEngine';
import { WHO_AM_I_MIN_PLAYERS } from '../lib/whoAmIEngine';
import { TELEPHONE_MIN_PLAYERS } from '../lib/telephoneEngine';
import { WYR_MIN_PLAYERS } from '../lib/wyrEngine';
import { sound } from '../lib/sound';
import { QuizRoundSettingsPanel } from './QuizRoundSettingsPanel';
import type {
  BankMaxTurnsOption,
  BankSettings,
  BankStartingCashOption,
  BaraCategoryId,
  BaraDurationMinutes,
  BaraSettings,
  BotDifficulty,
  BuzzerAnswerDurationOption,
  BuzzerRoundsOption,
  BuzzerSettings,
  ConnectionMode,
  DominoSettings,
  DominoTargetScoreOption,
  DrawCategoryId,
  DrawDurationOption,
  DrawRoundsOption,
  DrawSettings,
  GameId,
  IkhdaahomBluffDurationOption,
  IkhdaahomRoundsOption,
  IkhdaahomSettings,
  IkhdaahomVoteDurationOption,
  LetterCategory,
  LetterDurationOption,
  LetterPresetPackId,
  LetterRoundsOption,
  LetterSettings,
  MafiaDayDurationOption,
  MafiaNightDurationOption,
  MafiaSettings,
  MazadRoundsOption,
  MazadSettings,
  MeenCategoryId,
  MeenElaqrabDurationOption,
  MeenElaqrabRoundsOption,
  MeenElaqrabSettings,
  MeenRoundsOption,
  MeenSettings,
  Player,
  RoomState,
  SharedQuizCategoryId,
  SnakesLaddersSettings,
  SnakesLaddersSpeed,
  SpadesSettings,
  SpadesTargetScoreOption,
  TelephoneDrawDurationOption,
  TelephoneRoundsOption,
  TelephoneSettings,
  TelephoneWriteDurationOption,
  TriviaDurationOption,
  TriviaRoundsOption,
  TriviaSettings,
  WhoAmICategoryId,
  WhoAmIDurationOption,
  WhoAmIRoundsOption,
  WhoAmISettings,
  WyrCategoryId,
  WyrDurationOption,
  WyrRoundsOption,
  WyrSettings,
} from '../types/game';
import { GameArtwork } from './GameArtwork';
import { WyrCustomQuestionForm } from './wyr/WyrCustomQuestionForm';

interface LobbyScreenProps {
  room: RoomState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  mode: ConnectionMode;
  error: string | null;
  onSelectGame: (gameId: GameId) => void;
  onOpenGameGuide: (gameId: GameId) => void;
  onUpdateBaraSettings: (settings: BaraSettings) => void;
  onUpdateMeenSettings: (settings: MeenSettings) => void;
  onUpdateDrawSettings: (settings: DrawSettings) => void;
  onUpdateTelephoneSettings: (settings: TelephoneSettings) => void;
  onUpdateWyrSettings: (settings: WyrSettings) => void;
  onUpdateLetterSettings: (settings: LetterSettings) => void;
  onUpdateSnakesSettings: (settings: SnakesLaddersSettings) => void;
  onUpdateBankSettings: (settings: BankSettings) => void;
  onUpdateDominoSettings: (settings: DominoSettings) => void;
  onUpdateSpadesSettings: (settings: SpadesSettings) => void;
  onUpdateIkhdaahomSettings: (settings: IkhdaahomSettings) => void;
  onUpdateMafiaSettings: (settings: MafiaSettings) => void;
  onUpdateMeenElaqrabSettings: (settings: MeenElaqrabSettings) => void;
  onUpdateWhoAmISettings: (settings: WhoAmISettings) => void;
  onUpdateMazadSettings: (settings: MazadSettings) => void;
  onUpdateTriviaSettings: (settings: TriviaSettings) => void;
  onUpdateBuzzerSettings: (settings: BuzzerSettings) => void;
  onAddCustomWyrQuestion: (optionA: string, optionB: string) => Promise<boolean>;
  onStartGame: () => void;
  onKickPlayer: (targetPlayerId: string) => void;
  onAddBot: (difficulty: BotDifficulty) => Promise<void> | void;
  onAddDemoPlayer?: () => void;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}

export function LobbyScreen({
  room,
  players,
  currentPlayerId,
  isHost,
  mode,
  error,
  onSelectGame,
  onOpenGameGuide,
  onUpdateBaraSettings,
  onUpdateMeenSettings,
  onUpdateDrawSettings,
  onUpdateTelephoneSettings,
  onUpdateWyrSettings,
  onUpdateLetterSettings,
  onUpdateSnakesSettings,
  onUpdateBankSettings,
  onUpdateDominoSettings,
  onUpdateSpadesSettings,
  onUpdateIkhdaahomSettings,
  onUpdateMafiaSettings,
  onUpdateMeenElaqrabSettings,
  onUpdateWhoAmISettings,
  onUpdateMazadSettings,
  onUpdateTriviaSettings,
  onUpdateBuzzerSettings,
  onAddCustomWyrQuestion,
  onStartGame,
  onKickPlayer,
  onAddBot,
  onAddDemoPlayer,
}: LobbyScreenProps) {
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [selectedBotDifficulty, setSelectedBotDifficulty] =
    useState<BotDifficulty>('medium');
  const [isAddingBot, setIsAddingBot] = useState(false);
  const [customLetterCategoryInput, setCustomLetterCategoryInput] = useState('');

  const selectedGame = getGameById(room.selectedGameId);
  const baraSettings: BaraSettings = room.baraSettings ?? DEFAULT_BARA_SETTINGS;
  const meenSettings: MeenSettings = room.meenSettings ?? DEFAULT_MEEN_SETTINGS;
  const drawSettings: DrawSettings = room.drawSettings ?? DEFAULT_DRAW_SETTINGS;
  const telephoneSettings: TelephoneSettings =
    room.telephoneSettings ?? DEFAULT_TELEPHONE_SETTINGS;
  const wyrSettings: WyrSettings = room.wyrSettings ?? DEFAULT_WYR_SETTINGS;
  const letterSettings: LetterSettings = room.letterSettings ?? DEFAULT_LETTER_SETTINGS;
  const snakesSettings: SnakesLaddersSettings =
    room.snakesSettings ?? DEFAULT_SNAKES_SETTINGS;
  const bankSettings: BankSettings = room.bankSettings ?? DEFAULT_BANK_SETTINGS;
  const dominoSettings: DominoSettings =
    room.dominoSettings ?? DEFAULT_DOMINO_SETTINGS;
  const spadesSettings: SpadesSettings =
    room.spadesSettings ?? DEFAULT_SPADES_SETTINGS;
  const ikhdaahomSettings: IkhdaahomSettings =
    room.ikhdaahomSettings ?? DEFAULT_IKHDAAHOM_SETTINGS;
  const mafiaSettings: MafiaSettings =
    room.mafiaSettings ?? DEFAULT_MAFIA_SETTINGS;
  const meenElaqrabSettings: MeenElaqrabSettings =
    room.meenElaqrabSettings ?? DEFAULT_MEEN_ELAQRAB_SETTINGS;
  const whoAmISettings: WhoAmISettings =
    room.whoAmISettings ?? DEFAULT_WHO_AM_I_SETTINGS;
  const mazadSettings: MazadSettings =
    room.mazadSettings ?? DEFAULT_MAZAD_SETTINGS;
  const triviaSettings: TriviaSettings =
    room.triviaSettings ?? DEFAULT_TRIVIA_SETTINGS;
  const buzzerSettings: BuzzerSettings =
    room.buzzerSettings ?? DEFAULT_BUZZER_SETTINGS;
  const isBaraSelected = room.selectedGameId === 'bara-elsalfa';
  const isMeenSelected = room.selectedGameId === 'meen-feena';
  const isCodenamesSelected = room.selectedGameId === 'codenames';
  const isDrawSelected = room.selectedGameId === 'draw-guess';
  const isTelephoneSelected = room.selectedGameId === 'telephone';
  const isWyrSelected = room.selectedGameId === 'would-you-rather';
  const isLetterSelected = room.selectedGameId === 'letter-challenge';
  const isSnakesSelected = room.selectedGameId === 'snakes-ladders';
  const isBankSelected = room.selectedGameId === 'bank-alhaz';
  const isLudoSelected = room.selectedGameId === 'ludo';
  const isDominoSelected = room.selectedGameId === 'domino';
  const isShayebSelected = room.selectedGameId === 'shayeb';
  const isSpadesSelected = room.selectedGameId === 'spades';
  const isIkhdaahomSelected = room.selectedGameId === 'ikhdaahom';
  const isMafiaSelected = room.selectedGameId === 'mafia';
  const isMeenElaqrabSelected = room.selectedGameId === 'meen-elaqrab';
  const isWhoAmISelected = room.selectedGameId === 'who-am-i';
  const isMazadSelected = room.selectedGameId === 'mazad';
  const isTriviaSelected = room.selectedGameId === 'trivia';
  const isBuzzerSelected = room.selectedGameId === 'buzzer';
  const requiredMinPlayers = isBaraSelected
    ? BARA_MIN_PLAYERS
    : isMeenSelected
      ? MEEN_MIN_PLAYERS
      : isCodenamesSelected
        ? CODENAMES_MIN_PLAYERS
        : isDrawSelected
          ? DRAW_MIN_PLAYERS
          : isTelephoneSelected
            ? TELEPHONE_MIN_PLAYERS
            : isWyrSelected
              ? WYR_MIN_PLAYERS
              : isLetterSelected
                ? LETTER_MIN_PLAYERS
                : isSnakesSelected
                  ? SNAKES_MIN_PLAYERS
                  : isBankSelected
                    ? BANK_MIN_PLAYERS
                    : isLudoSelected
                      ? LUDO_MIN_PLAYERS
                      : isDominoSelected
                        ? DOMINO_MIN_PLAYERS
                        : isShayebSelected
                          ? SHAYEB_MIN_PLAYERS
                          : isSpadesSelected
                            ? SPADES_MIN_PLAYERS
                            : isIkhdaahomSelected
                              ? IKHDAAHOM_MIN_PLAYERS
                              : isMafiaSelected
                                ? MAFIA_MIN_PLAYERS
                                : isMeenElaqrabSelected
                                  ? MEEN_ELAQRAB_MIN_PLAYERS
                                  : isWhoAmISelected
                                    ? WHO_AM_I_MIN_PLAYERS
                                    : isMazadSelected
                                      ? MAZAD_MIN_PLAYERS
                                      : isTriviaSelected
                                        ? TRIVIA_MIN_PLAYERS
                                        : isBuzzerSelected
                                          ? BUZZER_MIN_PLAYERS
                                          : 1;
  const needsMorePlayers =
    (isBaraSelected ||
      isMeenSelected ||
      isCodenamesSelected ||
      isDrawSelected ||
      isTelephoneSelected ||
      isWyrSelected ||
      isLetterSelected ||
      isSnakesSelected ||
      isBankSelected ||
      isLudoSelected ||
      isDominoSelected ||
      isShayebSelected ||
      isSpadesSelected ||
      isIkhdaahomSelected ||
      isMafiaSelected ||
      isMeenElaqrabSelected ||
      isWhoAmISelected ||
      isMazadSelected ||
      isTriviaSelected ||
      isBuzzerSelected) &&
    players.length < requiredMinPlayers;

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(room.code);
    if (ok) {
      sound.copy();
      setCopiedType('code');
      window.setTimeout(() => setCopiedType((cur) => (cur === 'code' ? null : cur)), 2000);
    }
  };

  const isPrivateDevPreview =
    typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-');

  const handleCopyInviteLink = async () => {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = `room=${room.code}`;
    const ok = await copyToClipboard(url.toString());
    if (ok) {
      sound.copy();
      setCopiedType('link');
      window.setTimeout(() => setCopiedType((cur) => (cur === 'link' ? null : cur)), 2000);
    }
  };

  const handleCategoryChange = (category: BaraCategoryId) => {
    if (!isHost) return;
    onUpdateBaraSettings({ ...baraSettings, category });
  };

  const handleDurationChange = (discussionMinutes: BaraDurationMinutes) => {
    if (!isHost) return;
    onUpdateBaraSettings({ ...baraSettings, discussionMinutes });
  };

  const handleMeenCategoryChange = (category: MeenCategoryId) => {
    if (!isHost) return;
    onUpdateMeenSettings({ ...meenSettings, category });
  };

  const handleMeenRoundsChange = (totalRounds: MeenRoundsOption) => {
    if (!isHost) return;
    onUpdateMeenSettings({ ...meenSettings, totalRounds });
  };

  const handleDrawCategoryChange = (category: DrawCategoryId) => {
    if (!isHost) return;
    onUpdateDrawSettings({ ...drawSettings, category });
  };

  const handleDrawRoundsChange = (roundsPerPlayer: DrawRoundsOption) => {
    if (!isHost) return;
    onUpdateDrawSettings({ ...drawSettings, roundsPerPlayer });
  };

  const handleDrawDurationChange = (drawDurationSec: DrawDurationOption) => {
    if (!isHost) return;
    onUpdateDrawSettings({ ...drawSettings, drawDurationSec });
  };

  const handleTelephoneRoundsChange = (totalRounds: TelephoneRoundsOption) => {
    if (!isHost) return;
    onUpdateTelephoneSettings({ ...telephoneSettings, totalRounds });
  };

  const handleTelephoneWriteDurationChange = (
    writeDurationSec: TelephoneWriteDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateTelephoneSettings({ ...telephoneSettings, writeDurationSec });
  };

  const handleTelephoneDrawDurationChange = (
    drawDurationSec: TelephoneDrawDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateTelephoneSettings({ ...telephoneSettings, drawDurationSec });
  };

  const handleWyrCategoryChange = (category: WyrCategoryId) => {
    if (!isHost) return;
    onUpdateWyrSettings({ ...wyrSettings, category });
  };

  const handleWyrRoundsChange = (totalRounds: WyrRoundsOption) => {
    if (!isHost) return;
    onUpdateWyrSettings({ ...wyrSettings, totalRounds });
  };

  const handleWyrDurationChange = (votingDurationSec: WyrDurationOption) => {
    if (!isHost) return;
    onUpdateWyrSettings({ ...wyrSettings, votingDurationSec });
  };

  const handleWyrSpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateWyrSettings({ ...wyrSettings, speedBonus });
  };

  const handleLetterRoundsChange = (totalRounds: LetterRoundsOption) => {
    if (!isHost) return;
    onUpdateLetterSettings({ ...letterSettings, totalRounds });
  };

  const handleLetterDurationChange = (durationSec: LetterDurationOption) => {
    if (!isHost) return;
    onUpdateLetterSettings({ ...letterSettings, durationSec });
  };

  const handleLetterSpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateLetterSettings({ ...letterSettings, speedBonus });
  };

  const handleLetterPackSelect = (packId: LetterPresetPackId) => {
    if (!isHost) return;
    onUpdateLetterSettings({
      ...letterSettings,
      categories: getPresetCategories(packId),
    });
  };

  const handleToggleLetterBuiltinCategory = (cat: LetterCategory) => {
    if (!isHost) return;
    const exists = letterSettings.categories.some((c) => c.id === cat.id);
    if (exists) {
      if (letterSettings.categories.length <= 3) return;
      onUpdateLetterSettings({
        ...letterSettings,
        categories: letterSettings.categories.filter((c) => c.id !== cat.id),
      });
    } else {
      if (letterSettings.categories.length >= 8) return;
      onUpdateLetterSettings({
        ...letterSettings,
        categories: [...letterSettings.categories, cat],
      });
    }
  };

  const handleAddCustomLetterCategory = () => {
    if (!isHost) return;
    const label = customLetterCategoryInput.trim().slice(0, 22);
    if (label.length < 2 || letterSettings.categories.length >= 8) return;
    const alreadyExists = letterSettings.categories.some((c) => c.label === label);
    if (alreadyExists) {
      setCustomLetterCategoryInput('');
      return;
    }
    const customCat: LetterCategory = {
      id: `custom_${Date.now().toString(36)}`,
      label,
      isCustom: true,
    };
    onUpdateLetterSettings({
      ...letterSettings,
      categories: [...letterSettings.categories, customCat],
    });
    setCustomLetterCategoryInput('');
  };

  const handleRemoveCustomLetterCategory = (catId: string) => {
    if (!isHost || letterSettings.categories.length <= 3) return;
    onUpdateLetterSettings({
      ...letterSettings,
      categories: letterSettings.categories.filter((c) => c.id !== catId),
    });
  };

  const handleSnakesSpeedChange = (speed: SnakesLaddersSpeed) => {
    if (!isHost) return;
    onUpdateSnakesSettings({ ...snakesSettings, speed });
  };

  const handleSnakesExactFinishChange = (exactFinish: boolean) => {
    if (!isHost) return;
    onUpdateSnakesSettings({ ...snakesSettings, exactFinish });
  };

  const handleBankStartingCashChange = (startingCash: BankStartingCashOption) => {
    if (!isHost) return;
    onUpdateBankSettings({ ...bankSettings, startingCash });
  };

  const handleBankMaxTurnsChange = (maxTurns: BankMaxTurnsOption) => {
    if (!isHost) return;
    onUpdateBankSettings({ ...bankSettings, maxTurns });
  };

  const handleDominoTargetScoreChange = (targetScore: DominoTargetScoreOption) => {
    if (!isHost) return;
    onUpdateDominoSettings({ ...dominoSettings, targetScore });
  };

  const handleDominoPartnerModeChange = (partnerMode: boolean) => {
    if (!isHost) return;
    onUpdateDominoSettings({ ...dominoSettings, partnerMode });
  };

  const handleSpadesTargetScoreChange = (targetScore: SpadesTargetScoreOption) => {
    if (!isHost) return;
    onUpdateSpadesSettings({ ...spadesSettings, targetScore });
  };

  const handleIkhdaahomCategoryChange = (category: SharedQuizCategoryId) => {
    if (!isHost) return;
    onUpdateIkhdaahomSettings({ ...ikhdaahomSettings, category });
  };

  const handleIkhdaahomRoundsChange = (totalRounds: IkhdaahomRoundsOption) => {
    if (!isHost) return;
    onUpdateIkhdaahomSettings({ ...ikhdaahomSettings, totalRounds });
  };

  const handleIkhdaahomBluffDurationChange = (
    bluffDurationSec: IkhdaahomBluffDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateIkhdaahomSettings({ ...ikhdaahomSettings, bluffDurationSec });
  };

  const handleIkhdaahomVoteDurationChange = (
    voteDurationSec: IkhdaahomVoteDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateIkhdaahomSettings({ ...ikhdaahomSettings, voteDurationSec });
  };

  const handleIkhdaahomSpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateIkhdaahomSettings({ ...ikhdaahomSettings, speedBonus });
  };

  const handleMafiaNightDurationChange = (
    nightDurationSec: MafiaNightDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateMafiaSettings({ ...mafiaSettings, nightDurationSec });
  };

  const handleMafiaDayDurationChange = (
    dayDurationSec: MafiaDayDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateMafiaSettings({ ...mafiaSettings, dayDurationSec });
  };

  const handleMafiaSelfHealToggle = (doctorCanSelfHeal: boolean) => {
    if (!isHost) return;
    onUpdateMafiaSettings({ ...mafiaSettings, doctorCanSelfHeal });
  };

  const handleMeenElaqrabCategoryChange = (category: SharedQuizCategoryId) => {
    if (!isHost) return;
    onUpdateMeenElaqrabSettings({ ...meenElaqrabSettings, category });
  };

  const handleMeenElaqrabRoundsChange = (totalRounds: MeenElaqrabRoundsOption) => {
    if (!isHost) return;
    onUpdateMeenElaqrabSettings({ ...meenElaqrabSettings, totalRounds });
  };

  const handleMeenElaqrabDurationChange = (
    guessDurationSec: MeenElaqrabDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateMeenElaqrabSettings({ ...meenElaqrabSettings, guessDurationSec });
  };

  const handleMeenElaqrabSpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateMeenElaqrabSettings({ ...meenElaqrabSettings, speedBonus });
  };

  const handleWhoAmICategoryChange = (category: WhoAmICategoryId) => {
    if (!isHost) return;
    onUpdateWhoAmISettings({ ...whoAmISettings, category });
  };

  const handleWhoAmIRoundsChange = (roundsPerPlayer: WhoAmIRoundsOption) => {
    if (!isHost) return;
    onUpdateWhoAmISettings({ ...whoAmISettings, roundsPerPlayer });
  };

  const handleWhoAmISpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateWhoAmISettings({ ...whoAmISettings, speedBonus });
  };

  const handleMazadCategoryChange = (category: SharedQuizCategoryId) => {
    if (!isHost) return;
    onUpdateMazadSettings({ ...mazadSettings, category });
  };

  const handleMazadRoundsChange = (totalRounds: MazadRoundsOption) => {
    if (!isHost) return;
    onUpdateMazadSettings({ ...mazadSettings, totalRounds });
  };

  const handleMazadProofDurationChange = (proofDurationSec: number) => {
    if (!isHost) return;
    onUpdateMazadSettings({ ...mazadSettings, proofDurationSec });
  };

  const handleMazadSpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateMazadSettings({ ...mazadSettings, speedBonus });
  };

  const handleTriviaCategoryChange = (category: SharedQuizCategoryId) => {
    if (!isHost) return;
    onUpdateTriviaSettings({ ...triviaSettings, category });
  };

  const handleTriviaRoundsChange = (totalRounds: TriviaRoundsOption) => {
    if (!isHost) return;
    onUpdateTriviaSettings({ ...triviaSettings, totalRounds });
  };

  const handleTriviaDurationChange = (questionDurationSec: TriviaDurationOption) => {
    if (!isHost) return;
    onUpdateTriviaSettings({ ...triviaSettings, questionDurationSec });
  };

  const handleTriviaSpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateTriviaSettings({ ...triviaSettings, speedBonus });
  };

  const handleBuzzerCategoryChange = (category: SharedQuizCategoryId) => {
    if (!isHost) return;
    onUpdateBuzzerSettings({ ...buzzerSettings, category });
  };

  const handleBuzzerRoundsChange = (totalRounds: BuzzerRoundsOption) => {
    if (!isHost) return;
    onUpdateBuzzerSettings({ ...buzzerSettings, totalRounds });
  };

  const handleBuzzerDurationChange = (
    answerDurationSec: BuzzerAnswerDurationOption,
  ) => {
    if (!isHost) return;
    onUpdateBuzzerSettings({ ...buzzerSettings, answerDurationSec });
  };

  const handleBuzzerSpeedBonusChange = (speedBonus: boolean) => {
    if (!isHost) return;
    onUpdateBuzzerSettings({ ...buzzerSettings, speedBonus });
  };

  const handleWhoAmIDurationChange = (turnDurationSec: WhoAmIDurationOption) => {
    if (!isHost) return;
    onUpdateWhoAmISettings({ ...whoAmISettings, turnDurationSec });
  };

  const handleAddBotClick = async () => {
    if (!isHost || players.length >= MEEN_ELAQRAB_MAX_PLAYERS || isAddingBot) return;
    setIsAddingBot(true);
    try {
      await onAddBot(selectedBotDifficulty);
    } finally {
      setIsAddingBot(false);
    }
  };

  const handleFillBotsForGame = async () => {
    if (!isHost || isAddingBot) return;
    const targetCount =
      isCodenamesSelected || isLudoSelected || isDominoSelected || isSpadesSelected
        ? 4
        : Math.max(requiredMinPlayers, 3);
    const needed = Math.min(
      MEEN_ELAQRAB_MAX_PLAYERS - players.length,
      Math.max(0, targetCount - players.length),
    );
    if (needed <= 0) return;
    setIsAddingBot(true);
    try {
      for (let i = 0; i < needed; i++) {
        await onAddBot(selectedBotDifficulty);
      }
    } finally {
      setIsAddingBot(false);
    }
  };

  const selectedDifficultyOption =
    BOT_DIFFICULTY_OPTIONS.find((opt) => opt.id === selectedBotDifficulty) ??
    BOT_DIFFICULTY_OPTIONS[1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6 sm:space-y-8"
    >
      {/* Top Room Code Banner */}
      <section
        aria-label="معلومات الغرفة ومشاركتها"
        className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
      >
        <div className="space-y-1.5">
          <p className="text-sm text-slate-400 font-medium">كود الغرفة</p>
          <div className="flex items-baseline gap-4 flex-wrap">
            <span
              dir="ltr"
              className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.28em] text-amber-300 tabular-nums select-all"
            >
              {room.code}
            </span>
            <span className="text-xs sm:text-sm text-slate-400">
              شارك الكود أو الرابط مع أصحابك للانضمام
            </span>
          </div>
          {isPrivateDevPreview && (
            <p className="text-xs text-amber-300/85 leading-relaxed">
              ملاحظة: رابط المعاينة الحالي (<span dir="ltr" className="font-mono">ais-dev</span>)
              خاص بحسابك فقط — لفتح الرابط على أجهزة أصدقائك، انشر التطبيق أولاً عبر زر Share / Deploy.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleCopyCode}
            className="min-h-[46px] px-4 rounded-2xl bg-[#0E1525] border border-white/10 hover:border-amber-400/40 text-slate-100 text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {copiedType === 'code' ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">تم نسخ الكود</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-amber-400" />
                <span>نسخ الكود</span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleCopyInviteLink}
            className="min-h-[46px] px-4 rounded-2xl bg-amber-400/15 border border-amber-400/35 hover:bg-amber-400/25 text-amber-200 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {copiedType === 'link' ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">تم نسخ الرابط</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4 text-amber-300" />
                <span>نسخ رابط الدعوة</span>
              </>
            )}
          </motion.button>
        </div>
      </section>

      {/* Main 2-Column Lobby Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Players + Play With Bot Column */}
        <div className="lg:col-span-4 space-y-5">
          <section
            aria-label="قائمة اللاعبين في الغرفة"
            className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" />
                <span>اللاعبون</span>
              </h2>
              <span className="text-sm text-slate-400 font-medium tabular-nums">
                {players.length} / {MEEN_ELAQRAB_MAX_PLAYERS}
              </span>
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {players.map((player) => {
                const avatar = getAvatarById(player.avatarId);
                const playerIsHost = player.id === room.hostId;
                const isSelf = player.id === currentPlayerId;
                const isBot = Boolean(player.isBot);
                const totalScore = room.scores?.[player.id] ?? 0;

                const botLevelColor =
                  player.botDifficulty === 'hard'
                    ? 'text-emerald-300'
                    : player.botDifficulty === 'easy'
                      ? 'text-sky-300'
                      : 'text-amber-300';

                return (
                  <motion.li
                    key={player.id}
                    layout
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.18 }}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`relative w-11 h-11 rounded-2xl ${avatar.bgClass} border border-white/10 flex items-center justify-center text-xl shrink-0 select-none`}
                        aria-hidden="true"
                      >
                        {avatar.emoji}
                        {isBot && (
                          <span className="absolute -bottom-1 -left-1 w-5 h-5 rounded-lg bg-[#0D1321] border border-amber-400/50 flex items-center justify-center text-amber-300">
                            <Bot className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-white text-base truncate">
                            {player.name}
                          </span>
                          {playerIsHost && (
                            <Crown
                              className="w-4 h-4 text-amber-400 shrink-0"
                              aria-label="صاحب الغرفة"
                            />
                          )}
                          {isBot && (
                            <Bot
                              className="w-4 h-4 text-amber-300 shrink-0"
                              aria-label="لاعب بوت"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 tabular-nums flex-wrap">
                          {playerIsHost && <span className="text-amber-300/90">صاحب الغرفة</span>}
                          {playerIsHost && isSelf && <span aria-hidden="true">·</span>}
                          {isSelf && <span>أنت</span>}
                          {isBot && (
                            <span className={`font-semibold ${botLevelColor}`}>
                              بوت · {getBotDifficultyLabel(player.botDifficulty)}
                            </span>
                          )}
                          {!playerIsHost && !isSelf && !isBot && (
                            <span>{player.isDemo ? 'لاعب تجريبي' : 'جاهز للعب'}</span>
                          )}
                          {totalScore > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300">{totalScore} نقطة</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {isHost && !isSelf && (
                      <button
                        type="button"
                        onClick={() => onKickPlayer(player.id)}
                        aria-label={`إزالة ${player.name} من الغرفة`}
                        title={isBot ? 'إزالة البوت من الغرفة' : 'إزالة من الغرفة'}
                        className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </motion.li>
                );
              })}
            </ul>

            {mode === 'local' && onAddDemoPlayer && (
              <div className="pt-4 border-t border-white/[0.07] space-y-2">
                <button
                  type="button"
                  onClick={onAddDemoPlayer}
                  disabled={players.length >= MEEN_ELAQRAB_MAX_PLAYERS}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-[#0E1525] border border-white/10 hover:border-white/20 disabled:opacity-50 text-slate-300 text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-slate-400" />
                  <span>إضافة لاعب تجريبي محلي</span>
                </button>
              </div>
            )}
          </section>

          {/* Dedicated "العب مع بوت" Section */}
          <section
            aria-label="العب مع بوت"
            className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display font-bold text-lg text-white">
                  العب مع بوت
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  بمفردك أو ناقصك عدد؟ أضف بوت يلعب معك واختر مستواه.
                </p>
              </div>
            </div>

            {isHost ? (
              <div className="space-y-3.5">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-300 block">
                    مستوى البوت
                  </span>
                  <div
                    className="grid grid-cols-3 gap-2"
                    role="radiogroup"
                    aria-label="اختيار مستوى البوت"
                  >
                    {BOT_DIFFICULTY_OPTIONS.map((option) => {
                      const active = selectedBotDifficulty === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            sound.click();
                            setSelectedBotDifficulty(option.id);
                          }}
                          className={`min-h-[44px] px-2.5 rounded-2xl text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                            active
                              ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                              : 'bg-[#0E1525] border border-white/[0.08] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {selectedDifficultyOption.shortHint}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={players.length >= MEEN_ELAQRAB_MAX_PLAYERS || isAddingBot}
                  onClick={handleAddBotClick}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-[#0D1321] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-md shadow-amber-500/10 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4 stroke-[2.75]" />
                  <span>أضف بوت ({selectedDifficultyOption.label})</span>
                </motion.button>
              </div>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed pt-1 border-t border-white/[0.06]">
                يمكن لصاحب الغرفة إضافة بوتات بالمستوى المناسب لإكمال عدد اللاعبين في أي وقت.
              </p>
            )}
          </section>
        </div>

        {/* Games Selection + Bara Settings + Start CTA Column */}
        <section aria-label="اختيار اللعبة وإعداداتها" className="lg:col-span-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <h2 className="font-display font-bold text-xl text-white">اختر اللعبة</h2>
            <p className="text-sm text-slate-400">
              {isHost
                ? 'اضغط على أي لعبة لتحديدها للغرفة'
                : 'صاحب الغرفة يختار اللعبة التي ستبدأون بها'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {GAMES.map((game) => {
              const isSelected = game.id === room.selectedGameId;

              return (
                <motion.div
                  key={game.id}
                  role={isHost ? 'button' : undefined}
                  tabIndex={isHost ? 0 : undefined}
                  aria-pressed={isHost ? isSelected : undefined}
                  whileTap={isHost ? { scale: 0.985 } : undefined}
                  onClick={() => isHost && onSelectGame(game.id)}
                  onKeyDown={(e) => {
                    if (isHost && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onSelectGame(game.id);
                    }
                  }}
                  className={`text-right rounded-3xl overflow-hidden flex flex-col transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                    isSelected
                      ? 'bg-[#1A2640] border-2 border-amber-400 shadow-lg shadow-amber-500/10'
                      : 'bg-[#161F33] border border-white/[0.08] hover:border-white/20'
                  } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E1525]">
                    <GameArtwork
                      src={game.imageUrl}
                      alt={`صورة لعبة ${game.title}`}
                      title={game.title}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#161F33] via-transparent to-transparent opacity-80" />

                    {isSelected && (
                      <div className="absolute top-3 left-3 w-9 h-9 rounded-full bg-amber-400 text-[#0D1321] flex items-center justify-center shadow-md">
                        <Check className="w-5 h-5 stroke-[2.75]" />
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 pt-3 flex-1 flex flex-col justify-between gap-3 w-full">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display font-bold text-lg text-white">
                          {game.title}
                        </h3>
                        {isSelected && (
                          <span className="text-xs font-bold text-amber-300 whitespace-nowrap shrink-0">
                            مختارة الآن
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-300/90 leading-relaxed">
                        {game.tagline}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.07]">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 tabular-nums min-w-0">
                        <span className="whitespace-nowrap">
                          {game.minPlayers}–{game.maxPlayers} لاعبين
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="whitespace-nowrap">{game.durationLabel}</span>
                        <span aria-hidden="true" className="hidden sm:inline">·</span>
                        <span className="truncate hidden sm:inline">{game.categoryLabel}</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenGameGuide(game.id);
                        }}
                        aria-label={`تعليمات لعبة ${game.title}`}
                        className="min-h-[32px] px-2.5 rounded-xl bg-[#0E1525] border border-white/10 hover:border-amber-400/50 text-amber-200 hover:text-amber-100 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>كيف تلعب؟</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Bara El Salfa Pre-Game Settings Panel */}
          <AnimatePresence initial={false}>
            {isBaraSelected && (
              <motion.div
                key="bara-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة برا السالفة
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Layers className="w-4 h-4 text-amber-400" />
                    <span>القسم</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار قسم الكلمات"
                    >
                      {BARA_CATEGORIES.map((cat) => {
                        const active = baraSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleCategoryChange(cat.id)}
                            className={`min-h-[46px] px-3.5 py-2.5 rounded-2xl text-right transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="text-sm whitespace-nowrap">{cat.label}</span>
                            {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getBaraCategoryLabel(baraSettings.category)}
                    </p>
                  )}
                </div>

                {/* Discussion Duration Selector */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>مدة النقاش</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار مدة النقاش"
                    >
                      {BARA_DURATION_OPTIONS.map((minutes) => {
                        const active = baraSettings.discussionMinutes === minutes;
                        return (
                          <button
                            key={minutes}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleDurationChange(minutes)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {minutes} دقائق
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {baraSettings.discussionMinutes} دقائق
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Meen Feena Pre-Game Settings Panel */}
          <AnimatePresence initial={false}>
            {isMeenSelected && (
              <motion.div
                key="meen-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة مين فينا؟
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Question Type Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>نوع الأسئلة</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار نوع الأسئلة"
                    >
                      {MEEN_CATEGORIES.map((cat) => {
                        const active = meenSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleMeenCategoryChange(cat.id)}
                            className={`min-h-[46px] px-3.5 py-2.5 rounded-2xl text-right transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="text-sm whitespace-nowrap">{cat.label}</span>
                            {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getMeenCategoryLabel(meenSettings.category)}
                    </p>
                  )}
                </div>

                {/* Rounds Count Selector */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Hash className="w-4 h-4 text-amber-400" />
                    <span>عدد الجولات</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار عدد الجولات"
                    >
                      {MEEN_ROUNDS_OPTIONS.map((rounds) => {
                        const active = meenSettings.totalRounds === rounds;
                        return (
                          <button
                            key={rounds}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleMeenRoundsChange(rounds)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {rounds} جولات
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {meenSettings.totalRounds} جولات
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Draw & Guess Pre-Game Settings Panel */}
          <AnimatePresence initial={false}>
            {isDrawSelected && (
              <motion.div
                key="draw-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة رسم وتخمين
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Layers className="w-4 h-4 text-amber-400" />
                    <span>قسم الكلمات</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار قسم كلمات الرسم"
                    >
                      {DRAW_CATEGORIES.map((cat) => {
                        const active = drawSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleDrawCategoryChange(cat.id)}
                            className={`min-h-[46px] px-3.5 py-2.5 rounded-2xl text-right transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="text-sm whitespace-nowrap">{cat.label}</span>
                            {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getDrawCategoryLabel(drawSettings.category)}
                    </p>
                  )}
                </div>

                {/* Rounds per Player Selector */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Hash className="w-4 h-4 text-amber-400" />
                    <span>عدد الجولات لكل لاعب</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار عدد الجولات لكل لاعب"
                    >
                      {DRAW_ROUNDS_OPTIONS.map((rounds) => {
                        const active = drawSettings.roundsPerPlayer === rounds;
                        const label =
                          rounds === 1
                            ? 'جولة واحدة'
                            : rounds === 2
                              ? 'جولتان'
                              : `${rounds} جولات`;
                        return (
                          <button
                            key={rounds}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleDrawRoundsChange(rounds)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {drawSettings.roundsPerPlayer === 1
                        ? 'جولة واحدة لكل لاعب'
                        : drawSettings.roundsPerPlayer === 2
                          ? 'جولتان لكل لاعب'
                          : `${drawSettings.roundsPerPlayer} جولات لكل لاعب`}
                    </p>
                  )}
                </div>

                {/* Drawing Duration Selector */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>وقت الرسم لكل جولة</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار وقت الرسم لكل جولة"
                    >
                      {DRAW_DURATION_OPTIONS.map((sec) => {
                        const active = drawSettings.drawDurationSec === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleDrawDurationChange(sec)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {sec} ثانية
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {drawSettings.drawDurationSec} ثانية
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Telephone (تليفون قديم) Pre-Game Settings Panel */}
          <AnimatePresence initial={false}>
            {isTelephoneSelected && (
              <motion.div
                key="telephone-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة تليفون قديم
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Rounds Count Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Hash className="w-4 h-4 text-amber-400" />
                    <span>عدد الجولات</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار عدد جولات تليفون قديم"
                    >
                      {TELEPHONE_ROUNDS_OPTIONS.map((rounds) => {
                        const active = telephoneSettings.totalRounds === rounds;
                        const label = rounds === 1 ? 'جولة واحدة' : 'جولتان';
                        return (
                          <button
                            key={rounds}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleTelephoneRoundsChange(rounds)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {telephoneSettings.totalRounds === 1 ? 'جولة واحدة' : 'جولتان'}
                    </p>
                  )}
                </div>

                {/* Write & Guess Duration Selector */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>وقت الكتابة والتخمين</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار وقت الكتابة والتخمين"
                    >
                      {TELEPHONE_WRITE_DURATION_OPTIONS.map((sec) => {
                        const active = telephoneSettings.writeDurationSec === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleTelephoneWriteDurationChange(sec)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {sec} ثانية
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {telephoneSettings.writeDurationSec} ثانية
                    </p>
                  )}
                </div>

                {/* Drawing Duration Selector */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>وقت الرسم لكل مرحلة</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار وقت الرسم في تليفون قديم"
                    >
                      {TELEPHONE_DRAW_DURATION_OPTIONS.map((sec) => {
                        const active = telephoneSettings.drawDurationSec === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleTelephoneDrawDurationChange(sec)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {sec} ثانية
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {telephoneSettings.drawDurationSec} ثانية
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Would You Rather (لو خُيّرت) Pre-Game Settings & Custom Questions Panel */}
          <AnimatePresence initial={false}>
            {isWyrSelected && (
              <motion.div
                key="wyr-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة لو خُيّرت
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء (ويمكنك إضافة أسئلة مخصصة!)
                    </span>
                  )}
                </div>

                {/* Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>طابع الأسئلة</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار طابع أسئلة لو خيرت"
                    >
                      {WYR_CATEGORIES.map((cat) => {
                        const active = wyrSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleWyrCategoryChange(cat.id)}
                            className={`min-h-[46px] px-3.5 py-2.5 rounded-2xl text-right transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="text-sm whitespace-nowrap">{cat.label}</span>
                            {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getWyrCategoryLabel(wyrSettings.category)}
                    </p>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="wyr"
                  isHost={isHost}
                  rounds={wyrSettings.totalRounds}
                  minRounds={5}
                  maxRounds={45}
                  roundsStep={1}
                  roundsLabel="عدد الأسئلة"
                  roundsUnit="سؤال"
                  roundsShortUnit="سؤال"
                  onRoundsChange={handleWyrRoundsChange}
                  durationSec={wyrSettings.votingDurationSec}
                  minDurationSec={10}
                  maxDurationSec={60}
                  durationStep={5}
                  durationLabel="وقت كل سؤال"
                  onDurationChange={handleWyrDurationChange}
                  speedBonus={wyrSettings.speedBonus !== false}
                  onSpeedBonusChange={handleWyrSpeedBonusChange}
                />

                {/* Custom Player Questions (Open to Host AND Guests!) */}
                <div className="pt-4 border-t border-white/[0.07]">
                  <WyrCustomQuestionForm
                    customQuestions={room.customWyrQuestions ?? []}
                    onAddQuestion={onAddCustomWyrQuestion}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Letter Challenge (تحدي الحروف) Pre-Game Settings Panel */}
          <AnimatePresence initial={false}>
            {isLetterSelected && (
              <motion.div
                key="letter-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة أتوبيس كومبليت
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="letter"
                  isHost={isHost}
                  rounds={letterSettings.totalRounds}
                  minRounds={3}
                  maxRounds={25}
                  roundsStep={1}
                  roundsLabel="عدد الجولات"
                  roundsUnit="جولة"
                  roundsShortUnit="جولة"
                  onRoundsChange={handleLetterRoundsChange}
                  durationSec={letterSettings.durationSec}
                  minDurationSec={15}
                  maxDurationSec={120}
                  durationStep={5}
                  durationLabel="وقت كل جولة"
                  onDurationChange={handleLetterDurationChange}
                  speedBonus={letterSettings.speedBonus !== false}
                  onSpeedBonusChange={handleLetterSpeedBonusChange}
                />

                {/* Category Packs & Custom Categories */}
                <div className="space-y-3 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                      <Layers className="w-4 h-4 text-amber-400" />
                      <span>الفئات المختارة</span>
                    </div>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {letterSettings.categories.length} / 8 (الحد الأدنى 3)
                    </span>
                  </div>

                  {isHost ? (
                    <div className="space-y-3.5">
                      {/* Quick Preset Packs */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-slate-400">حزم جاهزة:</span>
                        {LETTER_PRESET_PACKS.map((pack) => (
                          <button
                            key={pack.id}
                            type="button"
                            onClick={() => handleLetterPackSelect(pack.id)}
                            className="min-h-[36px] px-3 rounded-xl bg-[#0E1525] border border-white/10 hover:border-amber-400/50 text-xs font-semibold text-slate-200 hover:text-amber-200 transition-colors cursor-pointer"
                          >
                            {pack.label}
                          </button>
                        ))}
                      </div>

                      {/* Toggleable Built-in Categories */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {BUILTIN_LETTER_CATEGORIES.map((cat) => {
                          const active = letterSettings.categories.some(
                            (c) => c.id === cat.id,
                          );
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleToggleLetterBuiltinCategory(cat)}
                              className={`min-h-[42px] px-3 rounded-2xl text-right text-sm font-semibold transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                                active
                                  ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                  : 'bg-[#0E1525] border border-white/[0.08] text-slate-300 hover:border-white/20'
                              }`}
                            >
                              <span className="truncate">{cat.label}</span>
                              {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      {/* Custom Added Categories */}
                      {letterSettings.categories.some((c) => c.isCustom) && (
                        <div className="flex items-center gap-2 flex-wrap pt-1">
                          {letterSettings.categories
                            .filter((c) => c.isCustom)
                            .map((cat) => (
                              <span
                                key={cat.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-xs font-bold text-amber-200"
                              >
                                <span>{cat.label}</span>
                                <button
                                  type="button"
                                  aria-label={`حذف فئة ${cat.label}`}
                                  onClick={() => handleRemoveCustomLetterCategory(cat.id)}
                                  className="text-amber-300 hover:text-rose-300 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            ))}
                        </div>
                      )}

                      {/* Add Custom Category Input */}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={customLetterCategoryInput}
                          maxLength={22}
                          disabled={letterSettings.categories.length >= 8}
                          onChange={(e) => setCustomLetterCategoryInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomLetterCategory();
                            }
                          }}
                          placeholder="أضف فئة مخصصة (مثلاً: مهنة، مشروب، لاعب كرة)..."
                          className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#0E1525] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                        />
                        <button
                          type="button"
                          disabled={
                            customLetterCategoryInput.trim().length < 2 ||
                            letterSettings.categories.length >= 8
                          }
                          onClick={handleAddCustomLetterCategory}
                          className="min-h-[44px] px-4 rounded-2xl bg-amber-400/15 border border-amber-400/40 hover:bg-amber-400/25 disabled:opacity-40 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Plus className="w-4 h-4" />
                          <span>إضافة</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold leading-relaxed">
                      {letterSettings.categories.map((c) => c.label).join(' · ')}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Snakes & Ladders Pre-Game Settings Panel */}
          <AnimatePresence initial={false}>
            {isSnakesSelected && (
              <motion.div
                key="snakes-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة السلم والثعبان
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Game Speed */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>سرعة اللعب والحركة</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار سرعة لعبة السلم والثعبان"
                    >
                      {SNAKES_SPEED_OPTIONS.map((opt) => {
                        const active = snakesSettings.speed === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleSnakesSpeedChange(opt.id)}
                            className={`min-h-[54px] px-4 py-2.5 rounded-2xl text-right transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <div className="text-sm font-bold">{opt.label}</div>
                            <div className="text-xs text-slate-400">{opt.hint}</div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {snakesSettings.speed === 'fast' ? 'سريع' : 'عادي'}
                    </p>
                  )}
                </div>

                {/* Finish Rule */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>قاعدة الوصول للمربع ١٠٠</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار قاعدة الفوز في السلم والثعبان"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={!snakesSettings.exactFinish}
                        onClick={() => handleSnakesExactFinishChange(false)}
                        className={`min-h-[54px] px-4 py-2.5 rounded-2xl text-right transition-colors cursor-pointer ${
                          !snakesSettings.exactFinish
                            ? 'bg-amber-400/15 border border-amber-400 text-amber-200'
                            : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                        }`}
                      >
                        <div className="text-sm font-bold">أي رقم يصل أو يتجاوز ١٠٠</div>
                        <div className="text-xs text-slate-400">إنهاء سريع وحماسي</div>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={snakesSettings.exactFinish}
                        onClick={() => handleSnakesExactFinishChange(true)}
                        className={`min-h-[54px] px-4 py-2.5 rounded-2xl text-right transition-colors cursor-pointer ${
                          snakesSettings.exactFinish
                            ? 'bg-amber-400/15 border border-amber-400 text-amber-200'
                            : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                        }`}
                      >
                        <div className="text-sm font-bold">رقم مطابق لـ ١٠٠ بالضبط</div>
                        <div className="text-xs text-slate-400">
                          تجاوز ١٠٠ يرتد للخلف (كلاسيكي)
                        </div>
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {snakesSettings.exactFinish
                        ? 'يتطلب رقماً مطابقاً لـ ١٠٠ بالضبط'
                        : 'أي رقم يصل أو يتجاوز ١٠٠ يفوز'}
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bank Al-Haz Pre-Game Settings Panel */}
          <AnimatePresence initial={false}>
            {isBankSelected && (
              <motion.div
                key="bank-settings-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة بنك الحظ
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Starting Cash */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>رصيد البداية لكل لاعب</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-2 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار رصيد البداية في بنك الحظ"
                    >
                      {BANK_STARTING_CASH_OPTIONS.map((opt) => {
                        const active = bankSettings.startingCash === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleBankStartingCashChange(opt.value)}
                            className={`min-h-[46px] px-4 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {bankSettings.startingCash}
                    </p>
                  )}
                </div>

                {/* Game Duration / Max Turns */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Hash className="w-4 h-4 text-amber-400" />
                    <span>طول الجولة</span>
                  </div>

                  {isHost ? (
                    <div
                      className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="اختيار عدد أدوار بنك الحظ"
                    >
                      {BANK_MAX_TURNS_OPTIONS.map((opt) => {
                        const active = bankSettings.maxTurns === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleBankMaxTurnsChange(opt.value)}
                            className={`min-h-[46px] px-3.5 rounded-2xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {bankSettings.maxTurns === 0
                        ? 'مفتوح (حتى الإفلاس)'
                        : `${bankSettings.maxTurns} دور`}
                    </p>
                  )}
                </div>

                {players.length > 6 && (
                  <p className="text-xs text-amber-300/90 pt-1">
                    ملاحظة: يدعم بنك الحظ أول ٦ لاعبين في الغرفة داخل اللوحة.
                  </p>
                )}
              </motion.div>
            )}

            {isLudoSelected && (
              <motion.div
                key="ludo-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-2xl bg-[#0E1525] border border-white/[0.08] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="font-display font-bold text-sm text-white">
                    إعدادات لودو
                  </p>
                  <span className="text-xs text-amber-300 font-semibold">
                    من ٢ إلى ٤ لاعبين (أحمر · أخضر · أصفر · أزرق)
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  أخرج قطعك بالرقم ٦، استغل المربعات الآمنة، واضرب قطع الخصوم لتحصل على رمية إضافية وتصل للبيت أولاً.
                </p>
                {players.length > 4 && (
                  <p className="text-xs text-amber-300/90 pt-0.5">
                    ملاحظة: تشارك أول ٤ لاعبين في الغرفة داخل لوحة لودو.
                  </p>
                )}
              </motion.div>
            )}

            {isDominoSelected && (
              <motion.div
                key="domino-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-2xl bg-[#0E1525] border border-white/[0.08] p-4 space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-300">نقاط الفوز بالمباراة</p>
                  {isHost ? (
                    <div className="grid grid-cols-2 gap-2">
                      {DOMINO_TARGET_SCORE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleDominoTargetScoreChange(opt.value)}
                          className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                            dominoSettings.targetScore === opt.value
                              ? 'bg-amber-400 text-[#0D1321] border-amber-300'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {dominoSettings.targetScore} نقطة
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-300">
                    نمط ٤ لاعبين (في ٢ أو ٣ لاعبين يكون اللعب فردياً دائماً)
                  </p>
                  {isHost ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleDominoPartnerModeChange(true)}
                        className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          dominoSettings.partnerMode
                            ? 'bg-amber-400 text-[#0D1321] border-amber-300'
                            : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]'
                        }`}
                      >
                        شراكة (٢ ضد ٢)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDominoPartnerModeChange(false)}
                        className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          !dominoSettings.partnerMode
                            ? 'bg-amber-400 text-[#0D1321] border-amber-300'
                            : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]'
                        }`}
                      >
                        لعب فردي
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {dominoSettings.partnerMode ? 'شراكة (٢ ضد ٢) عند ٤ لاعبين' : 'لعب فردي'}
                    </p>
                  )}
                </div>

                {players.length > 4 && (
                  <p className="text-xs text-amber-300/90 pt-0.5">
                    ملاحظة: يشارك أول ٤ لاعبين في الغرفة على طاولة الدومينو.
                  </p>
                )}
              </motion.div>
            )}

            {isShayebSelected && (
              <motion.div
                key="shayeb-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-2xl bg-[#0E1525] border border-white/[0.08] p-4 space-y-2"
              >
                <p className="text-xs font-semibold text-slate-300">
                  قوانين الطاولة (٢ إلى ٦ لاعبين)
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  تُوزع ٤٩ ورقة (تحتوي على بطاقة شايب واحدة فقط) وتُستبعد الأزواج تلقائياً. من يفرغ أوراقه يفوز، ومن يتبقى معه الشايب في النهاية يخسر!
                </p>
                {players.length > 6 && (
                  <p className="text-xs text-amber-300/90 pt-0.5">
                    ملاحظة: يشارك أول ٦ لاعبين في الغرفة في لعبة الشايب.
                  </p>
                )}
              </motion.div>
            )}

            {isSpadesSelected && (
              <motion.div
                key="spades-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-2xl bg-[#0E1525] border border-white/[0.08] p-4 space-y-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-semibold text-slate-300">
                      نقاط الفوز بالمباراة (٢ ضد ٢)
                    </p>
                    <span className="text-[11px] text-amber-300 font-semibold">
                      البستوني (♠) هو الحكم دائماً
                    </span>
                  </div>
                  {isHost ? (
                    <div className="grid grid-cols-3 gap-2">
                      {SPADES_TARGET_SCORE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSpadesTargetScoreChange(opt.value)}
                          className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                            spadesSettings.targetScore === opt.value
                              ? 'bg-amber-400 text-[#0D1321] border-amber-300'
                              : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {spadesSettings.targetScore} نقطة
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-white/[0.06]">
                  <p className="text-xs text-slate-400 leading-relaxed">
                    تُكمل البوتات المقاعد الناقصة إلى ٤ لاعبين تلقائياً عند البدء (٢ ضد ٢).
                  </p>
                  {isHost && players.length < 4 && (
                    <button
                      type="button"
                      disabled={isAddingBot}
                      onClick={handleFillBotsForGame}
                      className="min-h-[36px] px-3.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 font-display font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>أضف بوتات لإكمال ٤ لاعبين</span>
                    </button>
                  )}
                </div>

                {players.length > 4 && (
                  <p className="text-xs text-amber-300/90 pt-0.5">
                    ملاحظة: يشارك أول ٤ لاعبين في الغرفة على طاولة سبيدس.
                  </p>
                )}
              </motion.div>
            )}

            {isIkhdaahomSelected && (
              <motion.div
                key="ikhdaahom-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة اخدعهم
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Layers className="w-4 h-4 text-amber-400" />
                    <span>فئة الأسئلة</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="فئة أسئلة اخدعهم"
                    >
                      {SHARED_QUIZ_CATEGORIES.map((cat) => {
                        const active = ikhdaahomSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleIkhdaahomCategoryChange(cat.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-1.5 text-right cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="truncate">{cat.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getSharedQuizCategoryLabel(ikhdaahomSettings.category)}
                    </p>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="ikhdaahom"
                  isHost={isHost}
                  rounds={ikhdaahomSettings.totalRounds}
                  minRounds={5}
                  maxRounds={50}
                  roundsStep={1}
                  roundsLabel="عدد الأسئلة"
                  roundsUnit="سؤال"
                  roundsShortUnit="سؤال"
                  onRoundsChange={handleIkhdaahomRoundsChange}
                  durationSec={ikhdaahomSettings.voteDurationSec}
                  minDurationSec={10}
                  maxDurationSec={60}
                  durationStep={5}
                  durationLabel="وقت التصويت لكل سؤال"
                  onDurationChange={handleIkhdaahomVoteDurationChange}
                  secondaryDuration={{
                    value: ikhdaahomSettings.bluffDurationSec,
                    min: 15,
                    max: 60,
                    step: 5,
                    label: 'وقت تأليف الكذبة',
                    onChange: handleIkhdaahomBluffDurationChange,
                  }}
                  speedBonus={ikhdaahomSettings.speedBonus !== false}
                  onSpeedBonusChange={handleIkhdaahomSpeedBonusChange}
                />
              </motion.div>
            )}

            {isMafiaSelected && (
              <motion.div
                key="mafia-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة مافيا (٥ إلى ١٤ لاعباً)
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Balanced Roles Preview */}
                {(() => {
                  const effectiveCount = Math.min(
                    Math.max(players.length, MAFIA_MIN_PLAYERS),
                    MAFIA_MAX_PLAYERS,
                  );
                  const counts = computeMafiaRoleCounts(effectiveCount);
                  return (
                    <div className="rounded-2xl bg-[#0E1525] border border-white/[0.07] px-4 py-3 text-xs text-slate-300 flex flex-wrap items-center gap-2 tabular-nums">
                      <span className="font-bold text-amber-300">
                        توزيع الأدوار لـ {effectiveCount} لاعبين:
                      </span>
                      <span>{counts.mafia} مافيا</span>
                      <span aria-hidden="true">·</span>
                      <span>{counts.doctor} طبيب</span>
                      <span aria-hidden="true">·</span>
                      <span>{counts.detective} محقق</span>
                      <span aria-hidden="true">·</span>
                      <span>{counts.villagers} مواطنين</span>
                    </div>
                  );
                })()}

                {/* Night Duration */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Moon className="w-4 h-4 text-indigo-300" />
                    <span>مدة الليل</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="مدة مرحلة الليل"
                    >
                      {MAFIA_NIGHT_DURATION_OPTIONS.map((opt) => {
                        const active = mafiaSettings.nightDurationSec === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleMafiaNightDurationChange(opt.value)}
                            className={`min-h-[44px] px-3 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {mafiaSettings.nightDurationSec} ثانية
                    </p>
                  )}
                </div>

                {/* Day Duration */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span>مدة النقاش والتصويت في النهار</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-3 gap-2.5"
                      role="radiogroup"
                      aria-label="مدة مرحلة النهار"
                    >
                      {MAFIA_DAY_DURATION_OPTIONS.map((opt) => {
                        const active = mafiaSettings.dayDurationSec === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleMafiaDayDurationChange(opt.value)}
                            className={`min-h-[44px] px-3 rounded-2xl text-sm font-semibold transition-colors tabular-nums cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold tabular-nums">
                      {mafiaSettings.dayDurationSec} ثانية
                    </p>
                  )}
                </div>

                {/* Doctor Self-Heal Setting */}
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>حماية الطبيب لنفسه ليلاً</span>
                  </div>
                  {isHost ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleMafiaSelfHealToggle(true)}
                        className={`min-h-[44px] px-3 rounded-2xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          mafiaSettings.doctorCanSelfHeal
                            ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-200 font-bold'
                            : 'bg-[#0E1525] border border-white/[0.08] text-slate-300 hover:border-white/20'
                        }`}
                      >
                        مسموح للطبيب حماية نفسه
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMafiaSelfHealToggle(false)}
                        className={`min-h-[44px] px-3 rounded-2xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          !mafiaSettings.doctorCanSelfHeal
                            ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                            : 'bg-[#0E1525] border border-white/[0.08] text-slate-300 hover:border-white/20'
                        }`}
                      >
                        حماية الآخرين فقط
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-emerald-300 font-semibold">
                      {mafiaSettings.doctorCanSelfHeal
                        ? 'مسموح للطبيب حماية نفسه'
                        : 'حماية الآخرين فقط'}
                    </p>
                  )}
                </div>
              </motion.div>
            )}

            {isMeenElaqrabSelected && (
              <motion.div
                key="meen-elaqrab-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة مين الأقرب (٢ إلى ١٦ لاعباً)
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Layers className="w-4 h-4 text-amber-400" />
                    <span>فئة الأسئلة</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="فئة أسئلة مين الأقرب"
                    >
                      {SHARED_QUIZ_CATEGORIES.map((cat) => {
                        const active = meenElaqrabSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleMeenElaqrabCategoryChange(cat.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-1.5 text-right cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="truncate">{cat.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getSharedQuizCategoryLabel(meenElaqrabSettings.category)}
                    </p>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="meen-elaqrab"
                  isHost={isHost}
                  rounds={meenElaqrabSettings.totalRounds}
                  minRounds={5}
                  maxRounds={50}
                  roundsStep={1}
                  roundsLabel="عدد الأسئلة"
                  roundsUnit="سؤال"
                  roundsShortUnit="سؤال"
                  onRoundsChange={handleMeenElaqrabRoundsChange}
                  durationSec={meenElaqrabSettings.guessDurationSec}
                  minDurationSec={10}
                  maxDurationSec={60}
                  durationStep={5}
                  durationLabel="وقت كل سؤال"
                  onDurationChange={handleMeenElaqrabDurationChange}
                  speedBonus={meenElaqrabSettings.speedBonus !== false}
                  onSpeedBonusChange={handleMeenElaqrabSpeedBonusChange}
                />

                <p className="text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                  الأقرب للرقم الصحيح يحصل على +١٠٠ نقطة، والإصابة الدقيقة تمنح +٥٠ نقطة إضافية!
                </p>
              </motion.div>
            )}

            {isWhoAmISelected && (
              <motion.div
                key="who-am-i-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة من أنا؟ (٢ إلى ١٦ لاعباً)
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>تصنيف الشخصيات</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="تصنيف شخصيات من أنا؟"
                    >
                      {WHO_AM_I_CATEGORIES.map((cat) => {
                        const active = whoAmISettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleWhoAmICategoryChange(cat.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-1.5 text-right cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="truncate">{cat.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getWhoAmICategoryLabel(whoAmISettings.category)}
                    </p>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="who-am-i"
                  isHost={isHost}
                  rounds={whoAmISettings.roundsPerPlayer}
                  minRounds={1}
                  maxRounds={5}
                  roundsStep={1}
                  roundsLabel="عدد الجولات لكل لاعب"
                  roundsUnit="جولة"
                  roundsShortUnit="جولة"
                  onRoundsChange={handleWhoAmIRoundsChange}
                  durationSec={whoAmISettings.turnDurationSec}
                  minDurationSec={15}
                  maxDurationSec={120}
                  durationStep={5}
                  durationLabel="وقت كل دور"
                  onDurationChange={handleWhoAmIDurationChange}
                  speedBonus={whoAmISettings.speedBonus !== false}
                  onSpeedBonusChange={handleWhoAmISpeedBonusChange}
                />

                <p className="text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                  تُخفى الشخصية عن اللاعب في دوره ويُتاح له حتى ٥ تلميحات متدرجة و٣ تخمينات فقط!
                </p>
              </motion.div>
            )}

            {isMazadSelected && (
              <motion.div
                key="mazad-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة مزاد (٢ إلى ١٦ لاعباً)
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Shared Quiz Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>فئة التحديات</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="فئة تحديات مزاد"
                    >
                      {SHARED_QUIZ_CATEGORIES.map((cat) => {
                        const active = mazadSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleMazadCategoryChange(cat.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-1.5 text-right cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="truncate">{cat.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getSharedQuizCategoryLabel(mazadSettings.category)}
                    </p>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="mazad"
                  isHost={isHost}
                  rounds={mazadSettings.totalRounds}
                  minRounds={3}
                  maxRounds={30}
                  roundsStep={1}
                  roundsLabel="عدد الجولات"
                  roundsUnit="جولة"
                  roundsShortUnit="جولة"
                  onRoundsChange={handleMazadRoundsChange}
                  durationSec={mazadSettings.proofDurationSec ?? MAZAD_PROOF_DURATION_SEC}
                  minDurationSec={10}
                  maxDurationSec={60}
                  durationStep={5}
                  durationLabel="وقت الإثبات لكل جولة"
                  onDurationChange={handleMazadProofDurationChange}
                  speedBonus={mazadSettings.speedBonus !== false}
                  onSpeedBonusChange={handleMazadSpeedBonusChange}
                />

                <p className="text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                  تُعرض فئة في كل جولة، زايد برقم أعلى ثم أثبت إجاباتك خلال{' '}
                  <span className="tabular-nums">
                    {mazadSettings.proofDurationSec ?? MAZAD_PROOF_DURATION_SEC}
                  </span>{' '}
                  ثانية دون تكرار!
                </p>
              </motion.div>
            )}

            {isTriviaSelected && (
              <motion.div
                key="trivia-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات معلومات عامة (٢ إلى ١٦ لاعباً)
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Shared Quiz Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>فئة الأسئلة</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="فئة أسئلة معلومات عامة"
                    >
                      {SHARED_QUIZ_CATEGORIES.map((cat) => {
                        const active = triviaSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleTriviaCategoryChange(cat.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-1.5 text-right cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="truncate">{cat.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getSharedQuizCategoryLabel(triviaSettings.category)}
                    </p>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="trivia"
                  isHost={isHost}
                  rounds={triviaSettings.totalRounds}
                  minRounds={5}
                  maxRounds={50}
                  roundsStep={1}
                  roundsLabel="عدد الأسئلة"
                  roundsUnit="سؤال"
                  roundsShortUnit="سؤال"
                  onRoundsChange={handleTriviaRoundsChange}
                  durationSec={triviaSettings.questionDurationSec}
                  minDurationSec={10}
                  maxDurationSec={60}
                  durationStep={5}
                  durationLabel="وقت كل سؤال"
                  onDurationChange={handleTriviaDurationChange}
                  speedBonus={triviaSettings.speedBonus !== false}
                  onSpeedBonusChange={handleTriviaSpeedBonusChange}
                />

                <p className="text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                  أجب بدقة لتتصدر الترتيب مع مضاعفة السلسلة، وكشف الإجابة الصحيحة وشرح موجز بعد كل سؤال!
                </p>
              </motion.div>
            )}

            {isBuzzerSelected && (
              <motion.div
                key="buzzer-settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 sm:p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-white">
                    إعدادات لعبة الجرس (٢ إلى ١٦ لاعباً)
                  </h3>
                  {!isHost && (
                    <span className="text-xs text-slate-400">
                      يحددها صاحب الغرفة قبل البدء
                    </span>
                  )}
                </div>

                {/* Shared Quiz Category Selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>فئة الأسئلة</span>
                  </div>
                  {isHost ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                      role="radiogroup"
                      aria-label="فئة أسئلة لعبة الجرس"
                    >
                      {SHARED_QUIZ_CATEGORIES.map((cat) => {
                        const active = buzzerSettings.category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => handleBuzzerCategoryChange(cat.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-1.5 text-right cursor-pointer ${
                              active
                                ? 'bg-amber-400/15 border border-amber-400 text-amber-200 font-bold'
                                : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                            }`}
                          >
                            <span className="truncate">{cat.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-amber-300 font-semibold">
                      {getSharedQuizCategoryLabel(buzzerSettings.category)}
                    </p>
                  )}
                </div>

                <QuizRoundSettingsPanel
                  idPrefix="buzzer"
                  isHost={isHost}
                  rounds={buzzerSettings.totalRounds}
                  minRounds={5}
                  maxRounds={50}
                  roundsStep={1}
                  roundsLabel="عدد الأسئلة"
                  roundsUnit="سؤال"
                  roundsShortUnit="سؤال"
                  onRoundsChange={handleBuzzerRoundsChange}
                  durationSec={buzzerSettings.answerDurationSec}
                  minDurationSec={10}
                  maxDurationSec={60}
                  durationStep={5}
                  durationLabel="وقت الإجابة بعد الجرس"
                  onDurationChange={handleBuzzerDurationChange}
                  speedBonus={buzzerSettings.speedBonus !== false}
                  onSpeedBonusChange={handleBuzzerSpeedBonusChange}
                />

                <p className="text-xs text-slate-400 pt-2 border-t border-white/[0.06]">
                  أول من يضغط الجرس يحجز الإجابة! الصح يمنحك نقاطاً عالية، والخطأ يخصم نقاطاً ويعيد فتح الجرس للباقين لخطف السؤال!
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Inline Error or Min Players Helper */}
          {(error || (isHost && needsMorePlayers)) && (
            <div
              role="alert"
              className="rounded-2xl bg-amber-400/10 border border-amber-400/30 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-100"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {error ??
                    `تحتاج لعبة ${selectedGame.title} إلى ${requiredMinPlayers} لاعبين على الأقل (يوجد حالياً ${players.length}).`}
                </span>
              </div>

              {isHost && needsMorePlayers && (
                <button
                  type="button"
                  disabled={isAddingBot}
                  onClick={handleFillBotsForGame}
                  className="min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-[#0D1321] font-display font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>أضف بوتات للبدء فوراً</span>
                </button>
              )}
            </div>
          )}

          {/* Host Start CTA or Guest Waiting Notice */}
          <div className="pt-1">
            {isHost ? (
              <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400">اللعبة الجاهزة للانطلاق</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-display font-bold text-lg text-white">
                      {selectedGame.title}
                    </p>
                    {isBaraSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getBaraCategoryLabel(baraSettings.category)} ·{' '}
                        {baraSettings.discussionMinutes} دقائق
                      </span>
                    )}
                    {isMeenSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getMeenCategoryLabel(meenSettings.category)} ·{' '}
                        {meenSettings.totalRounds} جولات
                      </span>
                    )}
                    {isDrawSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getDrawCategoryLabel(drawSettings.category)} ·{' '}
                        {drawSettings.roundsPerPlayer} جولات · {drawSettings.drawDurationSec} ث
                      </span>
                    )}
                    {isTelephoneSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {telephoneSettings.totalRounds === 1 ? 'جولة واحدة' : 'جولتان'} · كتابة{' '}
                        {telephoneSettings.writeDurationSec} ث · رسم{' '}
                        {telephoneSettings.drawDurationSec} ث
                      </span>
                    )}
                    {isWyrSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getWyrCategoryLabel(wyrSettings.category)} · {wyrSettings.totalRounds}{' '}
                        سؤال · {wyrSettings.votingDurationSec} ث
                        {wyrSettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                    {isLetterSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {letterSettings.totalRounds} جولة · {letterSettings.durationSec} ث ·{' '}
                        {letterSettings.categories.length} فئات
                        {letterSettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                    {isSnakesSelected && (
                      <span className="text-xs text-slate-400">
                        · {snakesSettings.speed === 'fast' ? 'سرعة سريعة' : 'سرعة عادية'} ·{' '}
                        {snakesSettings.exactFinish ? 'رقم مطابق لـ ١٠٠' : 'وصول مرن لـ ١٠٠'}
                      </span>
                    )}
                    {isBankSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · رصيد {bankSettings.startingCash} ·{' '}
                        {bankSettings.maxTurns === 0
                          ? 'مفتوح'
                          : `${bankSettings.maxTurns} دور`}
                      </span>
                    )}
                    {isDominoSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · هدف {dominoSettings.targetScore} نقطة ·{' '}
                        {players.length >= 4 && dominoSettings.partnerMode
                          ? 'شراكة (٢ ضد ٢)'
                          : 'لعب فردي'}
                      </span>
                    )}
                    {isShayebSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · ٤٩ ورقة · {Math.min(players.length, 6)} لاعبين
                      </span>
                    )}
                    {isSpadesSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · هدف {spadesSettings.targetScore} نقطة · ٢ ضد ٢ (٥٢ ورقة)
                      </span>
                    )}
                    {isIkhdaahomSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getSharedQuizCategoryLabel(ikhdaahomSettings.category)} ·{' '}
                        {ikhdaahomSettings.totalRounds} سؤال · تأليف{' '}
                        {ikhdaahomSettings.bluffDurationSec} ث · تصويت{' '}
                        {ikhdaahomSettings.voteDurationSec} ث
                        {ikhdaahomSettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                    {isMafiaSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · ليل {mafiaSettings.nightDurationSec} ث · نهار{' '}
                        {mafiaSettings.dayDurationSec} ث ·{' '}
                        {mafiaSettings.doctorCanSelfHeal
                          ? 'الطبيب يحمي نفسه'
                          : 'حماية الآخرين فقط'}
                      </span>
                    )}
                    {isMeenElaqrabSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getSharedQuizCategoryLabel(meenElaqrabSettings.category)} ·{' '}
                        {meenElaqrabSettings.totalRounds} سؤال ·{' '}
                        {meenElaqrabSettings.guessDurationSec} ث
                        {meenElaqrabSettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                    {isWhoAmISelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getWhoAmICategoryLabel(whoAmISettings.category)} ·{' '}
                        {whoAmISettings.roundsPerPlayer} جولة ·{' '}
                        {whoAmISettings.turnDurationSec} ث للدور
                        {whoAmISettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                    {isMazadSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getSharedQuizCategoryLabel(mazadSettings.category)} ·{' '}
                        {mazadSettings.totalRounds} جولة ·{' '}
                        {mazadSettings.proofDurationSec ?? MAZAD_PROOF_DURATION_SEC} ث للإثبات
                        {mazadSettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                    {isTriviaSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getSharedQuizCategoryLabel(triviaSettings.category)} ·{' '}
                        {triviaSettings.totalRounds} سؤال ·{' '}
                        {triviaSettings.questionDurationSec} ث للسؤال
                        {triviaSettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                    {isBuzzerSelected && (
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {getSharedQuizCategoryLabel(buzzerSettings.category)} ·{' '}
                        {buzzerSettings.totalRounds} سؤال · مهلة{' '}
                        {buzzerSettings.answerDurationSec} ث
                        {buzzerSettings.speedBonus !== false ? ' · مكافأة سرعة' : ''}
                      </span>
                    )}
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={needsMorePlayers}
                  onClick={onStartGame}
                  className="min-h-[54px] px-8 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-[#0D1321] font-display font-extrabold text-base inline-flex items-center justify-center gap-2.5 transition-colors shadow-lg shadow-amber-500/15 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>ابدأ اللعبة</span>
                </motion.button>
              </div>
            ) : (
              <div className="rounded-3xl bg-[#161F33] border border-white/[0.08] p-5 text-center space-y-1">
                <p className="font-display font-bold text-base text-white">
                  اللعبة المختارة: {selectedGame.title}
                </p>
                <p className="text-sm text-slate-400">
                  بانتظار صاحب الغرفة للضغط على «ابدأ اللعبة»...
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
