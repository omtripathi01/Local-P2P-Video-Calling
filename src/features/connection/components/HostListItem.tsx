import type { ReactElement } from 'react';

import type { DiscoveredHost } from '@/native';
import { STRINGS } from '@/shared/constants';
import { Appear, Button, ListRow, Surface } from '@/shared/ui';

export interface HostListItemProps {
  readonly host: DiscoveredHost;
  readonly disabled: boolean;
  /** Wait before the row enters, so the rows of a list arrive one after the other. */
  readonly delay: number;
  readonly onSelect: (host: DiscoveredHost) => void;
}

/** One found Host: its room code, where it is, and the button that joins it. */
export function HostListItem({ host, disabled, delay, onSelect }: HostListItemProps): ReactElement {
  const endpoint = `${host.address}:${host.port}`;
  const handlePress = (): void => onSelect(host);

  return (
    <Appear delay={delay}>
      <Surface padding="md">
        <ListRow
          icon="smartphone"
          title={host.roomId}
          subtitle={endpoint}
          trailing={
            <Button
              label={STRINGS.clientConnect.join}
              disabled={disabled}
              testID={`join-host-${host.roomId}`}
              onPress={handlePress}
            />
          }
        />
      </Surface>
    </Appear>
  );
}
