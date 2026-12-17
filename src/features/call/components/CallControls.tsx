import type { ReactElement } from 'react';

import type { MediaActions } from '@/features/call/hooks/useCallActions';
import { STRINGS } from '@/shared/constants';
import { Button, Stack } from '@/shared/ui';

export interface CallControlsProps {
  /** "End call" during a call, "Cancel" while it still rings. */
  readonly endLabel: string;
  readonly isEnding: boolean;
  /** The state of this phone as Kotlin reports it. The buttons hold no state of their own. */
  readonly isMicrophoneEnabled: boolean;
  readonly isCameraEnabled: boolean;
  readonly media: MediaActions;
  readonly onEnd: () => void;
}

/**
 * The controls at the bottom of the call screen: microphone, camera and camera
 * switch in one row, and the button that ends the call under them.
 *
 * Each toggle is labelled with what a press will do ("Mute" while the microphone
 * is on). A control that is off is drawn as primary, so it stands out as the thing
 * to undo.
 */
export function CallControls({
  endLabel,
  isEnding,
  isMicrophoneEnabled,
  isCameraEnabled,
  media,
  onEnd,
}: CallControlsProps): ReactElement {
  const { controls } = STRINGS.call;

  return (
    <Stack gap="md" align="center">
      <Stack direction="row" gap="sm" align="center" justify="center">
        <Button
          label={isMicrophoneEnabled ? controls.mute : controls.unmute}
          variant={isMicrophoneEnabled ? 'secondary' : 'primary'}
          accessibilityState={{ selected: !isMicrophoneEnabled }}
          onPress={media.toggleMicrophone}
        />
        <Button
          label={isCameraEnabled ? controls.cameraOff : controls.cameraOn}
          variant={isCameraEnabled ? 'secondary' : 'primary'}
          accessibilityState={{ selected: !isCameraEnabled }}
          onPress={media.toggleCamera}
        />
        {/* There is nothing to switch while the camera is closed. */}
        <Button
          label={controls.switchCamera}
          variant="secondary"
          disabled={!isCameraEnabled}
          onPress={media.switchCamera}
        />
      </Stack>
      <Button label={endLabel} variant="danger" size="large" loading={isEnding} onPress={onEnd} />
    </Stack>
  );
}
