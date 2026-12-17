import type { ReactElement } from 'react';

import { RoleCard } from '@/features/connection/components/RoleCard';
import { useHomeScreen } from '@/features/connection/hooks/useHomeScreen';
import { STRINGS } from '@/shared/constants';
import { Screen, Stack, Text } from '@/shared/ui';

/** First screen: choose to host a call or to join one. */
export function HomeScreen(): ReactElement {
  const { actions } = useHomeScreen();

  return (
    <Screen>
      <Stack flex={1} gap="xxl" justify="center">
        <Stack gap="sm">
          <Text variant="title">{STRINGS.home.title}</Text>
          <Text color="textSecondary">{STRINGS.home.subtitle}</Text>
        </Stack>
        <Stack gap="lg">
          <RoleCard
            description={STRINGS.home.hostDescription}
            actionLabel={STRINGS.home.hostTitle}
            onPress={actions.openHost}
          />
          <RoleCard
            description={STRINGS.home.joinDescription}
            actionLabel={STRINGS.home.joinTitle}
            variant="secondary"
            onPress={actions.openJoin}
          />
        </Stack>
      </Stack>
    </Screen>
  );
}
