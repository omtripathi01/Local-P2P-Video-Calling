import { useCallback } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Pressable } from 'react-native';
import type { GestureResponderEvent, PressableProps, StyleProp, ViewStyle } from 'react-native';

import { tapHaptic, usePressScale } from '@/shared/motion';

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  readonly children?: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  /** A very short vibration on press, for a control whose touch should be felt. */
  readonly haptic?: boolean;
  /** How small the control gets under the finger. 1 switches the effect off. */
  readonly scaleTo?: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * A pressable that shrinks a little under the finger and springs back.
 * Every tappable thing in the app is built on it, so every touch feels the same.
 */
export function PressableScale({
  children,
  style,
  haptic = false,
  scaleTo,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps): ReactElement {
  const { scale, onPressIn: shrink, onPressOut: release } = usePressScale(scaleTo);
  const scaleStyle = { transform: [{ scale }] };

  const handlePressIn = useCallback(
    (event: GestureResponderEvent): void => {
      shrink();
      if (haptic) {
        tapHaptic();
      }
      onPressIn?.(event);
    },
    [shrink, haptic, onPressIn],
  );
  const handlePressOut = useCallback(
    (event: GestureResponderEvent): void => {
      release();
      onPressOut?.(event);
    },
    [release, onPressOut],
  );

  return (
    <AnimatedPressable
      {...rest}
      style={[style, scaleStyle]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      {children}
    </AnimatedPressable>
  );
}
