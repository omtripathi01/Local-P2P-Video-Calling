import type { ErrorCode } from '@/shared/errors';

/**
 * The text a user sees for each error code. `satisfies` makes a missing code a
 * compile error, so no code can reach a user without a message.
 */
export const ERROR_MESSAGES = {
  E_UNKNOWN: 'Something went wrong. Please try again.',
  E_INVALID_STATE: 'That action is not available right now.',
  E_INVALID_ARGUMENT: 'Some details are not valid. Check them and try again.',
  E_NOT_CONNECTED: 'Connect to a host first.',
  E_ALREADY_RUNNING: 'The room is already running.',
  E_SERVER_START_FAILED: 'Could not start the room. Check your Wi-Fi and try again.',
  E_CONNECT_FAILED: 'Could not reach the host. Check that both phones are on the same Wi-Fi.',
  E_CONNECT_TIMEOUT: 'The host did not answer. Check the address and try again.',
  E_ROOM_NOT_FOUND: 'That room does not exist. Check the room code.',
  E_ROOM_FULL: 'This room already has a guest. Ask the host to start a new room.',
  E_VERSION_MISMATCH: 'The two phones run different app versions. Update both and try again.',
  E_CONNECTION_LOST:
    'The connection to the other phone was lost. Check the Wi-Fi and connect again.',
  E_HOST_CLOSED: 'The host closed the room. Ask the host to start a new one.',
  E_PERMISSION_DENIED: 'Camera and microphone access is needed for calls. Allow it in Settings.',
  E_NO_NETWORK: 'No Wi-Fi connection. Connect to Wi-Fi or a hotspot and try again.',
  E_MEDIA_FAILED: 'Could not start the camera or microphone. Close other apps using them.',
} as const satisfies Record<ErrorCode, string>;
