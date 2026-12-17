import type { ErrorCode } from '@/shared/errors';
import type { Revisioned } from '@/shared/state';
import type { IpAddress, Port, RoomId } from '@/shared/types';

/**
 * Discovery state as the app uses it (the "domain" shape).
 *
 * The bridge delivers plain strings and numbers (see `DiscoverySnapshotWire` in the
 * spec). `discovery.mapper.ts` checks them and produces these exact types, so a
 * Host in this list can be passed to the connect command without another check.
 */

/** One Host that was found on the local network. */
export interface DiscoveredHost {
  /** The name the Host advertises. Unique on the network, so it serves as the list key. */
  readonly name: string;
  readonly roomId: RoomId;
  readonly address: IpAddress;
  readonly port: Port;
}

export interface DiscoverySnapshot extends Revisioned {
  /** True while this phone is searching. */
  readonly searching: boolean;
  readonly hosts: readonly DiscoveredHost[];
  /** Set when the search could not start. */
  readonly errorCode: ErrorCode | null;
}

/** What the store holds before Kotlin has sent anything. Revision 0 is older than any real one. */
export const INITIAL_DISCOVERY_SNAPSHOT: DiscoverySnapshot = {
  revision: 0,
  searching: false,
  hosts: [],
  errorCode: null,
};
