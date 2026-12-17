import type { ErrorCode } from '@/shared/errors';
import type { Revisioned } from '@/shared/state';
import type { IpAddress, Port, RoomId } from '@/shared/types';

/**
 * Connection state as the app uses it (the "domain" shape).
 *
 * The bridge delivers plain strings (see `ConnectionSnapshotWire` in the spec).
 * `connection.mapper.ts` checks them and produces these exact types, so the rest
 * of the app never handles an unchecked value.
 */

export const CONNECTION_ROLE = {
  NONE: 'NONE',
  HOST: 'HOST',
  CLIENT: 'CLIENT',
} as const;

export type ConnectionRole = (typeof CONNECTION_ROLE)[keyof typeof CONNECTION_ROLE];

export const CONNECTION_STATUS = {
  IDLE: 'IDLE',
  /** Host: the server is starting. */
  STARTING: 'STARTING',
  /** Host: the room is open and waits for the Client. */
  LISTENING: 'LISTENING',
  /** Client: opening the link and joining the room. */
  CONNECTING: 'CONNECTING',
  /** Both phones are in the room. */
  CONNECTED: 'CONNECTED',
  RECONNECTING: 'RECONNECTING',
  /** `errorCode` says why. */
  FAILED: 'FAILED',
} as const;

export type ConnectionStatus = (typeof CONNECTION_STATUS)[keyof typeof CONNECTION_STATUS];

const KNOWN_ROLES: ReadonlySet<string> = new Set(Object.values(CONNECTION_ROLE));
const KNOWN_STATUSES: ReadonlySet<string> = new Set(Object.values(CONNECTION_STATUS));

export function isConnectionRole(value: unknown): value is ConnectionRole {
  return typeof value === 'string' && KNOWN_ROLES.has(value);
}

export function isConnectionStatus(value: unknown): value is ConnectionStatus {
  return typeof value === 'string' && KNOWN_STATUSES.has(value);
}

export interface ConnectionSnapshot extends Revisioned {
  readonly role: ConnectionRole;
  readonly status: ConnectionStatus;
  readonly roomId: RoomId | null;
  /** Host role: this phone's address on the local network. Client role: the Host's address. */
  readonly hostAddress: IpAddress | null;
  readonly port: Port | null;
  /** True while the other phone is in the room. */
  readonly peerConnected: boolean;
  /** Set only while `status` is FAILED. */
  readonly errorCode: ErrorCode | null;
}

/** What the store holds before Kotlin has sent anything. Revision 0 is older than any real one. */
export const INITIAL_CONNECTION_SNAPSHOT: ConnectionSnapshot = {
  revision: 0,
  role: CONNECTION_ROLE.NONE,
  status: CONNECTION_STATUS.IDLE,
  roomId: null,
  hostAddress: null,
  port: null,
  peerConnected: false,
  errorCode: null,
};

/** Everything a Client needs to join a room. All three values are already validated. */
export interface HostTarget {
  readonly ip: IpAddress;
  readonly port: Port;
  readonly roomId: RoomId;
}
