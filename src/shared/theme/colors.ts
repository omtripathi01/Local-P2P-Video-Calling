import { palette } from '@/shared/theme/palette';

/**
 * Semantic colours, named by purpose. A second theme would change this mapping only.
 */
export const colors = {
  background: palette.gray950,
  surface: palette.gray900,
  surfaceRaised: palette.gray850,
  /** A light control with a dark icon. It marks a switch that is off, such as a muted microphone. */
  inverseSurface: palette.gray50,

  textPrimary: palette.gray50,
  textSecondary: palette.gray400,
  textInverse: palette.gray950,

  primary: palette.blue500,
  primaryPressed: palette.blue600,
  success: palette.green500,
  danger: palette.red500,
  warning: palette.amber500,

  /** Soft backgrounds behind an icon, a chip or a banner of the same tone. */
  primaryMuted: palette.blueAlpha16,
  successMuted: palette.greenAlpha16,
  dangerMuted: palette.redAlpha16,
  warningMuted: palette.amberAlpha16,
  neutralMuted: palette.whiteAlpha08,

  border: palette.gray800,
  borderStrong: palette.gray700,

  /** Controls and labels that sit on top of video. The picture stays visible behind them. */
  glass: palette.inkAlpha56,
  glassStrong: palette.inkAlpha80,
  glassBorder: palette.whiteAlpha16,
  onVideo: palette.white,
  onVideoMuted: palette.whiteAlpha72,

  /** Dims the screen behind a sheet. */
  scrim: palette.blackAlpha60,
  overlay: palette.blackAlpha60,

  /** Chat: a message of this phone, and a message of the other phone. */
  bubbleMine: palette.blue500,
  bubbleTheirs: palette.gray850,
} as const;

export type ColorToken = keyof typeof colors;
