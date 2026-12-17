import { useEffect, useMemo } from 'react';
import { Animated, useAnimatedValue } from 'react-native';

import { useReducedMotion } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { motion, sizes, spacing } from '@/shared/theme';

export interface ControlsMotion {
  /** The call timer at the top: it fades and slides up. */
  readonly timerStyle: AnimatedViewStyle;
  /** The chips under the timer. They stay, and move up into the place the timer leaves. */
  readonly chipsStyle: AnimatedViewStyle;
  /** The controls at the bottom: they fade and slide down. */
  readonly controlsStyle: AnimatedViewStyle;
}

/** The height the timer chip takes in the column, with the gap under it. */
const TIMER_SLOT = sizes.chip + spacing.sm;

function buildStyles(progress: Animated.Value): ControlsMotion {
  const slideFrom = (offset: number): Animated.AnimatedInterpolation<number> =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] });

  return {
    timerStyle: {
      opacity: progress,
      transform: [{ translateY: slideFrom(-motion.distance.md) }],
    },
    chipsStyle: { transform: [{ translateY: slideFrom(-TIMER_SLOT) }] },
    controlsStyle: {
      opacity: progress,
      transform: [{ translateY: slideFrom(motion.distance.lg) }],
    },
  };
}

/**
 * Moves the bars of the call screen in and out.
 *
 * Only transforms and opacity change, so the animation runs on the UI thread and
 * the layout is never calculated again. These styles go on the bars only: a view
 * that contains video must not be animated.
 *
 * With reduced motion the bars switch without travelling.
 */
export function useControlsMotion(isVisible: boolean): ControlsMotion {
  const progress = useAnimatedValue(1);
  const isReduced = useReducedMotion();

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: isVisible ? 1 : 0,
      duration: isReduced ? 0 : motion.duration.base,
      easing: isVisible ? motion.easing.enter : motion.easing.exit,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [progress, isVisible, isReduced]);

  return useMemo(() => buildStyles(progress), [progress]);
}
