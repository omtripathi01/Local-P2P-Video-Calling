import { useChatStore } from '@/features/chat/store/chat.store';
import { getChatSnapshot, subscribeToChatSnapshots } from '@/native';
import type { Unsubscribe } from '@/shared/types';
import { createLogger } from '@/shared/utils';

const log = createLogger('ChatSync');

/**
 * Keeps the chat store equal to the conversation in Kotlin. Called once at start-up.
 *
 * As in `connection.sync.ts`, we subscribe first and ask for the current state
 * second, so a message that arrives between the two steps is not lost. The answer
 * can arrive after a newer event. That is safe: the store ignores a snapshot whose
 * revision is not higher than the one it holds.
 */
export function startChatSync(): Unsubscribe {
  const { applySnapshot } = useChatStore.getState();
  const unsubscribe = subscribeToChatSnapshots(applySnapshot);

  getChatSnapshot()
    .then(applySnapshot)
    .catch((error: unknown) => {
      // Not fatal: the next event from Kotlin brings the full state again.
      log.error('could not read the first snapshot', error);
    });

  return unsubscribe;
}
