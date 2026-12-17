import type { ReactElement } from 'react';
import { Animated } from 'react-native';

import { CHAT_MESSAGE_STATUS } from '@/native';
import type { ChatMessageStatus } from '@/native';
import { STRINGS } from '@/shared/constants';
import { usePop } from '@/shared/motion';
import { Icon } from '@/shared/ui';
import type { IconName } from '@/shared/ui';

export interface ChatStatusIconProps {
  readonly status: ChatMessageStatus;
}

const STATUS_ICON = {
  [CHAT_MESSAGE_STATUS.PENDING]: 'clock',
  [CHAT_MESSAGE_STATUS.DELIVERED]: 'checkCheck',
} as const satisfies Record<ChatMessageStatus, IconName>;

const STATUS_LABEL = {
  [CHAT_MESSAGE_STATUS.PENDING]: STRINGS.chat.pending,
  [CHAT_MESSAGE_STATUS.DELIVERED]: STRINGS.chat.delivered,
} as const satisfies Record<ChatMessageStatus, string>;

/**
 * Shows whether a message of this phone has reached the other phone: a clock
 * while it waits, a double check when it is there.
 *
 * The two states differ in shape, not in colour. The icon itself is hidden from a
 * screen reader, so the wrapper carries the label. The icon pops when the state
 * changes, so the moment of delivery is noticed.
 */
export function ChatStatusIcon({ status }: ChatStatusIconProps): ReactElement {
  const scale = usePop(status);
  const popStyle = { transform: [{ scale }] };

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={STATUS_LABEL[status]}
      style={popStyle}
    >
      <Icon name={STATUS_ICON[status]} size="sm" color="textSecondary" />
    </Animated.View>
  );
}
