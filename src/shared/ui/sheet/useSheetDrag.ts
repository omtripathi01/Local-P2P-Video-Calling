import { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder } from 'react-native';
import type { GestureResponderHandlers } from 'react-native';

import { motion } from '@/shared/theme';

export interface SheetDragOptions {
  /** How far the finger has pulled the sheet down, in pixels. */
  readonly drag: Animated.Value;
  readonly height: number;
  readonly onClose: () => void;
}

/** A pull of this part of the sheet's height closes it. */
const CLOSE_DISTANCE_RATIO = 0.25;
/** A quick flick down closes it too. Pixels per millisecond. */
const CLOSE_VELOCITY = 0.8;
/** Movement below this is a tap, not a drag. */
const DRAG_SLOP = 4;

/**
 * Lets the user pull the sheet down by its handle. Far enough, or fast enough,
 * closes it. Otherwise it springs back.
 */
export function useSheetDrag(options: SheetDragOptions): GestureResponderHandlers {
  const { drag, height, onClose } = options;
  // The gesture object must stay the same for a whole drag. It reads the newest
  // height and callback through this ref, so it never has to be rebuilt mid-drag.
  const latest = useRef({ height, onClose });
  useEffect(() => {
    latest.current = { height, onClose };
  });

  const responder = useMemo(() => {
    const settle = (): void => {
      Animated.spring(drag, { toValue: 0, ...motion.spring.sheet, useNativeDriver: true }).start();
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_event, gesture) => gesture.dy > DRAG_SLOP,
      // The sheet follows the finger down. It never goes above its open position.
      onPanResponderMove: (_event, gesture) => drag.setValue(Math.max(0, gesture.dy)),
      onPanResponderRelease: (_event, gesture) => {
        const isFarEnough = gesture.dy > latest.current.height * CLOSE_DISTANCE_RATIO;
        if (isFarEnough || gesture.vy > CLOSE_VELOCITY) {
          latest.current.onClose();
          return;
        }
        settle();
      },
      onPanResponderTerminate: settle,
    });
  }, [drag]);

  return responder.panHandlers;
}
