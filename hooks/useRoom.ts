import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AVATARS } from '../data/avatars';
import { hasPendingBotAction } from '../lib/botEngine';
import {
  subscribeToFirebaseConnection,
  type RealtimeConnectionStatus,
} from '../lib/firebaseConfig';
import { normalizePlayerName } from '../lib/playerName';
import { sound } from '../lib/sound';
import { getRoomService, normalizeRoomCode } from '../services/roomService';
import type {
  BankSettings,
  BaraSettings,
  BotDifficulty,
  BuzzerSettings,
  CodenamesRole,
  CodenamesTeam,
  DominoSettings,
  DominoSide,
  DrawSettings,
  DrawStroke,
  FlagsSettings,
  GameId,
  IkhdaahomSettings,
  LetterSettings,
  MafiaSettings,
  MazadSettings,
  MeenElaqrabSettings,
  MeenSettings,
  Player,
  PlayerProfile,
  ProverbsSettings,
  RoomState,
  SnakesLaddersSettings,
  SpadesSettings,
  TelephoneSettings,
  TriviaSettings,
  WhoAmIAnswerValue,
  WhoAmISettings,
  WyrChoice,
  WyrSettings,
} from '../types/game';

const PROFILE_STORAGE_KEY = 'lametna_player_profile_v1';
const TAB_PLAYER_ID_KEY = 'lametna_tab_player_id';
const TAB_PLAYER_NAME_KEY = 'lametna_tab_player_name';

