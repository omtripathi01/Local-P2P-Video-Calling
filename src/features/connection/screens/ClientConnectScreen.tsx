import type { ReactElement } from 'react';

import { ClientConnectBody } from '@/features/connection/components/ClientConnectBody';
import { ConnectForm } from '@/features/connection/components/ConnectForm';
import { ConnectionStatusPill } from '@/features/connection/components/ConnectionStatusPill';
import { StartCallAction } from '@/features/connection/components/StartCallAction';
import { useClientConnectScreen } from '@/features/connection/hooks/useClientConnectScreen';
import { STRINGS } from '@/shared/constants';
import { Screen, ScreenHeader, Stack } from '@/shared/ui';

/** Client side: enter the Host's details and join its room. */
export function ClientConnectScreen(): ReactElement {
  const { state, actions } = useClientConnectScreen();

  return (
    <Screen scroll>
      <Stack gap="xl">
        <ScreenHeader
          title={STRINGS.clientConnect.title}
          backLabel={STRINGS.common.back}
          onBack={actions.goBack}
        />
        <ConnectionStatusPill status={state.status} />
        <ClientConnectBody
          view={state.view}
          form={
            <ConnectForm
              fields={state.form}
              canSubmit={state.canConnect}
              isSubmitting={state.isConnecting}
              onChangeIp={actions.changeIp}
              onChangePort={actions.changePort}
              onChangeRoomId={actions.changeRoomId}
              onSubmit={actions.connect}
            />
          }
          callAction={
            <StartCallAction
              isStarting={state.isStartingCall}
              isPermissionBlocked={state.isCallPermissionBlocked}
              onStart={actions.startCall}
              onOpenSettings={actions.openSettings}
            />
          }
          isDisconnecting={state.isDisconnecting}
          onDisconnect={actions.disconnect}
        />
      </Stack>
    </Screen>
  );
}
