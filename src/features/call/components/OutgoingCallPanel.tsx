import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';

import { CallControls } from '@/features/call/components/CallControls';
import { CallStatusLabel } from '@/features/call/components/CallStatusLabel';
import { VideoStage } from '@/features/call/components/VideoStage';
import type { MediaActions } from '@/features/call/hooks/useCallActions';
import type { OutgoingCallView } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { Stack } from '@/shared/ui';

export interface OutgoingCallPanelProps {
  readonly view: OutgoingCallView;
  readonly isCancelling: boolean;
  readonly media: MediaActions;
  readonly onCancel: () => void;
}

/**
 * The call this phone started, while it rings on the other phone. The caller sees
 * their own camera in full size, so they can check the picture before the answer.
 */
export function OutgoingCallPanel({
  view,
  isCancelling,
  media,
  onCancel,
}: OutgoingCallPanelProps): ReactElement {
  return (
    <Stack flex={1} justify="between" style={styles.panel}>
      <VideoStage
        streamType="local"
        isVideoEnabled={view.isCameraEnabled}
        isMirrored={view.isFrontCamera}
        placeholderLabel={STRINGS.call.localCameraOff}
      />
      <CallStatusLabel label={STRINGS.call.outgoingTitle} detail={STRINGS.call.outgoingSubtitle} />
      <CallControls
        endLabel={STRINGS.call.cancel}
        isEnding={isCancelling}
        isMicrophoneEnabled={view.isMicrophoneEnabled}
        isCameraEnabled={view.isCameraEnabled}
        media={media}
        onEnd={onCancel}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: spacing.lg,
  },
});
