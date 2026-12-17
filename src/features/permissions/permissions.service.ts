import { Linking, PermissionsAndroid, Platform } from 'react-native';
import type { Permission } from 'react-native';

import { MEDIA_PERMISSION_STATUS } from '@/features/permissions/permissions.types';
import type { MediaPermissionStatus } from '@/features/permissions/permissions.types';
import { createLogger } from '@/shared/utils';

const log = createLogger('Permissions');

const MEDIA_PERMISSIONS: readonly Permission[] = [
  PermissionsAndroid.PERMISSIONS.CAMERA,
  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
];

/** Android 13. Older versions show notifications without asking. */
const NOTIFICATION_PERMISSION_MIN_API = 33;

/** Null on a phone that shows notifications without asking. */
function notificationPermission(): Permission | null {
  const asksForNotifications =
    Platform.OS === 'android' && Platform.Version >= NOTIFICATION_PERMISSION_MIN_API;

  return asksForNotifications ? PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS : null;
}

/**
 * Permissions that are asked for together with camera and microphone, but that a
 * call does not need. Their answers are never read.
 *
 * The notification permission decides whether the notices of the app are visible
 * outside it: room open, incoming call, call in progress, new message. The room
 * and the call, and the service that keeps them alive, work without it.
 */
function optionalPermissions(): readonly Permission[] {
  const permission = notificationPermission();

  return permission === null ? [] : [permission];
}

/**
 * Asks whether the app may show notifications.
 *
 * It has no result and never fails: nothing in the app depends on the answer.
 * Android shows no dialog when the permission is granted already, or when the
 * user has refused it for good, so this can be called before every room.
 */
export async function requestNotificationPermission(): Promise<void> {
  const permission = notificationPermission();
  if (permission === null) {
    return;
  }
  try {
    const answer = await PermissionsAndroid.request(permission);
    log.debug('notification permission answered', { answer });
  } catch (error) {
    log.warn('notification permission request failed', { error });
  }
}

/**
 * Asks for the notification permission, then runs `action`, whatever the answer.
 *
 * A room is the moment the reason is clear: without notifications, a call that
 * arrives while the app is not on screen cannot be seen. The room opens after the
 * dialog and not next to it, so its first notification is shown at once.
 */
export function runAfterNotificationPrompt(action: () => void): void {
  // The request never rejects. The second handler is there so that no promise is left unhandled.
  requestNotificationPermission().then(action, action);
}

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
 * Asks for camera and microphone access in one run of system dialogs. Android shows
 * no dialog for a permission that is already granted, or that the user has refused
 * for good.
 *
 * The optional permissions are asked for in the same run, so the user answers every
 * dialog at the one moment the reason is clear. Only the answers for camera and
 * microphone decide the result.
 */
export async function requestMediaPermissions(): Promise<MediaPermissionStatus> {
  const results = await PermissionsAndroid.requestMultiple([
    ...MEDIA_PERMISSIONS,
    ...optionalPermissions(),
  ]);
  const answers = MEDIA_PERMISSIONS.map(permission => results[permission]);
  log.debug('permission request answered', { answers, results });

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
