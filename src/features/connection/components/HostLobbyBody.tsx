import type { ReactElement } from 'react';

import { HostRoomPanel } from '@/features/connection/components/HostRoomPanel';
import { ProgressNotice } from '@/features/connection/components/ProgressNotice';
import type { HostLobbyView } from '@/features/connection/store/connection.selectors';
import { STRINGS } from '@/shared/constants';
import { Banner, Button, Stack, Text } from '@/shared/ui';
import { assertNever } from '@/shared/utils';

export interface HostLobbyBodyProps {
  readonly view: HostLobbyView;
  readonly isStarting: boolean;
  readonly isStopping: boolean;
  readonly onStart: () => void;
  readonly onStop: () => void;
}

/** One block of content per state of the Host lobby. */
export function HostLobbyBody({
  view,
  isStarting,
  isStopping,
  onStart,
  onStop,
}: HostLobbyBodyProps): ReactElement {
  switch (view.kind) {
    case 'idle':
      return (
        <Stack gap="lg">
          <Text color="textSecondary">{STRINGS.hostLobby.intro}</Text>
          <Button
            label={STRINGS.hostLobby.start}
            size="large"
            fullWidth
            loading={isStarting}
            onPress={onStart}
          />
        </Stack>
      );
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
