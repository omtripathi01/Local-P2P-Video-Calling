import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { mediaPermissionQuery } from '@/features/permissions/permissions.queries';
import {
  openAppSettings,
  requestMediaPermissions,
} from '@/features/permissions/permissions.service';
import { MEDIA_PERMISSION_STATUS } from '@/features/permissions/permissions.types';
import type { MediaPermissionStatus } from '@/features/permissions/permissions.types';
import { STRINGS } from '@/shared/constants';
import { showToast } from '@/shared/ui';

export interface MediaPermissions {
  /** DENIED until the first check has answered: not granted yet, and asking is allowed. */
  readonly status: MediaPermissionStatus;
  /**
   * Asks for camera and microphone access when it is missing. Resolves to true
   * when both are granted. Call it right before the action that needs them.
   */
  readonly ensureGranted: () => Promise<boolean>;
  /** Opens the system Settings. The only way out of BLOCKED. */
  readonly openSettings: () => void;
}

/**
 * Camera and microphone permission for calls.
 *
 * The status lives in the query cache, so every screen that uses this hook sees
 * the same value. The answer to a request is written into the same cache entry.
 */
export function useMediaPermissions(): MediaPermissions {
  const queryClient = useQueryClient();
  const { data } = useQuery(mediaPermissionQuery);
  const { mutate: runOpenSettings } = useMutation({ mutationFn: openAppSettings });

  const ensureGranted = useCallback(async (): Promise<boolean> => {
    const status = await requestMediaPermissions();
    queryClient.setQueryData(mediaPermissionQuery.queryKey, status);

    // BLOCKED needs no toast: the screen shows a notice with the way to Settings.
    if (status === MEDIA_PERMISSION_STATUS.DENIED) {
      showToast(STRINGS.permissions.denied, 'danger');
    }

    return status === MEDIA_PERMISSION_STATUS.GRANTED;
  }, [queryClient]);

  const openSettings = useCallback(() => runOpenSettings(), [runOpenSettings]);

  return { status: data ?? MEDIA_PERMISSION_STATUS.DENIED, ensureGranted, openSettings };
}
