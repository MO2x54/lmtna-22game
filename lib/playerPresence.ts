import type { Player, PlayerDeviceType } from '../types/game';

export const AWAY_GRACE_PERIOD_MS = 60_000;
export const DESKTOP_HOST_DISCONNECT_TIMEOUT_MS = 10_000;
export const MOBILE_GRACE_PERIOD_MS = AWAY_GRACE_PERIOD_MS;
export const MOBILE_HOST_DISCONNECT_TIMEOUT_MS = 10_000;
export const HOST_DISCONNECT_TIMEOUT_MS = DESKTOP_HOST_DISCONNECT_TIMEOUT_MS;

export const PRESENCE_HEARTBEAT_INTERVAL_MS = 5_000;
export const MOBILE_STALE_HEARTBEAT_MS = 20_000;
export const DESKTOP_STALE_HEARTBEAT_MS = 75_000;
export const PRESENCE_STALE_HEARTBEAT_MS = DESKTOP_STALE_HEARTBEAT_MS;
export const PRESENCE_TEMP_BOT_TAKEOVER_MS = AWAY_GRACE_PERIOD_MS;
export const PRESENCE_GRACE_PERIOD_MS = AWAY_GRACE_PERIOD_MS;

export type PlayerPresenceState = 'online' | 'away' | 'offline';

let syncedServerTimeOffsetMs = 0;

export function setSyncedServerTimeOffset(offsetMs: number): void {
  if (typeof offsetMs === 'number' && Number.isFinite(offsetMs)) {
    syncedServerTimeOffsetMs = offsetMs;
  }
}

export function getSyncedServerNow(): number {
  return Date.now() + syncedServerTimeOffsetMs;
}

export function detectClientDeviceType(): PlayerDeviceType {
  if (typeof navigator === 'undefined') return 'desktop';
  const navWithUaData = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };
  if (navWithUaData.userAgentData?.mobile === true) {
    return 'mobile';
  }
  const ua = navigator.userAgent || '';
  const isMobileUa =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(
      ua,
    );
  const isIpadOs =
    navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1;
  if (isMobileUa || isIpadOs) {
    return 'mobile';
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches &&
    window.innerWidth < 1024
  ) {
    return 'mobile';
  }
  return 'desktop';
}

export function getPlayerDeviceType(player: Player | undefined): PlayerDeviceType {
  return player?.deviceType === 'mobile' ? 'mobile' : 'desktop';
}

export function getStaleHeartbeatMs(player: Player | undefined): number {
  return getPlayerDeviceType(player) === 'mobile'
    ? MOBILE_STALE_HEARTBEAT_MS
    : DESKTOP_STALE_HEARTBEAT_MS;
}

export function getHostDisconnectTimeoutMs(player: Player | undefined): number {
  return getPlayerDeviceType(player) === 'mobile'
    ? MOBILE_HOST_DISCONNECT_TIMEOUT_MS
    : DESKTOP_HOST_DISCONNECT_TIMEOUT_MS;
}

export function isPlayerExplicitlyDisconnected(player: Player | undefined): boolean {
  if (!player) return true;
  return (
    player.isOnline === false ||
    player.isConnected === false ||
    player.status === 'disconnected' ||
    typeof player.disconnectedAt === 'number'
  );
}

export function getPlayerAwaySinceMs(player: Player | undefined): number | null {
  if (!player) return null;
  if (typeof player.disconnectedAt === 'number' && typeof player.lastSeen === 'number') {
    // Cap disconnectedAt with lastSeen + two heartbeat intervals so normal 5-8s timer
    // jitter preserves the full 60s countdown while delayed socket teardown cannot extend it.
    return Math.min(
      player.disconnectedAt,
      player.lastSeen + PRESENCE_HEARTBEAT_INTERVAL_MS * 2,
    );
  }
  if (typeof player.disconnectedAt === 'number') {
    return player.disconnectedAt;
  }
  if (typeof player.lastSeen === 'number') {
    return player.lastSeen;
  }
  return null;
}

