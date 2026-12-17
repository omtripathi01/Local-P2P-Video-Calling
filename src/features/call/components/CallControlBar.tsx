import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { MediaToggleButton } from '@/features/call/components/MediaToggleButton';
import type { MediaActions } from '@/features/call/hooks/useCallActions';
import type { InCallChatState, InCallReactionsState } from '@/features/call/hooks/useInCallPanel';
import { STRINGS } from '@/shared/constants';
import { colors, radius, spacing } from '@/shared/theme';
import { IconButton } from '@/shared/ui';

export interface CallControlBarProps {
  /** The state of this phone as Kotlin reports it. The buttons hold no state of their own. */
  readonly isMicrophoneEnabled: boolean;
  readonly isCameraEnabled: boolean;
  readonly media: MediaActions;
  readonly reactions: InCallReactionsState;
  readonly chat: InCallChatState;
}

/**
 * The glass bar with the five everyday controls of a call: microphone, camera,
 * camera switch, reactions and chat.
 *
 * Five buttons of the smallest comfortable size, their gaps and the padding of
 * the bar take 304 of the 328 points that a 360 wide screen leaves. So the bar
 * fits on every phone, and it is as wide as its content and not as the screen.
 */
export function CallControlBar({
  isMicrophoneEnabled,
  isCameraEnabled,
  media,
  reactions,
  chat,
}: CallControlBarProps): ReactElement {
  const { controls } = STRINGS.call;

  return (
    <View style={styles.bar}>
      <MediaToggleButton
        isOn={isMicrophoneEnabled}
        onIcon="mic"
        offIcon="micOff"
        turnOffLabel={controls.mute}
        turnOnLabel={controls.unmute}
        onPress={media.toggleMicrophone}
      />
      <MediaToggleButton
        isOn={isCameraEnabled}
        onIcon="video"
        offIcon="videoOff"
        turnOffLabel={controls.cameraOff}
        turnOnLabel={controls.cameraOn}
        onPress={media.toggleCamera}
      />
      {/* There is nothing to switch while the camera is closed. */}
      <IconButton
        icon="switchCamera"
        accessibilityLabel={controls.switchCamera}
        variant="glass"
        disabled={!isCameraEnabled}
        onPress={media.switchCamera}
      />
      {/* Kotlin accepts a reaction only while the call is up. */}
      <IconButton
        icon="smile"
        accessibilityLabel={
          reactions.isPickerOpen ? controls.closeReactions : controls.openReactions
        }
        variant={reactions.isPickerOpen ? 'primary' : 'glass'}
        disabled={!reactions.canReact}
        onPress={reactions.onTogglePicker}
      />
      <IconButton
        icon="messageCircle"
        accessibilityLabel={controls.chat}
        variant="glass"
        badgeCount={chat.unreadCount}
        onPress={chat.onOpen}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.glassBorder,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.sm,
  },
});
