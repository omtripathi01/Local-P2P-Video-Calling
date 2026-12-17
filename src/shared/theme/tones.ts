import type { ColorToken } from '@/shared/theme/colors';

interface TonePair {
  /** The strong colour: an icon, a dot, a label. */
  readonly foreground: ColorToken;
  /** The soft background that goes behind the strong colour. */
  readonly muted: ColorToken;
}

/**
 * A tone is the meaning of a piece of UI: neutral, the app's accent, good, careful, bad.
 * A component asks for a tone and gets the matching pair of colours, so "success"
 * looks the same in a chip, a banner and an avatar.
 */
export const tones = {
  neutral: { foreground: 'textSecondary', muted: 'neutralMuted' },
  primary: { foreground: 'primary', muted: 'primaryMuted' },
  success: { foreground: 'success', muted: 'successMuted' },
  warning: { foreground: 'warning', muted: 'warningMuted' },
  danger: { foreground: 'danger', muted: 'dangerMuted' },
} as const satisfies Record<string, TonePair>;

export type Tone = keyof typeof tones;
