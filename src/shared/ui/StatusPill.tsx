import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useLoop } from '@/shared/motion';
import { colors, motion, opacity, radius, sizes, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Text } from '@/shared/ui/Text';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger';

export interface StatusPillProps {
  readonly tone: StatusTone;
  readonly label: string;
  /** The dot pulses while work is going on: connecting, searching. */
  readonly busy?: boolean;
}

const TONE_COLOR = {
  neutral: 'textSecondary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
} as const satisfies Record<StatusTone, ColorToken>;

/** A status shown as a coloured dot and a word, so colour is never the only signal. */
export function StatusPill({ tone, label, busy = false }: StatusPillProps): ReactElement {
  const progress = useLoop({ duration: motion.ringPeriod, active: busy });
  const dotStyle: ViewStyle = { backgroundColor: colors[TONE_COLOR[tone]] };
  // A copy of the dot that grows and fades behind it, like a ripple.
  const haloStyle = {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [opacity.ring, 0] }),
    transform: [
      {
        scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, motion.scale.haloMax] }),
      },
    ],
  };

  return (
    <View style={styles.pill} accessibilityRole="text" accessibilityLabel={label}>
      <View style={styles.dotFrame}>
        {busy ? <Animated.View style={[styles.dot, styles.halo, dotStyle, haloStyle]} /> : null}
        <View style={[styles.dot, dotStyle]} />
      </View>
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
  dotFrame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    borderRadius: radius.pill,
    height: sizes.dot,
    width: sizes.dot,
  },
  halo: {
    position: 'absolute',
  },
});
