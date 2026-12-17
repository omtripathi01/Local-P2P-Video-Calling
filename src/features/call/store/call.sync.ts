import { announceCallEnd } from '@/features/call/announceCallEnd';
import { useCallStore } from '@/features/call/store/call.store';
import { CALL_STATUS, getCallSnapshot, subscribeToCallSnapshots } from '@/native';
import type { CallSnapshot } from '@/native';
import type { Unsubscribe } from '@/shared/types';
import { createLogger } from '@/shared/utils';

const log = createLogger('CallSync');

/**
 * ENDED is short-lived: Kotlin publishes it, releases the call and publishes IDLE
 * right after. React may never render it, so the reason is announced here, where
 * every snapshot passes exactly once.
 */
function handleSnapshot(snapshot: CallSnapshot): void {
  useCallStore.getState().applySnapshot(snapshot);

  if (snapshot.status === CALL_STATUS.ENDED && snapshot.endReason !== null) {
    log.info('call ended', { callId: snapshot.callId, reason: snapshot.endReason });
    announceCallEnd(snapshot.endReason);
  }
}

/**
 * Keeps the call store equal to the state in Kotlin. Called once at start-up.
 *
 * As in `connection.sync.ts`, we subscribe first and ask for the current state
 * second, so a change between the two steps is not lost.
 *
 * The first read only fills the store. It announces nothing: a call that ended
 * before this app started listening is not news to the user.
 */
export function startCallSync(): Unsubscribe {
  const { applySnapshot } = useCallStore.getState();
  const unsubscribe = subscribeToCallSnapshots(handleSnapshot);

  getCallSnapshot()
    .then(applySnapshot)
    .catch((error: unknown) => {
      // Not fatal: the next event from Kotlin brings the full state again.
      log.error('could not read the first snapshot', error);
    });

  return unsubscribe;
}
