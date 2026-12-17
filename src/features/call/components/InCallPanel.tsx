import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CallControls } from '@/features/call/components/CallControls';
import { CallPhaseOverlay } from '@/features/call/components/CallPhaseOverlay';
import { CallSheetLayer } from '@/features/call/components/CallSheetLayer';
import { CallStatusChips } from '@/features/call/components/CallStatusChips';
import { LocalPreview } from '@/features/call/components/LocalPreview';
import { ReactionOverlay } from '@/features/call/components/ReactionOverlay';
import { VideoStage } from '@/features/call/components/VideoStage';
import type { MediaActions } from '@/features/call/hooks/useCallActions';
import { useInCallPanel } from '@/features/call/hooks/useInCallPanel';
import type { InCallView } from '@/features/call/store/call.selectors';
import { ChatSheet } from '@/features/chat';
import { STRINGS } from '@/shared/constants';

export interface InCallPanelProps {
  readonly view: InCallView;
  readonly isEnding: boolean;
  readonly media: MediaActions;
  readonly onEnd: () => void;
}

/**
 * A call both phones have agreed to: the other phone's video in full size, this
 * phone's camera as a small preview, the state of the call in the top left
 * corner, and the controls at the bottom.
 *
 * The children are layers, listed from back to front. The two video views never
 * move and never fade. Everything that animates (bars, emojis, the chat sheet)
 * is a sibling drawn on top of them.
 *
 * The overlay for "connecting" comes before the preview in this list on purpose:
 * it dims the large video and leaves this phone's own picture clear.
 */
export function InCallPanel({ view, isEnding, media, onEnd }: InCallPanelProps): ReactElement {
  const panel = useInCallPanel(view.kind);
  const isCallUp = view.kind === 'active';

  return (
    <View style={styles.panel}>
      {/* While the call is not up, the overlay explains the empty picture. */}
      <VideoStage
        streamType="remote"
        isVideoEnabled={view.isRemoteCameraEnabled}
        placeholderLabel={isCallUp ? STRINGS.call.remoteCameraOff : undefined}
      />
      {/* The whole video is one button: a tap shows or hides the controls. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={STRINGS.call.controls.toggle}
        style={StyleSheet.absoluteFill}
        onPress={panel.controls.onVideoTap}
      />
      <CallPhaseOverlay phase={view.kind} />
      <LocalPreview isCameraEnabled={view.isCameraEnabled} isFrontCamera={view.isFrontCamera} />
      <CallStatusChips view={view} motion={panel.controls.motion} />
      <ReactionOverlay />
      <CallControls view={view} media={media} isEnding={isEnding} onEnd={onEnd} panel={panel} />
      <CallSheetLayer>
        <ChatSheet visible={panel.chat.isOpen} onClose={panel.chat.onClose} />
      </CallSheetLayer>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
  },
});
