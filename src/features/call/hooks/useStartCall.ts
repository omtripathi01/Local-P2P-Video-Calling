import { useMediaCommand } from '@/features/call/hooks/useMediaCommand';
import type { MediaPermissionStatus } from '@/features/permissions';
import { startVideoCall } from '@/native';

export interface StartCall {
  /** Asks for camera and microphone access when needed, then rings the Host. */
  readonly start: () => void;
  readonly isPending: boolean;
  readonly permissionStatus: MediaPermissionStatus;
  readonly openSettings: () => void;
}

/**
 * Starts a video call. Used by the screen that shows the joined room.
 *
 * It does not navigate. The call screen opens by itself when Kotlin reports that
 * the call is ringing.
 */
export function useStartCall(): StartCall {
  const { run, isPending, permissionStatus, openSettings } = useMediaCommand(startVideoCall);

  return { start: run, isPending, permissionStatus, openSettings };
}
