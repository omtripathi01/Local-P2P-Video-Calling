/**
 * Whether the app may use the camera and the microphone. Both are needed for a
 * call, so they are treated as one permission.
 */
export const MEDIA_PERMISSION_STATUS = {
  GRANTED: 'granted',
  /** Not granted, and Android will still show its dialog when asked. */
  DENIED: 'denied',
  /** Refused for good: Android no longer shows the dialog. Only Settings can change it. */
  BLOCKED: 'blocked',
} as const;

export type MediaPermissionStatus =
  (typeof MEDIA_PERMISSION_STATUS)[keyof typeof MEDIA_PERMISSION_STATUS];
