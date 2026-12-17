import type { ReactElement } from 'react';

import { RoomInfoCard } from '@/features/connection/components/RoomInfoCard';
import { SuccessNotice } from '@/features/connection/components/SuccessNotice';
import { WaitingNotice } from '@/features/connection/components/WaitingNotice';
import { staggerDelay } from '@/features/connection/connection.motion';
import { STRINGS } from '@/shared/constants';
import { Appear, Button, Stack } from '@/shared/ui';

export interface HostRoomPanelProps {
  readonly roomId: string | null;
  readonly address: string | null;
  readonly port: number | null;
  readonly isPeerConnected: boolean;
  readonly isStopping: boolean;
  /** The way to the chat, built by the screen. Null while the other phone is not in the room. */
  readonly chatRow: ReactElement | null;
  readonly onShare: () => void;
  readonly onStop: () => void;
}

/** An open room on the Host: its details, whether the other phone is in, and "stop". */
export function HostRoomPanel({
  roomId,
  address,
  port,
  isPeerConnected,
  isStopping,
  chatRow,
  onShare,
  onStop,
}: HostRoomPanelProps): ReactElement {
  return (
    <Stack gap="xl">
      <Appear>
        <RoomInfoCard roomId={roomId} address={address} port={port} onShare={onShare} />
      </Appear>
      {isPeerConnected ? (
        <SuccessNotice
          title={STRINGS.hostLobby.connectedHint}
          message={STRINGS.hostLobby.waitingForCallHint}
        />
      ) : (
        <WaitingNotice
          icon="smartphone"
          message={STRINGS.hostLobby.waitingHint}
          hint={STRINGS.common.sameNetworkHint}
        />
      )}
      {chatRow}
      <Appear delay={staggerDelay(1)} from="none">
        <Button
          label={STRINGS.hostLobby.stop}
          variant="danger"
          fullWidth
          loading={isStopping}
          onPress={onStop}
        />
      </Appear>
    </Stack>
  );
}
