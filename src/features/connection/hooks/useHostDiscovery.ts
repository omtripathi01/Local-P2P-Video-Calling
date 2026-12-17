import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { selectHostListView } from '@/features/connection/store/discovery.selectors';
import type { HostListView } from '@/features/connection/store/discovery.selectors';
import { useDiscoveryStore } from '@/features/connection/store/discovery.store';
import { startDiscovery, stopDiscovery } from '@/native';
import { createLogger } from '@/shared/utils';

const log = createLogger('Discovery');

function logStartFailure(error: unknown): void {
  log.error('could not start the search', error);
}

function logStopFailure(error: unknown): void {
  log.error('could not stop the search', error);
}

/**
 * Searches for Hosts on the local network while `active` is true, and returns
 * what the list shows.
 *
 * The search costs battery and network traffic, so it runs only while the user
 * can pick a Host. The cleanup of the effect stops it when `active` turns false
 * and when the screen closes. Both commands are safe to repeat in Kotlin.
 *
 * The commands are not sent through `useNativeCommand` on purpose. That path
 * reports a refused command to the user, and a search that cannot start is no
 * reason to interrupt: the list shows the failure, and the form still works.
 */
export function useHostDiscovery(active: boolean): HostListView {
  const view = useDiscoveryStore(useShallow(selectHostListView));

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    startDiscovery().catch(logStartFailure);

    return () => {
      stopDiscovery().catch(logStopFailure);
    };
  }, [active]);

  return view;
}
