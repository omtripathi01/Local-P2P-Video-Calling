import { selectIsCallOngoing } from '@/features/call/store/call.selectors';
import { useCallStore } from '@/features/call/store/call.store';
import type { CallState } from '@/features/call/store/call.store';
import { addReaction, clearReactions } from '@/features/call/store/reaction.store';
import { subscribeToReactions } from '@/native';
import type { Unsubscribe } from '@/shared/types';

/** An emoji that is still in the air belongs to the call that just ended, not to the next one. */
function dropReactionsAfterCall(state: CallState): void {
  if (!selectIsCallOngoing(state)) {
    clearReactions();
  }
}

/**
 * Puts every reaction that Kotlin reports into the reaction store, and empties
 * the store when the call is over. Called once at start-up.
 *
 * Kotlin reports the reactions of both phones, also the ones sent from this
 * phone. So an emoji appears here only after Kotlin has accepted it, and both
 * screens show the same thing.
 */
export function startReactionSync(): Unsubscribe {
  const stopReactions = subscribeToReactions(addReaction);
  const stopCallWatch = useCallStore.subscribe(dropReactionsAfterCall);

  return () => {
    stopReactions();
    stopCallWatch();
  };
}
