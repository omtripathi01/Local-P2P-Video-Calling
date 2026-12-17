import type { ReactElement } from 'react';

import { ClientRoomPanel } from '@/features/connection/components/ClientRoomPanel';
import { ConnectingPanel } from '@/features/connection/components/ConnectingPanel';
import { JoinOptions } from '@/features/connection/components/JoinOptions';
import type { ClientConnectView } from '@/features/connection/store/connection.selectors';
import { STRINGS } from '@/shared/constants';
import { Appear, Banner, Stack, Text } from '@/shared/ui';
import { assertNever } from '@/shared/utils';

export interface ClientConnectBodyProps {
  readonly view: ClientConnectView;
  /** The list of found Hosts, built by the screen. Shown together with the form. */
  readonly hostList: ReactElement;
  /** The connect form, built by the screen. This component decides when it is shown. */
  readonly form: ReactElement;
  /** The "start video call" control, built by the screen. Shown once the room is joined. */
  readonly callAction: ReactElement;
  /** The way to the chat, built by the screen. Null while the other phone is not in the room. */
  readonly chatRow: ReactElement | null;
  readonly isDisconnecting: boolean;
  readonly onDisconnect: () => void;
}

/** One block of content per state of the Join screen. */
export function ClientConnectBody(props: ClientConnectBodyProps): ReactElement {
  const { view, hostList, form, callAction, chatRow, isDisconnecting, onDisconnect } = props;

  switch (view.kind) {
    case 'form':
      return (
        <Stack gap="lg">
          <Appear from="none">
            <Text color="textSecondary">{STRINGS.clientConnect.intro}</Text>
          </Appear>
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
        <ConnectingPanel chatRow={chatRow} isCancelling={isDisconnecting} onCancel={onDisconnect} />
      );
    case 'connected':
      return (
        <ClientRoomPanel
          roomId={view.roomId}
          address={view.address}
          callAction={callAction}
          chatRow={chatRow}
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
