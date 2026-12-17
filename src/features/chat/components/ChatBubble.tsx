import { memo } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { ChatStatusIcon } from '@/features/chat/components/ChatStatusIcon';
import type { ChatMessageStatus } from '@/native';
import { STRINGS } from '@/shared/constants';
import type { AppearFrom } from '@/shared/motion';
import { colors, radius, spacing } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';
import { Appear, Text } from '@/shared/ui';
import { formatClockTime } from '@/shared/utils';

export interface ChatBubbleProps {
  readonly text: string;
  /** When the sender wrote the message, in milliseconds since 1970. */
  readonly sentAt: number;
  /** True for a message of this phone. It is drawn on the right. */
  readonly isMine: boolean;
  readonly status: ChatMessageStatus;
  /** True for a message that arrived while the chat was open. It slides in from its side. */
  readonly shouldAnimate: boolean;
}

/** A bubble never spans the full width, so the side it belongs to stays visible. */
const BUBBLE_MAX_WIDTH = '82%';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  rowMine: {
    justifyContent: 'flex-end',
  },
  rowTheirs: {
    justifyContent: 'flex-start',
  },
  item: {
    gap: spacing.xs,
    maxWidth: BUBBLE_MAX_WIDTH,
  },
  itemMine: {
    alignItems: 'flex-end',
  },
  itemTheirs: {
    alignItems: 'flex-start',
  },
  bubble: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  // The corner next to the sender is sharper. It points to who wrote the message.
  bubbleMine: {
    backgroundColor: colors.bubbleMine,
    borderBottomRightRadius: radius.xs,
  },
  bubbleTheirs: {
    backgroundColor: colors.bubbleTheirs,
    borderBottomLeftRadius: radius.xs,
  },
  meta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
});

type Side = 'mine' | 'theirs';

/** Everything that differs between a message of this phone and one of the other phone. */
interface SideLook {
  readonly row: ViewStyle;
  readonly item: ViewStyle;
  readonly bubble: ViewStyle;
  readonly textColor: ColorToken;
  /** A new message slides in from the edge of the screen it belongs to. */
  readonly enterFrom: AppearFrom;
  /** Read by a screen reader, which cannot see the side or the colour. */
  readonly author: string;
}

const SIDE_LOOK = {
  mine: {
    row: styles.rowMine,
    item: styles.itemMine,
    bubble: styles.bubbleMine,
    textColor: 'textInverse',
    enterFrom: 'right',
    author: STRINGS.chat.sentByMe,
  },
  theirs: {
    row: styles.rowTheirs,
    item: styles.itemTheirs,
    bubble: styles.bubbleTheirs,
    textColor: 'textPrimary',
    enterFrom: 'left',
    author: STRINGS.chat.sentByThem,
  },
} as const satisfies Record<Side, SideLook>;

function ChatBubbleView({
  text,
  sentAt,
  isMine,
  status,
  shouldAnimate,
}: ChatBubbleProps): ReactElement {
  const look = SIDE_LOOK[isMine ? 'mine' : 'theirs'];
  const itemStyle = [styles.item, look.item];
  const content = (
    <>
      <View
        accessible
        accessibilityLabel={`${look.author}: ${text}`}
        style={[styles.bubble, look.bubble]}
      >
        <Text color={look.textColor}>{text}</Text>
      </View>
      <View style={styles.meta}>
        <Text variant="caption" color="textSecondary">
          {formatClockTime(sentAt)}
        </Text>
        {isMine ? <ChatStatusIcon status={status} /> : null}
      </View>
    </>
  );

  return (
    <View style={[styles.row, look.row]}>
      {shouldAnimate ? (
        <Appear from={look.enterFrom} style={itemStyle}>
          {content}
        </Appear>
      ) : (
        <View style={itemStyle}>{content}</View>
      )}
    </View>
  );
}

/**
 * One message with its time, and its delivery state when it is a message of this
 * phone.
 *
 * It takes plain values, not the message object. Every snapshot from Kotlin holds
 * new objects, also for messages that did not change. With plain values `memo`
 * sees that a row is unchanged and skips it, so a new message draws one row.
 */
export const ChatBubble = memo(ChatBubbleView);
