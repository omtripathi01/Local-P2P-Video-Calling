import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { CallActionButton } from '@/features/call/components/CallActionButton';
import { RingingLayout } from '@/features/call/components/RingingLayout';
import { VideoStage } from '@/features/call/components/VideoStage';
import type { OutgoingCallView } from '@/features/call/store/call.selectors';
import { STRINGS } from '@/shared/constants';
import { colors, motion } from '@/shared/theme';
import { Appear } from '@/shared/ui';

export interface OutgoingCallPanelProps {
  readonly view: OutgoingCallView;
  readonly isCancelling: boolean;
  readonly onCancel: () => void;
}

/**
 * The call this phone started, while it rings on the other phone. The caller
 * sees their own camera behind the screen, so they can check the picture before
 * the answer. The picture is dimmed to keep the text readable on any background.
 *
 * The dimming layer is a still view beside the video, not a parent of it: the
 * video itself is never faded or moved.
 */
export function OutgoingCallPanel({
  view,
  isCancelling,
  onCancel,
}: OutgoingCallPanelProps): ReactElement {
  return (
    <View style={styles.panel}>
      {/* No placeholder text: the content on top already fills the middle of the screen. */}
      <VideoStage
        streamType="local"
        isVideoEnabled={view.isCameraEnabled}
        isMirrored={view.isFrontCamera}
      />
      <View style={styles.scrim} />
      <RingingLayout
        title={STRINGS.call.outgoingTitle}
        subtitle={STRINGS.call.outgoingSubtitle}
        isWaiting
      >
        <Appear delay={motion.staggerStep}>
          <CallActionButton
            icon="phoneOff"
            variant="danger"
            label={STRINGS.call.cancel}
            loading={isCancelling}
            onPress={onCancel}
          />
        </Appear>
      </RingingLayout>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
  },
  scrim: {
    backgroundColor: colors.scrim,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
