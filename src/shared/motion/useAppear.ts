import { useEffect, useMemo } from 'react';
import { Animated, useAnimatedValue } from 'react-native';

import type { AnimatedViewStyle } from '@/shared/motion/motion.types';
import { useReducedMotion } from '@/shared/motion/useReducedMotion';
import { motion } from '@/shared/theme';

/** The side the content comes from. "none" only fades. */
export type AppearFrom = 'bottom' | 'top' | 'left' | 'right' | 'none';

export interface AppearOptions {
  /** Wait before the content enters. Use multiples of `motion.staggerStep` for a list. */
  readonly delay?: number;
  readonly from?: AppearFrom;
  readonly distance?: number;
  readonly duration?: number;
}

/** Where the content starts, as a horizontal and a vertical direction. */
const START_DIRECTION = {
  bottom: { x: 0, y: 1 },
  top: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  none: { x: 0, y: 0 },
} as const satisfies Record<AppearFrom, { readonly x: number; readonly y: number }>;

function buildStyle(
  progress: Animated.Value,
  from: AppearFrom,
  distance: number,
): AnimatedViewStyle {
  const direction = START_DIRECTION[from];
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [direction.x * distance, 0],
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [direction.y * distance, 0],
  });

  return { opacity: progress, transform: [{ translateX }, { translateY }] };
}

/**
 * Content fades in and slides into place once, when it is first shown.
 *
 * Returns a style for an `Animated.View`. With reduced motion the slide is left
 * out and the content is simply there.
 */
export function useAppear(options: AppearOptions = {}): AnimatedViewStyle {
  const {
    delay = 0,
    from = 'bottom',
    distance = motion.distance.md,
    duration = motion.duration.base,
  } = options;
  const progress = useAnimatedValue(0);
  const isReduced = useReducedMotion();

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay: isReduced ? 0 : delay,
      duration: isReduced ? 0 : duration,
      easing: motion.easing.enter,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [progress, delay, duration, isReduced]);

  return useMemo(
    () => buildStyle(progress, isReduced ? 'none' : from, distance),
    [progress, isReduced, from, distance],
  );
}
