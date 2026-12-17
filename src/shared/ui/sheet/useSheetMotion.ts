import { useEffect, useMemo, useState } from 'react';
import { Animated, useAnimatedValue } from 'react-native';
import type { GestureResponderHandlers } from 'react-native';

import { useReducedMotion } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { motion } from '@/shared/theme';
import { useSheetDrag } from '@/shared/ui/sheet/useSheetDrag';

export interface SheetMotionOptions {
  readonly visible: boolean;
  /** The height of the sheet in pixels. It travels this far to leave the screen. */
  readonly height: number;
  readonly onClose: () => void;
}

export interface SheetMotion {
  /** False once the sheet is closed and has fully left. Nothing is drawn then. */
  readonly isMounted: boolean;
  readonly scrimStyle: AnimatedViewStyle;
  readonly sheetStyle: AnimatedViewStyle;
  /** Spread these on the handle of the sheet. */
  readonly dragHandlers: GestureResponderHandlers;
}

function openAnimation(progress: Animated.Value, isReduced: boolean): Animated.CompositeAnimation {
  if (isReduced) {
    return Animated.timing(progress, { toValue: 1, duration: 0, useNativeDriver: true });
  }
  return Animated.spring(progress, { toValue: 1, ...motion.spring.sheet, useNativeDriver: true });
}

function closeAnimation(progress: Animated.Value, isReduced: boolean): Animated.CompositeAnimation {
  return Animated.timing(progress, {
    toValue: 0,
    duration: isReduced ? 0 : motion.duration.base,
    easing: motion.easing.exit,
    useNativeDriver: true,
  });
}

/**
 * Drives a sheet: it slides up on a spring while the area behind it dims, and it
 * slides out before it is removed. The sheet stays mounted during the way out,
 * otherwise it would vanish with no animation.
 */
export function useSheetMotion(options: SheetMotionOptions): SheetMotion {
  const { visible, height, onClose } = options;
  const progress = useAnimatedValue(0);
  const drag = useAnimatedValue(0);
  const [isMounted, setIsMounted] = useState(visible);
  const isReduced = useReducedMotion();
  const dragHandlers = useSheetDrag({ drag, height, onClose });

  // Mount in the same render that asks for the sheet, so the way in starts at once.
  if (visible && !isMounted) {
    setIsMounted(true);
  }

  useEffect(() => {
    if (visible) {
      drag.setValue(0);
      const opening = openAnimation(progress, isReduced);
      opening.start();
      return () => opening.stop();
    }
    const closing = closeAnimation(progress, isReduced);
    closing.start(({ finished }) => {
      // "finished" is false when the sheet was opened again on its way out.
      if (finished) {
        setIsMounted(false);
      }
    });
    return () => closing.stop();
  }, [visible, progress, drag, isReduced]);

  const sheetStyle = useMemo((): AnimatedViewStyle => {
    const slide = progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] });
    return { transform: [{ translateY: Animated.add(slide, drag) }] };
  }, [progress, drag, height]);
  const scrimStyle = useMemo((): AnimatedViewStyle => ({ opacity: progress }), [progress]);

  return { isMounted, scrimStyle, sheetStyle, dragHandlers };
}
