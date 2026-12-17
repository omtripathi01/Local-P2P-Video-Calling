import { useMemo } from 'react';

import { useLoop } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { motion } from '@/shared/theme';

/** One hop, a smaller second hop, and a rest before the next round. */
const BOUNCE_PERIOD_MS = 1600;
/** The moments of one round, as parts of the period. */
const BOUNCE_MOMENTS = [0, 0.14, 0.28, 0.4, 0.52, 1];
const BOUNCE_OFFSETS = [0, -motion.distance.sm, 0, -motion.distance.xs, 0, 0];

/**
 * A gentle bounce that repeats, for the button that accepts a ringing call. It
 * draws the eye to the answer most people want to give.
 *
 * `useLoop` rests while `isActive` is false and while the user has asked for
 * reduced motion, so the button then stands still.
 */
export function useAcceptBounce(isActive: boolean): AnimatedViewStyle {
  const progress = useLoop({ duration: BOUNCE_PERIOD_MS, active: isActive });

  return useMemo(
    () => ({
      transform: [
        {
          translateY: progress.interpolate({
            inputRange: BOUNCE_MOMENTS,
            outputRange: BOUNCE_OFFSETS,
          }),
        },
      ],
    }),
    [progress],
  );
}
