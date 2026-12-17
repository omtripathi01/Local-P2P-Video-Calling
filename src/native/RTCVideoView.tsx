import type { ReactElement } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import RTCVideoViewNativeComponent from '@/native/specs/RTCVideoViewNativeComponent';

/** Which video a view draws: this phone's camera, or the other phone's. */
export type VideoStreamType = 'local' | 'remote';

/** 'cover' fills the view and crops the picture. 'contain' shows the whole picture. */
export type VideoObjectFit = 'cover' | 'contain';

export interface RTCVideoViewProps {
  readonly streamType: VideoStreamType;
  /** Flip the picture left to right, as a mirror does. Used for the front camera preview. */
  readonly mirror?: boolean;
  readonly objectFit?: VideoObjectFit;
  /** Draw above another video view. Needed for a small preview that sits on a large one. */
  readonly overlay?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/**
 * The view that shows live video.
 *
 * Frames never reach JavaScript: Kotlin draws them straight onto the native view.
 * This wrapper keeps the Codegen spec out of feature code and makes `streamType`
 * required, so a screen always says which video it wants.
 */
export function RTCVideoView({
  streamType,
  mirror = false,
  objectFit = 'cover',
  overlay = false,
  style,
  testID,
}: RTCVideoViewProps): ReactElement {
  return (
    <RTCVideoViewNativeComponent
      streamType={streamType}
      mirror={mirror}
      objectFit={objectFit}
      overlay={overlay}
      style={style}
      testID={testID}
    />
  );
}
