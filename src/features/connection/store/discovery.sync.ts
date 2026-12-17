import { useDiscoveryStore } from '@/features/connection/store/discovery.store';
import { getDiscoverySnapshot, subscribeToDiscoverySnapshots } from '@/native';
import type { Unsubscribe } from '@/shared/types';
import { createLogger } from '@/shared/utils';

const log = createLogger('DiscoverySync');

/**
 * Keeps the discovery store equal to the state in Kotlin. Called once at start-up.
 *
 * It follows the same order as the connection sync: subscribe first, then ask for
 * the current state. The store drops a snapshot that is not newer than the one it
 * holds, so a late answer cannot overwrite a newer event.
 *
 * This only mirrors the state. The search itself is started and stopped by the
 * Join screen (see `useHostDiscovery`).
 */
export function startDiscoverySync(): Unsubscribe {
  const { applySnapshot } = useDiscoveryStore.getState();
  const unsubscribe = subscribeToDiscoverySnapshots(applySnapshot);

  getDiscoverySnapshot()
    .then(applySnapshot)
    .catch((error: unknown) => {
      // Not fatal: the next event from Kotlin brings the full state again.
      log.error('could not read the first snapshot', error);
    });

  return unsubscribe;
}
