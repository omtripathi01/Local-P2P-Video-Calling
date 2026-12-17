import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { VideoPlaceholder } from '@/features/call/components/VideoPlaceholder';
import { RTCVideoView } from '@/native';
import type { VideoStreamType } from '@/native';
import { colors } from '@/shared/theme';

export interface VideoStageProps {
  readonly streamType: VideoStreamType;
  /** False while the camera behind this video is off. */
  readonly isVideoEnabled: boolean;
  readonly isMirrored?: boolean;
  /**
   * Shown in place of the video while the camera is off. Leave it out when
   * something drawn on top already explains the empty picture.
   */
  readonly placeholderLabel?: string;
}

/**
 * The large video that fills the call screen, behind everything else.
 *
 * It is positioned absolutely, so labels and controls are laid out above it as
 * if it were not there. The view is never animated: the video is drawn on a
 * native surface, and a moving or fading parent would tear the picture.
 */
export function VideoStage({
  streamType,
  isVideoEnabled,
  isMirrored = false,
  placeholderLabel,
}: VideoStageProps): ReactElement {
  return (
    <View style={styles.stage}>
      {isVideoEnabled ? (
        <RTCVideoView streamType={streamType} mirror={isMirrored} style={styles.video} />
      ) : null}
      {!isVideoEnabled && placeholderLabel !== undefined ? (
        <VideoPlaceholder label={placeholderLabel} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    backgroundColor: colors.background,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  video: {
    flex: 1,
  },
});
