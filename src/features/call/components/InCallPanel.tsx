import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';

import { CallControls } from '@/features/call/components/CallControls';
import { CallDurationLabel } from '@/features/call/components/CallDurationLabel';
import { CallPhaseStatus } from '@/features/call/components/CallPhaseStatus';
import { CallStatusLabel } from '@/features/call/components/CallStatusLabel';
import { LocalPreview } from '@/features/call/components/LocalPreview';
import { VideoStage } from '@/features/call/components/VideoStage';
import type { MediaActions } from '@/features/call/hooks/useCallActions';
import type { InCallView } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { sizes, spacing } from '@/shared/theme';
import { Stack } from '@/shared/ui';

export interface InCallPanelProps {
  readonly view: InCallView;
  readonly isEnding: boolean;
  readonly media: MediaActions;
  readonly onEnd: () => void;
}

/**
 * A call both phones have agreed to: the other phone's video in full size, this
 * phone's camera as a small preview, the state of the call in the top left corner,
 * and the controls at the bottom.
 *
 * The labels are listed from most to least urgent: the state of the link, the
 * length of the call, then a muted microphone on either phone.
 */
export function InCallPanel({ view, isEnding, media, onEnd }: InCallPanelProps): ReactElement {
  return (
    <Stack flex={1} justify="between" padding="lg">
      <VideoStage
        streamType="remote"
        isVideoEnabled={view.isRemoteCameraEnabled}
        placeholderLabel={STRINGS.call.remoteCameraOff}
      />
      <LocalPreview isCameraEnabled={view.isCameraEnabled} isFrontCamera={view.isFrontCamera} />
      <Stack gap="sm" align="start" style={styles.status}>
        <CallPhaseStatus phase={view.kind} />
        {/* The count goes on while the call reconnects, so it is not tied to "active". */}
        <CallDurationLabel isRunning={view.kind !== 'connecting'} />
        {view.isMicrophoneEnabled ? null : (
          <CallStatusLabel label={STRINGS.call.localMicrophoneOff} />
        )}
        {view.isRemoteMicrophoneEnabled ? null : (
          <CallStatusLabel label={STRINGS.call.remoteMicrophoneOff} />
        )}
      </Stack>
      <CallControls
        endLabel={STRINGS.call.end}
        isEnding={isEnding}
        isMicrophoneEnabled={view.isMicrophoneEnabled}
        isCameraEnabled={view.isCameraEnabled}
        media={media}
        onEnd={onEnd}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  // Keeps the labels clear of this phone's own picture in the top right corner.
  status: {
    paddingRight: sizes.localPreviewWidth + spacing.md,
  },
});
