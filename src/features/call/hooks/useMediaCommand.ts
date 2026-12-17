import { useCallback } from 'react';

import { useMediaPermissions } from '@/features/permissions';
import type { MediaPermissionStatus } from '@/features/permissions';
import { useNativeCommand } from '@/native';

export interface MediaCommandHandle {
  /** Asks for camera and microphone access when needed, then sends the command. */
  readonly run: () => void;
  /** True while the permission dialog is open and until Kotlin has answered. */
  readonly isPending: boolean;
  readonly permissionStatus: MediaPermissionStatus;
  readonly openSettings: () => void;
}

/**
 * Runs a command that needs the camera and the microphone.
 *
 * Kotlin refuses such a command when a permission is missing. Asking first, in
 * the same step, means the user sees the system dialog at the moment the reason
 * is obvious: they have just pressed "call" or "accept".
 *
 * Pass a `command` that is defined once (at module level), not one created
 * during render.
 */
export function useMediaCommand(command: () => Promise<void>): MediaCommandHandle {
  const { status, ensureGranted, openSettings } = useMediaPermissions();

  const guardedCommand = useCallback(async (): Promise<void> => {
    if (await ensureGranted()) {
      await command();
    }
  }, [command, ensureGranted]);

  const { run: runGuarded, isPending } = useNativeCommand(guardedCommand);
  // The wrapper keeps the press event of a button out of the command's arguments.
  const run = useCallback(() => runGuarded(), [runGuarded]);

  return { run, isPending, permissionStatus: status, openSettings };
}
