import type { ReactElement } from 'react';

import { HostListItem } from '@/features/connection/components/HostListItem';
import { SearchRadar } from '@/features/connection/components/SearchRadar';
import { staggerDelay } from '@/features/connection/connection.motion';
import type { VisibleHostListView } from '@/features/connection/store/discovery.selectors';
import type { DiscoveredHost } from '@/native';
import { STRINGS } from '@/shared/constants';
import { Banner, Stack } from '@/shared/ui';
import { assertNever } from '@/shared/utils';

export interface HostListContentProps {
  readonly view: VisibleHostListView;
  /** True while a connect command waits for its answer. No second Host can be picked then. */
  readonly isConnecting: boolean;
  readonly onSelect: (host: DiscoveredHost) => void;
}

/**
 * One block of content per state of the search.
 *
 * The Hosts are a short mapped list and not a `FlatList`: the Join screen already
 * scrolls, and a scrolling list inside a scrolling screen does not work well. A
 * local network has a handful of Hosts at most.
 */
export function HostListContent({
  view,
  isConnecting,
  onSelect,
}: HostListContentProps): ReactElement {
  switch (view.kind) {
    case 'searching':
      return <SearchRadar />;
    case 'hosts':
      return (
        <Stack gap="sm">
          {view.hosts.map((host, position) => (
            <HostListItem
              key={host.name}
              host={host}
              disabled={isConnecting}
              delay={staggerDelay(position)}
              onSelect={onSelect}
            />
          ))}
        </Stack>
      );
    case 'failed':
      return <Banner tone="warning" message={STRINGS.clientConnect.searchFailed} />;
    default:
      return assertNever(view);
  }
}
