import {
  CONNECTION_ROLE,
  CONNECTION_STATUS,
  isConnectionRole,
  isConnectionStatus,
} from '@/native/connection.types';
import type { ConnectionSnapshot } from '@/native/connection.types';
import type { ConnectionSnapshotWire } from '@/native/specs/NativeP2PCall';
import { ERROR_CODE, isErrorCode } from '@/shared/errors';
import type { ErrorCode } from '@/shared/errors';
import { createLogger, parseIpAddress, parseRoomId, toPort } from '@/shared/utils';

const log = createLogger('Bridge');

/**
 * Checks one optional field. A missing value stays null. A value that is present
 * but not valid is logged and dropped, so a mistake on the native side shows up in
 * the log and never crashes a screen.
 *
 * `undefined` is accepted as well as null: a key that Kotlin leaves out of the map
 * arrives as `undefined`.
 */
function parseField<TWire, TDomain>(
  name: string,
  value: TWire | null | undefined,
  parse: (value: TWire) => TDomain | null,
): TDomain | null {
  if (value === null || value === undefined) {
    return null;
  }
  const parsed = parse(value);

  if (parsed === null) {
    log.warn('field from native is not valid', { name, value });
  }

  return parsed;
}

function toErrorCode(value: string): ErrorCode {
  return isErrorCode(value) ? value : ERROR_CODE.E_UNKNOWN;
}

/** The safe state for a snapshot the app does not understand. */
function toUnknownSnapshot(wire: ConnectionSnapshotWire): ConnectionSnapshot {
  log.warn('unknown role or status from native', { role: wire.role, status: wire.status });

  return {
    revision: wire.revision,
    role: CONNECTION_ROLE.NONE,
    status: CONNECTION_STATUS.FAILED,
    roomId: null,
    hostAddress: null,
    port: null,
    peerConnected: false,
    errorCode: ERROR_CODE.E_UNKNOWN,
  };
}

/** Turns the wire shape into the domain shape. This is the only way in for connection state. */
export function toConnectionSnapshot(wire: ConnectionSnapshotWire): ConnectionSnapshot {
  if (!isConnectionRole(wire.role) || !isConnectionStatus(wire.status)) {
    return toUnknownSnapshot(wire);
  }

  return {
    revision: wire.revision,
    role: wire.role,
    status: wire.status,
    roomId: parseField('roomId', wire.roomId, parseRoomId),
    hostAddress: parseField('hostAddress', wire.hostAddress, parseIpAddress),
    port: parseField('port', wire.port, toPort),
    peerConnected: wire.peerConnected === true,
    errorCode: parseField('errorCode', wire.errorCode, toErrorCode),
  };
}
