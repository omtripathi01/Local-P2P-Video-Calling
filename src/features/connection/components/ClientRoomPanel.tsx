import type { ReactElement } from 'react';

import { SuccessNotice } from '@/features/connection/components/SuccessNotice';
import { staggerDelay } from '@/features/connection/connection.motion';
import { STRINGS } from '@/shared/constants';
import { Appear, Button, Divider, ListRow, Stack, Surface } from '@/shared/ui';

export interface ClientRoomPanelProps {
  readonly roomId: string | null;
  readonly address: string | null;
  /** The "start video call" control, built by the screen. */
  readonly callAction: ReactElement;
  /** The way to the chat, built by the screen. Null while the other phone is not in the room. */
  readonly chatRow: ReactElement | null;
  readonly isDisconnecting: boolean;
  readonly onDisconnect: () => void;
}

/** The room a Client has joined: where it is connected, "start video call", chat and "disconnect". */
export function ClientRoomPanel({
  roomId,
  address,
  callAction,
  chatRow,
  isDisconnecting,
  onDisconnect,
}: ClientRoomPanelProps): ReactElement {
  const fallback = STRINGS.common.notAvailable;

  return (
    <Stack gap="xl">
      <Appear>
        <Surface>
          <Stack gap="md">
            <SuccessNotice title={STRINGS.clientConnect.connectedHint} />
            <Divider />
            <Stack>
              <ListRow
                icon="hash"
                tone="neutral"
                title={roomId ?? fallback}
                subtitle={STRINGS.clientConnect.roomIdLabel}
              />
              <ListRow
                icon="globe"
                tone="neutral"
                title={address ?? fallback}
                subtitle={STRINGS.clientConnect.ipLabel}
              />
            </Stack>
          </Stack>
        </Surface>
      </Appear>
      <Appear delay={staggerDelay(1)}>{callAction}</Appear>
      {chatRow}
      <Appear delay={staggerDelay(2)} from="none">
        <Button
          label={STRINGS.clientConnect.disconnect}
          variant="danger"
          fullWidth
          loading={isDisconnecting}
          onPress={onDisconnect}
        />
      </Appear>
    </Stack>
  );
}
