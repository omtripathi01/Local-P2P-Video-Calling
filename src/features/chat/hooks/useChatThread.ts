import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { FlatList } from 'react-native';

import type { ChatMessage } from '@/native';

export interface ChatThreadModel {
  /** Newest first. The list is drawn upside down, so the newest ends up at the bottom. */
  readonly rows: readonly ChatMessage[];
  readonly listRef: RefObject<FlatList<ChatMessage> | null>;
  /** True for a message that arrived after the conversation was opened. */
  readonly isNewMessage: (id: string) => boolean;
}

/** In an upside-down list the start is the bottom, where the newest message is. */
const NEWEST_OFFSET = 0;

/**
 * The view logic of the message list.
 *
 * - The list is inverted. Its first row is at the bottom, so the newest message
 *   stays in view when the keyboard opens and the list gets shorter.
 * - When a message arrives the list scrolls back to the bottom, also when the
 *   user was reading older messages.
 * - Only a message that arrives while the list is open slides in. The messages
 *   that are already there when the chat opens are simply shown.
 */
export function useChatThread(messages: readonly ChatMessage[]): ChatThreadModel {
  const listRef = useRef<FlatList<ChatMessage>>(null);
  // Read once, when the list is first shown. Later messages are not in this set.
  const [initialIds] = useState(() => new Set(messages.map(message => message.id)));
  const rows = useMemo(() => [...messages].reverse(), [messages]);
  const newestId = rows[0]?.id;

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: NEWEST_OFFSET, animated: true });
  }, [newestId]);

  const isNewMessage = useCallback((id: string): boolean => !initialIds.has(id), [initialIds]);

  return { rows, listRef, isNewMessage };
}
