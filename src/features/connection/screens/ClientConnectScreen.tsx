import type { ReactElement } from 'react';

import { STRINGS } from '@/shared/constants';
import { Screen, Stack, Text } from '@/shared/ui';

/** Client side: find a Host and join its room. */
export function ClientConnectScreen(): ReactElement {
  return (
    <Screen>
      <Stack gap="sm">
        <Text variant="heading">{STRINGS.clientConnect.title}</Text>
        <Text color="textSecondary">{STRINGS.clientConnect.placeholder}</Text>
      </Stack>
    </Screen>
  );
}
