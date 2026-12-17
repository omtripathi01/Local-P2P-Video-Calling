import { useEffect, useMemo, useState } from 'react';
import { Animated, useAnimatedValue } from 'react-native';

import { useReducedMotion } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { motion } from '@/shared/theme';
import type { Toast } from '@/shared/ui/toast/toast.store';

export interface ToastTransition {
  /** The toast to draw. It stays set while the toast slides out. */
  readonly toast: Toast | null;
  readonly style: AnimatedViewStyle;
}

/**
 * Slides a toast in from below and out again.
 *
 * The store drops the toast at once when its time is over. This hook keeps the
 * last toast until the way out has finished, so it does not vanish in one frame.
 */
export function useToastTransition(current: Toast | null): ToastTransition {
  const progress = useAnimatedValue(0);
  const [shown, setShown] = useState<Toast | null>(current);
  const isReduced = useReducedMotion();

  // A new toast is drawn in the same render in which it arrives.
  if (current !== null && current !== shown) {
    setShown(current);
  }
  const currentId = current?.id ?? null;

  useEffect(() => {
    const isEntering = currentId !== null;
    if (isEntering) {
      // A toast that replaces another one enters again from the start.
      progress.setValue(0);
    }
    const animation = Animated.timing(progress, {
      toValue: isEntering ? 1 : 0,
      duration: isReduced ? 0 : motion.duration.base,
      easing: isEntering ? motion.easing.enter : motion.easing.exit,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished && !isEntering) {
        setShown(null);
      }
    });

    return () => animation.stop();
  }, [currentId, progress, isReduced]);

  const style = useMemo((): AnimatedViewStyle => {
    const translateY = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [motion.distance.md, 0],
    });
    return { opacity: progress, transform: [{ translateY }] };
  }, [progress]);

  return { toast: shown, style };
}
