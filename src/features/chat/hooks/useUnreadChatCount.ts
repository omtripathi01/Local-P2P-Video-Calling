import { selectUnreadCount } from '@/features/chat/store/chat.selectors';
import { useChatStore } from '@/features/chat/store/chat.store';

/**
 * How many messages wait to be read. Other features show it as a badge on the
 * button that opens the chat. Kotlin sets it back to zero when the chat is opened.
 */
export function useUnreadChatCount(): number {
  return useChatStore(selectUnreadCount);
}
