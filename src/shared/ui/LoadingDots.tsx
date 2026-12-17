import { useMemo } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useLoop } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { colors, motion, opacity, radius, sizes, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';

export type LoadingDotsSize = 'sm' | 'md';

export interface LoadingDotsProps {
  readonly color?: ColorToken;
  readonly size?: LoadingDotsSize;
  /** Read by a screen reader, for example "Connecting". */
  readonly accessibilityLabel?: string;
}

/** Each dot starts its bounce this part of the cycle after the dot before it. */
const DOT_OFFSETS = [0, 0.15, 0.3] as const;
/** A dot goes up and comes down in the first half of the cycle, then it rests. */
const BOUNCE_INPUT = [0, 0.25, 0.5, 1];

const DOT_SIZE = {
  sm: sizes.dotSm,
  md: sizes.dot,
} as const satisfies Record<LoadingDotsSize, number>;

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    // Room for the bounce, so the dots never leave their own box.
    paddingTop: motion.distance.xs,
  },
  dot: {
    borderRadius: radius.full,
  },
});

function dotMotion(progress: Animated.Value, offset: number): AnimatedViewStyle {
  // "1 - offset" moves the dot later in the cycle and keeps the sum positive.
  const phase = Animated.modulo(Animated.add(progress, 1 - offset), 1);

  return {
    opacity: phase.interpolate({
      inputRange: BOUNCE_INPUT,
      outputRange: [opacity.dotRest, 1, opacity.dotRest, opacity.dotRest],
    }),
    transform: [
      {
        translateY: phase.interpolate({
          inputRange: BOUNCE_INPUT,
          outputRange: [0, -motion.distance.xs, 0, 0],
        }),
      },
    ],
  };
}

/**
 * Three dots that bounce one after the other. Use it where the wait has no known
 * length and a spinner would feel heavy: "connecting", "searching".
 */
export function LoadingDots({
  color = 'textSecondary',
  size = 'md',
  accessibilityLabel,
}: LoadingDotsProps): ReactElement {
  const progress = useLoop({ duration: motion.dotsPeriod });
  const dotSize = DOT_SIZE[size];
  const dotStyle: ViewStyle = { backgroundColor: colors[color], height: dotSize, width: dotSize };
  const dots = useMemo(
    () => DOT_OFFSETS.map(offset => ({ offset, style: dotMotion(progress, offset) })),
    [progress],
  );

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={styles.row}
    >
      {dots.map(dot => (
        <Animated.View key={dot.offset} style={[styles.dot, dotStyle, dot.style]} />
      ))}
    </View>
  );
}
