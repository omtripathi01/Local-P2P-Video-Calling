import type { ConnectionState } from '@/features/connection/store/connection.store';
import { CONNECTION_ROLE, CONNECTION_STATUS } from '@/native';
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

export function selectHostLobbyView(state: ConnectionState): HostLobbyView {
  const { role, status, roomId, hostAddress, port, errorCode } = state.snapshot;

  if (role === CONNECTION_ROLE.CLIENT) {
    return { kind: 'otherRole' };
  }
  const room: RoomDetails = { roomId, address: hostAddress, port };

  switch (status) {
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
  const { role, status, roomId, hostAddress, errorCode } = state.snapshot;

  if (role === CONNECTION_ROLE.HOST) {
    return { kind: 'otherRole' };
  }

  switch (status) {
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
