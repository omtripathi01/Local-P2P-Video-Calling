import { useCallback } from 'react';
import { Animated, useAnimatedValue } from 'react-native';

import { motion } from '@/shared/theme';

export interface PressScale {
  /** Use as `transform: [{ scale }]` on the view that should react. */
  readonly scale: Animated.Value;
  readonly onPressIn: () => void;
  readonly onPressOut: () => void;
}

const REST_SCALE = 1;

/**
 * A control shrinks a little under the finger and springs back when it is let go.
 * The movement tells the user that the touch was noticed, before anything else happens.
 */
export function usePressScale(scaleTo: number = motion.scale.pressed): PressScale {
  const scale = useAnimatedValue(REST_SCALE);

  const springTo = useCallback(
    (toValue: number): void => {
      Animated.spring(scale, { toValue, ...motion.spring.press, useNativeDriver: true }).start();
    },
    [scale],
  );
  const onPressIn = useCallback((): void => springTo(scaleTo), [springTo, scaleTo]);
  const onPressOut = useCallback((): void => springTo(REST_SCALE), [springTo]);

  return { scale, onPressIn, onPressOut };
}
