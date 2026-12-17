import type { ReactElement } from 'react';

import { CARD_PRESSED_SCALE } from '@/features/connection/connection.motion';
import { STRINGS } from '@/shared/constants';
import { Appear, Badge, Icon, ListRow, PressableScale, Stack, Surface } from '@/shared/ui';

export interface ChatRowProps {
  /** Messages of the other phone that were not read yet. */
  readonly unreadCount: number;
  readonly onPress: () => void;
}

/**
 * The way from a lobby screen to the chat. It is shown only while the other
 * phone is in the room, because there is nobody to write to before that.
 *
 * The count is blue and not red: red is kept for actions that end something.
 */
export function ChatRow({ unreadCount, onPress }: ChatRowProps): ReactElement {
  return (
    <Appear>
      <PressableScale
        accessibilityRole="button"
        scaleTo={CARD_PRESSED_SCALE}
        testID="open-chat"
        onPress={onPress}
      >
        <Surface padding="md">
          <ListRow
            icon="messageCircle"
            title={STRINGS.chat.title}
            subtitle={STRINGS.common.chatRowHint}
            trailing={
              <Stack direction="row" gap="sm" align="center">
                <Badge count={unreadCount} tone="primary" />
                <Icon name="chevronRight" color="textSecondary" />
              </Stack>
            }
          />
        </Surface>
      </PressableScale>
    </Appear>
  );
}
