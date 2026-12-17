import type { ReactElement } from 'react';

import { CallControlButton } from '@/features/call/components/CallControlButton';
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
 * switch as one row of equal buttons, and the red button that ends the call on a
 * line of its own, so it is not hit by mistake.
 *
 * Each toggle is labelled with what a press will do ("Mute" while the microphone
 * is on). A control whose device is off is drawn filled, so it stands out as the
 * thing to undo.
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
    <Stack gap="lg">
      <Stack direction="row" gap="sm">
        <CallControlButton
          label={isMicrophoneEnabled ? controls.mute : controls.unmute}
          isOn={isMicrophoneEnabled}
          onPress={media.toggleMicrophone}
        />
        <CallControlButton
          label={isCameraEnabled ? controls.cameraOff : controls.cameraOn}
          isOn={isCameraEnabled}
          onPress={media.toggleCamera}
        />
        {/* There is nothing to switch while the camera is closed. */}
        <CallControlButton
          label={controls.switchCamera}
          disabled={!isCameraEnabled}
          onPress={media.switchCamera}
        />
      </Stack>
      <Button
        label={endLabel}
        variant="danger"
        size="large"
        fullWidth
        loading={isEnding}
        onPress={onEnd}
      />
    </Stack>
  );
}
