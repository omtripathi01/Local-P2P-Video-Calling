import type { ReactElement } from 'react';

import { LabeledValue } from '@/features/connection/components/LabeledValue';
import { STRINGS } from '@/shared/constants';
import { Banner, Button, Stack, Surface } from '@/shared/ui';

export interface ClientRoomPanelProps {
  readonly roomId: string | null;
  readonly address: string | null;
  /** The "start video call" control, built by the screen. */
  readonly callAction: ReactElement;
  readonly isDisconnecting: boolean;
  readonly onDisconnect: () => void;
}

/** The room a Client has joined: where it is connected, "start video call" and "disconnect". */
export function ClientRoomPanel({
  roomId,
  address,
  callAction,
  isDisconnecting,
  onDisconnect,
}: ClientRoomPanelProps): ReactElement {
  const fallback = STRINGS.common.notAvailable;

  return (
    <Stack gap="lg">
      <Banner tone="success" message={STRINGS.clientConnect.connectedHint} />
      <Surface>
        <Stack direction="row" gap="xl">
          <LabeledValue label={STRINGS.clientConnect.roomIdLabel} value={roomId ?? fallback} />
          <LabeledValue label={STRINGS.clientConnect.ipLabel} value={address ?? fallback} />
        </Stack>
      </Surface>
      {callAction}
      <Button
        label={STRINGS.clientConnect.disconnect}
        variant="danger"
        fullWidth
        loading={isDisconnecting}
        onPress={onDisconnect}
      />
    </Stack>
  );
}
