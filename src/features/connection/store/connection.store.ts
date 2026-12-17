import { INITIAL_CONNECTION_SNAPSHOT } from '@/native';
import type { ConnectionSnapshot } from '@/native';
import { createSnapshotStore } from '@/shared/state';
import type { SnapshotStore } from '@/shared/state';

/**
 * Mirror of the connection state that Kotlin owns.
 *
 * The store holds the latest snapshot and nothing else. It is written in one place
 * (`connection.sync.ts`) and never by a screen: to change the state, a screen sends
 * a command to Kotlin and waits for the next snapshot.
 */
export type ConnectionState = SnapshotStore<ConnectionSnapshot>;

export const useConnectionStore = createSnapshotStore('connection', INITIAL_CONNECTION_SNAPSHOT);
