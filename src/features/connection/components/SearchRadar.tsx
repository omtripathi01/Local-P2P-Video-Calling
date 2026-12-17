import type { ReactElement } from 'react';

import { STRINGS } from '@/shared/constants';
import { Appear, Avatar, PulseRings, Stack, Text } from '@/shared/ui';

/**
 * The "searching" state of the Host list: rings that spread out from a search
 * icon, like a radar, and what the user can do while the search runs.
 *
 * It is a row and not a tall block, so the form under it stays on the screen
 * without scrolling.
 */
export function SearchRadar(): ReactElement {
  return (
    <Appear from="none">
      <Stack direction="row" gap="md" align="center">
        <PulseRings size="sm">
          <Avatar icon="search" size="sm" />
        </PulseRings>
        <Stack flex={1} gap="xs">
          <Text>{STRINGS.clientConnect.searching}</Text>
          <Text variant="caption" color="textSecondary">
            {STRINGS.clientConnect.searchingHint}
          </Text>
        </Stack>
      </Stack>
    </Appear>
  );
}
