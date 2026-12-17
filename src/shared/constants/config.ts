/** Settings used on the JavaScript side. Native timeouts and limits live in Kotlin `Config`. */
export const APP_CONFIG = {
  defaultSignalingPort: 8765,
  toastDurationMs: 3500,
  roomIdLength: 6,
} as const;
