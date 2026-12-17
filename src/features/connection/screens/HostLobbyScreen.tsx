import type { ReactElement } from 'react';

import { STRINGS } from '@/shared/constants';
import { Screen, Stack, Text } from '@/shared/ui';

/** Host side: run the signaling server and wait for a Client. */
export function HostLobbyScreen(): ReactElement {
  return (
    <Screen>
      <Stack gap="sm">
        <Text variant="heading">{STRINGS.hostLobby.title}</Text>
        <Text color="textSecondary">{STRINGS.hostLobby.placeholder}</Text>
      </Stack>
    </Screen>
  );
}
