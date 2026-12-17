import type { ReactElement } from 'react';

import { RoomInfoCard } from '@/features/connection/components/RoomInfoCard';
import { STRINGS } from '@/shared/constants';
import { Banner, Button, Stack, Text } from '@/shared/ui';

export interface HostRoomPanelProps {
  readonly roomId: string | null;
  readonly address: string | null;
  readonly port: number | null;
  readonly isPeerConnected: boolean;
  readonly isStopping: boolean;
  readonly onStop: () => void;
}

/** An open room on the Host: its details, whether the other phone is in, and "stop". */
export function HostRoomPanel({
  roomId,
  address,
  port,
  isPeerConnected,
  isStopping,
  onStop,
}: HostRoomPanelProps): ReactElement {
  return (
    <Stack gap="lg">
      <RoomInfoCard roomId={roomId} address={address} port={port} />
      {isPeerConnected ? (
        <Stack gap="md">
          <Banner tone="success" message={STRINGS.hostLobby.connectedHint} />
          <Text color="textSecondary">{STRINGS.hostLobby.waitingForCallHint}</Text>
        </Stack>
      ) : (
        <Stack gap="sm">
          <Text color="textSecondary">{STRINGS.hostLobby.waitingHint}</Text>
          <Text variant="caption" color="textSecondary">
            {STRINGS.common.sameNetworkHint}
          </Text>
        </Stack>
      )}
      <Button
        label={STRINGS.hostLobby.stop}
        variant="danger"
        fullWidth
        loading={isStopping}
        onPress={onStop}
      />
    </Stack>
  );
}
