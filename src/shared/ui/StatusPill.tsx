import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Text } from '@/shared/ui/Text';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger';

export interface StatusPillProps {
  readonly tone: StatusTone;
  readonly label: string;
}

const TONE_COLOR = {
  neutral: 'textSecondary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
} as const satisfies Record<StatusTone, ColorToken>;

const DOT_SIZE = spacing.sm;

/** A status shown as a coloured dot and a word, so colour is never the only signal. */
export function StatusPill({ tone, label }: StatusPillProps): ReactElement {
  const dotStyle: ViewStyle = { backgroundColor: colors[TONE_COLOR[tone]] };

  return (
    <View style={styles.pill} accessibilityRole="text" accessibilityLabel={label}>
      <View style={[styles.dot, dotStyle]} />
      <Text variant="label">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  dot: {
    borderRadius: radius.pill,
    height: DOT_SIZE,
    width: DOT_SIZE,
  },
});
