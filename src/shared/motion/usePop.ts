import { useEffect, useRef } from 'react';
import { Animated, useAnimatedValue } from 'react-native';

import { motion } from '@/shared/theme';

export interface PopOptions {
  /** The scale the pop starts from. Below 1 it grows in, above 1 it settles down. */
  readonly from?: number;
  /** Also pop when the component is first shown. Default: only on a change. */
  readonly onMount?: boolean;
}

const REST_SCALE = 1;

/**
 * A scale value that jumps and springs back to full size every time `key` changes.
 * It draws the eye to a value that just changed: a count, a toggled icon.
 *
 * Use the result as `transform: [{ scale }]`.
 */
export function usePop(key: string | number | boolean, options: PopOptions = {}): Animated.Value {
  const { from = motion.scale.popFrom, onMount = false } = options;
  const scale = useAnimatedValue(REST_SCALE);
  const isFirstRun = useRef(true);

  useEffect(() => {
    const isSkipped = isFirstRun.current && !onMount;
    isFirstRun.current = false;
    if (isSkipped) {
      return undefined;
    }
    scale.setValue(from);
    const animation = Animated.spring(scale, {
      toValue: REST_SCALE,
      ...motion.spring.pop,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [key, scale, from, onMount]);

  return scale;
}
