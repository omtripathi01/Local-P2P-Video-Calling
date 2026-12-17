/** Settings used on the JavaScript side. Native timeouts and limits live in Kotlin `Config`. */
export const APP_CONFIG = {
  defaultSignalingPort: 8765,
  toastDurationMs: 3500,
  roomIdLength: 6,
  /** Letters and digits that cannot be mistaken for each other (no I, L, O, 0 or 1). */
  roomIdAlphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  /** The longest chat message Kotlin accepts. The same number is in Kotlin `Config`. */
  chatMaxLength: 1000,
  /** The emojis a call can send. Kotlin accepts exactly these (Kotlin `Config`), in this order. */
  reactionEmojis: ['👍', '❤️', '😂', '😮', '👏', '🎉'],
} as const;
