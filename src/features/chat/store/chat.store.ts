import { INITIAL_CHAT_SNAPSHOT } from '@/native';
import type { ChatSnapshot } from '@/native';
import { createSnapshotStore } from '@/shared/state';
import type { SnapshotStore } from '@/shared/state';

/**
 * Mirror of the conversation that Kotlin owns.
 *
 * The store holds the latest snapshot and nothing else. It is written in one place
 * (`chat.sync.ts`). To add a message, a hook sends a command to Kotlin and waits
 * for the next snapshot: the message is in it, first as PENDING.
 */
export type ChatState = SnapshotStore<ChatSnapshot>;

export const useChatStore = createSnapshotStore('chat', INITIAL_CHAT_SNAPSHOT);
