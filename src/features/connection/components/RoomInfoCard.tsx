import type { ReactElement } from 'react';

import { RoomCodeTiles } from '@/features/connection/components/RoomCodeTiles';
import { STRINGS } from '@/shared/constants';
import { Divider, IconButton, ListRow, Stack, Surface, Text } from '@/shared/ui';

export interface RoomInfoCardProps {
  readonly roomId: string | null;
  readonly address: string | null;
  readonly port: number | null;
  /** Hands the three values to another app, for example a messenger. */
  readonly onShare: () => void;
}

/**
 * The three values the other phone needs to join. The room code comes first and
 * large, because it is the one value that is always read out or typed. Address and
 * port are only needed when the other phone does not find this room by itself.
 */
export function RoomInfoCard({ roomId, address, port, onShare }: RoomInfoCardProps): ReactElement {
  const fallback = STRINGS.common.notAvailable;

  return (
    <Surface>
      <Stack gap="md">
        <Stack direction="row" align="center" justify="between">
          <Text variant="label" color="textSecondary">
            {STRINGS.hostLobby.roomCodeLabel}
          </Text>
          <IconButton
            icon="share"
            accessibilityLabel={STRINGS.hostLobby.share}
            disabled={roomId === null}
            testID="share-room"
            onPress={onShare}
          />
        </Stack>
        {roomId === null ? <Text>{fallback}</Text> : <RoomCodeTiles code={roomId} />}
        <Divider />
        <Stack>
          <ListRow
            icon="globe"
            tone="neutral"
            title={address ?? fallback}
            subtitle={STRINGS.hostLobby.addressLabel}
          />
          <ListRow
            icon="router"
            tone="neutral"
            title={port === null ? fallback : String(port)}
            subtitle={STRINGS.hostLobby.portLabel}
          />
        </Stack>
      </Stack>
    </Surface>
  );
}
