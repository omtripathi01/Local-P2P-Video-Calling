import type { ReactElement } from 'react';

import { CARD_PRESSED_SCALE } from '@/features/connection/connection.motion';
import { Avatar, Icon, PressableScale, Stack, Surface, Text } from '@/shared/ui';
import type { IconName } from '@/shared/ui';

export interface RoleCardProps {
  readonly icon: IconName;
  readonly title: string;
  readonly description: string;
  readonly onPress: () => void;
  readonly testID?: string;
}

/**
 * One of the two choices on the home screen. The whole card is the button: its
 * icon and title say what it does, the description says what happens next, and
 * the chevron shows that it opens another screen.
 *
 * It has no accessibility label of its own, so a screen reader reads the title
 * and the description together.
 */
export function RoleCard({
  icon,
  title,
  description,
  onPress,
  testID,
}: RoleCardProps): ReactElement {
  return (
    <PressableScale
      accessibilityRole="button"
      scaleTo={CARD_PRESSED_SCALE}
      testID={testID}
      onPress={onPress}
    >
      <Surface variant="raised">
        <Stack direction="row" gap="lg" align="center">
          <Avatar icon={icon} />
          <Stack flex={1} gap="xs">
            <Text variant="heading">{title}</Text>
            <Text color="textSecondary">{description}</Text>
          </Stack>
          <Icon name="chevronRight" color="textSecondary" />
        </Stack>
      </Surface>
    </PressableScale>
  );
}
