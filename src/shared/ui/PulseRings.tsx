import { useMemo } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useLoop } from '@/shared/motion';
import type { AnimatedViewStyle } from '@/shared/motion';
import { colors, motion, opacity, radius, sizes, tones } from '@/shared/theme';
import type { Tone } from '@/shared/theme';

/** The diameter the rings start from. Use the size of the `Avatar` in the middle. */
export type PulseSize = 'sm' | 'md' | 'lg' | 'xl';

export interface PulseRingsProps {
  /** Drawn in the middle, on top of the rings. */
  readonly children?: ReactNode;
  readonly size?: PulseSize;
  readonly tone?: Tone;
  /** The rings are drawn and move only while this is true. Default: true. */
  readonly active?: boolean;
}

/** Each ring starts this part of the period after the one before it. */
const RING_OFFSETS = [0, 1 / 3, 2 / 3] as const;

const CORE_SIZE = {
  sm: sizes.avatarSm,
  md: sizes.avatarMd,
  lg: sizes.avatarLg,
  xl: sizes.avatarXl,
} as const satisfies Record<PulseSize, number>;

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    borderRadius: radius.full,
    position: 'absolute',
  },
});

/** One ring: it grows from the size of the core and fades out on the way. */
function ringMotion(progress: Animated.Value, offset: number): AnimatedViewStyle {
  const phase = Animated.modulo(Animated.add(progress, offset), 1);

  return {
    opacity: phase.interpolate({ inputRange: [0, 1], outputRange: [opacity.ring, 0] }),
    transform: [
      { scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, motion.scale.ringMax] }) },
    ],
  };
}

/**
 * Rings that grow out from behind an avatar or a button and fade, again and again.
 * They say "something is happening here": a call is ringing, a search is running.
 *
 * The frame is as large as the fully grown rings, so they never cover a neighbour.
 * With reduced motion the rings do not move. They stay as a soft, still halo.
 */
export function PulseRings({
  children,
  size = 'lg',
  tone = 'primary',
  active = true,
}: PulseRingsProps): ReactElement {
  const progress = useLoop({ duration: motion.ringPeriod, active });
  const coreSize = CORE_SIZE[size];
  const frameSize = coreSize * motion.scale.ringMax;
  const frameStyle: ViewStyle = { height: frameSize, width: frameSize };
  const ringStyle: ViewStyle = {
    backgroundColor: colors[tones[tone].foreground],
    height: coreSize,
    width: coreSize,
  };
  const ringMotions = useMemo(
    () => RING_OFFSETS.map(offset => ({ offset, style: ringMotion(progress, offset) })),
    [progress],
  );

  return (
    <View style={[styles.frame, frameStyle]}>
      {active
        ? ringMotions.map(ring => (
            <Animated.View key={ring.offset} style={[styles.ring, ringStyle, ring.style]} />
          ))
        : null}
      {children}
    </View>
  );
}
