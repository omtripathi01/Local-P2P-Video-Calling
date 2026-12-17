import { INITIAL_DISCOVERY_SNAPSHOT } from '@/native';
import type { DiscoverySnapshot } from '@/native';
import { createSnapshotStore } from '@/shared/state';
import type { SnapshotStore } from '@/shared/state';

/**
 * Mirror of the discovery state that Kotlin owns: the Hosts found on the local network.
 *
 * Like the connection store, it holds the latest snapshot and nothing else. It is
 * written in one place (`discovery.sync.ts`) and never by a screen.
 */
export type DiscoveryState = SnapshotStore<DiscoverySnapshot>;

export const useDiscoveryStore = createSnapshotStore('discovery', INITIAL_DISCOVERY_SNAPSHOT);
