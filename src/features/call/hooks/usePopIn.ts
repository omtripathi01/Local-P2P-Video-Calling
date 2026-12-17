import { useEffect, useMemo } from 'react';
import { Animated, useAnimatedValue } from 'react-native';

import { useReducedMotion } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { motion } from '@/shared/theme';

function buildStyle(progress: Animated.Value): AnimatedViewStyle {
  return {
    // The spring goes a little past 1. The scale follows it, the opacity must not.
    opacity: progress.interpolate({
      inputRange: [0, 0.5],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [motion.scale.popFrom, 1],
        }),
      },
    ],
  };
}

/**
 * An item grows in with a small bounce, once, when it is first shown.
 *
 * For a row, give each item a `delay` of its position times `motion.staggerStep`:
 * the items then pop in one after the other. With reduced motion the item is
 * simply there.
 */
export function usePopIn(delay: number): AnimatedViewStyle {
  const progress = useAnimatedValue(0);
  const isReduced = useReducedMotion();

  useEffect(() => {
    if (isReduced) {
      progress.setValue(1);
      return undefined;
    }
    const animation = Animated.spring(progress, {
      toValue: 1,
      delay,
      ...motion.spring.pop,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [progress, delay, isReduced]);

  return useMemo(() => buildStyle(progress), [progress]);
}
