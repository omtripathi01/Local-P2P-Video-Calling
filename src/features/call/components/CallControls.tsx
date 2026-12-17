import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { CallControlBar } from '@/features/call/components/CallControlBar';
import { ReactionPicker } from '@/features/call/components/ReactionPicker';
import type { MediaActions } from '@/features/call/hooks/useCallActions';
import type { InCallPanelModel } from '@/features/call/hooks/useInCallPanel';
import type { InCallView } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { IconButton } from '@/shared/ui';

export interface CallControlsProps {
  readonly view: InCallView;
  readonly media: MediaActions;
  readonly isEnding: boolean;
  readonly onEnd: () => void;
  readonly panel: InCallPanelModel;
}

/**
 * Everything at the bottom of a running call: the reaction picker while it is
 * open, the bar with the everyday controls, and the red button that ends the
 * call. The red button is the largest and stands alone under the bar, so it is
 * easy to find and hard to hit by mistake.
 *
 * The block fades and slides away with the other bars. While it is hidden it
 * takes no touches and a screen reader does not find its buttons.
 */
export function CallControls({
  view,
  media,
  isEnding,
  onEnd,
  panel,
}: CallControlsProps): ReactElement {
  const { controls, reactions, chat } = panel;

  return (
    <Animated.View
      style={[styles.controls, controls.motion.controlsStyle]}
      // "box-none": the gaps between the buttons let a tap through to the video.
      pointerEvents={controls.isVisible ? 'box-none' : 'none'}
      importantForAccessibility={controls.isVisible ? 'auto' : 'no-hide-descendants'}
      // Any touch on a control is a sign that the user still needs the controls.
      onTouchStart={controls.onTouch}
    >
      {reactions.isPickerOpen ? <ReactionPicker onPick={reactions.onPick} /> : null}
      <CallControlBar
        isMicrophoneEnabled={view.isMicrophoneEnabled}
        isCameraEnabled={view.isCameraEnabled}
        media={media}
        reactions={reactions}
        chat={chat}
      />
      <IconButton
        icon="phoneOff"
        accessibilityLabel={STRINGS.call.end}
        variant="danger"
        size="xl"
        loading={isEnding}
        onPress={onEnd}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  controls: {
    alignItems: 'center',
    bottom: spacing.lg,
    gap: spacing.lg,
    left: spacing.lg,
    position: 'absolute',
    right: spacing.lg,
  },
});
