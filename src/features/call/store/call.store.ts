import { INITIAL_CALL_SNAPSHOT } from '@/native';
import type { CallSnapshot, CallStatus } from '@/native';
import { createSnapshotStore } from '@/shared/state';
import type { SnapshotStore } from '@/shared/state';

/**
 * Mirror of the call state that Kotlin owns.
 *
 * The store holds the latest snapshot and nothing else. It is written in one place
 * (`call.sync.ts`). To change the call, a screen sends a command to Kotlin and
 * waits for the next snapshot.
 */
export type CallState = SnapshotStore<CallSnapshot>;

export const useCallStore = createSnapshotStore('call', INITIAL_CALL_SNAPSHOT);

export function selectCallStatus(state: CallState): CallStatus {
  return state.snapshot.status;
}
