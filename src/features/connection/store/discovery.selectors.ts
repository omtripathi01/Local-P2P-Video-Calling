import type { DiscoveryState } from '@/features/connection/store/discovery.store';
import type { DiscoveredHost } from '@/native';

/**
 * What the list of Hosts on the Join screen shows, calculated from the snapshot.
 *
 * Like the connection views, it is a flat discriminated union, and the hook reads
 * it with `useShallow`. The `hosts` array is taken from the snapshot as it is, so
 * its identity changes only when Kotlin sends a new list.
 */
interface HostsFoundView {
  readonly kind: 'hosts';
  readonly hosts: readonly DiscoveredHost[];
}

export type HostListView =
  /** No search runs. The list has nothing to say. */
  | { readonly kind: 'idle' }
  /** The search runs and has found nothing yet. */
  | { readonly kind: 'searching' }
  | HostsFoundView
  /** The search could not start. The details can still be entered by hand. */
  | { readonly kind: 'failed' };

/** Every case that puts something on the screen. */
export type VisibleHostListView = Exclude<HostListView, { readonly kind: 'idle' }>;

export function selectHostListView(state: DiscoveryState): HostListView {
  const { searching, hosts, errorCode } = state.snapshot;

  if (errorCode !== null) {
    return { kind: 'failed' };
  }
  if (hosts.length > 0) {
    return { kind: 'hosts', hosts };
  }

  return searching ? { kind: 'searching' } : { kind: 'idle' };
}
