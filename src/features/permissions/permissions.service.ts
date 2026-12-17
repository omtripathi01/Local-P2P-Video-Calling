import { Linking, PermissionsAndroid } from 'react-native';
import type { Permission } from 'react-native';

import { MEDIA_PERMISSION_STATUS } from '@/features/permissions/permissions.types';
import type { MediaPermissionStatus } from '@/features/permissions/permissions.types';
import { createLogger } from '@/shared/utils';

const log = createLogger('Permissions');

const MEDIA_PERMISSIONS: readonly Permission[] = [
  PermissionsAndroid.PERMISSIONS.CAMERA,
  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
];

/**
 * Reads the current state without showing anything.
 *
 * Android answers a check with yes or no only, so the result is never BLOCKED.
 * Only the answer to a request can say that the dialog is no longer shown.
 */
export async function checkMediaPermissions(): Promise<MediaPermissionStatus> {
  const results = await Promise.all(
    MEDIA_PERMISSIONS.map(permission => PermissionsAndroid.check(permission)),
  );

  return results.every(isGranted => isGranted)
    ? MEDIA_PERMISSION_STATUS.GRANTED
    : MEDIA_PERMISSION_STATUS.DENIED;
}

/**
 * Asks for both permissions in one system dialog. Android shows no dialog when
 * both are already granted, or when the user has refused for good.
 */
export async function requestMediaPermissions(): Promise<MediaPermissionStatus> {
  const results = await PermissionsAndroid.requestMultiple([...MEDIA_PERMISSIONS]);
  const answers = MEDIA_PERMISSIONS.map(permission => results[permission]);
  log.debug('permission request answered', { answers });

  if (answers.every(answer => answer === PermissionsAndroid.RESULTS.GRANTED)) {
    return MEDIA_PERMISSION_STATUS.GRANTED;
  }
  if (answers.some(answer => answer === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN)) {
    return MEDIA_PERMISSION_STATUS.BLOCKED;
  }

  return MEDIA_PERMISSION_STATUS.DENIED;
}

/** Opens this app's page in the system Settings, where a blocked permission can be allowed. */
export function openAppSettings(): Promise<void> {
  log.debug('opening app settings');

  return Linking.openSettings();
}
