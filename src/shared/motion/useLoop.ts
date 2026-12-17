import { useEffect } from 'react';
import { Animated, useAnimatedValue } from 'react-native';
import type { EasingFunction } from 'react-native';

import { useReducedMotion } from '@/shared/motion/useReducedMotion';
import { motion } from '@/shared/theme';

export interface LoopOptions {
  /** The length of one run from 0 to 1, in milliseconds. */
  readonly duration: number;
  /** The loop runs only while this is true. Default: true. */
  readonly active?: boolean;
  readonly easing?: EasingFunction;
}

/**
 * A value that runs from 0 to 1 again and again. Interpolate it to get a pulse,
 * a spin or a bounce.
 *
 * It rests at 0 while `active` is false and while the user has asked for reduced
 * motion: a loop is exactly the kind of movement that setting removes.
 */
export function useLoop(options: LoopOptions): Animated.Value {
  const { duration, active = true, easing = motion.easing.linear } = options;
  const progress = useAnimatedValue(0);
  const isReduced = useReducedMotion();
  const isRunning = active && !isReduced;

  useEffect(() => {
    if (!isRunning) {
      progress.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration, easing, useNativeDriver: true }),
    );
    loop.start();

    return () => loop.stop();
  }, [progress, isRunning, duration, easing]);

  return progress;
}
