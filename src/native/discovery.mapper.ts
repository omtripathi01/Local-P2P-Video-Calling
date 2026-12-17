import type { DiscoveredHost, DiscoverySnapshot } from '@/native/discovery.types';
import { toErrorCode } from '@/native/errorCode.mapper';
import type { DiscoveredHostWire, DiscoverySnapshotWire } from '@/native/specs/NativeP2PCall';
import { createLogger, parseIpAddress, parseRoomId, toPort } from '@/shared/utils';

const log = createLogger('Bridge');

/**
 * Checks one Host. All three values must be valid, because together they are the
 * target of a connect command. A Host with any invalid value is of no use.
 */
function toDiscoveredHost(wire: DiscoveredHostWire): DiscoveredHost | null {
  const roomId = parseRoomId(wire.roomId);
  const address = parseIpAddress(wire.address);
  const port = toPort(wire.port);

  if (roomId === null || address === null || port === null) {
    log.warn('host from native is not valid', { ...wire });

    return null;
  }

  return { name: wire.name, roomId, address, port };
}

/**
 * One bad entry is dropped and the rest of the list is kept: a single wrong
 * advertisement on the network must not hide the Hosts that are fine.
 *
 * `undefined` is accepted as well as null: a key that Kotlin leaves out of the map
 * arrives as `undefined`.
 */
function toDiscoveredHosts(
  wire: readonly DiscoveredHostWire[] | null | undefined,
): DiscoveredHost[] {
  const hosts: DiscoveredHost[] = [];

  for (const entry of wire ?? []) {
    const host = toDiscoveredHost(entry);

    if (host !== null) {
      hosts.push(host);
    }
  }

  return hosts;
}

/** Turns the wire shape into the domain shape. This is the only way in for discovery state. */
export function toDiscoverySnapshot(wire: DiscoverySnapshotWire): DiscoverySnapshot {
  return {
    revision: wire.revision,
    searching: wire.searching === true,
    hosts: toDiscoveredHosts(wire.hosts),
    errorCode: typeof wire.errorCode === 'string' ? toErrorCode(wire.errorCode) : null,
  };
}
