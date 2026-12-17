import type { ReactElement } from 'react';

import { HostIntro } from '@/features/connection/components/HostIntro';
import { HostRoomPanel } from '@/features/connection/components/HostRoomPanel';
import { ProgressNotice } from '@/features/connection/components/ProgressNotice';
import type { HostLobbyView } from '@/features/connection/store/connection.selectors';
import { STRINGS } from '@/shared/constants';
import { Banner } from '@/shared/ui';
import { assertNever } from '@/shared/utils';

export interface HostLobbyBodyProps {
  readonly view: HostLobbyView;
  readonly isStarting: boolean;
  readonly isStopping: boolean;
  /** The way to the chat, built by the screen. Null while the other phone is not in the room. */
  readonly chatRow: ReactElement | null;
  readonly onStart: () => void;
  readonly onStop: () => void;
  readonly onShare: () => void;
}

/** One block of content per state of the Host lobby. */
export function HostLobbyBody({
  view,
  isStarting,
  isStopping,
  chatRow,
  onStart,
  onStop,
  onShare,
}: HostLobbyBodyProps): ReactElement {
  switch (view.kind) {
    case 'idle':
      return <HostIntro isStarting={isStarting} onStart={onStart} />;
    case 'starting':
      return <ProgressNotice message={STRINGS.hostLobby.starting} />;
    case 'waiting':
    case 'connected':
      return (
        <HostRoomPanel
          roomId={view.roomId}
          address={view.address}
          port={view.port}
          isPeerConnected={view.kind === 'connected'}
          isStopping={isStopping}
          chatRow={chatRow}
          onShare={onShare}
          onStop={onStop}
        />
      );
    case 'failed':
      return (
        <Banner
          tone="danger"
          message={view.message}
          actionLabel={STRINGS.common.retry}
          onAction={onStart}
        />
      );
    case 'otherRole':
      return <Banner tone="warning" message={STRINGS.hostLobby.busyAsClient} />;
    default:
      return assertNever(view);
  }
}
