import { create } from 'zustand';
import type { StoreApi, UseBoundStore } from 'zustand';

import { createLogger } from '@/shared/utils';

/** Native code numbers every snapshot it sends, so the order of arrival does not matter. */
export interface Revisioned {
  readonly revision: number;
}

export interface SnapshotStore<T extends Revisioned> {
  readonly snapshot: T;
  readonly applySnapshot: (next: T) => void;
}

export type SnapshotStoreHook<T extends Revisioned> = UseBoundStore<StoreApi<SnapshotStore<T>>>;

const log = createLogger('Store');

/**
 * Creates a store that mirrors one native snapshot. The snapshot is replaced as
 * a whole, never patched, and an older snapshot never overwrites a newer one.
 */
export function createSnapshotStore<T extends Revisioned>(
  name: string,
  initial: T,
): SnapshotStoreHook<T> {
  return create<SnapshotStore<T>>()((set, get) => ({
    snapshot: initial,
    applySnapshot: next => {
      if (next.revision <= get().snapshot.revision) {
        return;
      }
      set({ snapshot: next });
      log.debug('snapshot applied', { store: name, revision: next.revision });
    },
  }));
}
