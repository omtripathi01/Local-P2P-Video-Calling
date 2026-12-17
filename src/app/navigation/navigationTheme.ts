import { DarkTheme } from '@react-navigation/native';
import type { Theme } from '@react-navigation/native';

import { colors } from '@/shared/theme';

/** Gives React Navigation our colours, so screen transitions never flash another colour. */
export const navigationTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.surface,
    text: colors.textPrimary,
    border: colors.border,
    primary: colors.primary,
    notification: colors.danger,
  },
};
