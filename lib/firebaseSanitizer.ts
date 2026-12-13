/**
 * Unified Firebase Realtime Database key & payload sanitization utilities.
 *
 * Firebase RTDB strictly forbids keys that are empty or contain any of:
 * '.', '#', '$', '/', '[', ']', or ASCII control characters (0x00-0x1F, 0x7F).
 * It also rejects `undefined` values and non-finite numbers (`NaN`, `Infinity`).
 */

const FIREBASE_FORBIDDEN_KEY_REGEX = /[.#$/\[\]\u0000-\u001F\u007F]/g;

/**
 * Preserves Firebase RTDB server value sentinels such as `serverTimestamp()`
 * (`{ '.sv': 'timestamp' }`) or `increment(n)` (`{ '.sv': { increment: n } }`).
 */
export function isFirebaseServerValue(value: unknown): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value as Record<string, unknown>);
  return keys.length === 1 && keys[0] === '.sv';
}

/**
 * Sanitizes a single Firebase RTDB key segment.
 * - Replaces forbidden characters ('.', '#', '$', '/', '[', ']', control chars) with '_'
 * - Guarantees a non-empty string (falls back to `fallback` if blank)
 * - Leaves already-valid keys completely unchanged
 */
export function sanitizeFirebaseKey(rawKey: string, fallback = 'key'): string {
  const safeFallback =
    typeof fallback === 'string' && fallback.trim().length > 0
      ? fallback.replace(FIREBASE_FORBIDDEN_KEY_REGEX, '_').trim() || 'key'
      : 'key';

  if (typeof rawKey !== 'string') {
    const coerced = String(rawKey ?? '').replace(FIREBASE_FORBIDDEN_KEY_REGEX, '_');
    return coerced.trim().length > 0 ? coerced : safeFallback;
  }

  const cleaned = rawKey.replace(FIREBASE_FORBIDDEN_KEY_REGEX, '_');
  if (cleaned.trim().length === 0) {
    return safeFallback;
  }
  return cleaned;
}

/**
 * Sanitizes a slash-delimited relative Firebase RTDB path (e.g. `players/p_123`
 * or `kickedSessionIds/sess_abc`) while preserving `/` path separators.
 */
export function sanitizeFirebasePath(rawPath: string): string {
  if (typeof rawPath !== 'string') return '';
  const segments = rawPath
    .split('/')
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)
    .map((segment) => sanitizeFirebaseKey(segment));
  return segments.join('/');
}

/**
 * Recursively sanitizes any value destined for Firebase RTDB (`set`, `runTransaction`,
 * or nested values inside `update`):
 * - Strips `undefined` properties and array entries
 * - Replaces non-finite numbers (`NaN`, `Infinity`) with `0`
 * - Sanitizes all nested object keys with `sanitizeFirebaseKey`
 * - Preserves `null` and Firebase ServerValue sentinels (`{ '.sv': ... }`)
 */
export function sanitizeFirebaseValue<T>(value: T): T {
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (isFirebaseServerValue(value)) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeFirebaseValue(item)) as unknown as T;
  }

  const clean: Record<string, unknown> = {};
  for (const [rawKey, rawVal] of Object.entries(value as Record<string, unknown>)) {
    if (rawVal === undefined) continue;
    const safeKey = sanitizeFirebaseKey(rawKey);
    clean[safeKey] = sanitizeFirebaseValue(rawVal);
  }
  return clean as T;
}

/**
 * Sanitizes a multi-path Firebase RTDB `update(ref, payload)` object.
 * - Top-level keys may contain `/` as relative RTDB paths; each path segment is sanitized
 *   individually while preserving `/` separators.
 * - All nested values and nested object keys are recursively sanitized via `sanitizeFirebaseValue`.
 * - `undefined` entries are omitted; `null` values are preserved to allow path deletions.
 */
export function sanitizeFirebaseUpdatePayload(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [rawKey, rawVal] of Object.entries(payload)) {
    if (rawVal === undefined) continue;
    const safeKey = rawKey.includes('/')
      ? sanitizeFirebasePath(rawKey)
      : sanitizeFirebaseKey(rawKey);
    if (!safeKey) continue;
    clean[safeKey] = sanitizeFirebaseValue(rawVal);
  }
  return clean;
}
