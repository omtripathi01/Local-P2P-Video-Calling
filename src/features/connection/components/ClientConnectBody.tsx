import type { ReactElement } from 'react';

import { ClientRoomPanel } from '@/features/connection/components/ClientRoomPanel';
import { JoinOptions } from '@/features/connection/components/JoinOptions';
import { ProgressNotice } from '@/features/connection/components/ProgressNotice';
import type { ClientConnectView } from '@/features/connection/store/connection.selectors';
import { STRINGS } from '@/shared/constants';
import { Banner, Button, Stack, Text } from '@/shared/ui';
import { assertNever } from '@/shared/utils';

export interface ClientConnectBodyProps {
  readonly view: ClientConnectView;
  /** The list of found Hosts, built by the screen. Shown together with the form. */
  readonly hostList: ReactElement;
  /** The connect form, built by the screen. This component decides when it is shown. */
  readonly form: ReactElement;
  /** The "start video call" control, built by the screen. Shown once the room is joined. */
  readonly callAction: ReactElement;
  readonly isDisconnecting: boolean;
  readonly onDisconnect: () => void;
}

/** One block of content per state of the Join screen. */
export function ClientConnectBody({
  view,
  hostList,
  form,
  callAction,
  isDisconnecting,
  onDisconnect,
}: ClientConnectBodyProps): ReactElement {
  switch (view.kind) {
    case 'form':
      return (
        <Stack gap="lg">
          <Text color="textSecondary">{STRINGS.clientConnect.intro}</Text>
          <JoinOptions hostList={hostList} form={form} />
        </Stack>
      );
    case 'failed':
      // The list and the form stay on screen, so the user can correct the details and try again.
      return (
        <Stack gap="lg">
          <Banner tone="danger" message={view.message} />
          <JoinOptions hostList={hostList} form={form} />
        </Stack>
      );
    case 'connecting':
      return (
        <Stack gap="lg">
          <ProgressNotice message={STRINGS.clientConnect.connecting} />
          <Button
            label={STRINGS.clientConnect.cancel}
            variant="secondary"
            fullWidth
            loading={isDisconnecting}
            onPress={onDisconnect}
          />
        </Stack>
      );
    case 'connected':
      return (
        <ClientRoomPanel
          roomId={view.roomId}
          address={view.address}
          callAction={callAction}
          isDisconnecting={isDisconnecting}
          onDisconnect={onDisconnect}
        />
      );
    case 'otherRole':
      return <Banner tone="warning" message={STRINGS.clientConnect.busyAsHost} />;
    default:
      return assertNever(view);
  }
}
