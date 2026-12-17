import type { ReactElement } from 'react';
import { Animated } from 'react-native';

import { usePop } from '@/shared/motion';
import { IconButton } from '@/shared/ui';
import type { IconName } from '@/shared/ui';

export interface MediaToggleButtonProps {
  /** The state Kotlin reports. The button holds no state of its own. */
  readonly isOn: boolean;
  readonly onIcon: IconName;
  /** The crossed icon, shown while the device is off. */
  readonly offIcon: IconName;
  /** What a press does while the device is on, for example "Mute". */
  readonly turnOffLabel: string;
  /** What a press does while the device is off, for example "Unmute". */
  readonly turnOnLabel: string;
  readonly onPress: () => void;
}

/** The whole button gives a small jump. The icon inside adds its own, larger pop. */
const POP_FROM = 0.85;

/**
 * A call control that switches the microphone or the camera.
 *
 * While the device is off, the button turns light and shows the crossed icon:
 * it stands out as the thing to undo. The label always says what a press will
 * do. The button pops when the state changes, also when the change did not come
 * from a tap here, so the user sees that the switch really happened.
 */
export function MediaToggleButton({
  isOn,
  onIcon,
  offIcon,
  turnOffLabel,
  turnOnLabel,
  onPress,
}: MediaToggleButtonProps): ReactElement {
  const scale = usePop(isOn, { from: POP_FROM });
  const popStyle = { transform: [{ scale }] };

  return (
    <Animated.View style={popStyle}>
      <IconButton
        icon={isOn ? onIcon : offIcon}
        accessibilityLabel={isOn ? turnOffLabel : turnOnLabel}
        variant={isOn ? 'glass' : 'inverse'}
        onPress={onPress}
      />
    </Animated.View>
  );
}
