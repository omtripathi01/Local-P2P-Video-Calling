import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { CallControls } from '@/features/call/components/CallControls';
import { CallStatusLabel } from '@/features/call/components/CallStatusLabel';
import { LocalPreview } from '@/features/call/components/LocalPreview';
import { VideoStage } from '@/features/call/components/VideoStage';
import type { InCallPhase, InCallView } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { Stack } from '@/shared/ui';

export interface InCallPanelProps {
  readonly view: InCallView;
  readonly isEnding: boolean;
  readonly onEnd: () => void;
}

/** `null` means no label: a call that runs normally needs no words on the video. */
const PHASE_LABEL = {
  connecting: STRINGS.call.status.connecting,
  active: null,
  reconnecting: STRINGS.call.status.reconnecting,
} as const satisfies Record<InCallPhase, string | null>;

/**
 * A call both phones have agreed to: the other phone's video in full size, this
 * phone's camera as a small preview, the status while the link is not up, and the
 * controls at the bottom.
 */
export function InCallPanel({ view, isEnding, onEnd }: InCallPanelProps): ReactElement {
  const phaseLabel = PHASE_LABEL[view.kind];

  return (
    <Stack flex={1} justify="between" style={styles.panel}>
      <VideoStage
        streamType="remote"
        isVideoEnabled={view.isRemoteCameraEnabled}
        placeholderLabel={STRINGS.call.remoteCameraOff}
      />
      <LocalPreview isCameraEnabled={view.isCameraEnabled} isFrontCamera={view.isFrontCamera} />
      {/* An empty view keeps the controls at the bottom when there is no label. */}
      {phaseLabel === null ? <View /> : <CallStatusLabel label={phaseLabel} />}
      <CallControls endLabel={STRINGS.call.end} isEnding={isEnding} onEnd={onEnd} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: spacing.lg,
  },
});
