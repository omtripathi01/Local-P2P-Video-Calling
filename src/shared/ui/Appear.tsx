import type { ReactElement, ReactNode } from 'react';
import { Animated } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useAppear } from '@/shared/motion';
import type { AppearOptions } from '@/shared/motion';

export interface AppearProps extends AppearOptions {
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/**
 * Wraps content that should fade and slide in when it is first shown.
 *
 * For a list, give each item a `delay` of its position times `motion.staggerStep`:
 * the items then arrive one after the other.
 */
export function Appear({ children, style, testID, ...options }: AppearProps): ReactElement {
  const appearStyle = useAppear(options);

  return (
    <Animated.View style={[style, appearStyle]} testID={testID}>
      {children}
    </Animated.View>
  );
}
