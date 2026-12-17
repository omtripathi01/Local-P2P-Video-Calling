/**
 * Every error code the app knows.
 * The Kotlin enum `ErrorCode` (core/common) mirrors this list: keep both in step.
 */
export const ERROR_CODE = {
  E_UNKNOWN: 'E_UNKNOWN',
  E_INVALID_STATE: 'E_INVALID_STATE',
  E_INVALID_ARGUMENT: 'E_INVALID_ARGUMENT',
  E_NOT_CONNECTED: 'E_NOT_CONNECTED',
  E_ALREADY_RUNNING: 'E_ALREADY_RUNNING',
  E_SERVER_START_FAILED: 'E_SERVER_START_FAILED',
  E_CONNECT_FAILED: 'E_CONNECT_FAILED',
  E_CONNECT_TIMEOUT: 'E_CONNECT_TIMEOUT',
  E_ROOM_NOT_FOUND: 'E_ROOM_NOT_FOUND',
  E_ROOM_FULL: 'E_ROOM_FULL',
  E_VERSION_MISMATCH: 'E_VERSION_MISMATCH',
  E_CONNECTION_LOST: 'E_CONNECTION_LOST',
  E_HOST_CLOSED: 'E_HOST_CLOSED',
  E_PERMISSION_DENIED: 'E_PERMISSION_DENIED',
  E_NO_NETWORK: 'E_NO_NETWORK',
  E_MEDIA_FAILED: 'E_MEDIA_FAILED',
} as const;

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

const KNOWN_CODES: ReadonlySet<string> = new Set(Object.values(ERROR_CODE));

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && KNOWN_CODES.has(value);
}