function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `p_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function pickRandomAvatarId(): string {
  return AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
}

function getInviteCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const hashMatch = window.location.hash.match(/(?:^#|&)room=([A-Za-z0-9]+)/i);
  if (hashMatch?.[1]) {
    return normalizeRoomCode(hashMatch[1]);
  }
  const params = new URLSearchParams(window.location.search);
  return normalizeRoomCode(params.get('room') || '');
}

function loadInitialProfile(): PlayerProfile {
  try {
    let tabPlayerId = sessionStorage.getItem(TAB_PLAYER_ID_KEY);
    if (!tabPlayerId) {
      tabPlayerId = generatePlayerId();
      sessionStorage.setItem(TAB_PLAYER_ID_KEY, tabPlayerId);
    }

    const tabPlayerName = sessionStorage.getItem(TAB_PLAYER_NAME_KEY);
    const hasInviteLink = getInviteCodeFromUrl().length === 4;

    // Never pre-fill another user's saved localStorage name when arriving via an invite link
    if (hasInviteLink) {
      return {
        id: tabPlayerId,
        name: typeof tabPlayerName === 'string' ? tabPlayerName : '',
        avatarId: pickRandomAvatarId(),
      };
    }

    const savedRaw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (savedRaw) {
      const saved = JSON.parse(savedRaw) as Partial<PlayerProfile>;
      return {
        id: tabPlayerId,
        name:
          typeof tabPlayerName === 'string'
            ? tabPlayerName
            : typeof saved.name === 'string'
              ? saved.name
              : '',
        avatarId:
          typeof saved.avatarId === 'string' && AVATARS.some((a) => a.id === saved.avatarId)
            ? saved.avatarId
            : AVATARS[0].id,
      };
    }

    return {
      id: tabPlayerId,
      name: typeof tabPlayerName === 'string' ? tabPlayerName : '',
      avatarId: pickRandomAvatarId(),
    };
  } catch {
    return {
      id: generatePlayerId(),
      name: '',
      avatarId: AVATARS[0].id,
    };
  }
}

function syncRoomParamInUrl(code: string | null) {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    url.hash = code ? `room=${code}` : '';
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history API restrictions in sandboxed frames
  }
}

export function useRoom() {
  const service = useMemo(() => getRoomService(), []);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadInitialProfile());
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [inviteCode, setInviteCode] = useState<string>(() => getInviteCodeFromUrl());
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<RealtimeConnectionStatus>(
    () => (service.mode === 'firebase' ? 'connecting' : 'local'),
  );

  const prevPlayerCountRef = useRef<number>(0);
  const reclaimInFlightRef = useRef<boolean>(false);
  const intentionallyLeavingRef = useRef<boolean>(false);

  useEffect(() => {
    const unsubscribe = subscribeToFirebaseConnection((status) => {
      setConnectionStatus(status);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      const code = getInviteCodeFromUrl();
      if (code.length === 4 && !activeRoomCode) {
        setInviteCode(code);
        try {
          if (!sessionStorage.getItem(TAB_PLAYER_NAME_KEY)) {
            setProfile((prev) => ({
              ...prev,
              name: '',
              avatarId: pickRandomAvatarId(),
            }));
          }
        } catch {
          // Ignore storage restrictions
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activeRoomCode]);

  useEffect(() => {
    try {
      sessionStorage.setItem(TAB_PLAYER_NAME_KEY, profile.name);
      // Do not overwrite host's saved localStorage profile from an invite-link screen until joining
      if (!inviteCode || activeRoomCode) {
        localStorage.setItem(
          PROFILE_STORAGE_KEY,
          JSON.stringify({ name: profile.name, avatarId: profile.avatarId }),
        );
      }
    } catch {
      // Ignore storage failures
    }
  }, [profile.name, profile.avatarId, inviteCode, activeRoomCode]);

  useEffect(() => {
    if (!activeRoomCode) {
      setRoom(null);
      prevPlayerCountRef.current = 0;
      reclaimInFlightRef.current = false;
      return;
    }

    const unsubscribe = service.subscribeToRoom(
      activeRoomCode,
      (updatedRoom) => {
        if (!updatedRoom) {
          setRoom(null);
          setActiveRoomCode(null);
          syncRoomParamInUrl(null);
          if (!intentionallyLeavingRef.current) {
            setError('تم إغلاق الغرفة أو انتهت الجلسة.');
          }
          return;
        }

        const mySeat = updatedRoom.players?.[profile.id];
        if (!mySeat) {
          setRoom(null);
          setActiveRoomCode(null);
          syncRoomParamInUrl(null);
          if (!intentionallyLeavingRef.current) {
            setError('تم إخراجك من الغرفة بواسطة صاحب الغرفة.');
          }
          return;
        }

        // If connection temporarily dropped and replaced this live tab with a temp bot, reclaim immediately
        if (
          mySeat.isTemporaryBot &&
          !intentionallyLeavingRef.current &&
          !reclaimInFlightRef.current &&
          service.reclaimDisconnectedPlayer
        ) {
          reclaimInFlightRef.current = true;
          void service
            .reclaimDisconnectedPlayer(activeRoomCode, {
              id: profile.id,
              name: mySeat.originalName || profile.name,
              avatarId: profile.avatarId,
              joinedAt: mySeat.joinedAt || Date.now(),
            })
            .finally(() => {
              reclaimInFlightRef.current = false;
            });
        }

        const nextCount = Object.keys(updatedRoom.players).length;
        if (prevPlayerCountRef.current > 0 && nextCount > prevPlayerCountRef.current) {
          sound.join();
        }
        prevPlayerCountRef.current = nextCount;

        setRoom(updatedRoom);
      },
      (err) => {
        setError(err.message || 'حدث خطأ في الاتصال بالغرفة.');
      },
    );

    return () => {
      unsubscribe();
    };
  }, [activeRoomCode, profile.id, profile.name, profile.avatarId, service]);

  // In local multi-tab mode, trigger graceful host failover / temporary bot on tab close
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      service.mode !== 'local' ||
      !activeRoomCode ||
      !room
    ) {
      return;
    }
    const handleTabClose = () => {
      intentionallyLeavingRef.current = true;
      void service.leaveRoom(activeRoomCode, profile.id);
    };
    window.addEventListener('beforeunload', handleTabClose);
    return () => window.removeEventListener('beforeunload', handleTabClose);
  }, [service, activeRoomCode, room, profile.id]);

  const setPlayerName = useCallback((name: string) => {
    setError(null);
    setProfile((prev) => ({ ...prev, name: name.slice(0, 18) }));
  }, []);

  const setAvatarId = useCallback((avatarId: string) => {
    sound.click();
    setProfile((prev) => ({ ...prev, avatarId }));
  }, []);

  const buildPlayer = useCallback((): Player => {
    const trimmed = profile.name.trim();
    if (trimmed.length < 2) {
      throw new Error('اكتب اسمك الأول (حرفين على الأقل) قبل ما تدخل الغرفة.');
    }
    return {
      id: profile.id,
      name: trimmed,
      avatarId: profile.avatarId,
      joinedAt: Date.now(),
    };
  }, [profile]);

  const createRoom = useCallback(async () => {
    setError(null);
    setIsBusy(true);
    try {
      const player = buildPlayer();
      const created = await service.createRoom(player);
      sound.join();
      setRoom(created);
      setActiveRoomCode(created.code);
      setInviteCode('');
      syncRoomParamInUrl(created.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الغرفة، حاول مرة أخرى.');
    } finally {
      setIsBusy(false);
    }
  }, [buildPlayer, service]);

  const joinRoom = useCallback(
    async (rawCode: string) => {
      setError(null);
      setIsBusy(true);
      intentionallyLeavingRef.current = false;
      try {
        const player = buildPlayer();
        const joined = await service.joinRoom(rawCode, player);

        // If the player reclaimed an existing temporary-bot seat by matching name, adopt that seat ID
        let resolvedId = player.id;
        if (!joined.players?.[player.id]) {
          const targetNorm = normalizePlayerName(player.name);
          const reclaimed = Object.values(joined.players).find(
            (p) => !p.isBot && normalizePlayerName(p.name) === targetNorm,
          );
          if (reclaimed) {
            resolvedId = reclaimed.id;
            try {
              sessionStorage.setItem(TAB_PLAYER_ID_KEY, resolvedId);
            } catch {
              // Ignore storage errors
            }
            setProfile((prev) => ({
              ...prev,
              id: resolvedId,
              name: reclaimed.name,
            }));
          }
        }

        sound.join();
        setRoom(joined);
        setActiveRoomCode(joined.code);
        setInviteCode('');
        syncRoomParamInUrl(joined.code);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر الانضمام للغرفة، تأكد من الكود.');
      } finally {
        setIsBusy(false);
      }
    },
    [buildPlayer, service],
  );

  const leaveRoom = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    intentionallyLeavingRef.current = true;
    const codeToLeave = activeRoomCode;
    setActiveRoomCode(null);
    setRoom(null);
    setError(null);
    setInviteCode('');
    syncRoomParamInUrl(null);
    try {
      await service.leaveRoom(codeToLeave, profile.id);
    } catch {
      // Ignore cleanup errors
    } finally {
      intentionallyLeavingRef.current = false;
    }
  }, [activeRoomCode, profile.id, service]);

  const selectGame = useCallback(
    async (gameId: GameId) => {
      if (!activeRoomCode) return;
      setError(null);
      sound.click();
      await service.selectGame(activeRoomCode, profile.id, gameId);
    },
    [activeRoomCode, profile.id, service],
  );

  const updateBaraSettings = useCallback(
    async (settings: BaraSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateBaraSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const updateMeenSettings = useCallback(
    async (settings: MeenSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateMeenSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const updateDrawSettings = useCallback(
    async (settings: DrawSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateDrawSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const updateTelephoneSettings = useCallback(
    async (settings: TelephoneSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateTelephoneSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const startGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.startGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء اللعبة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Bara El Salfa ----------

  const startNextBaraRound = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.startNextBaraRound(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء الجولة الجديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  const markBaraReady = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.markBaraReady(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const beginBaraDiscussion = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.beginBaraDiscussion(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const beginBaraVoting = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.beginBaraVoting(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const castBaraVote = useCallback(
    async (targetPlayerId: string) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.castBaraVote(activeRoomCode, profile.id, targetPlayerId);
    },
    [activeRoomCode, profile.id, service],
  );

  const finalizeBaraVoting = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.finalizeBaraVoting(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const submitBaraOutsiderGuess = useCallback(
    async (word: string) => {
      if (!activeRoomCode) return;
      sound.victory();
      await service.submitBaraOutsiderGuess(activeRoomCode, profile.id, word);
    },
    [activeRoomCode, profile.id, service],
  );

  const simulateDemoBaraVotes = useCallback(async () => {
    if (!activeRoomCode || !service.simulateDemoBaraVotes) return;
    sound.vote();
    await service.simulateDemoBaraVotes(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  // ---------- Meen Feena ----------

  const castMeenVote = useCallback(
    async (targetPlayerId: string) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.castMeenVote(activeRoomCode, profile.id, targetPlayerId);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealMeenRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.revealMeenRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextMeenRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextMeenRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartMeenGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartMeenGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إعادة بدء اللعبة.');
    }
  }, [activeRoomCode, profile.id, service]);

  const simulateDemoMeenVotes = useCallback(async () => {
    if (!activeRoomCode || !service.simulateDemoMeenVotes) return;
    sound.vote();
    await service.simulateDemoMeenVotes(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  // ---------- Codenames ----------

  const assignCodenamesPlayer = useCallback(
    async (targetPlayerId: string, team: CodenamesTeam, role: CodenamesRole) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.assignCodenamesPlayer(
        activeRoomCode,
        profile.id,
        targetPlayerId,
        team,
        role,
      );
    },
    [activeRoomCode, profile.id, service],
  );

  const shuffleCodenamesTeams = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.shuffleCodenamesTeams(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const launchCodenamesBoard = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.launchCodenamesBoard(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء لوحة كود نيمز.');
    }
  }, [activeRoomCode, profile.id, service]);

  const submitCodenamesClue = useCallback(
    async (word: string, count: number) => {
      if (!activeRoomCode) return;
      setError(null);
      try {
        await service.submitCodenamesClue(activeRoomCode, profile.id, word, count);
        sound.reveal();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر إرسال التلميح.');
      }
    },
    [activeRoomCode, profile.id, service],
  );

  const guessCodenamesCard = useCallback(
    async (cardIndex: number) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.guessCodenamesCard(activeRoomCode, profile.id, cardIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const endCodenamesTurn = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.endCodenamesTurn(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const openCodenamesTeamSetup = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.openCodenamesTeamSetup(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const simulateDemoCodenamesStep = useCallback(async () => {
    if (!activeRoomCode || !service.simulateDemoCodenamesStep) return;
    sound.vote();
    await service.simulateDemoCodenamesStep(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  // ---------- Draw & Guess ----------

  const chooseDrawWord = useCallback(
    async (word: string) => {
      if (!activeRoomCode) return;
      sound.startGame();
      await service.chooseDrawWord(activeRoomCode, profile.id, word);
    },
    [activeRoomCode, profile.id, service],
  );

  const syncDrawStrokes = useCallback(
    async (strokes: DrawStroke[]) => {
      if (!activeRoomCode) return;
      await service.syncDrawStrokes(activeRoomCode, profile.id, strokes);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitDrawGuess = useCallback(
    async (text: string) => {
      if (!activeRoomCode) return 'ignored' as const;
      const outcome = await service.submitDrawGuess(activeRoomCode, profile.id, text);
      if (outcome === 'correct') {
        sound.victory();
      } else if (outcome === 'close') {
        sound.reveal();
      } else if (outcome === 'guess') {
        sound.click();
      }
      return outcome;
    },
    [activeRoomCode, profile.id, service],
  );

  const endDrawTurn = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.endDrawTurn(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextDrawTurn = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextDrawTurn(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartDrawGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartDrawGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إعادة بدء اللعبة.');
    }
  }, [activeRoomCode, profile.id, service]);

  const simulateDemoDrawAction = useCallback(async () => {
    if (!activeRoomCode || !service.simulateDemoDrawAction) return;
    sound.vote();
    await service.simulateDemoDrawAction(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  // ---------- Telephone (تليفون قديم) ----------

  const submitTelephoneText = useCallback(
    async (text: string) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitTelephoneText(activeRoomCode, profile.id, text);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitTelephoneDrawing = useCallback(
    async (strokes: DrawStroke[]) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitTelephoneDrawing(activeRoomCode, profile.id, strokes);
    },
    [activeRoomCode, profile.id, service],
  );

  const advanceTelephoneStep = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.advanceTelephoneStep(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const setTelephoneGalleryChain = useCallback(
    async (chainIndex: number) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.setTelephoneGalleryChain(activeRoomCode, profile.id, chainIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const voteTelephoneAward = useCallback(
    async (awardType: 'funny' | 'drawing', targetKey: string) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.voteTelephoneAward(activeRoomCode, profile.id, awardType, targetKey);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealTelephoneAwards = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.victory();
    await service.revealTelephoneAwards(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const startNextTelephoneRound = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.startNextTelephoneRound(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء الجولة الجديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  const simulateDemoTelephoneStep = useCallback(async () => {
    if (!activeRoomCode || !service.simulateDemoTelephoneStep) return;
    sound.vote();
    await service.simulateDemoTelephoneStep(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  // ---------- Would You Rather (لو خُيّرت) Actions ----------

  const updateWyrSettings = useCallback(
    async (settings: WyrSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateWyrSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const addCustomWyrQuestion = useCallback(
    async (optionA: string, optionB: string): Promise<boolean> => {
      if (!activeRoomCode) return false;
      setError(null);
      try {
        sound.click();
        await service.addCustomWyrQuestion(activeRoomCode, profile.id, optionA, optionB);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر إضافة السؤال المخصص.');
        return false;
      }
    },
    [activeRoomCode, profile.id, service],
  );

  const castWyrVote = useCallback(
    async (choice: WyrChoice) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.castWyrVote(activeRoomCode, profile.id, choice);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealWyrRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.revealWyrRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextWyrRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.nextWyrRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartWyrGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartWyrGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Letter Challenge (تحدي الحروف) Actions ----------

  const updateLetterSettings = useCallback(
    async (settings: LetterSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateLetterSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitLetterAnswers = useCallback(
    async (answers: Record<string, string>, lockFinal: boolean) => {
      if (!activeRoomCode) return;
      if (lockFinal) {
        sound.vote();
      }
      await service.submitLetterAnswers(activeRoomCode, profile.id, answers, lockFinal);
    },
    [activeRoomCode, profile.id, service],
  );

  const endLetterWriting = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.endLetterWriting(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const setLetterReviewCategory = useCallback(
    async (categoryIndex: number) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.setLetterReviewCategory(activeRoomCode, profile.id, categoryIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const toggleLetterAnswerRejection = useCallback(
    async (categoryId: string, targetPlayerId: string) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.toggleLetterAnswerRejection(
        activeRoomCode,
        profile.id,
        categoryId,
        targetPlayerId,
      );
    },
    [activeRoomCode, profile.id, service],
  );

  const toggleLetterAnswerObjection = useCallback(
    async (categoryId: string, targetPlayerId: string) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.toggleLetterAnswerObjection(
        activeRoomCode,
        profile.id,
        categoryId,
        targetPlayerId,
      );
    },
    [activeRoomCode, profile.id, service],
  );

  const finishLetterReview = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.victory();
    await service.finishLetterReview(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextLetterRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextLetterRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartLetterGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartLetterGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Snakes & Ladders (السلم والثعبان) Actions ----------

  const updateSnakesSettings = useCallback(
    async (settings: SnakesLaddersSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateSnakesSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const rollSnakesDice = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.vote();
    await service.rollSnakesDice(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartSnakesGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartSnakesGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Bank Al-Haz (بنك الحظ) Actions ----------

  const updateBankSettings = useCallback(
    async (settings: BankSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateBankSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const rollBankDice = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.vote();
    await service.rollBankDice(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const payBankJailBail = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.payBankJailBail(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const buyBankProperty = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.buyBankProperty(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const buildBankProperty = useCallback(
    async (tileIndex: number) => {
      if (!activeRoomCode) return;
      sound.victory();
      await service.buildBankProperty(activeRoomCode, profile.id, tileIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const sellBankBuilding = useCallback(
    async (tileIndex: number) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.sellBankBuilding(activeRoomCode, profile.id, tileIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const toggleBankMortgage = useCallback(
    async (tileIndex: number) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.toggleBankMortgage(activeRoomCode, profile.id, tileIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const proposeBankTrade = useCallback(
    async (offer: {
      toPlayerId: string;
      offerCash: number;
      requestCash: number;
      offerPropertyIndices: number[];
      requestPropertyIndices: number[];
    }) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.proposeBankTrade(activeRoomCode, profile.id, offer);
    },
    [activeRoomCode, profile.id, service],
  );

  const respondBankTrade = useCallback(
    async (accept: boolean) => {
      if (!activeRoomCode) return;
      if (accept) sound.reveal();
      else sound.click();
      await service.respondBankTrade(activeRoomCode, profile.id, accept);
    },
    [activeRoomCode, profile.id, service],
  );

  const cancelBankTrade = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.cancelBankTrade(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const endBankTurn = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.endBankTurn(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const declareBankBankruptcy = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.declareBankBankruptcy(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartBankGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartBankGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Ludo (لودو) Actions ----------

  const rollLudoDice = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.vote();
    await service.rollLudoDice(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const moveLudoPiece = useCallback(
    async (pieceIndex: number) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.moveLudoPiece(activeRoomCode, profile.id, pieceIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const restartLudoGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartLudoGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Domino (دومينو) Actions ----------

  const updateDominoSettings = useCallback(
    async (settings: DominoSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateDominoSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const playDominoTile = useCallback(
    async (tileId: string, side: DominoSide) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.playDominoTile(activeRoomCode, profile.id, tileId, side);
    },
    [activeRoomCode, profile.id, service],
  );

  const drawDominoTile = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.vote();
    await service.drawDominoTile(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const passDominoTurn = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.passDominoTurn(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const startNextDominoRound = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.startNextDominoRound(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء الجولة الجديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  const restartDominoGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartDominoGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء مباراة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Shayeb (الشايب) Actions ----------

  const drawShayebCard = useCallback(
    async (cardIndex: number) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.drawShayebCard(activeRoomCode, profile.id, cardIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const restartShayebGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartShayebGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Spades (سبيدس) Actions ----------

  const updateSpadesSettings = useCallback(
    async (settings: SpadesSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateSpadesSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitSpadesBid = useCallback(
    async (bid: number) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitSpadesBid(activeRoomCode, profile.id, bid);
    },
    [activeRoomCode, profile.id, service],
  );

  const playSpadesCard = useCallback(
    async (cardId: string) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.playSpadesCard(activeRoomCode, profile.id, cardId);
    },
    [activeRoomCode, profile.id, service],
  );

  const startNextSpadesRound = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.startNextSpadesRound(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء الجولة الجديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  const restartSpadesGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartSpadesGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء مباراة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Ikhdaahom (اخدعهم) Actions ----------

  const updateIkhdaahomSettings = useCallback(
    async (settings: IkhdaahomSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateIkhdaahomSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitIkhdaahomBluff = useCallback(
    async (bluffText: string) => {
      if (!activeRoomCode) return;
      await service.submitIkhdaahomBluff(activeRoomCode, profile.id, bluffText);
      sound.vote();
    },
    [activeRoomCode, profile.id, service],
  );

  const advanceIkhdaahomToVoting = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.advanceIkhdaahomToVoting(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const castIkhdaahomVote = useCallback(
    async (optionId: string) => {
      if (!activeRoomCode) return;
      await service.castIkhdaahomVote(activeRoomCode, profile.id, optionId);
      sound.vote();
    },
    [activeRoomCode, profile.id, service],
  );

  const revealIkhdaahomRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.revealIkhdaahomRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextIkhdaahomRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextIkhdaahomRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartIkhdaahomGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartIkhdaahomGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Mafia (مافيا) Actions ----------

  const updateMafiaSettings = useCallback(
    async (settings: MafiaSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateMafiaSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitMafiaNightAction = useCallback(
    async (targetPlayerId: string) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitMafiaNightAction(activeRoomCode, profile.id, targetPlayerId);
    },
    [activeRoomCode, profile.id, service],
  );

  const resolveMafiaNight = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.resolveMafiaNight(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const castMafiaDayVote = useCallback(
    async (targetOrSkip: string) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.castMafiaDayVote(activeRoomCode, profile.id, targetOrSkip);
    },
    [activeRoomCode, profile.id, service],
  );

  const resolveMafiaDay = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.resolveMafiaDay(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const advanceMafiaToNextNight = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.advanceMafiaToNextNight(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartMafiaGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartMafiaGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Meen El-Aqrab (مين الأقرب) Actions ----------

  const updateMeenElaqrabSettings = useCallback(
    async (settings: MeenElaqrabSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateMeenElaqrabSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitMeenElaqrabGuess = useCallback(
    async (guess: number) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitMeenElaqrabGuess(activeRoomCode, profile.id, guess);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealMeenElaqrabRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.revealMeenElaqrabRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextMeenElaqrabRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextMeenElaqrabRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartMeenElaqrabGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartMeenElaqrabGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Who Am I (من أنا؟) Actions ----------

  const updateWhoAmISettings = useCallback(
    async (settings: WhoAmISettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateWhoAmISettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealWhoAmIHint = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.revealWhoAmIHint(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const submitWhoAmIGuess = useCallback(
    async (guessText: string): Promise<'correct' | 'wrong' | 'ignored'> => {
      if (!activeRoomCode) return 'ignored';
      const outcome = await service.submitWhoAmIGuess(
        activeRoomCode,
        profile.id,
        guessText,
      );
      if (outcome === 'correct') {
        sound.reveal();
      } else if (outcome === 'wrong') {
        sound.click();
      }
      return outcome;
    },
    [activeRoomCode, profile.id, service],
  );

  const askWhoAmIQuestion = useCallback(
    async (questionText: string) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.askWhoAmIQuestion(activeRoomCode, profile.id, questionText);
    },
    [activeRoomCode, profile.id, service],
  );

  const answerWhoAmIQuestion = useCallback(
    async (questionId: string, answer: WhoAmIAnswerValue) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.answerWhoAmIQuestion(
        activeRoomCode,
        profile.id,
        questionId,
        answer,
      );
    },
    [activeRoomCode, profile.id, service],
  );

  const endWhoAmITurn = useCallback(async () => {
    if (!activeRoomCode) return;
    await service.endWhoAmITurn(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextWhoAmITurn = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextWhoAmITurn(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartWhoAmIGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartWhoAmIGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Mazad (مزاد) Actions ----------

  const updateMazadSettings = useCallback(
    async (settings: MazadSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateMazadSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const placeMazadBid = useCallback(
    async (amount: number) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.placeMazadBid(activeRoomCode, profile.id, amount);
    },
    [activeRoomCode, profile.id, service],
  );

  const passMazadBid = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.click();
    await service.passMazadBid(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const lockMazadBidding = useCallback(async () => {
    if (!activeRoomCode) return;
    await service.lockMazadBidding(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const submitMazadAnswer = useCallback(
    async (
      answerText: string,
    ): Promise<'accepted' | 'duplicate' | 'invalid' | 'ignored'> => {
      if (!activeRoomCode) return 'ignored';
      const outcome = await service.submitMazadAnswer(
        activeRoomCode,
        profile.id,
        answerText,
      );
      if (outcome === 'accepted') {
        sound.vote();
      } else if (outcome === 'duplicate' || outcome === 'invalid') {
        sound.click();
      }
      return outcome;
    },
    [activeRoomCode, profile.id, service],
  );

  const finishMazadProving = useCallback(async () => {
    if (!activeRoomCode) return;
    await service.finishMazadProving(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const toggleMazadAnswerRejection = useCallback(
    async (answerId: string) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.toggleMazadAnswerRejection(activeRoomCode, profile.id, answerId);
    },
    [activeRoomCode, profile.id, service],
  );

  const finalizeMazadReview = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.finalizeMazadReview(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextMazadRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextMazadRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartMazadGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartMazadGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Trivia (معلومات عامة) Actions ----------

  const updateTriviaSettings = useCallback(
    async (settings: TriviaSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateTriviaSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitTriviaAnswer = useCallback(
    async (optionIndex: number) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitTriviaAnswer(activeRoomCode, profile.id, optionIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealTriviaRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.revealTriviaRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextTriviaRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextTriviaRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartTriviaGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartTriviaGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Buzzer (الجرس) Actions ----------

  const updateBuzzerSettings = useCallback(
    async (settings: BuzzerSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateBuzzerSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const pressBuzzer = useCallback(async (): Promise<boolean> => {
    if (!activeRoomCode) return false;
    const claimed = await service.pressBuzzer(activeRoomCode, profile.id);
    if (claimed) {
      sound.reveal();
    }
    return claimed;
  }, [activeRoomCode, profile.id, service]);

  const submitBuzzerAnswer = useCallback(
    async (optionIndex: number) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitBuzzerAnswer(activeRoomCode, profile.id, optionIndex);
    },
    [activeRoomCode, profile.id, service],
  );

  const resolveBuzzerTimeout = useCallback(async () => {
    if (!activeRoomCode) return;
    await service.resolveBuzzerTimeout(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextBuzzerRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextBuzzerRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartBuzzerGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartBuzzerGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Flags (أعلام) Actions ----------

  const updateFlagsSettings = useCallback(
    async (settings: FlagsSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateFlagsSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitFlagsAnswer = useCallback(
    async (payload: { optionIndex?: number | null; text?: string }) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitFlagsAnswer(activeRoomCode, profile.id, payload);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealFlagsRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.revealFlagsRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextFlagsRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextFlagsRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartFlagsGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartFlagsGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Proverbs (أكمل المثل) Actions ----------

  const updateProverbsSettings = useCallback(
    async (settings: ProverbsSettings) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.updateProverbsSettings(activeRoomCode, profile.id, settings);
    },
    [activeRoomCode, profile.id, service],
  );

  const submitProverbsAnswer = useCallback(
    async (payload: { optionIndex?: number | null; text?: string }) => {
      if (!activeRoomCode) return;
      sound.vote();
      await service.submitProverbsAnswer(activeRoomCode, profile.id, payload);
    },
    [activeRoomCode, profile.id, service],
  );

  const revealProverbsRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.reveal();
    await service.revealProverbsRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const nextProverbsRound = useCallback(async () => {
    if (!activeRoomCode) return;
    sound.startGame();
    await service.nextProverbsRound(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const restartProverbsGame = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    try {
      await service.restartProverbsGame(activeRoomCode, profile.id);
      sound.startGame();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بدء جولة جديدة.');
    }
  }, [activeRoomCode, profile.id, service]);

  // ---------- Lobby & Moderation ----------

  const returnToLobby = useCallback(async () => {
    if (!activeRoomCode) return;
    setError(null);
    sound.click();
    await service.returnToLobby(activeRoomCode, profile.id);
  }, [activeRoomCode, profile.id, service]);

  const kickPlayer = useCallback(
    async (targetPlayerId: string) => {
      if (!activeRoomCode) return;
      sound.click();
      await service.kickPlayer(activeRoomCode, profile.id, targetPlayerId);
    },
    [activeRoomCode, profile.id, service],
  );

  const addBotPlayer = useCallback(
    async (difficulty: BotDifficulty) => {
      if (!activeRoomCode) return;
      setError(null);
      try {
        sound.click();
        await service.addBotPlayer(activeRoomCode, profile.id, difficulty);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر إضافة البوت إلى الغرفة.');
      }
    },
    [activeRoomCode, profile.id, service],
  );

  const addDemoPlayer = useCallback(async () => {
    if (!activeRoomCode || !service.addDemoPlayer) return;
    setError(null);
    await service.addDemoPlayer(activeRoomCode);
  }, [activeRoomCode, service]);

  const playersList = useMemo(() => {
    if (!room?.players) return [];
    return Object.values(room.players).sort((a, b) => {
      if (a.id === room.hostId) return -1;
      if (b.id === room.hostId) return 1;
      return a.joinedAt - b.joinedAt;
    });
  }, [room]);

  const isHost = Boolean(room && room.hostId === profile.id);

  // Automatic Host-driven Bot Scheduler:
  // Whenever the room is playing and any bot has a pending action in the current phase/step,
  // the Host executes one natural bot turn after a realistic 2–3.5s delay and syncs via Firebase/Local.
  const botTickInFlightRef = useRef(false);
  const [botRetryNonce, setBotRetryNonce] = useState(0);
  useEffect(() => {
    if (!isHost || !room || room.status !== 'playing') return;
    if (!hasPendingBotAction(room)) return;

    let cancelled = false;
    let retryTimer: number | undefined;
    const isProgressiveDraw =
      room.selectedGameId === 'draw-guess' && room.drawGame?.phase === 'drawing';
    const isSnakes = room.selectedGameId === 'snakes-ladders';
    const isBank = room.selectedGameId === 'bank-alhaz';
    const isLudo = room.selectedGameId === 'ludo';
    const isDomino = room.selectedGameId === 'domino';
    const isShayeb = room.selectedGameId === 'shayeb';
    const isSpades = room.selectedGameId === 'spades';
    const isIkhdaahom = room.selectedGameId === 'ikhdaahom';
    const isMafia = room.selectedGameId === 'mafia';
    const isMeenElaqrab = room.selectedGameId === 'meen-elaqrab';
    const isWhoAmI = room.selectedGameId === 'who-am-i';
    const isMazad = room.selectedGameId === 'mazad';
    const isTrivia = room.selectedGameId === 'trivia';
    const isBuzzer = room.selectedGameId === 'buzzer';
    const isFlags = room.selectedGameId === 'flags';
    const isProverbs = room.selectedGameId === 'proverbs';
    let baseDelay = 2000;
    let jitterMax = 1400;
    if (isProgressiveDraw) {
      baseDelay = 1400;
      jitterMax = 900;
    } else if (isSnakes) {
      baseDelay = room.snakesGame?.speed === 'fast' ? 1250 : 1850;
      jitterMax = 450;
    } else if (isBank) {
      if (room.bankGame?.pendingTrade) {
        baseDelay = 1050;
        jitterMax = 350;
      } else {
        baseDelay = room.bankGame?.turnStage === 'action' ? 1500 : 1750;
        jitterMax = 450;
      }
    } else if (isLudo) {
      baseDelay = room.ludoGame?.turnStage === 'choose-piece' ? 950 : 1350;
      jitterMax = 400;
    } else if (isDomino) {
      baseDelay = 1150;
      jitterMax = 450;
    } else if (isShayeb) {
      baseDelay = 1100;
      jitterMax = 450;
    } else if (isSpades) {
      baseDelay = room.spadesGame?.phase === 'bidding' ? 950 : 1050;
      jitterMax = 350;
    } else if (isIkhdaahom) {
      baseDelay = 1150;
      jitterMax = 650;
    } else if (isMafia) {
      baseDelay = 700;
      jitterMax = 400;
    } else if (isMeenElaqrab) {
      baseDelay = 850;
      jitterMax = 450;
    } else if (isWhoAmI) {
      baseDelay = 1350;
      jitterMax = 650;
    } else if (isMazad) {
      baseDelay = room.mazadGame?.phase === 'proving' ? 1150 : 950;
      jitterMax = 550;
    } else if (isTrivia || isFlags || isProverbs) {
      baseDelay = 850;
      jitterMax = 550;
    } else if (isBuzzer) {
      if (room.buzzerGame?.phase === 'answering') {
        baseDelay = 1100;
        jitterMax = 550;
      } else {
        baseDelay = room.buzzerGame?.isStealOpportunity ? 900 : 1400;
        jitterMax = 750;
      }
    }
    const jitter = Math.floor(Math.random() * jitterMax);
    const delayMs = baseDelay + jitter;

    const timer = window.setTimeout(async () => {
      if (cancelled || botTickInFlightRef.current) return;
      botTickInFlightRef.current = true;
      try {
        const changed = await service.runBotTick(room.code, profile.id);
        if (!changed && !cancelled && (isBuzzer || isMazad)) {
          retryTimer = window.setTimeout(() => {
            if (!cancelled) {
              setBotRetryNonce((n) => n + 1);
            }
          }, 700);
        }
      } catch {
        // Ignore transient transaction conflicts; next room update retries naturally
      } finally {
        botTickInFlightRef.current = false;
      }
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer);
      }
    };
  }, [isHost, profile.id, room, service, botRetryNonce]);

  return {
    mode: service.mode,
    connectionStatus,
    profile,
    room,
    playersList,
    isHost,
    inviteCode,
    isBusy,
    error,
    clearError: () => setError(null),
    setPlayerName,
    setAvatarId,
    createRoom,
    joinRoom,
    leaveRoom,
    selectGame,
    updateBaraSettings,
    updateMeenSettings,
    updateDrawSettings,
    updateTelephoneSettings,
    updateWyrSettings,
    updateLetterSettings,
    updateSnakesSettings,
    updateBankSettings,
    updateDominoSettings,
    updateSpadesSettings,
    updateIkhdaahomSettings,
    updateMafiaSettings,
    updateMeenElaqrabSettings,
    updateWhoAmISettings,
    updateMazadSettings,
    updateTriviaSettings,
    updateBuzzerSettings,
    updateFlagsSettings,
    updateProverbsSettings,
    startGame,
    startNextBaraRound,
    markBaraReady,
    beginBaraDiscussion,
    beginBaraVoting,
    castBaraVote,
    finalizeBaraVoting,
    submitBaraOutsiderGuess,
    simulateDemoBaraVotes: service.simulateDemoBaraVotes
      ? simulateDemoBaraVotes
      : undefined,
    castMeenVote,
    revealMeenRound,
    nextMeenRound,
    restartMeenGame,
    simulateDemoMeenVotes: service.simulateDemoMeenVotes
      ? simulateDemoMeenVotes
      : undefined,
    assignCodenamesPlayer,
    shuffleCodenamesTeams,
    launchCodenamesBoard,
    submitCodenamesClue,
    guessCodenamesCard,
    endCodenamesTurn,
    openCodenamesTeamSetup,
    simulateDemoCodenamesStep: service.simulateDemoCodenamesStep
      ? simulateDemoCodenamesStep
      : undefined,
    chooseDrawWord,
    syncDrawStrokes,
    submitDrawGuess,
    endDrawTurn,
    nextDrawTurn,
    restartDrawGame,
    simulateDemoDrawAction: service.simulateDemoDrawAction
      ? simulateDemoDrawAction
      : undefined,
    submitTelephoneText,
    submitTelephoneDrawing,
    advanceTelephoneStep,
    setTelephoneGalleryChain,
    voteTelephoneAward,
    revealTelephoneAwards,
    startNextTelephoneRound,
    simulateDemoTelephoneStep: service.simulateDemoTelephoneStep
      ? simulateDemoTelephoneStep
      : undefined,
    addCustomWyrQuestion,
    castWyrVote,
    revealWyrRound,
    nextWyrRound,
    restartWyrGame,
    submitLetterAnswers,
    endLetterWriting,
    setLetterReviewCategory,
    toggleLetterAnswerRejection,
    toggleLetterAnswerObjection,
    finishLetterReview,
    nextLetterRound,
    restartLetterGame,
    rollSnakesDice,
    restartSnakesGame,
    rollBankDice,
    payBankJailBail,
    buyBankProperty,
    buildBankProperty,
    sellBankBuilding,
    toggleBankMortgage,
    proposeBankTrade,
    respondBankTrade,
    cancelBankTrade,
    endBankTurn,
    declareBankBankruptcy,
    restartBankGame,
    rollLudoDice,
    moveLudoPiece,
    restartLudoGame,
    playDominoTile,
    drawDominoTile,
    passDominoTurn,
    startNextDominoRound,
    restartDominoGame,
    drawShayebCard,
    restartShayebGame,
    submitSpadesBid,
    playSpadesCard,
    startNextSpadesRound,
    restartSpadesGame,
    submitIkhdaahomBluff,
    advanceIkhdaahomToVoting,
    castIkhdaahomVote,
    revealIkhdaahomRound,
    nextIkhdaahomRound,
    restartIkhdaahomGame,
    submitMafiaNightAction,
    resolveMafiaNight,
    castMafiaDayVote,
    resolveMafiaDay,
    advanceMafiaToNextNight,
    restartMafiaGame,
    submitMeenElaqrabGuess,
    revealMeenElaqrabRound,
    nextMeenElaqrabRound,
    restartMeenElaqrabGame,
    revealWhoAmIHint,
    submitWhoAmIGuess,
    askWhoAmIQuestion,
    answerWhoAmIQuestion,
    endWhoAmITurn,
    nextWhoAmITurn,
    restartWhoAmIGame,
    placeMazadBid,
    passMazadBid,
    lockMazadBidding,
    submitMazadAnswer,
    finishMazadProving,
    toggleMazadAnswerRejection,
    finalizeMazadReview,
    nextMazadRound,
    restartMazadGame,
    submitTriviaAnswer,
    revealTriviaRound,
    nextTriviaRound,
    restartTriviaGame,
    pressBuzzer,
    submitBuzzerAnswer,
    resolveBuzzerTimeout,
    nextBuzzerRound,
    restartBuzzerGame,
    submitFlagsAnswer,
    revealFlagsRound,
    nextFlagsRound,
    restartFlagsGame,
    submitProverbsAnswer,
    revealProverbsRound,
    nextProverbsRound,
    restartProverbsGame,
    returnToLobby,
    kickPlayer,
    addBotPlayer,
    addDemoPlayer: service.addDemoPlayer ? addDemoPlayer : undefined,
  };
}
