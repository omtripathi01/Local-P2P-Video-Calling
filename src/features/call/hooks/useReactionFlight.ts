import { useEffect, useMemo } from 'react';
import { Animated, useAnimatedValue, useWindowDimensions } from 'react-native';

import type { LiveReaction } from '@/features/call/store/reaction.store';
import { useReducedMotion } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { motion, spacing } from '@/shared/theme';

export interface ReactionFlightOptions {
  readonly reaction: LiveReaction;
  /** Called once, when the emoji has faded out. */
  readonly onLanded: (id: string) => void;
}

interface FlightPath {
  /** How high above its start the emoji is before it moves, in pixels. */
  readonly lift: number;
  /** How far the emoji rises, in pixels. */
  readonly rise: number;
  /** How far it swings to each side on the way. */
  readonly sway: number;
  /** Where its lane is, as a sideways shift from the edge it starts at. */
  readonly laneShift: number;
}

/** The emoji rises this part of the screen height. */
const RISE_RATIO = 0.5;
/** With reduced motion the emoji stays this part of the screen height above its start, clear of the controls. */
const STILL_LIFT_RATIO = 0.3;
const SWAY = motion.distance.md;
const LANE_STEP = spacing.xxxl;
/** The emoji is drawn larger than text of the same style, so it reads across a room. */
const FLIGHT_SCALE = 1.5;
/** It grows a little past its size before it settles: the "pop". */
const POP_OVERSHOOT = 1.15;

/**
 * Easing inside `interpolate` does not run on the UI thread, so the soft landing
 * is drawn with a few straight pieces: half of the way in the first third of the time.
 */
const RISE_MOMENTS = [0, 0.3, 0.6, 1];
const RISE_PARTS = [0, 0.5, 0.8, 1];
const SWAY_MOMENTS = [0, 0.25, 0.5, 0.75, 1];
const SWAY_PARTS = [0, 1, 0, -1, 0];

function buildStyle(progress: Animated.Value, path: FlightPath): AnimatedViewStyle {
  return {
    // In quickly, visible for most of the way, out slowly at the top.
    opacity: progress.interpolate({ inputRange: [0, 0.08, 0.7, 1], outputRange: [0, 1, 1, 0] }),
    transform: [
      {
        translateX: progress.interpolate({
          inputRange: SWAY_MOMENTS,
          outputRange: SWAY_PARTS.map(part => path.laneShift + part * path.sway),
        }),
      },
      {
        translateY: progress.interpolate({
          inputRange: RISE_MOMENTS,
          outputRange: RISE_PARTS.map(part => -(path.lift + part * path.rise)),
        }),
      },
      {
        scale: progress.interpolate({
          inputRange: [0, 0.1, 0.18, 1],
          outputRange: [
            motion.scale.popFrom * FLIGHT_SCALE,
            POP_OVERSHOOT * FLIGHT_SCALE,
            FLIGHT_SCALE,
            FLIGHT_SCALE,
          ],
        }),
      },
    ],
  };
}

/**
 * The flight of one emoji: it pops in at the bottom, rises with a small sway,
 * and fades out. The whole flight takes `motion.reactionLife`.
 *
 * An own reaction starts at the right edge and a reaction of the other phone at
 * the left edge. Each lane lies further towards the middle of the screen.
 *
 * With reduced motion the emoji does not travel. It fades in over the video,
 * clear of the controls, stays in place and fades out, so the reaction is still seen.
 */
export function useReactionFlight({
  reaction,
  onLanded,
}: ReactionFlightOptions): AnimatedViewStyle {
  const { id, lane, mine } = reaction;
  const progress = useAnimatedValue(0);
  const isReduced = useReducedMotion();
  const { height } = useWindowDimensions();

  useEffect(() => {
    const flight = Animated.timing(progress, {
      toValue: 1,
      duration: motion.reactionLife,
      easing: motion.easing.linear,
      useNativeDriver: true,
    });
    flight.start(({ finished }) => {
      // "finished" is false when the screen closed in the middle of the flight.
      if (finished) {
        onLanded(id);
      }
    });

    return () => flight.stop();
  }, [progress, id, onLanded]);

  return useMemo(() => {
    const towardsMiddle = mine ? -1 : 1;

    return buildStyle(progress, {
      lift: isReduced ? height * STILL_LIFT_RATIO : 0,
      rise: isReduced ? 0 : height * RISE_RATIO,
      sway: isReduced ? 0 : SWAY,
      laneShift: towardsMiddle * lane * LANE_STEP,
    });
  }, [progress, isReduced, height, lane, mine]);
}
