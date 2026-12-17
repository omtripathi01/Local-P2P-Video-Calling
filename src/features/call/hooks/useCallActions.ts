import { useCallback, useMemo } from 'react';

import { useMediaCommand } from '@/features/call/hooks/useMediaCommand';
import { selectCallStatus, useCallStore } from '@/features/call/store/call.store';
import { MEDIA_PERMISSION_STATUS } from '@/features/permissions';
import {
  acceptCall,
  CALL_STATUS,
  endCall,
  rejectCall,
  switchCamera,
  toggleCamera,
  toggleMicrophone,
  useNativeCommand,
} from '@/native';
import { createLogger } from '@/shared/utils';

const log = createLogger('Call');

export interface CallActions {
  readonly accept: () => void;
  readonly reject: () => void;
  readonly end: () => void;
  readonly openSettings: () => void;
  readonly media: MediaActions;
  /** True while the permission dialog is open and until Kotlin has answered. */
  readonly isAccepting: boolean;
  readonly isRejecting: boolean;
  readonly isEnding: boolean;
  /** True when Android no longer asks for camera and microphone access. */
  readonly isPermissionBlocked: boolean;
}

/** The controls for this phone's own microphone and camera. */
export interface MediaActions {
  readonly toggleMicrophone: () => void;
  readonly toggleCamera: () => void;
  readonly switchCamera: () => void;
}

/**
 * The three media commands. The buttons do not keep their own on/off state: Kotlin
 * publishes the real state in the next snapshot, and the buttons show that.
 */
function useMediaActions(): MediaActions {
  const { run: runToggleMicrophone } = useNativeCommand(toggleMicrophone);
  const { run: runToggleCamera } = useNativeCommand(toggleCamera);
  const { run: runSwitchCamera } = useNativeCommand(switchCamera);

  return useMemo(
    () => ({
      toggleMicrophone: () => runToggleMicrophone(),
      toggleCamera: () => runToggleCamera(),
      switchCamera: () => runSwitchCamera(),
    }),
    [runToggleMicrophone, runToggleCamera, runSwitchCamera],
  );
}

/**
 * The caller can give up while the permission dialog is open on this phone.
 * Accepting a call that is gone would only be refused by Kotlin, so it is skipped.
 */
async function acceptRingingCall(): Promise<void> {
  if (selectCallStatus(useCallStore.getState()) !== CALL_STATUS.INCOMING) {
    log.info('the call stopped ringing before it could be accepted');

    return;
  }
  await acceptCall();
}

/** The commands of the call screen. Results arrive as call snapshots, not from here. */
export function useCallActions(): CallActions {
  const acceptCommand = useMediaCommand(acceptRingingCall);
  const { run: runReject, isPending: isRejecting } = useNativeCommand(rejectCall);
  const { run: runEnd, isPending: isEnding } = useNativeCommand(endCall);
  const media = useMediaActions();

  // The wrappers keep the press event of a button out of the command's arguments.
  const reject = useCallback(() => runReject(), [runReject]);
  const end = useCallback(() => runEnd(), [runEnd]);

  return {
    accept: acceptCommand.run,
    reject,
    end,
    openSettings: acceptCommand.openSettings,
    media,
    isAccepting: acceptCommand.isPending,
    isRejecting,
    isEnding,
    isPermissionBlocked: acceptCommand.permissionStatus === MEDIA_PERMISSION_STATUS.BLOCKED,
  };
}
