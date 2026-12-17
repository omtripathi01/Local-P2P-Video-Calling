import { useConnectionStore } from '@/features/connection/store/connection.store';
import { getConnectionSnapshot, subscribeToConnectionSnapshots } from '@/native';
import type { Unsubscribe } from '@/shared/types';
import { createLogger } from '@/shared/utils';

const log = createLogger('ConnectionSync');

/**
 * Keeps the connection store equal to the state in Kotlin. Called once at start-up.
 *
 * The order matters. We subscribe first and ask for the current state second. In
 * the other order, a change that happens between the two steps would be lost.
 * The answer to the request can arrive after a newer event. That is safe: the
 * store ignores a snapshot whose revision is not higher than the one it holds.
 */
export function startConnectionSync(): Unsubscribe {
  const { applySnapshot } = useConnectionStore.getState();
  const unsubscribe = subscribeToConnectionSnapshots(applySnapshot);

  getConnectionSnapshot()
    .then(applySnapshot)
    .catch((error: unknown) => {
      // Not fatal: the next event from Kotlin brings the full state again.
      log.error('could not read the first snapshot', error);
    });

  return unsubscribe;
}