export function getMobileAwaySinceMs(player: Player | undefined): number | null {
  return getPlayerAwaySinceMs(player);
}

export function getPlayerPresenceState(
  player: Player | undefined,
  now = getSyncedServerNow(),
): PlayerPresenceState {
  if (!player) return 'offline';
  if (player.isBot && !player.isTemporaryBot) return 'online';
  if (player.isTemporaryBot) return 'offline';

  if (isPlayerExplicitlyDisconnected(player)) {
    const awaySince = getPlayerAwaySinceMs(player);
    if (awaySince !== null && now - awaySince < AWAY_GRACE_PERIOD_MS) {
      return 'away';
    }
    return 'offline';
  }

  const staleMs = getStaleHeartbeatMs(player);
  if (typeof player.lastSeen === 'number' && now - player.lastSeen >= staleMs) {
    return 'offline';
  }

  return 'online';
}

export function isPlayerAway(
  player: Player | undefined,
  now = getSyncedServerNow(),
): boolean {
  return getPlayerPresenceState(player, now) === 'away';
}

export function getAwayRemainingSec(
  player: Player | undefined,
  now = getSyncedServerNow(),
): number {
  if (!player || !isPlayerAway(player, now)) return 0;
  const awaySince = getPlayerAwaySinceMs(player);
  if (awaySince === null) return 0;
  const remainingMs = AWAY_GRACE_PERIOD_MS - Math.max(0, now - awaySince);
  if (remainingMs <= 0) return 0;
  return Math.max(
    1,
    Math.min(Math.ceil(AWAY_GRACE_PERIOD_MS / 1000), Math.ceil(remainingMs / 1000)),
  );
}

export function isPlayerOffline(
  player: Player | undefined,
  now = getSyncedServerNow(),
): boolean {
  return getPlayerPresenceState(player, now) === 'offline';
}

export function isHostDisconnected(
  player: Player | undefined,
  now = getSyncedServerNow(),
): boolean {
  if (!player) return true;
  if (player.isBot && !player.isTemporaryBot) return false;
  if (player.isTemporaryBot) return true;
  if (isPlayerExplicitlyDisconnected(player)) {
    return true;
  }
  return isPlayerOffline(player, now);
}

export function getOfflineElapsedSec(
  player: Player | undefined,
  now = getSyncedServerNow(),
): number {
  if (!player || !isPlayerOffline(player, now)) return 0;
  const awaySince = getPlayerAwaySinceMs(player);
  if (awaySince !== null) {
    return Math.max(0, Math.floor((now - awaySince) / 1000));
  }
  if (typeof player.disconnectedAt === 'number') {
    return Math.max(0, Math.floor((now - player.disconnectedAt) / 1000));
  }
  if (typeof player.lastSeen === 'number') {
    return Math.max(0, Math.floor((now - player.lastSeen) / 1000));
  }
  return 0;
}

export function formatOfflineDurationArabic(elapsedSec: number): string {
  if (elapsedSec < 5) return 'الآن';
  if (elapsedSec < 60) return `منذ ${elapsedSec}ث`;
  const mins = Math.floor(elapsedSec / 60);
  if (mins < 60) return `منذ ${mins} د`;
  return 'منذ أكثر من ساعة';
}

/**
 * Returns IDs of players who are actively participating (online/away humans + bots).
 * Excludes fully offline humans (past 60s away grace) so rounds never hang waiting for them.
 * Falls back to all player IDs if every player appears offline.
 */
export function getConnectedOrBotPlayerIds(
  players: Record<string, Player>,
  now = getSyncedServerNow(),
): string[] {
  const all = Object.values(players);
  if (all.length === 0) return [];
  const active = all.filter((p) => {
    if (!p) return false;
    if (p.isBot) return true;
    return !isPlayerOffline(p, now);
  });
  return (active.length > 0 ? active : all).map((p) => p.id);
}
