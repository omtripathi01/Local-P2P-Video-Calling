import type { ChatState } from '@/features/chat/store/chat.store';
import type { ChatMessage } from '@/native';

/**
 * The conversation, oldest message first.
 *
 * The array is the one from the snapshot, not a copy. It stays the same object
 * until Kotlin sends a new snapshot, so a component that reads it re-renders only
 * when the conversation really changed.
 */
export function selectMessages(state: ChatState): readonly ChatMessage[] {
  return state.snapshot.messages;
}

/** Messages from the other phone that arrived while the chat was not on screen. */
export function selectUnreadCount(state: ChatState): number {
  return state.snapshot.unreadCount;
}

/** True while a second phone is in the room. Nothing can be sent without one. */
export function selectIsChatAvailable(state: ChatState): boolean {
  return state.snapshot.available;
}
