import type { ConnectionState } from '@/features/connection/store/connection.store';
import { CONNECTION_ROLE, CONNECTION_STATUS } from '@/native';
import type { ConnectionRole, ConnectionSnapshot, ConnectionStatus } from '@/native';
import { ERROR_MESSAGES } from '@/shared/constants';
import { ERROR_CODE } from '@/shared/errors';
import type { ErrorCode } from '@/shared/errors';
import type { IpAddress, Port, RoomId } from '@/shared/types';
import { assertNever } from '@/shared/utils';

/**
 * What each connection screen shows, calculated from the snapshot.
 *
 * A view is a discriminated union: `kind` says which case it is, and each case
 * carries only the data that case needs. A component switches on `kind`, and the
 * compiler then knows which fields exist.
 *
 * The views are flat objects on purpose. A selector returns a new object on every
 * run, so the hooks wrap these selectors in `useShallow`, which compares field by
 * field and re-renders only when a value really changed.
 */

interface RoomDetails {
  readonly roomId: RoomId | null;
  readonly address: IpAddress | null;
  readonly port: Port | null;
}

interface FailedView {
  readonly kind: 'failed';
  readonly message: string;
}

/** This phone already has the other role, so the screen cannot act. */
interface OtherRoleView {
  readonly kind: 'otherRole';
}

interface HostWaitingView extends RoomDetails {
  readonly kind: 'waiting';
}

interface HostConnectedView extends RoomDetails {
  readonly kind: 'connected';
}

export type HostLobbyView =
  | { readonly kind: 'idle' }
  | { readonly kind: 'starting' }
  | HostWaitingView
  | HostConnectedView
  | FailedView
  | OtherRoleView;

interface ClientConnectedView {
  readonly kind: 'connected';
  readonly roomId: RoomId | null;
  readonly address: IpAddress | null;
}

export type ClientConnectView =
  | { readonly kind: 'form' }
  | { readonly kind: 'connecting' }
  | ClientConnectedView
  | FailedView
  | OtherRoleView;

function toFailureMessage(errorCode: ErrorCode | null): string {
  return ERROR_MESSAGES[errorCode ?? ERROR_CODE.E_UNKNOWN];
}

/**
 * The status as one screen sees it.
 *
 * Each screen belongs to one role. While the phone has the other role, this screen
 * has nothing to show. The exception is a failed session of the other role: it is
 * over and holds nothing, so this screen is free again and starts from rest.
 * Kotlin applies the same rule and accepts a new start from FAILED in either role.
 */
type ScreenStatus = ConnectionStatus | 'otherRole';

function toScreenStatus(snapshot: ConnectionSnapshot, otherRole: ConnectionRole): ScreenStatus {
  if (snapshot.role !== otherRole) {
    return snapshot.status;
  }
  return snapshot.status === CONNECTION_STATUS.FAILED ? CONNECTION_STATUS.IDLE : 'otherRole';
}

/** The status for the pill on the Host screen. */
export function selectHostScreenStatus(state: ConnectionState): ConnectionStatus {
  const status = toScreenStatus(state.snapshot, CONNECTION_ROLE.CLIENT);

  return status === 'otherRole' ? state.snapshot.status : status;
}

/** The status for the pill on the Join screen. */
export function selectClientScreenStatus(state: ConnectionState): ConnectionStatus {
  const status = toScreenStatus(state.snapshot, CONNECTION_ROLE.HOST);

  return status === 'otherRole' ? state.snapshot.status : status;
}

/**
 * True while the other phone is in the room.
 *
 * A short break of the link counts as "in the room": the room is still there and
 * the link is being restored, so the chat stays open and keeps its messages.
 */
export function selectIsPeerInRoom(state: ConnectionState): boolean {
  const { peerConnected, status, roomId } = state.snapshot;

  return peerConnected || (status === CONNECTION_STATUS.RECONNECTING && roomId !== null);
}

export function selectHostLobbyView(state: ConnectionState): HostLobbyView {
  const { roomId, hostAddress, port, errorCode } = state.snapshot;
  const status = toScreenStatus(state.snapshot, CONNECTION_ROLE.CLIENT);
  const room: RoomDetails = { roomId, address: hostAddress, port };

  switch (status) {
    case 'otherRole':
      return { kind: 'otherRole' };
    case CONNECTION_STATUS.IDLE:
      return { kind: 'idle' };
    case CONNECTION_STATUS.STARTING:
    case CONNECTION_STATUS.CONNECTING:
      return { kind: 'starting' };
    case CONNECTION_STATUS.LISTENING:
    case CONNECTION_STATUS.RECONNECTING:
      return { kind: 'waiting', ...room };
    case CONNECTION_STATUS.CONNECTED:
      return { kind: 'connected', ...room };
    case CONNECTION_STATUS.FAILED:
      return { kind: 'failed', message: toFailureMessage(errorCode) };
    default:
      return assertNever(status);
  }
}

export function selectClientConnectView(state: ConnectionState): ClientConnectView {
  const { roomId, hostAddress, errorCode } = state.snapshot;
  const status = toScreenStatus(state.snapshot, CONNECTION_ROLE.HOST);

  switch (status) {
    case 'otherRole':
      return { kind: 'otherRole' };
    case CONNECTION_STATUS.IDLE:
    case CONNECTION_STATUS.STARTING:
    case CONNECTION_STATUS.LISTENING:
      return { kind: 'form' };
    case CONNECTION_STATUS.CONNECTING:
    case CONNECTION_STATUS.RECONNECTING:
      return { kind: 'connecting' };
    case CONNECTION_STATUS.CONNECTED:
      return { kind: 'connected', roomId, address: hostAddress };
    case CONNECTION_STATUS.FAILED:
      return { kind: 'failed', message: toFailureMessage(errorCode) };
    default:
      return assertNever(status);
  }
}
