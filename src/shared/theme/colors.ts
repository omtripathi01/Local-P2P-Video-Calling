import { palette } from '@/shared/theme/palette';

/**
 * Semantic colours, named by purpose. A second theme would change this mapping only.
 */
export const colors = {
  background: palette.gray950,
  surface: palette.gray900,
  surfaceRaised: palette.gray850,
  textPrimary: palette.gray50,
  textSecondary: palette.gray400,
  textInverse: palette.gray950,
  primary: palette.blue500,
  success: palette.green500,
  danger: palette.red500,
  warning: palette.amber500,
  border: palette.gray800,
  overlay: palette.blackAlpha60,
} as const;

export type ColorToken = keyof typeof colors;
