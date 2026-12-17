import type { ReactElement } from 'react';

import { LabeledValue } from '@/features/connection/components/LabeledValue';
import { STRINGS } from '@/shared/constants';
import { Stack, Surface } from '@/shared/ui';

export interface RoomInfoCardProps {
  readonly roomId: string | null;
  readonly address: string | null;
  readonly port: number | null;
}

/**
 * The three values the other phone needs to join. The room code comes first and
 * large, because it is the one value that is always read out or typed. Address and
 * port are only needed when the other phone does not find this room by itself.
 */
export function RoomInfoCard({ roomId, address, port }: RoomInfoCardProps): ReactElement {
  const fallback = STRINGS.common.notAvailable;

  return (
    <Surface>
      <Stack gap="lg">
        <LabeledValue label={STRINGS.hostLobby.roomCodeLabel} value={roomId ?? fallback} emphasis />
        <Stack direction="row" gap="xl">
          <LabeledValue label={STRINGS.hostLobby.addressLabel} value={address ?? fallback} />
          <LabeledValue
            label={STRINGS.hostLobby.portLabel}
            value={port === null ? fallback : String(port)}
          />
        </Stack>
      </Stack>
    </Surface>
  );
}
