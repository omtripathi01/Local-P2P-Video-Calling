import { useCallback } from 'react';
import { Animated, useAnimatedValue } from 'react-native';

import { motion } from '@/shared/theme';

export interface FocusProgress {
  /** 0 without focus, 1 with focus. Use it as the opacity of a focus ring. */
  readonly progress: Animated.Value;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
}

/**
 * Fades a focus mark in and out for an input.
 *
 * A border colour cannot be animated on the UI thread, an opacity can. So the
 * input draws a second, coloured border on top of the normal one and fades it.
 */
export function useFocusProgress(): FocusProgress {
  const progress = useAnimatedValue(0);

  const animateTo = useCallback(
    (toValue: number): void => {
      Animated.timing(progress, {
        toValue,
        duration: motion.duration.fast,
        easing: motion.easing.standard,
        useNativeDriver: true,
      }).start();
    },
    [progress],
  );
  const onFocus = useCallback((): void => animateTo(1), [animateTo]);
  const onBlur = useCallback((): void => animateTo(0), [animateTo]);

  return { progress, onFocus, onBlur };
}
