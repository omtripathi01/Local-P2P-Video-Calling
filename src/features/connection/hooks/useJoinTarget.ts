import { useMemo } from 'react';

import type { ConnectFormModel } from '@/features/connection/hooks/useConnectForm';
import type { HostListView } from '@/features/connection/store/discovery.selectors';
import type { HostTarget } from '@/native';
import { STRINGS } from '@/shared/constants';

export interface JoinTarget {
  /** Where "Connect" goes, or null while the form does not say it yet. */
  readonly target: HostTarget | null;
  /** Says what is still missing. Null while nothing was typed, and when the form can be sent. */
  readonly hint: string | null;
}

/**
 * Decides where the connect form leads.
 *
 * The complete form wins: address, port and room code as typed. A person who was
 * given only the room code can type just that: when the address is left empty and
 * a Host with this code was found on the network, its address and port are used.
 * Without such a Host the form says that the address is needed too, so the
 * disabled button is never left unexplained.
 */
export function useJoinTarget(form: ConnectFormModel, hostList: HostListView): JoinTarget {
  const { target, roomId, isIpEmpty } = form;

  return useMemo<JoinTarget>(() => {
    if (target !== null) {
      return { target, hint: null };
    }
    if (roomId === null || !isIpEmpty) {
      return { target: null, hint: null };
    }
    const hosts = hostList.kind === 'hosts' ? hostList.hosts : [];
    const found = hosts.find(host => host.roomId === roomId);

    if (found === undefined) {
      return { target: null, hint: STRINGS.clientConnect.addressNeeded };
    }

    return { target: { ip: found.address, port: found.port, roomId: found.roomId }, hint: null };
  }, [target, roomId, isIpEmpty, hostList]);
}
