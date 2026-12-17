import { useCallback } from 'react';
import type { ReactElement } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';

import { ChatBubble } from '@/features/chat/components/ChatBubble';
import { useChatThread } from '@/features/chat/hooks/useChatThread';
import type { ChatMessage } from '@/native';
import { STRINGS } from '@/shared/constants';
import { spacing } from '@/shared/theme';
import { EmptyState } from '@/shared/ui';

export interface ChatThreadProps {
  /** Oldest first, as Kotlin publishes them. */
  readonly messages: readonly ChatMessage[];
  /** False while there is no second phone in the room. */
  readonly isAvailable: boolean;
}

/** The message ID is the same on both phones and never changes, so it is the row key. */
function toKey(message: ChatMessage): string {
  return message.id;
}

/**
 * The conversation as a list, newest message at the bottom.
 *
 * Without messages it says so and invites the user to write. While nothing can be
 * sent, that invitation is left out: the notice above the input explains why.
 */
export function ChatThread({ messages, isAvailable }: ChatThreadProps): ReactElement {
  const { rows, listRef, isNewMessage } = useChatThread(messages);

  const renderRow = useCallback(
    ({ item }: ListRenderItemInfo<ChatMessage>): ReactElement => (
      <ChatBubble
        text={item.text}
        sentAt={item.sentAt}
        isMine={item.mine}
        status={item.status}
        shouldAnimate={isNewMessage(item.id)}
      />
    ),
    [isNewMessage],
  );

  if (rows.length === 0) {
    return (
      <View style={styles.empty}>
        <EmptyState
          icon="messageCircle"
          tone="primary"
          title={STRINGS.chat.emptyTitle}
          description={isAvailable ? STRINGS.chat.emptyDescription : undefined}
        />
      </View>
    );
  }

  return (
    <FlatList
      ref={listRef}
      contentContainerStyle={styles.content}
      data={rows}
      inverted
      keyboardShouldPersistTaps="handled"
      keyExtractor={toKey}
      renderItem={renderRow}
      showsVerticalScrollIndicator={false}
      style={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  content: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
