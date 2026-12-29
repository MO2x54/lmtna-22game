import { getGameById } from '../data/games';
import {
  DEFAULT_BILLIARDS_SETTINGS,
  getBilliardsMaxPlayers,
  normalizeBilliardsSettings,
} from './billiardsEngine';
import type { BilliardsSettings, GameId, RoomState } from '../types/game';

/**
 * Returns the strict maximum number of participating players allowed for a game
 * given its current room settings (e.g., Billiards 1v1 = 2, Billiards 2v2 = 4).
 */
export function getMaxPlayersForGame(
  gameId: GameId,
  billiardsSettings?: BilliardsSettings | null,
): number {
  if (gameId === 'billiards') {
    return getBilliardsMaxPlayers(
      normalizeBilliardsSettings(billiardsSettings ?? DEFAULT_BILLIARDS_SETTINGS),
    );
  }
  const game = getGameById(gameId);
  if (gameId === 'codenames' || gameId === 'minigolf' || game.unlimitedMaxPlayers) {
    return Number.POSITIVE_INFINITY;
  }
  return game.maxPlayers;
}

export function isUnlimitedMaxPlayers(maxPlayers: number): boolean {
  return !Number.isFinite(maxPlayers);
}

export function formatGamePlayersRange(game: {
  minPlayers: number;
  maxPlayers: number;
  unlimitedMaxPlayers?: boolean;
}): string {
  if (game.unlimitedMaxPlayers || !Number.isFinite(game.maxPlayers)) {
    return `${game.minPlayers}+`;
  }
  return `${game.minPlayers}–${game.maxPlayers}`;
}

export function formatMaxPlayersArabic(count: number): string {
  if (!Number.isFinite(count)) return 'مفتوح بدون حد أقصى';
  if (count <= 1) return 'لاعب واحد';
  if (count === 2) return 'لاعبين';
  if (count <= 10) return `${count} لاعبين`;
  return `${count} لاعباً`;
}

export function buildExceedsMaxPlayersMessage(params: {
  gameId: GameId;
  currentCount: number;
  maxPlayers?: number;
  billiardsSettings?: BilliardsSettings | null;
}): string {
  const game = getGameById(params.gameId);
  const normalizedBilliards =
    params.gameId === 'billiards'
      ? normalizeBilliardsSettings(
          params.billiardsSettings ?? DEFAULT_BILLIARDS_SETTINGS,
        )
      : null;
  const maxPlayers =
    params.maxPlayers ??
    getMaxPlayersForGame(params.gameId, params.billiardsSettings);
  const maxLabel = formatMaxPlayersArabic(maxPlayers);

  if (
    params.gameId === 'billiards' &&
    normalizedBilliards?.playFormat === 'one-vs-one' &&
    params.currentCount <= 4
  ) {
    return `الحد الأقصى للعبة ${game.title} (نمط 1 ضد 1) هو ${maxLabel} فقط (يوجد حالياً ${params.currentCount}). قلّل عدد اللاعبين، أو بدّل إلى نظام التيم (٢ ضد ٢)، أو اختر لعبة تناسب عددكم.`;
  }

  return `الحد الأقصى للعبة ${game.title} هو ${maxLabel} فقط (يوجد حالياً ${params.currentCount}). قلّل عدد اللاعبين في الغرفة أو اختر لعبة تناسب عددكم.`;
}

/**
 * Guards match start on both Firebase & Local room services so no game can ever
 * launch when active players exceed the game's maximum allowed player count.
 */
export function assertWithinMaxPlayers(room: RoomState): void {
  const activeCount = Object.keys(room.players ?? {}).length;
  const maxPlayers = getMaxPlayersForGame(
    room.selectedGameId,
    room.billiardsSettings,
  );
  if (!Number.isFinite(maxPlayers)) {
    return;
  }
  if (activeCount > maxPlayers) {
    throw new Error(
      buildExceedsMaxPlayersMessage({
        gameId: room.selectedGameId,
        currentCount: activeCount,
        maxPlayers,
        billiardsSettings: room.billiardsSettings,
      }),
    );
  }
}
