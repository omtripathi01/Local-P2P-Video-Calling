import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { VideoPlaceholder } from '@/features/call/components/VideoPlaceholder';
import { RTCVideoView } from '@/native';
import { STRINGS } from '@/shared/constants';
import { colors, radius, sizes, spacing } from '@/shared/theme';

export interface LocalPreviewProps {
  readonly isCameraEnabled: boolean;
  /** The front camera is shown mirrored, as people expect from a selfie view. */
  readonly isFrontCamera: boolean;
}

/**
 * This phone's own camera as a small picture in the corner of the call screen.
 *
 * `overlay` tells the native view to draw above the large remote video. Without
 * it, Android may draw the two video surfaces in either order.
 *
 * The tile keeps its place and is never animated: a native video surface does
 * not follow a transform or an opacity of its parent.
 */
export function LocalPreview({ isCameraEnabled, isFrontCamera }: LocalPreviewProps): ReactElement {
  return (
    <View style={styles.preview}>
      {isCameraEnabled ? (
        <RTCVideoView streamType="local" mirror={isFrontCamera} overlay style={styles.video} />
      ) : (
        <VideoPlaceholder label={STRINGS.call.localCameraOff} size="compact" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    backgroundColor: colors.surface,
    borderColor: colors.glassBorder,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    height: sizes.localPreviewHeight,
    overflow: 'hidden',
    position: 'absolute',
    right: spacing.lg,
    top: spacing.lg,
    width: sizes.localPreviewWidth,
  },
  video: {
    flex: 1,
  },
});
