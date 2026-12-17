import type { ReactElement } from 'react';

import { HostListContent } from '@/features/connection/components/HostListContent';
import type { HostListView } from '@/features/connection/store/discovery.selectors';
import type { DiscoveredHost } from '@/native';
import { STRINGS } from '@/shared/constants';
import { Appear, Stack, Text } from '@/shared/ui';

export interface HostListProps {
  readonly view: HostListView;
  readonly isConnecting: boolean;
  readonly onSelect: (host: DiscoveredHost) => void;
}

/** The "Hosts on this network" section of the Join screen. Shows nothing while no search runs. */
export function HostList({ view, isConnecting, onSelect }: HostListProps): ReactElement | null {
  if (view.kind === 'idle') {
    return null;
  }

  return (
    <Appear>
      <Stack gap="md">
        <Text variant="label" color="textSecondary">
          {STRINGS.clientConnect.hostsHeading}
        </Text>
        <HostListContent view={view} isConnecting={isConnecting} onSelect={onSelect} />
      </Stack>
    </Appear>
  );
}
