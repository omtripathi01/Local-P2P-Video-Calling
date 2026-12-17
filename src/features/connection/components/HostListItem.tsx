import type { ReactElement } from 'react';

import type { DiscoveredHost } from '@/native';
import { STRINGS } from '@/shared/constants';
import { Button, Stack, Surface, Text } from '@/shared/ui';

export interface HostListItemProps {
  readonly host: DiscoveredHost;
  readonly disabled: boolean;
  readonly onSelect: (host: DiscoveredHost) => void;
}

/** One found Host: its room code, where it is, and the button that joins it. */
export function HostListItem({ host, disabled, onSelect }: HostListItemProps): ReactElement {
  const endpoint = `${host.address}:${host.port}`;
  const handlePress = (): void => onSelect(host);

  return (
    <Surface padding="md">
      <Stack direction="row" gap="md" align="center" justify="between">
        <Stack gap="xs" flex={1}>
          <Text variant="heading">{host.roomId}</Text>
          <Text variant="caption" color="textSecondary">
            {endpoint}
          </Text>
        </Stack>
        <Button
          label={STRINGS.clientConnect.join}
          disabled={disabled}
          onPress={handlePress}
          testID={`join-host-${host.roomId}`}
        />
      </Stack>
    </Surface>
  );
}
