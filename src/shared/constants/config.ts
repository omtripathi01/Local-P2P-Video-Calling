/** Settings used on the JavaScript side. Native timeouts and limits live in Kotlin `Config`. */
export const APP_CONFIG = {
  defaultSignalingPort: 8765,
  toastDurationMs: 3500,
  roomIdLength: 6,
  /** Letters and digits that cannot be mistaken for each other (no I, L, O, 0 or 1). */
  roomIdAlphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
} as const;
